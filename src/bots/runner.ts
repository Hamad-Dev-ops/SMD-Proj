/**
 * Headless automated match execution (Phase 5B). Pure TypeScript.
 *
 * Everything advances through ONE function, `advanceSession`, which performs
 * exactly one unit of progress:
 *   - ROUND_IN_PROGRESS → one bot action (strategy.ts) via applyMatchAction
 *   - ROUND_COMPLETE    → startNextRound (D-14 starter, active players only)
 *   - AWAITING_HUMAN_DECISION → resolveHumanElimination with the configured choice
 * The bot RNG state lives in the session, so a run is fully determined by
 * (match state, bot RNG state, options). Watch mode (watch.ts) calls the same
 * function one step at a time; Skip mode calls it in a loop — hence identical
 * results by construction.
 *
 * Limits never fabricate a result: hitting one returns kind 'INCOMPLETE'
 * with the seed, the current session and diagnostics.
 */
import {
  applyMatchAction,
  createMatch,
  createStatefulRng,
  drawableCountOf,
  resolveHumanElimination,
  seedToRngState,
  startNextRound,
  err,
  ok,
  type GameAction,
  type GameEvent,
  type HumanEliminationChoice,
  type MatchError,
  type MatchResult,
  type MatchState,
  type PlayerId,
  type PlayerSetup,
  type Result,
  type RoundRecord,
} from '@/engine';

import {
  chooseBotAction,
  DEFAULT_BOT_CONFIG,
  type BotConfig,
  type BotError,
  type BotReason,
} from './strategy';

/** A match plus the bot RNG state: everything needed to continue deterministically. */
export interface AutoSession {
  readonly match: MatchState;
  readonly botRngState: number;
}

export interface AdvanceOptions {
  /** If true, the human seat is also played by the bot (tests / all-bot simulation). */
  readonly humanIsBot?: boolean;
  /** Used to resolve AWAITING_HUMAN_DECISION; if absent, that state stops advancing. */
  readonly humanEliminationChoice?: HumanEliminationChoice;
  readonly botConfig?: BotConfig;
}

export type SessionStep =
  | {
      readonly kind: 'ACTION';
      readonly roundNumber: number;
      readonly playerId: PlayerId;
      readonly action: GameAction;
      readonly reason: BotReason;
      /** Round-log events produced by this action (for UI messages). */
      readonly events: readonly GameEvent[];
      /** Set when this action ended the round. */
      readonly completedRound: RoundRecord | null;
    }
  | { readonly kind: 'ROUND_STARTED'; readonly roundNumber: number; readonly starterId: PlayerId }
  | { readonly kind: 'HUMAN_DECISION_RESOLVED'; readonly choice: HumanEliminationChoice };

export type AdvanceError =
  | { readonly code: 'MATCH_COMPLETE' }
  | { readonly code: 'HUMAN_TURN'; readonly playerId: PlayerId }
  | { readonly code: 'HUMAN_DECISION_REQUIRED' }
  | { readonly code: 'BOT_ERROR'; readonly error: BotError }
  | { readonly code: 'MATCH_ERROR'; readonly error: MatchError };

/** Start a session for an existing match. The bot stream is seeded separately from the deck. */
export function createAutoSession(match: MatchState, botSeed: number): AutoSession {
  return { match, botRngState: seedToRngState(botSeed) };
}

/** Whose decision the current match state is waiting for, if a player's. */
export function currentActor(match: MatchState): PlayerId | null {
  return match.status === 'ROUND_IN_PROGRESS' ? match.round.currentPlayerId : null;
}

export function isHumanTurn(match: MatchState): boolean {
  const actor = currentActor(match);
  return actor !== null && match.players.some((p) => p.id === actor && p.isHuman);
}

