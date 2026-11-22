/**
 * Bot decision engine (Phase 5A). Pure TypeScript; no React/Expo.
 *
 * The bot only ever returns an action taken from `getLegalActions` — the
 * engine's single validator — so it cannot produce an illegal move, and it
 * never touches state itself: callers apply the action through the engine.
 *
 * Strategy (rule-based, documented in docs/ARCHITECTURE.md §6):
 *   Pending 2-stack / Ace-of-Spades penalty → counter if possible, else accept.
 *   Pending skip → counter with an 8 if possible, else accept.
 *   Normal turn, in priority order:
 *     1. Last card and it is playable → play it (go out).
 *     2. 7♥ playable and (little left to lose, or an opponent is about to go
 *        out) → play it (ends the round as winner).
 *     3. Next player has ≤ 2 cards → attack with a 2 / A♠ / 8 if possible.
 *     4. Shed the best ordinary card: high points first, keep suit depth.
 *     5. Otherwise a Jack, naming the suit the bot holds most of.
 *     6. Otherwise the 7♥ (playing always beats drawing: audit M-1).
 *     7. Otherwise draw (or pass when nothing is drawable).
 *   Seeded randomness is used only to break exact ties between candidates.
 *
 * Bots see only public information plus their own hand: the top card,
 * active suit, pending effect and opponents' card COUNTS.
 */
import {
  getLegalActions,
  isAceOfSpades,
  isEight,
  isJack,
  isSevenOfHearts,
  isTwo,
  nextActivePlayerId,
  cardPoints,
  handPoints,
  err,
  ok,
  type Card,
  type GameAction,
  type GameState,
  type PlayerId,
  type Result,
  type Rng,
  type Suit,
} from '@/engine';

export type BotReason =
  | 'COUNTER_PENALTY'
  | 'ACCEPT_PENALTY'
  | 'COUNTER_SKIP'
  | 'ACCEPT_SKIP'
  | 'GO_OUT'
  | 'PLAY_SEVEN_OF_HEARTS'
  | 'ATTACK'
  | 'SHED'
  | 'PLAY_JACK'
  | 'LAST_RESORT_SEVEN_OF_HEARTS'
  | 'DRAW'
  | 'PASS';

export interface BotDecision {
  readonly action: GameAction;
  readonly reason: BotReason;
}

export type BotError =
  | { readonly code: 'ROUND_NOT_IN_PROGRESS' }
  | { readonly code: 'UNKNOWN_PLAYER'; readonly playerId: string }
  | { readonly code: 'PLAYER_ELIMINATED'; readonly playerId: PlayerId }
  | { readonly code: 'NOT_BOTS_TURN'; readonly playerId: PlayerId }
  | { readonly code: 'NO_LEGAL_ACTION' };

export interface BotConfig {
  /** Play the 7♥ early when the rest of the hand is worth at most this many points. */
  readonly sevenOfHeartsHandLimit: number;
  /** An opponent with this many cards or fewer is "about to go out". */
  readonly dangerCardCount: number;
}

export const DEFAULT_BOT_CONFIG: BotConfig = { sevenOfHeartsHandLimit: 35, dangerCardCount: 2 };

type PlayAction = Extract<GameAction, { type: 'PLAY_CARD' }>;

/** Pick uniformly among the candidates with the highest score (seeded tie-break). */
function best<T>(items: readonly T[], score: (t: T) => number, rng: Rng): T {
  let top = -Infinity;
  let pool: T[] = [];
  for (const item of items) {
    const s = score(item);
    if (s > top) {
      top = s;
      pool = [item];
    } else if (s === top) pool.push(item);
  }
  return pool.length === 1 ? (pool[0] as T) : (pool[Math.floor(rng() * pool.length)] as T);
}

/** Shedding value: points removed from the hand, plus suit depth kept afterwards. */
function shedScore(card: Card, hand: readonly Card[]): number {
  const sameSuitLeft = hand.filter((c) => c.id !== card.id && c.suit === card.suit).length;
  return cardPoints(card) * 10 + sameSuitLeft;
}

/** Suit to name with a Jack: most cards left in hand, then most points. */
function suitScore(suit: Suit, rest: readonly Card[]): number {
  const ofSuit = rest.filter((c) => c.suit === suit);
  return ofSuit.length * 1000 + handPoints(ofSuit);
}

