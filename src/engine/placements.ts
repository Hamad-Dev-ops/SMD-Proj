/**
 * Final placements (D-25).
 *
 *  1. The match winner — or every joint winner (D-12) — is 1st.
 *  2. Among eliminated players, a LATER elimination round ranks higher.
 *  3. Within the same elimination round, the LOWER cumulative score ranks higher.
 *  4. Players tied on every applicable criterion share a placement using
 *     competition ranking ("1224": 1st, 2nd, 2nd, 4th). Seat order is never a
 *     tie-break; it is used only to order the output list among equals.
 */
import type { MatchPlayer } from './standings';
import type { PlayerId } from './state';
import { err, ok, type Result } from './types';

export interface Placement {
  readonly playerId: PlayerId;
  /** 1-based, competition ranking (ties share; the next placement skips). */
  readonly placement: number;
}

export type PlacementError = { readonly code: 'PLACEMENTS_UNAVAILABLE'; readonly detail: string };

/** Negative if `a` ranks strictly higher than `b`, 0 if tied on every criterion. */
function compare(a: MatchPlayer, b: MatchPlayer, winners: ReadonlySet<PlayerId>): number {
  const aw = winners.has(a.id);
  const bw = winners.has(b.id);
  if (aw !== bw) return aw ? -1 : 1;
  if (aw && bw) return 0; // joint winners share 1st
  const ar = a.eliminatedInRound as number;
  const br = b.eliminatedInRound as number;
  if (ar !== br) return br - ar; // later elimination ranks higher
  return a.cumulativeScore - b.cumulativeScore; // lower total ranks higher
}

export function computePlacements(
  players: readonly MatchPlayer[],
  winnerIds: readonly PlayerId[],
): Result<Placement[], PlacementError> {
  const winners = new Set(winnerIds);
  if (winners.size === 0) return err({ code: 'PLACEMENTS_UNAVAILABLE', detail: 'No winner' });
  for (const id of winners) {
    const w = players.find((p) => p.id === id);
    if (!w) return err({ code: 'PLACEMENTS_UNAVAILABLE', detail: `Unknown winner ${id}` });
    if (w.eliminated)
      return err({ code: 'PLACEMENTS_UNAVAILABLE', detail: `Winner ${id} is eliminated` });
  }
  for (const p of players) {
    if (!winners.has(p.id) && (!p.eliminated || p.eliminatedInRound === null)) {
      return err({
        code: 'PLACEMENTS_UNAVAILABLE',
        detail: `Player ${p.id} is neither a winner nor eliminated; the match is not over`,
      });
    }
  }

  const placements = players.map((p) => ({
    playerId: p.id,
    seat: p.seat,
    placement: 1 + players.filter((q) => compare(q, p, winners) < 0).length,
  }));
  placements.sort((a, b) => a.placement - b.placement || a.seat - b.seat);
  return ok(placements.map(({ playerId, placement }) => ({ playerId, placement })));
}
