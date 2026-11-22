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

/** Wrap a round-1 state (players P0…, P0 human) in a valid match with all totals at 0. */
export function gameFromRound(round: RoundInProgressState, botSeed = 1): ActiveGame {
  const named = {
    ...round,
    players: round.players.map((p, i) => ({ ...p, name: NAMES[i]! })),
  };
  const players: MatchPlayer[] = named.players.map((p) => ({
    id: p.id,
    name: p.name,
    isHuman: p.isHuman,
    seat: p.seat,
    cumulativeScore: 0,
    eliminated: p.eliminated,
    eliminatedInRound: p.eliminated ? 0 : null,
  }));
  const match: MatchInProgress = {
    status: 'ROUND_IN_PROGRESS',
    players,
    roundNumber: 1,
    round: named,
    roundStarterId: named.currentPlayerId,
    rounds: [],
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

export const gameFrom = (spec: StateSpec) => gameFromRound(makeState(spec));
export const storeWith = (game: ActiveGame): GameStoreState => ({ game, error: null });
