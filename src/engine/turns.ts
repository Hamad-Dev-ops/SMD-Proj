/**
 * Turn order (R-15, D-18): clockwise = ascending seat index, wrapping
 * around, skipping eliminated players.
 */
import type { Player, PlayerId } from './state';

export function activePlayers(players: readonly Player[]): Player[] {
  return players.filter((p) => !p.eliminated);
}

export function findPlayer(players: readonly Player[], id: PlayerId): Player | undefined {
  return players.find((p) => p.id === id);
}

/**
 * The next active player clockwise from `fromId` (exclusive). With exactly
 * two active players this is simply "the other one", which is what makes an
 * uncountered 8 in a 2-player game return the turn to its player (D-19).
 *
 * Throws only on a programming error (unknown id / fewer than 2 active
 * players); applyAction validates the state before calling it.
 */
export function nextActivePlayerId(players: readonly Player[], fromId: PlayerId): PlayerId {
  const from = players.findIndex((p) => p.id === fromId);
  if (from < 0) throw new Error(`nextActivePlayerId: unknown player ${fromId}`);
  for (let step = 1; step < players.length; step++) {
    const candidate = players[(from + step) % players.length] as Player;
    if (!candidate.eliminated) return candidate.id;
  }
  throw new Error('nextActivePlayerId: no other active player');
}
