/**
 * Round engine (Phase 3): creation and the single state-transition entry
 * point `applyAction`. Pure and immutable — every transition returns a new
 * state object; inputs are never mutated; a rejected action returns an
 * error and the caller keeps its original state.
 *
 * Out of scope (later phases): scoring, cumulative totals, elimination,
 * next-round starter, game-winner tie-breaks, bots.
 */
import { isAceOfSpades, isCounterAce, isEight, isJack, isSevenOfHearts, isTwo } from './cards';
import { dealNewRound, isValidPlayerCount, type InitialDeal } from './deck';
import { drawCards } from './piles';
import { createStatefulRng, seedToRngState, type Rng } from './random';
import { checkAction } from './rules';
import type {
  EngineError,
  GameAction,
  GameEvent,
  GameState,
  PenaltyKind,
  PendingEffect,
  Player,
  PlayerId,
  PlayerSetup,
  RoundInProgressState,
  RoundOutcome,
  RoundOverState,
} from './state';
import { validateGameState } from './stateValidation';
import { activePlayers, nextActivePlayerId } from './turns';
import { err, ok, type Card, type Result } from './types';

/** Re-deal attempts before giving up (D-23). A single re-deal has p ≈ 1.8e-8. */
export const MAX_DEAL_ATTEMPTS = 100;

// ================================================================ setup

/**
 * Deal a round, re-dealing with a fresh shuffle whenever no neutral
 * starting card exists (D-23). The deck is never altered and no starting
 * card is manufactured. `rng` is consumed across attempts, so each re-deal
 * is a genuinely new shuffle.
 */
export function dealWithRedeal(
  playerCount: number,
  rng: Rng,
  maxAttempts = MAX_DEAL_ATTEMPTS,
): Result<{ deal: InitialDeal; redeals: number }, EngineError> {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const result = dealNewRound(playerCount, rng);
    if (result.ok) return ok({ deal: result.value, redeals: attempt });
    if (result.error.code !== 'NO_NEUTRAL_STARTING_CARD') {
      return err({ code: 'DEAL_FAILED', detail: result.error.code });
    }
  }
  return err({
    code: 'DEAL_FAILED',
    detail: `No neutral starting card after ${maxAttempts} deals`,
  });
}

function validateSetup(setup: readonly PlayerSetup[]): string | null {
  if (!Array.isArray(setup) || !isValidPlayerCount(setup.length)) {
    return 'A game needs 2 to 6 players';
  }
  const ids = new Set<string>();
  for (const p of setup) {
    if (typeof p.id !== 'string' || p.id.trim() === '') return 'Every player needs an id';
    if (ids.has(p.id)) return `Duplicate player id ${p.id}`;
    ids.add(p.id);
    if (typeof p.name !== 'string') return `Player ${p.id} needs a name`;
  }
  const humans = setup.filter((p) => p.isHuman).length;
  if (humans !== 1) return `Exactly one human player is required (found ${humans})`;
  return null;
}

/**
 * Create round 1 of a new game (R-02…R-05, R-23, D-04, D-15, D-18, D-23).
 * Deterministic for a given seed. The human player starts (D-15).
 */
export function createInitialRound(
  setup: readonly PlayerSetup[],
  seed: number,
): Result<RoundInProgressState, EngineError> {
  const problem = validateSetup(setup);
  if (problem) return err({ code: 'INVALID_SETUP', detail: problem });

  const rng = createStatefulRng(seedToRngState(seed));
  const dealt = dealWithRedeal(setup.length, rng.next);
  if (!dealt.ok) return dealt;
  const { deal, redeals } = dealt.value;

  const players: Player[] = setup.map((p, seat) => ({
    id: p.id,
    name: p.name,
    isHuman: p.isHuman,
    seat,
    hand: deal.hands[seat] ?? [],
    eliminated: false,
  }));
  const starter = players.find((p) => p.isHuman) as Player; // validated: exactly one
  const startingCard = deal.discardPile[0] as Card;

  const state: RoundInProgressState = {
    status: 'IN_PROGRESS',
    roundNumber: 1,
    players,
    direction: 'CLOCKWISE',
    drawPile: deal.drawPile,
    discardPile: deal.discardPile,
    activeSuit: null,
    pending: null, // D-04: the starting card (even an 8) has no effect
    currentPlayerId: starter.id,
    consecutiveNoProgressCount: 0,
    rngState: rng.state(),
    actionCount: 0,
    log: [
      {
        type: 'ROUND_STARTED',
        roundNumber: 1,
        starterId: starter.id,
        startingCardId: startingCard.id,
        redeals,
      },
    ],
  };
  const report = validateGameState(state);
  return report.ok ? ok(state) : err({ code: 'INVALID_STATE', problems: report.problems });
}

