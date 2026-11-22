/**
 * Cumulative scoring and elimination (Phase 4B).
 *
 * Rules applied:
 *   R-18  scores carry over from round to round.
 *   R-19  after each round, anyone whose total is 502 or more is eliminated —
 *   D-13  … except the round winner, who is protected in the round they win
 *         (protection takes precedence over the threshold).
 *   R-21  the match ends when one active player remains; they win.
 *   R-20  if eliminations would leave nobody, the lowest total wins —
 *   D-12  … and players tied on that lowest total are joint winners.
 *         Under D-13 this is reachable only after a BLOCKED round (no
 *         winner), which is itself unreachable in valid play: defensive.
 */
import type { RoundScore } from './scoring';
import type { PlayerId } from './state';
import { err, ok, type Result } from './types';

export const ELIMINATION_THRESHOLD = 502;

/** A player's match-level record (cards live in the round state). */
export interface MatchPlayer {
  readonly id: PlayerId;
  readonly name: string;
  readonly isHuman: boolean;
  readonly seat: number;
  /** Cumulative match score across all completed rounds. */
  readonly cumulativeScore: number;
  readonly eliminated: boolean;
  /** Round in which the player was eliminated (D-25); null while active. */
  readonly eliminatedInRound: number | null;
}

export type MatchEndResolution = 'LAST_PLAYER_STANDING' | 'LOWEST_TOTAL_FALLBACK';

export type StandingsOutcome =
  | { readonly kind: 'CONTINUE' }
  | {
      readonly kind: 'MATCH_OVER';
      /** One winner, or several joint winners under the D-12 fallback. */
      readonly winnerIds: readonly PlayerId[];
      readonly resolution: MatchEndResolution;
    };

export interface StandingsUpdate {
  readonly players: readonly MatchPlayer[];
  /** Players eliminated by this round, in seat order. */
  readonly eliminatedIds: readonly PlayerId[];
  /** The round winner if they reached ≥ 502 and were protected (D-13); else null. */
  readonly protectedWinnerId: PlayerId | null;
  readonly outcome: StandingsOutcome;
}

export type StandingsError = { readonly code: 'ROUND_SCORE_MISMATCH'; readonly detail: string };

const isActive = (p: MatchPlayer) => !p.eliminated;

/** Check that a round score fits these standings exactly. */
function checkScoreMatches(players: readonly MatchPlayer[], score: RoundScore): string | null {
  const active = players.filter(isActive);
  if (active.length < 2) return 'A round needs at least 2 active players';
  const ids = score.scores.map((s) => s.playerId);
  if (new Set(ids).size !== ids.length) return 'Duplicate player in round score';
  const activeIds = new Set(active.map((p) => p.id));
  if (ids.length !== activeIds.size || ids.some((id) => !activeIds.has(id))) {
    return 'Round score must contain exactly the active players';
  }
  for (const s of score.scores) {
    if (!Number.isInteger(s.points) || s.points < 0) return `Invalid points for ${s.playerId}`;
  }
  if (score.reason === 'BLOCKED') {
    if (score.winnerId !== null) return 'A BLOCKED round has no winner';
  } else if (score.winnerId === null || !activeIds.has(score.winnerId)) {
    return 'The round winner must be an active player';
  }
  return null;
}

/**
 * Add one round's points to the cumulative scores, then apply elimination
 * (R-19 with D-13 protection) and decide whether the match is over
 * (R-21, or the R-20/D-12 fallback). Pure.
 */
export function applyRoundToStandings(
  players: readonly MatchPlayer[],
  score: RoundScore,
): Result<StandingsUpdate, StandingsError> {
  const problem = checkScoreMatches(players, score);
  if (problem) return err({ code: 'ROUND_SCORE_MISMATCH', detail: problem });

  const pointsById = new Map(score.scores.map((s) => [s.playerId, s.points]));
  const totalled = players.map((p) =>
    isActive(p) ? { ...p, cumulativeScore: p.cumulativeScore + (pointsById.get(p.id) ?? 0) } : p,
  );

  const winnerId = score.winnerId;
  const overThreshold = totalled.filter(
    (p) => isActive(p) && p.cumulativeScore >= ELIMINATION_THRESHOLD,
  );
  const protectedWinnerId = overThreshold.some((p) => p.id === winnerId) ? winnerId : null;
  const candidates = overThreshold.filter((p) => p.id !== winnerId); // D-13
  const candidateIds = new Set(candidates.map((p) => p.id));
  const survivors = totalled.filter((p) => isActive(p) && !candidateIds.has(p.id));

  // R-20 / D-12 fallback: eliminating everyone over 502 would leave nobody.
  if (survivors.length === 0) {
    const lowest = Math.min(...candidates.map((p) => p.cumulativeScore));
    const winnerIds = candidates.filter((p) => p.cumulativeScore === lowest).map((p) => p.id);
    const winners = new Set(winnerIds);
    const eliminate = new Set(candidates.filter((p) => !winners.has(p.id)).map((p) => p.id));
    return ok({
      players: markEliminated(totalled, eliminate, score.roundNumber),
      eliminatedIds: totalled.filter((p) => eliminate.has(p.id)).map((p) => p.id),
      protectedWinnerId,
      outcome: { kind: 'MATCH_OVER', winnerIds, resolution: 'LOWEST_TOTAL_FALLBACK' },
    });
  }

  const updated = markEliminated(totalled, candidateIds, score.roundNumber);
  const outcome: StandingsOutcome =
    survivors.length === 1
      ? {
          kind: 'MATCH_OVER',
          winnerIds: [(survivors[0] as MatchPlayer).id],
          resolution: 'LAST_PLAYER_STANDING',
        }
      : { kind: 'CONTINUE' };

  return ok({
    players: updated,
    eliminatedIds: totalled.filter((p) => candidateIds.has(p.id)).map((p) => p.id),
    protectedWinnerId,
    outcome,
  });
}

function markEliminated(
  players: readonly MatchPlayer[],
  ids: ReadonlySet<PlayerId>,
  roundNumber: number,
): MatchPlayer[] {
  return players.map((p) =>
    ids.has(p.id) ? { ...p, eliminated: true, eliminatedInRound: roundNumber } : p,
  );
}
