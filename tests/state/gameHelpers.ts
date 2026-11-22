/** Build app-level games from hand-crafted engine rounds (deterministic UI/integration tests). */
import { createAutoSession } from '@/bots';
import {
  validateMatchState,
  type MatchInProgress,
  type MatchPlayer,
  type RoundInProgressState,
} from '@/engine';
import type { ActiveGame, GameStoreState } from '@/state/gameStore';

import { makeState, type StateSpec } from '../engine/helpers';

const NAMES = ['You', 'Ava', 'Rafi', 'Noor', 'Theo', 'Mina'];

/**
 * Wrap a hand-built round (players P0…, P0 human) in a valid match.
 * Without `totals` it is round 1 with every total at 0. With `totals`, it is
 * round 2 and a synthetic round-1 record gives each player that total.
 */
export function gameFromRound(
  round: RoundInProgressState,
  botSeed = 1,
  totals?: number[],
): ActiveGame {
  const roundNumber = totals ? 2 : 1;
  const named = {
    ...round,
    roundNumber,
    players: round.players.map((p, i) => ({ ...p, name: NAMES[i]! })),
  };
  const players: MatchPlayer[] = named.players.map((p, i) => ({
    id: p.id,
    name: p.name,
    isHuman: p.isHuman,
    seat: p.seat,
    cumulativeScore: totals?.[i] ?? 0,
    eliminated: false,
    eliminatedInRound: null,
  }));
  const match: MatchInProgress = {
    status: 'ROUND_IN_PROGRESS',
    players,
    roundNumber,
    round: named,
    roundStarterId: named.currentPlayerId,
    rounds: totals
      ? [
          {
            roundNumber: 1,
            starterId: 'P0',
            reason: 'EMPTIED_HAND',
            winnerId: 'P0',
            scores: players.map((p) => ({
              playerId: p.id,
              points: p.cumulativeScore,
              cardIds: [],
              totalBefore: 0,
              totalAfter: p.cumulativeScore,
            })),
            eliminatedIds: [],
            protectedWinnerId: null,
          },
        ]
      : [],
    humanEliminationChoice: null,
  };
  const report = validateMatchState(match);
  if (!report.ok) throw new Error(report.problems.join('\n'));
  return {
    id: 'm_test',
    seed: 1,
    startedAt: '2026-11-22T10:00:00.000Z',
    config: { humanName: 'You', opponentNames: NAMES.slice(1, players.length) },
    session: createAutoSession(match, botSeed),
    feed: [],
    nextFeedId: 0,
  };
}

export const gameFrom = (spec: StateSpec, totals?: number[]) =>
  gameFromRound(makeState(spec), 1, totals);
export const storeWith = (game: ActiveGame): GameStoreState => ({ game, error: null });
