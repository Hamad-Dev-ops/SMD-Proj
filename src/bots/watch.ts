/**
 * D-21 execution (Phase 5C): Watch and Skip to Result.
 *
 * Both modes start from the same AWAITING_HUMAN_DECISION session, resolve the
 * decision through the Phase 4 boundary, and then advance with the SAME
 * function (`advanceSession`) using the SAME bot policy and the SAME bot RNG
 * stream stored in the session:
 *   - Watch: the caller requests one step at a time (`watchStep`) and can
 *     display each SessionStep (bot action + its events, round starts).
 *   - Skip:  `skipToResult` loops `advanceSession` to the end (`runSession`).
 * The only difference is how steps are exposed, and the recorded choice.
 */
import {
  resolveHumanElimination,
  err,
  ok,
  type HumanEliminationChoice,
  type MatchError,
  type Result,
} from '@/engine';

import {
  advanceSession,
  runSession,
  type AdvanceError,
  type AutoSession,
  type RunOptions,
  type RunOutcome,
  type SessionStep,
} from './runner';
import type { BotConfig } from './strategy';

export type WatchSkipError =
  | { readonly code: 'NO_HUMAN_DECISION_PENDING' }
  | { readonly code: 'MATCH_ERROR'; readonly error: MatchError };

function resolve(
  session: AutoSession,
  choice: HumanEliminationChoice,
): Result<AutoSession, WatchSkipError> {
  if (session.match.status !== 'AWAITING_HUMAN_DECISION') {
    return err({ code: 'NO_HUMAN_DECISION_PENDING' });
  }
  const r = resolveHumanElimination(session.match, choice);
  if (!r.ok) return err({ code: 'MATCH_ERROR', error: r.error });
  return ok({ ...session, match: r.value });
}

/** Resolve the pending decision as WATCH. Then call `watchStep` repeatedly. */
export function beginWatch(session: AutoSession): Result<AutoSession, WatchSkipError> {
  return resolve(session, 'WATCH');
}

/** One visible step of the remaining all-bot match (exactly one advanceSession call). */
export function watchStep(
  session: AutoSession,
  botConfig?: BotConfig,
): Result<{ session: AutoSession; step: SessionStep }, AdvanceError> {
  return advanceSession(session, { botConfig });
}

/** Resolve the pending decision as SKIP_TO_RESULT and play the rest of the match at once. */
export function skipToResult(
  session: AutoSession,
  options: Pick<RunOptions, 'limits' | 'seed' | 'onStep' | 'botConfig'> = {},
): RunOutcome | { kind: 'RESOLVE_ERROR'; error: WatchSkipError } {
  const resolved = resolve(session, 'SKIP_TO_RESULT');
  if (!resolved.ok) return { kind: 'RESOLVE_ERROR', error: resolved.error };
  return runSession(resolved.value, options);
}
