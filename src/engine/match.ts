/**
 * Match progression (Phase 4C): rounds → scoring → elimination → next round,
 * final placements, and the D-21 human-elimination decision boundary.
 *
 * State machine (MatchStatus):
 *
 *   ROUND_IN_PROGRESS ──applyMatchAction (round ends)──► completeRound
 *        ▲                                              │
 *        │                     ┌────────────────────────┼─────────────────────────┐
 *        │                     ▼                        ▼                         ▼
 *   startNextRound ◄── ROUND_COMPLETE   AWAITING_HUMAN_DECISION        MATCH_COMPLETE
 *                           ▲                 │ resolveHumanElimination       (terminal)
 *                           └─────────────────┘
 *
 * Pure and immutable, like the round engine. Every transition validates the
 * match before and after; a rejected call returns an error and the caller
 * keeps the original state.
 */
import { dealWithRedeal, applyAction, createInitialRound } from './engine';
import { computePlacements, type Placement } from './placements';
import { createStatefulRng } from './random';
import { scoreRound, type RoundScore } from './scoring';
import { applyRoundToStandings, type MatchEndResolution, type MatchPlayer } from './standings';
import type {
  EngineError,
  GameAction,
  GameState,
  Player,
  PlayerId,
  PlayerSetup,
  RoundEndReason,
  RoundInProgressState,
} from './state';
import { validateGameState } from './stateValidation';
import { err, ok, type Card, type CardId, type Result } from './types';

// ================================================================ types

export type MatchStatus =
  'ROUND_IN_PROGRESS' | 'ROUND_COMPLETE' | 'AWAITING_HUMAN_DECISION' | 'MATCH_COMPLETE';

/**
 * D-21 options offered by the future UI. They affect presentation only:
 * the engine applies identical rules either way, so standings cannot differ.
 *  - WATCH: the UI plays the remaining rounds visibly (bots, later phase).
 *  - SKIP_TO_RESULT: a runner plays the remaining rounds headlessly (later phase).
 */
export type HumanEliminationChoice = 'WATCH' | 'SKIP_TO_RESULT';
export const HUMAN_ELIMINATION_CHOICES: readonly HumanEliminationChoice[] = [
  'WATCH',
  'SKIP_TO_RESULT',
];

export interface HumanEliminationDecision {
  readonly humanId: PlayerId;
  readonly eliminatedInRound: number;
  readonly activePlayerIds: readonly PlayerId[];
  readonly options: readonly HumanEliminationChoice[];
}

export interface RoundRecordEntry {
  readonly playerId: PlayerId;
  readonly points: number;
  readonly cardIds: readonly CardId[];
  readonly totalBefore: number;
  readonly totalAfter: number;
}

export interface RoundRecord {
  readonly roundNumber: number;
  readonly starterId: PlayerId;
  readonly reason: RoundEndReason;
  /** null only for a BLOCKED round. */
  readonly winnerId: PlayerId | null;
  readonly scores: readonly RoundRecordEntry[];
  readonly eliminatedIds: readonly PlayerId[];
  /** Round winner who reached ≥ 502 and was protected (D-13). */
  readonly protectedWinnerId: PlayerId | null;
}

export interface MatchResult {
  readonly winnerIds: readonly PlayerId[];
  readonly resolution: MatchEndResolution;
  readonly placements: readonly Placement[];
  readonly roundsPlayed: number;
}

interface MatchBase {
  /** Seat order (index === seat). */
  readonly players: readonly MatchPlayer[];
  /** Number of the current (or just-finished) round. */
  readonly roundNumber: number;
  /** The current round, or the last finished round between rounds. */
  readonly round: GameState;
  /** Starter of the current / just-finished round (D-14 reference). */
  readonly roundStarterId: PlayerId;
  /** One record per completed round, oldest first. */
  readonly rounds: readonly RoundRecord[];
  /** Set once the D-21 decision is resolved; null before / if never needed. */
  readonly humanEliminationChoice: HumanEliminationChoice | null;
}