/** Perform exactly one unit of automated progress. Pure. */
export function advanceSession(
  session: AutoSession,
  options: AdvanceOptions = {},
): Result<{ session: AutoSession; step: SessionStep }, AdvanceError> {
  const { match } = session;
  switch (match.status) {
    case 'MATCH_COMPLETE':
      return err({ code: 'MATCH_COMPLETE' });

    case 'AWAITING_HUMAN_DECISION': {
      const choice = options.humanEliminationChoice;
      if (!choice) return err({ code: 'HUMAN_DECISION_REQUIRED' });
      const r = resolveHumanElimination(match, choice);
      if (!r.ok) return err({ code: 'MATCH_ERROR', error: r.error });
      return ok({
        session: { ...session, match: r.value },
        step: { kind: 'HUMAN_DECISION_RESOLVED', choice },
      });
    }

    case 'ROUND_COMPLETE': {
      const r = startNextRound(match);
      if (!r.ok) return err({ code: 'MATCH_ERROR', error: r.error });
      return ok({
        session: { ...session, match: r.value },
        step: {
          kind: 'ROUND_STARTED',
          roundNumber: r.value.roundNumber,
          starterId: r.value.roundStarterId,
        },
      });
    }

    case 'ROUND_IN_PROGRESS': {
      const actor = match.round.currentPlayerId as PlayerId;
      if (isHumanTurn(match) && !options.humanIsBot)
        return err({ code: 'HUMAN_TURN', playerId: actor });

      const rng = createStatefulRng(session.botRngState);
      const decision = chooseBotAction(
        match.round,
        actor,
        rng.next,
        options.botConfig ?? DEFAULT_BOT_CONFIG,
      );
      if (!decision.ok) return err({ code: 'BOT_ERROR', error: decision.error });

      const applied = applyMatchAction(match, decision.value.action);
      if (!applied.ok) return err({ code: 'MATCH_ERROR', error: applied.error });
      const next = applied.value;

      const logBefore = match.round.log.length;
      const completedRound =
        next.rounds.length > match.rounds.length
          ? (next.rounds[next.rounds.length - 1] as RoundRecord)
          : null;
      return ok({
        session: { match: next, botRngState: rng.state() },
        step: {
          kind: 'ACTION',
          roundNumber: match.roundNumber,
          playerId: actor,
          action: decision.value.action,
          reason: decision.value.reason,
          events: next.round.log.slice(logBefore),
          completedRound,
        },
      });
    }
  }
}

// ================================================================ full runs

export interface RunLimits {
  /** Total bot actions across the match. */
  readonly maxActions: number;
  /** Rounds started (including round 1). */
  readonly maxRounds: number;
  /** Bot actions within a single round. */
  readonly maxActionsPerRound: number;
}

export const DEFAULT_RUN_LIMITS: RunLimits = {
  maxActions: 200_000,
  maxRounds: 500,
  maxActionsPerRound: 20_000,
};

export interface RunStats {
  readonly actions: number;
  readonly rounds: number;
  readonly eliminations: number;
  /** In elimination order (round, then seat). */
  readonly eliminationOrder: readonly { playerId: PlayerId; round: number }[];
}

export type RunOutcome =
  | {
      readonly kind: 'COMPLETE';
      readonly session: AutoSession;
      readonly result: MatchResult;
      readonly stats: RunStats;
    }
  | {
      readonly kind: 'INCOMPLETE';
      readonly reason: 'MAX_ACTIONS' | 'MAX_ROUNDS' | 'MAX_ACTIONS_PER_ROUND';
      readonly seed: number | null;
      readonly session: AutoSession;
      readonly stats: RunStats;
      readonly diagnostic: {
        readonly status: MatchState['status'];
        readonly roundNumber: number;
        readonly currentPlayerId: PlayerId | null;
        readonly drawable: number;
        readonly consecutiveNoProgressCount: number;
        readonly actionsThisRound: number;
      };
    }
  | {
      readonly kind: 'ERROR';
      readonly seed: number | null;
      readonly session: AutoSession;
      readonly stats: RunStats;
      readonly error: AdvanceError;
    };