// ================================================================ helpers

function replaceHand(players: readonly Player[], id: PlayerId, hand: readonly Card[]): Player[] {
  return players.map((p) => (p.id === id ? { ...p, hand } : p));
}

function handOf(players: readonly Player[], id: PlayerId): readonly Card[] {
  return players.find((p) => p.id === id)?.hand ?? [];
}

/** Common fields of a state under construction. */
type Draft = Omit<RoundInProgressState, 'status' | 'currentPlayerId' | 'pending' | 'log'>;

function draftOf(s: RoundInProgressState): Draft {
  return {
    roundNumber: s.roundNumber,
    players: s.players,
    direction: s.direction,
    drawPile: s.drawPile,
    discardPile: s.discardPile,
    activeSuit: s.activeSuit,
    consecutiveNoProgressCount: s.consecutiveNoProgressCount,
    rngState: s.rngState,
    actionCount: s.actionCount + 1,
  };
}

function continueRound(
  d: Draft,
  log: readonly GameEvent[],
  currentPlayerId: PlayerId,
  pending: PendingEffect | null,
): RoundInProgressState {
  return { ...d, status: 'IN_PROGRESS', currentPlayerId, pending, log };
}

function endRound(d: Draft, log: readonly GameEvent[], outcome: RoundOutcome): RoundOverState {
  return {
    ...d,
    status: 'ROUND_OVER',
    currentPlayerId: null,
    pending: null,
    activeSuit: null,
    outcome,
    log: [...log, { type: 'ROUND_ENDED', reason: outcome.reason, winnerId: outcome.winnerId }],
  };
}

/**
 * Draw a penalty of `required` cards for `targetId` (D-17 recycling,
 * D-16b shortfall). Returns the updated draft and events.
 */
function drawPenalty(
  d: Draft,
  targetId: PlayerId,
  kind: PenaltyKind,
  required: number,
  finalCard: boolean,
): { draft: Draft; events: GameEvent[]; drawn: number } {
  const out = drawCards(d.drawPile, d.discardPile, required, d.rngState);
  const drawn = out.drawn.length;
  const forgiven = required - drawn;
  const events: GameEvent[] = [];
  if (out.recycled > 0) events.push({ type: 'DISCARD_RECYCLED', cards: out.recycled });
  if (drawn > 0) {
    events.push({
      type: 'CARDS_DRAWN',
      playerId: targetId,
      count: drawn,
      reason: finalCard ? 'FINAL_CARD_PENALTY' : 'PENALTY',
    });
  }
  events.push({
    type: 'PENALTY_DRAWN',
    playerId: targetId,
    kind,
    required,
    drawn,
    forgiven,
    finalCard,
  });
  if (forgiven > 0) {
    events.push({ type: 'PENALTY_SHORTFALL', playerId: targetId, required, drawn, forgiven });
  }
  const draft: Draft = {
    ...d,
    players: replaceHand(d.players, targetId, [...handOf(d.players, targetId), ...out.drawn]),
    drawPile: out.drawPile,
    discardPile: out.discardPile,
    rngState: out.rngState,
  };
  return { draft, events, drawn };
}

/** Increment the no-progress counter; end the round as BLOCKED at the threshold (D-16d). */
function afterNoProgress(d: Draft, log: readonly GameEvent[], nextPlayerId: PlayerId): GameState {
  const count = d.consecutiveNoProgressCount + 1;
  const active = activePlayers(d.players).length;
  const draft: Draft = { ...d, consecutiveNoProgressCount: count };
  if (count >= active) {
    return endRound(
      { ...draft, activeSuit: null },
      [...log, { type: 'ROUND_BLOCKED', consecutiveNoProgressCount: count, activePlayers: active }],
      { reason: 'BLOCKED', winnerId: null },
    );
  }
  return continueRound(draft, log, nextPlayerId, null);
}

// ================================================================ transitions

/** The penalty created by a FINAL card, if any (R-16a, D-07, D-08). */
function finalCardPenalty(
  card: Card,
  pending: PendingEffect | null,
): { kind: PenaltyKind; amount: number } | null {
  if (isTwo(card)) {
    return { kind: 'TWO_STACK', amount: pending?.kind === 'TWO_STACK' ? pending.amount + 2 : 2 };
  }
  if (isAceOfSpades(card)) return { kind: 'ACE_OF_SPADES', amount: 5 };
  if (isCounterAce(card) && pending?.kind === 'ACE_OF_SPADES') {
    return { kind: 'ACE_OF_SPADES', amount: 5 };
  }
  return null; // ordinary card, final Jack (D-05), final 8 (D-06)
}