export interface MatchInProgress extends MatchBase {
  readonly status: 'ROUND_IN_PROGRESS';
}
export interface MatchBetweenRounds extends MatchBase {
  readonly status: 'ROUND_COMPLETE';
}
export interface MatchAwaitingHumanDecision extends MatchBase {
  readonly status: 'AWAITING_HUMAN_DECISION';
  readonly pendingDecision: HumanEliminationDecision;
}
export interface MatchComplete extends MatchBase {
  readonly status: 'MATCH_COMPLETE';
  readonly result: MatchResult;
}

export type MatchState =
  MatchInProgress | MatchBetweenRounds | MatchAwaitingHumanDecision | MatchComplete;

export type MatchError =
  | { readonly code: 'ENGINE_ERROR'; readonly error: EngineError }
  | { readonly code: 'ROUND_NOT_IN_PROGRESS'; readonly status: MatchStatus }
  | { readonly code: 'ROUND_STILL_IN_PROGRESS' }
  | { readonly code: 'MATCH_ALREADY_COMPLETE' }
  | { readonly code: 'HUMAN_DECISION_PENDING' }
  | { readonly code: 'NO_HUMAN_DECISION_PENDING'; readonly status: MatchStatus }
  | { readonly code: 'INVALID_CHOICE'; readonly choice: unknown }
  | { readonly code: 'NO_ELIGIBLE_STARTER'; readonly detail: string }
  | { readonly code: 'INVALID_MATCH_STATE'; readonly problems: readonly string[] };

// ================================================================ validation

export function validateMatchState(match: MatchState): { ok: boolean; problems: string[] } {
  const problems: string[] = [];
  const add = (p: string) => problems.push(p);
  const { players, round, rounds } = match;

  for (const p of validateGameState(round).problems) add(`round: ${p}`);

  if (players.length !== round.players.length) add('Match and round player counts differ');
  players.forEach((p, i) => {
    if (p.seat !== i) add(`Player ${p.id} seat ${p.seat} at index ${i}`);
    const rp = round.players[i];
    if (!rp || rp.id !== p.id) add(`Round seat ${i} is not ${p.id}`);
    if (p.eliminated !== (p.eliminatedInRound !== null))
      add(`Elimination fields disagree for ${p.id}`);
    if (p.eliminatedInRound !== null && p.eliminatedInRound > rounds.length) {
      add(`${p.id} eliminated in round ${p.eliminatedInRound} but only ${rounds.length} completed`);
    }
    // Cumulative score must equal the sum of recorded round points.
    const sum = rounds.reduce(
      (n, r) => n + (r.scores.find((s) => s.playerId === p.id)?.points ?? 0),
      0,
    );
    if (sum !== p.cumulativeScore) add(`${p.id} total ${p.cumulativeScore} ≠ recorded ${sum}`);
  });
  if (round.roundNumber !== match.roundNumber) add('Round number mismatch');

  const active = players.filter((p) => !p.eliminated);
  const starter = players.find((p) => p.id === match.roundStarterId);
  if (!starter) add(`Unknown round starter ${match.roundStarterId}`);

  if (match.status === 'ROUND_IN_PROGRESS') {
    if (round.status !== 'IN_PROGRESS') add('Round should be in progress');
    if (rounds.length !== match.roundNumber - 1) add('Completed-round count mismatch');
    players.forEach((p, i) => {
      if (round.players[i]?.eliminated !== p.eliminated)
        add(`Round/match elimination differ for ${p.id}`);
    });
    if (starter?.eliminated) add('Round starter is eliminated');
  } else {
    if (round.status !== 'ROUND_OVER') add('Round should be over');
    if (rounds.length !== match.roundNumber) add('Completed-round count mismatch');
  }

  if (match.status === 'ROUND_COMPLETE' || match.status === 'AWAITING_HUMAN_DECISION') {
    if (active.length < 2) add('Fewer than 2 active players but the match is not complete');
  }
  if (match.status === 'AWAITING_HUMAN_DECISION') {
    const human = players.find((p) => p.isHuman);
    if (!human || human.eliminatedInRound !== match.roundNumber) {
      add('Human decision pending but the human was not eliminated this round');
    }
    if (match.humanEliminationChoice !== null) add('Human decision already made');
  }
  if (match.status === 'MATCH_COMPLETE') {
    const winners = new Set(match.result.winnerIds);
    for (const p of players) {
      if (winners.has(p.id) && p.eliminated) add(`Winner ${p.id} is eliminated`);
      if (!winners.has(p.id) && !p.eliminated) add(`Non-winner ${p.id} is still active`);
    }
    if (match.result.placements.length !== players.length) add('Placements incomplete');
  }
  return { ok: problems.length === 0, problems };
}