export interface RunOptions extends AdvanceOptions {
  readonly limits?: Partial<RunLimits>;
  /** Seed recorded in INCOMPLETE / ERROR outcomes for reproduction. */
  readonly seed?: number;
  /** Called after every successful step (validation hooks in tests). */
  readonly onStep?: (step: SessionStep, session: AutoSession) => void;
}

function statsOf(match: MatchState, actions: number): RunStats {
  const order = match.rounds.flatMap((r) =>
    r.eliminatedIds.map((playerId) => ({ playerId, round: r.roundNumber })),
  );
  return {
    actions,
    rounds: match.roundNumber,
    eliminations: order.length,
    eliminationOrder: order,
  };
}

/** Advance a session until the match completes, a limit is hit, or progress stops. */
export function runSession(start: AutoSession, options: RunOptions = {}): RunOutcome {
  const limits = { ...DEFAULT_RUN_LIMITS, ...options.limits };
  const seed = options.seed ?? null;
  let session = start;
  let actions = 0;
  let actionsThisRound = 0;

  const incomplete = (
    reason: 'MAX_ACTIONS' | 'MAX_ROUNDS' | 'MAX_ACTIONS_PER_ROUND',
  ): RunOutcome => {
    const m = session.match;
    return {
      kind: 'INCOMPLETE',
      reason,
      seed,
      session,
      stats: statsOf(m, actions),
      diagnostic: {
        status: m.status,
        roundNumber: m.roundNumber,
        currentPlayerId: currentActor(m),
        drawable: drawableCountOf(m.round),
        consecutiveNoProgressCount: m.round.consecutiveNoProgressCount,
        actionsThisRound,
      },
    };
  };

  for (;;) {
    const m = session.match;
    if (m.status === 'MATCH_COMPLETE') {
      return { kind: 'COMPLETE', session, result: m.result, stats: statsOf(m, actions) };
    }
    if (m.status === 'ROUND_IN_PROGRESS') {
      if (actions >= limits.maxActions) return incomplete('MAX_ACTIONS');
      if (actionsThisRound >= limits.maxActionsPerRound) return incomplete('MAX_ACTIONS_PER_ROUND');
    } else if (m.status === 'ROUND_COMPLETE' && m.roundNumber >= limits.maxRounds) {
      return incomplete('MAX_ROUNDS');
    }

    const r = advanceSession(session, options);
    if (!r.ok) return { kind: 'ERROR', seed, session, stats: statsOf(m, actions), error: r.error };
    session = r.value.session;
    if (r.value.step.kind === 'ACTION') {
      actions++;
      actionsThisRound++;
    } else if (r.value.step.kind === 'ROUND_STARTED') {
      actionsThisRound = 0;
    }
    options.onStep?.(r.value.step, session);
  }
}

export interface MatchRunConfig extends RunOptions {
  readonly players: readonly PlayerSetup[];
  readonly seed: number;
  /** Defaults to a value derived from `seed`. */
  readonly botSeed?: number;
}

/** Derive the default bot stream seed from the deck seed (kept distinct from it). */
export const botSeedFor = (seed: number): number => (seed ^ 0x9e3779b9) >>> 0;

/**
 * Run a complete headless match. The human seat is bot-controlled by default
 * (humanIsBot defaults to true here), and a D-21 decision, if reached, is
 * resolved with SKIP_TO_RESULT unless configured otherwise.
 */
export function runMatch(
  config: MatchRunConfig,
): RunOutcome | { kind: 'SETUP_ERROR'; error: MatchError } {
  const created = createMatch(config.players, config.seed);
  if (!created.ok) return { kind: 'SETUP_ERROR', error: created.error };
  const session = createAutoSession(created.value, config.botSeed ?? botSeedFor(config.seed));
  return runSession(session, {
    ...config,
    humanIsBot: config.humanIsBot ?? true,
    humanEliminationChoice: config.humanEliminationChoice ?? 'SKIP_TO_RESULT',
  });
}