function playCard(
  s: RoundInProgressState,
  a: Extract<GameAction, { type: 'PLAY_CARD' }>,
): GameState {
  const pid = a.playerId;
  const hand = handOf(s.players, pid);
  const card = hand.find((c) => c.id === a.cardId) as Card; // validated
  const newHand = hand.filter((c) => c.id !== card.id);
  const finalCard = newHand.length === 0;

  let d: Draft = {
    ...draftOf(s),
    players: replaceHand(s.players, pid, newHand),
    discardPile: [...s.discardPile, card],
    activeSuit: null, // any play clears the suit; a Jack sets it again below (D-03)
    consecutiveNoProgressCount: 0, // a card was played
  };
  let log: GameEvent[] = [
    ...s.log,
    { type: 'CARD_PLAYED', playerId: pid, cardId: card.id, finalCard },
  ];

  // R-09: the 7♥ ends the round immediately; the winner keeps (and later scores) their hand.
  if (isSevenOfHearts(card)) {
    return endRound(d, log, { reason: 'SEVEN_OF_HEARTS', winnerId: pid });
  }

  // R-16: emptied hand. Apply any final-card penalty first (R-16a, D-07, D-08).
  if (finalCard) {
    const penalty = finalCardPenalty(card, s.pending);
    if (penalty) {
      const target = nextActivePlayerId(d.players, pid);
      const res = drawPenalty(d, target, penalty.kind, penalty.amount, true);
      d = res.draft;
      log = [...log, ...res.events];
    }
    return endRound(d, log, { reason: 'EMPTIED_HAND', winnerId: pid });
  }

  const next = nextActivePlayerId(d.players, pid);
  let pending: PendingEffect | null = null;

  if (isJack(card)) {
    const suit = a.chosenSuit as NonNullable<typeof a.chosenSuit>; // validated: required when not final
    d = { ...d, activeSuit: suit };
    log = [...log, { type: 'SUIT_SELECTED', playerId: pid, suit }];
  } else if (isTwo(card)) {
    if (s.pending?.kind === 'TWO_STACK') {
      pending = { kind: 'TWO_STACK', amount: s.pending.amount + 2, targetId: next };
      log = [
        ...log,
        { type: 'PENALTY_INCREASED', playerId: pid, amount: pending.amount, targetId: next },
      ];
    } else {
      pending = { kind: 'TWO_STACK', amount: 2, targetId: next };
      log = [
        ...log,
        { type: 'PENALTY_CREATED', playerId: pid, kind: 'TWO_STACK', amount: 2, targetId: next },
      ];
    }
  } else if (isAceOfSpades(card)) {
    pending = { kind: 'ACE_OF_SPADES', amount: 5, targetId: next };
    log = [
      ...log,
      { type: 'PENALTY_CREATED', playerId: pid, kind: 'ACE_OF_SPADES', amount: 5, targetId: next },
    ];
  } else if (isCounterAce(card) && s.pending?.kind === 'ACE_OF_SPADES') {
    // R-11/R-12: passed on, never grows.
    pending = { kind: 'ACE_OF_SPADES', amount: 5, targetId: next };
    log = [...log, { type: 'PENALTY_PASSED', playerId: pid, amount: 5, targetId: next }];
  } else if (isEight(card)) {
    // R-13 / D-19: skip the next player; a countering 8 moves it on, no limit.
    pending = { kind: 'SKIP', targetId: next };
    log = [
      ...log,
      s.pending?.kind === 'SKIP'
        ? { type: 'SKIP_PASSED', playerId: pid, targetId: next }
        : { type: 'SKIP_CREATED', playerId: pid, targetId: next },
    ];
  }
  // Any other card (including A♥/A♦/A♣ with nothing pending, R-12a) has no effect.

  return continueRound(d, log, next, pending);
}