function checked(next: MatchState): Result<MatchState, MatchError> {
  const report = validateMatchState(next);
  return report.ok ? ok(next) : err({ code: 'INVALID_MATCH_STATE', problems: report.problems });
}

function precheck(match: MatchState): MatchError | null {
  const report = validateMatchState(match);
  return report.ok ? null : { code: 'INVALID_MATCH_STATE', problems: report.problems };
}

// ================================================================ creation

/** Start a match: round 1 via the Phase 3 engine (D-15: the human starts). */
export function createMatch(
  setup: readonly PlayerSetup[],
  seed: number,
): Result<MatchInProgress, MatchError> {
  const created = createInitialRound(setup, seed);
  if (!created.ok) return err({ code: 'ENGINE_ERROR', error: created.error });
  const round = created.value;
  const match: MatchInProgress = {
    status: 'ROUND_IN_PROGRESS',
    players: round.players.map((p) => ({
      id: p.id,
      name: p.name,
      isHuman: p.isHuman,
      seat: p.seat,
      cumulativeScore: 0,
      eliminated: false,
      eliminatedInRound: null,
    })),
    roundNumber: 1,
    round,
    roundStarterId: round.currentPlayerId,
    rounds: [],
    humanEliminationChoice: null,
  };
  const r = checked(match);
  return r.ok ? ok(match) : r;
}

/**
 * Deal round N+1 to the ACTIVE players only (R-23), with re-deal (D-23).
 * Eliminated seats stay in the round with empty hands and never get a turn.
 */
export function createNextRoundState(
  players: readonly MatchPlayer[],
  roundNumber: number,
  starterId: PlayerId,
  rngState: number,
): Result<RoundInProgressState, EngineError> {
  const active = players.filter((p) => !p.eliminated);
  const starter = active.find((p) => p.id === starterId);
  if (!starter) return err({ code: 'INVALID_SETUP', detail: `Starter ${starterId} is not active` });

  const rng = createStatefulRng(rngState);
  const dealt = dealWithRedeal(active.length, rng.next);
  if (!dealt.ok) return dealt;
  const { deal, redeals } = dealt.value;

  const handById = new Map(active.map((p, i) => [p.id, deal.hands[i] ?? []]));
  const roundPlayers: Player[] = players.map((p) => ({
    id: p.id,
    name: p.name,
    isHuman: p.isHuman,
    seat: p.seat,
    hand: handById.get(p.id) ?? [],
    eliminated: p.eliminated,
  }));
  const startingCard = deal.discardPile[0] as Card;
  const state: RoundInProgressState = {
    status: 'IN_PROGRESS',
    roundNumber,
    players: roundPlayers,
    direction: 'CLOCKWISE',
    drawPile: deal.drawPile,
    discardPile: deal.discardPile,
    activeSuit: null,
    pending: null, // D-04
    currentPlayerId: starterId,
    consecutiveNoProgressCount: 0,
    rngState: rng.state(),
    actionCount: 0,
    log: [
      {
        type: 'ROUND_STARTED',
        roundNumber,
        starterId,
        startingCardId: startingCard.id,
        redeals,
      },
    ],
  };
  const report = validateGameState(state);
  return report.ok ? ok(state) : err({ code: 'INVALID_STATE', problems: report.problems });
}