export function chooseBotAction(
  state: GameState,
  playerId: PlayerId,
  rng: Rng,
  config: BotConfig = DEFAULT_BOT_CONFIG,
): Result<BotDecision, BotError> {
  if (state.status !== 'IN_PROGRESS') return err({ code: 'ROUND_NOT_IN_PROGRESS' });
  const me = state.players.find((p) => p.id === playerId);
  if (!me) return err({ code: 'UNKNOWN_PLAYER', playerId });
  if (me.eliminated) return err({ code: 'PLAYER_ELIMINATED', playerId });
  if (state.currentPlayerId !== playerId) return err({ code: 'NOT_BOTS_TURN', playerId });

  const legal = getLegalActions(state, playerId);
  if (legal.length === 0) return err({ code: 'NO_LEGAL_ACTION' });
  const decide = (action: GameAction, reason: BotReason) => ok({ action, reason });
  const find = (type: GameAction['type']) => legal.find((a) => a.type === type);

  const hand = me.hand;
  const cardOf = (a: PlayAction) => hand.find((c) => c.id === a.cardId) as Card;
  const plays = legal.filter((a): a is PlayAction => a.type === 'PLAY_CARD');
  const pending = state.pending;

  // ---- penalties and skips (only counters are legal plays here)
  if (pending && pending.kind !== 'SKIP') {
    if (plays.length > 0) {
      return decide(
        best(plays, (a) => shedScore(cardOf(a), hand), rng),
        'COUNTER_PENALTY',
      );
    }
    return decide(find('ACCEPT_PENALTY') as GameAction, 'ACCEPT_PENALTY');
  }
  if (pending?.kind === 'SKIP') {
    if (plays.length > 0) {
      return decide(
        best(plays, (a) => shedScore(cardOf(a), hand), rng),
        'COUNTER_SKIP',
      );
    }
    return decide(find('ACCEPT_SKIP') as GameAction, 'ACCEPT_SKIP');
  }

  // ---- normal turn
  if (plays.length > 0 && hand.length === 1) return decide(plays[0] as PlayAction, 'GO_OUT');

  const opponents = state.players.filter((p) => !p.eliminated && p.id !== playerId);
  const minOpponentCards = Math.min(...opponents.map((p) => p.hand.length));
  const seven = plays.find((a) => isSevenOfHearts(cardOf(a)));
  if (seven) {
    const restPoints = handPoints(hand.filter((c) => !isSevenOfHearts(c)));
    if (restPoints <= config.sevenOfHeartsHandLimit || minOpponentCards <= config.dangerCardCount) {
      return decide(seven, 'PLAY_SEVEN_OF_HEARTS');
    }
  }

  const next = state.players.find((p) => p.id === nextActivePlayerId(state.players, playerId));
  if (next && next.hand.length <= config.dangerCardCount) {
    const attacks = plays.filter((a) => {
      const c = cardOf(a);
      return isTwo(c) || isAceOfSpades(c) || isEight(c);
    });
    if (attacks.length > 0)
      return decide(
        best(attacks, (a) => shedScore(cardOf(a), hand), rng),
        'ATTACK',
      );
  }

  const ordinary = plays.filter((a) => !isJack(cardOf(a)) && !isSevenOfHearts(cardOf(a)));
  if (ordinary.length > 0)
    return decide(
      best(ordinary, (a) => shedScore(cardOf(a), hand), rng),
      'SHED',
    );

  const jacks = plays.filter((a) => isJack(cardOf(a)));
  if (jacks.length > 0) {
    // Choose the Jack (they are all worth 30) and the suit together.
    const choice = best(
      jacks,
      (a) => {
        const rest = hand.filter((c) => c.id !== a.cardId);
        return a.chosenSuit === undefined ? 0 : suitScore(a.chosenSuit, rest);
      },
      rng,
    );
    return decide(choice, 'PLAY_JACK');
  }

  if (seven) return decide(seven, 'LAST_RESORT_SEVEN_OF_HEARTS');

  const drawAction = find('DRAW_CARD');
  if (drawAction) return decide(drawAction, 'DRAW');
  return decide(find('PASS') as GameAction, 'PASS');
}