/** R-07: draw exactly one card; the turn ends. */
function drawCard(s: RoundInProgressState, playerId: PlayerId): GameState {
  const out = drawCards(s.drawPile, s.discardPile, 1, s.rngState);
  const d: Draft = {
    ...draftOf(s),
    players: replaceHand(s.players, playerId, [...handOf(s.players, playerId), ...out.drawn]),
    drawPile: out.drawPile,
    discardPile: out.discardPile,
    rngState: out.rngState,
    consecutiveNoProgressCount: 0, // validated: at least one card was drawable
  };
  const log: GameEvent[] = [...s.log];
  if (out.recycled > 0) log.push({ type: 'DISCARD_RECYCLED', cards: out.recycled });
  log.push({ type: 'CARDS_DRAWN', playerId, count: out.drawn.length, reason: 'NORMAL_DRAW' });
  return continueRound(d, log, nextActivePlayerId(d.players, playerId), null);
}

/**
 * Accept a pending penalty (2-stack: R-10, R-14a; Ace of Spades: R-11, D-24).
 * Draws min(required, drawable), forgives the rest (D-16b), clears the
 * effect (D-20) and ends the turn.
 */
function acceptPenalty(s: RoundInProgressState, playerId: PlayerId): GameState {
  const pending = s.pending;
  if (!pending || pending.kind === 'SKIP') throw new Error('acceptPenalty: no penalty pending'); // validated
  return pending.kind === 'TWO_STACK'
    ? acceptTwoStack(s, playerId, pending.amount)
    : acceptAceOfSpades(s, playerId);
}

function acceptTwoStack(s: RoundInProgressState, playerId: PlayerId, amount: number): GameState {
  return resolvePenaltyAcceptance(s, playerId, 'TWO_STACK', amount);
}

function acceptAceOfSpades(s: RoundInProgressState, playerId: PlayerId): GameState {
  return resolvePenaltyAcceptance(s, playerId, 'ACE_OF_SPADES', 5);
}

function resolvePenaltyAcceptance(
  s: RoundInProgressState,
  playerId: PlayerId,
  kind: PenaltyKind,
  amount: number,
): GameState {
  const base = draftOf(s);
  const res = drawPenalty(base, playerId, kind, amount, false);
  const log: GameEvent[] = [
    ...s.log,
    { type: 'PENALTY_ACCEPTED', playerId, kind, amount },
    ...res.events,
  ];
  const next = nextActivePlayerId(res.draft.players, playerId);

  if (res.drawn === 0) {
    // D-16c defensive path. Unreachable in a valid game: a penalty only exists
    // right after a play, which leaves ≥ 2 discards (≥ 1 drawable card).
    log.push({
      type: 'DIAGNOSTIC',
      code: 'ZERO_CARD_PENALTY_ACCEPTED',
      playerId,
      detail: 'Penalty accepted with zero drawable cards; forgiven and counted as no progress.',
    });
    return afterNoProgress(res.draft, log, next);
  }
  return continueRound({ ...res.draft, consecutiveNoProgressCount: 0 }, log, next, null);
}

/** R-13: lose the turn, draw nothing. The counter is unchanged (D-16c). */
function acceptSkip(s: RoundInProgressState, playerId: PlayerId): GameState {
  const d = draftOf(s);
  const log: GameEvent[] = [...s.log, { type: 'PLAYER_SKIPPED', playerId }];
  return continueRound(d, log, nextActivePlayerId(d.players, playerId), null);
}

/** D-16c: nothing drawable and nothing playable. Counts as no progress. */
function pass(s: RoundInProgressState, playerId: PlayerId): GameState {
  const d = draftOf(s);
  const log: GameEvent[] = [...s.log, { type: 'PLAYER_PASSED', playerId }];
  return afterNoProgress(d, log, nextActivePlayerId(d.players, playerId));
}

// ================================================================ entry point

/**
 * Apply one action. Validates the input state, the action (via the shared
 * validator in rules.ts) and the resulting state. Never mutates `state`.
 */
export function applyAction(state: GameState, action: GameAction): Result<GameState, EngineError> {
  const before = validateGameState(state);
  if (!before.ok) return err({ code: 'INVALID_STATE', problems: before.problems });

  const problem = checkAction(state, action);
  if (problem) return err(problem);
  const s = state as RoundInProgressState; // checkAction guarantees IN_PROGRESS

  let next: GameState;
  switch (action.type) {
    case 'PLAY_CARD':
      next = playCard(s, action);
      break;
    case 'DRAW_CARD':
      next = drawCard(s, action.playerId);
      break;
    case 'ACCEPT_PENALTY':
      next = acceptPenalty(s, action.playerId);
      break;
    case 'ACCEPT_SKIP':
      next = acceptSkip(s, action.playerId);
      break;
    case 'PASS':
      next = pass(s, action.playerId);
      break;
  }

  const after = validateGameState(next);
  if (!after.ok) return err({ code: 'INVALID_STATE', problems: after.problems });
  return ok(next);
}