// ================================================================ D-14

/**
 * Next-round starter (D-14): the active player with the fewest points in the
 * previous round. Ties → the previous round's winner if tied; otherwise the
 * first tied player clockwise AFTER the previous starter (exclusive; the
 * starter's own seat is checked last). An eliminated previous starter's seat
 * is still the reference. Eliminated players are never selected.
 */
export function selectNextStarter(
  players: readonly MatchPlayer[],
  previousRound: Pick<RoundScore, 'scores' | 'winnerId'>,
  previousStarterId: PlayerId,
): Result<PlayerId, MatchError> {
  const points = new Map(previousRound.scores.map((s) => [s.playerId, s.points]));
  const active = players.filter((p) => !p.eliminated);
  if (active.length < 2)
    return err({ code: 'NO_ELIGIBLE_STARTER', detail: 'Fewer than 2 active players' });
  for (const p of active) {
    if (!points.has(p.id)) {
      return err({ code: 'NO_ELIGIBLE_STARTER', detail: `No previous-round score for ${p.id}` });
    }
  }
  const fewest = Math.min(...active.map((p) => points.get(p.id) as number));
  const tied = new Set(active.filter((p) => points.get(p.id) === fewest).map((p) => p.id));

  if (previousRound.winnerId !== null && tied.has(previousRound.winnerId)) {
    return ok(previousRound.winnerId);
  }
  const anchor = players.findIndex((p) => p.id === previousStarterId);
  if (anchor < 0)
    return err({ code: 'NO_ELIGIBLE_STARTER', detail: `Unknown starter ${previousStarterId}` });
  for (let step = 1; step <= players.length; step++) {
    const candidate = players[(anchor + step) % players.length] as MatchPlayer;
    if (!candidate.eliminated && tied.has(candidate.id)) return ok(candidate.id);
  }
  return err({ code: 'NO_ELIGIBLE_STARTER', detail: 'No tied active player found' });
}

// ================================================================ transitions

/** Score the finished round, update standings, and decide what comes next. */
function completeRound(
  match: MatchInProgress,
  finished: GameState,
): Result<MatchState, MatchError> {
  const scored = scoreRound(finished);
  if (!scored.ok) {
    return err({
      code: 'INVALID_MATCH_STATE',
      problems: [`scoring failed: ${scored.error.code}`],
    });
  }
  const score = scored.value;
  const update = applyRoundToStandings(match.players, score);
  if (!update.ok) return err({ code: 'INVALID_MATCH_STATE', problems: [update.error.detail] });
  const { players, eliminatedIds, protectedWinnerId, outcome } = update.value;

  const before = new Map(match.players.map((p) => [p.id, p.cumulativeScore]));
  const after = new Map(players.map((p) => [p.id, p.cumulativeScore]));
  const record: RoundRecord = {
    roundNumber: match.roundNumber,
    starterId: match.roundStarterId,
    reason: score.reason,
    winnerId: score.winnerId,
    scores: score.scores.map((s) => ({
      ...s,
      totalBefore: before.get(s.playerId) as number,
      totalAfter: after.get(s.playerId) as number,
    })),
    eliminatedIds,
    protectedWinnerId,
  };
  const base = { ...match, players, round: finished, rounds: [...match.rounds, record] };

  if (outcome.kind === 'MATCH_OVER') {
    const placements = computePlacements(players, outcome.winnerIds);
    if (!placements.ok)
      return err({ code: 'INVALID_MATCH_STATE', problems: [placements.error.detail] });
    return checked({
      ...base,
      status: 'MATCH_COMPLETE',
      result: {
        winnerIds: outcome.winnerIds,
        resolution: outcome.resolution,
        placements: placements.value,
        roundsPlayed: base.rounds.length,
      },
    });
  }

  // D-21: the human was eliminated THIS round and the match goes on.
  const human = players.find((p) => p.isHuman);
  if (human && eliminatedIds.includes(human.id)) {
    return checked({
      ...base,
      status: 'AWAITING_HUMAN_DECISION',
      pendingDecision: {
        humanId: human.id,
        eliminatedInRound: match.roundNumber,
        activePlayerIds: players.filter((p) => !p.eliminated).map((p) => p.id),
        options: HUMAN_ELIMINATION_CHOICES,
      },
    });
  }
  return checked({ ...base, status: 'ROUND_COMPLETE' });
}

/**
 * Apply a round action through the Phase 3 engine. When the round ends it is
 * scored automatically and the match moves to ROUND_COMPLETE,
 * AWAITING_HUMAN_DECISION or MATCH_COMPLETE.
 */
export function applyMatchAction(
  match: MatchState,
  action: GameAction,
): Result<MatchState, MatchError> {
  const bad = precheck(match);
  if (bad) return err(bad);
  if (match.status !== 'ROUND_IN_PROGRESS') {
    return err({ code: 'ROUND_NOT_IN_PROGRESS', status: match.status });
  }
  const result = applyAction(match.round, action);
  if (!result.ok) return err({ code: 'ENGINE_ERROR', error: result.error });
  const round = result.value;
  if (round.status === 'ROUND_OVER') return completeRound(match, round);
  return checked({ ...match, round });
}

/** Begin the next round (D-14 starter, active players only). */
export function startNextRound(match: MatchState): Result<MatchInProgress, MatchError> {
  const bad = precheck(match);
  if (bad) return err(bad);
  switch (match.status) {
    case 'MATCH_COMPLETE':
      return err({ code: 'MATCH_ALREADY_COMPLETE' });
    case 'AWAITING_HUMAN_DECISION':
      return err({ code: 'HUMAN_DECISION_PENDING' });
    case 'ROUND_IN_PROGRESS':
      return err({ code: 'ROUND_STILL_IN_PROGRESS' });
    case 'ROUND_COMPLETE':
      break;
  }
  const last = match.rounds[match.rounds.length - 1] as RoundRecord;
  const starter = selectNextStarter(match.players, last, match.roundStarterId);
  if (!starter.ok) return starter;

  const roundNumber = match.roundNumber + 1;
  const round = createNextRoundState(
    match.players,
    roundNumber,
    starter.value,
    match.round.rngState,
  );
  if (!round.ok) return err({ code: 'ENGINE_ERROR', error: round.error });

  const next: MatchInProgress = {
    status: 'ROUND_IN_PROGRESS',
    players: match.players,
    roundNumber,
    round: round.value,
    roundStarterId: starter.value,
    rounds: match.rounds,
    humanEliminationChoice: match.humanEliminationChoice,
  };
  const r = checked(next);
  return r.ok ? ok(next) : r;
}

/**
 * D-21 integration boundary. Records the human's choice and returns the
 * match to ROUND_COMPLETE so the remaining rounds can be played. The choice
 * is presentation metadata only: it never changes rules, dealing or scoring,
 * so WATCH and SKIP_TO_RESULT yield identical standings for the same play.
 * (Bot play, visible watching and headless simulation are later phases.)
 */
export function resolveHumanElimination(
  match: MatchState,
  choice: HumanEliminationChoice,
): Result<MatchBetweenRounds, MatchError> {
  const bad = precheck(match);
  if (bad) return err(bad);
  if (match.status !== 'AWAITING_HUMAN_DECISION') {
    return err({ code: 'NO_HUMAN_DECISION_PENDING', status: match.status });
  }
  if (!HUMAN_ELIMINATION_CHOICES.includes(choice)) return err({ code: 'INVALID_CHOICE', choice });
  const { pendingDecision: _pending, ...rest } = match;
  void _pending;
  const next: MatchBetweenRounds = {
    ...rest,
    status: 'ROUND_COMPLETE',
    humanEliminationChoice: choice,
  };
  const r = checked(next);
  return r.ok ? ok(next) : r;
}
