import {
  applyMatchAction,
  createInitialRound,
  createMatch,
  getLegalActions,
  resolveHumanElimination,
  selectNextStarter,
  startNextRound,
  validateMatchState,
  type GameAction,
  type HumanEliminationChoice,
  type MatchInProgress,
  type MatchPlayer,
  type MatchState,
  type RoundInProgressState,
  type RoundScore,
} from '@/engine';

import { makeState, play } from './helpers';

// ---------------------------------------------------------------- helpers

const mp = (seat: number, eliminatedInRound: number | null = null): MatchPlayer => ({
  id: `P${seat}`,
  name: `P${seat}`,
  isHuman: seat === 0,
  seat,
  cumulativeScore: 0,
  eliminated: eliminatedInRound !== null,
  eliminatedInRound,
});

const prev = (points: (number | undefined)[], winnerSeat: number | null) =>
  ({
    winnerId: winnerSeat === null ? null : `P${winnerSeat}`,
    scores: points.flatMap((p, i) =>
      p === undefined ? [] : [{ playerId: `P${i}`, points: p, cardIds: [] }],
    ),
  }) as Pick<RoundScore, 'scores' | 'winnerId'>;

function starter(
  players: MatchPlayer[],
  points: (number | undefined)[],
  winner: number | null,
  prevStarter: number,
) {
  const r = selectNextStarter(players, prev(points, winner), `P${prevStarter}`);
  if (!r.ok) throw new Error(JSON.stringify(r.error));
  return r.value;
}

/**
 * Wrap a hand-built round (round 2) in a valid match whose round-1 record
 * gives each player `totals[i]` points. `elimRound1` seats were eliminated in round 1.
 */
function matchFrom(
  round: RoundInProgressState,
  totals: number[],
  elimRound1: number[] = [],
): MatchInProgress {
  const players: MatchPlayer[] = round.players.map((p, i) => ({
    id: p.id,
    name: p.name,
    isHuman: p.isHuman,
    seat: p.seat,
    cumulativeScore: totals[i] ?? 0,
    eliminated: elimRound1.includes(i),
    eliminatedInRound: elimRound1.includes(i) ? 1 : null,
  }));
  const match: MatchInProgress = {
    status: 'ROUND_IN_PROGRESS',
    players,
    roundNumber: 2,
    round: { ...round, roundNumber: 2 },
    roundStarterId: round.currentPlayerId,
    rounds: [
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
        eliminatedIds: players.filter((p) => p.eliminated).map((p) => p.id),
        protectedWinnerId: null,
      },
    ],
    humanEliminationChoice: null,
  };
  const report = validateMatchState(match);
  if (!report.ok) throw new Error(report.problems.join('\n'));
  return match;
}

function step(m: MatchState, action: GameAction): MatchState {
  const r = applyMatchAction(m, action);
  if (!r.ok) throw new Error(JSON.stringify(r.error));
  expect(validateMatchState(r.value).ok).toBe(true);
  return r.value;
}

const setup3 = [
  { id: 'P0', name: 'You', isHuman: true },
  { id: 'P1', name: 'Bot 1', isHuman: false },
  { id: 'P2', name: 'Bot 2', isHuman: false },
];

// ---------------------------------------------------------------- D-14

describe('next-round starter (D-14)', () => {
  const four = [mp(0), mp(1), mp(2), mp(3)];

  it('a unique lowest round score starts', () => {
    expect(starter(four, [30, 10, 0, 45], 2, 0)).toBe('P2');
    expect(starter(four, [30, 5, 10, 45], 2, 0)).toBe('P1'); // 7♥ winner P2 did not score fewest
  });

  it('tie including the previous round winner → the winner starts', () => {
    expect(starter(four, [20, 5, 5, 5], 3, 0)).toBe('P3');
  });

  it('tie without the winner → first tied player clockwise AFTER the previous starter (exclusive)', () => {
    // Previous starter P1; tied P1 and P3; winner P0 not tied → P2? not tied → P3.
    expect(starter(four, [15, 5, 10, 5], 0, 1)).toBe('P3');
    // Previous starter P1; tied P0 and P1 → P2, P3, P0 → P0 (the starter itself comes last).
    expect(starter(four, [5, 5, 10, 20], 2, 1)).toBe('P0');
    // Only the previous starter is tied with... itself → it is still selected (checked last).
    expect(starter(four, [20, 5, 10, 30], 3, 1)).toBe('P1');
  });

  it('an eliminated previous starter keeps its seat as the reference; eliminated seats are skipped', () => {
    const players = [mp(0), mp(1, 2), mp(2, 1), mp(3)];
    // P1 (previous starter) eliminated in round 2; P2 eliminated earlier; tied P0 and P3.
    expect(starter(players, [5, 40, undefined, 5], null, 1)).toBe('P3');
  });

  it('never selects an eliminated player, even if they scored fewest', () => {
    const players = [mp(0), mp(1), mp(2, 3)];
    // P2 scored fewest (5) but was eliminated this round on total.
    expect(starter(players, [10, 20, 5], null, 0)).toBe('P0');
  });

  it('errors when an active player has no previous-round score', () => {
    expect(selectNextStarter(four, prev([5, 5, 5], 0), 'P0')).toMatchObject({
      ok: false,
      error: { code: 'NO_ELIGIBLE_STARTER' },
    });
  });
});

// ---------------------------------------------------------------- progression

describe('match progression', () => {
  it('regression: round 1 of a match is exactly the Phase 3 createInitialRound state', () => {
    const m = createMatch(setup3, 42);
    const r = createInitialRound(setup3, 42);
    expect(m.ok && r.ok).toBe(true);
    if (m.ok && r.ok) {
      expect(m.value.round).toEqual(r.value);
      expect(m.value.players.map((p) => p.cumulativeScore)).toEqual([0, 0, 0]);
      expect(m.value.roundStarterId).toBe('P0'); // D-15
    }
  });

  it('a finished round is scored, cumulative totals update and eliminations apply', () => {
    // P0 goes out; P1 (490 + 20) is eliminated; P2 (100 + 5) stays.
    const round = makeState({ hands: [['5S'], ['KC', 'QC'], ['3H']], discard: ['9S'] });
    const m = step(matchFrom(round, [0, 490, 100]), play(0, '5S'));
    expect(m.status).toBe('ROUND_COMPLETE');
    expect(m.players.map((p) => [p.cumulativeScore, p.eliminated])).toEqual([
      [0, false],
      [510, true],
      [105, false],
    ]);
    const rec = m.rounds[1]!;
    expect(rec).toMatchObject({
      roundNumber: 2,
      reason: 'EMPTIED_HAND',
      winnerId: 'P0',
      eliminatedIds: ['P1'],
    });
    expect(rec.scores.map((s) => [s.playerId, s.points, s.totalBefore, s.totalAfter])).toEqual([
      ['P0', 0, 0, 0],
      ['P1', 20, 490, 510],
      ['P2', 5, 100, 105],
    ]);
  });

  it('startNextRound deals only to active players and uses the D-14 starter', () => {
    const round = makeState({ hands: [['5S'], ['KC', 'QC'], ['3H']], discard: ['9S'] });
    const done = step(matchFrom(round, [0, 490, 100]), play(0, '5S'));
    const r = startNextRound(done);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const next = r.value;
    expect(next.status).toBe('ROUND_IN_PROGRESS');
    expect(next.roundNumber).toBe(3);
    expect(next.roundStarterId).toBe('P0'); // scored 0
    expect(next.round.currentPlayerId).toBe('P0');
    expect(next.round.players.map((p) => p.hand.length)).toEqual([7, 0, 7]);
    expect(next.round.players[1]!.eliminated).toBe(true);
    expect(next.players.map((p) => p.cumulativeScore)).toEqual([0, 510, 105]); // not reset
    expect(next.round.drawPile).toHaveLength(52 - 14 - 1);
  });

  it('the protected round winner over 502 stays active while others remain (D-13)', () => {
    const round = makeState({ hands: [['7H', 'KS'], ['3C', '4C'], ['5D']], discard: ['9S'] });
    const m = step(matchFrom(round, [495, 10, 20]), play(0, '7H'));
    expect(m.status).toBe('ROUND_COMPLETE');
    expect(m.players[0]).toMatchObject({ cumulativeScore: 505, eliminated: false });
    expect(m.rounds[1]!.protectedWinnerId).toBe('P0');
  });

  it('the protected winner wins the match when everyone else is eliminated', () => {
    const round = makeState({
      hands: [
        ['7H', 'KS'],
        ['3C', '4C'],
        ['5D', '6D'],
      ],
      discard: ['9S'],
    });
    const m = step(matchFrom(round, [495, 495, 495]), play(0, '7H'));
    expect(m.status).toBe('MATCH_COMPLETE');
    if (m.status !== 'MATCH_COMPLETE') return;
    expect(m.result.winnerIds).toEqual(['P0']);
    expect(m.result.resolution).toBe('LAST_PLAYER_STANDING');
    expect(m.result.placements).toEqual([
      { playerId: 'P0', placement: 1 },
      { playerId: 'P1', placement: 2 },
      { playerId: 'P2', placement: 2 },
    ]);
  });

  it('no new round, and no more actions, after the match is complete', () => {
    const round = makeState({ hands: [['5S'], ['KC', 'QC']], discard: ['9S'] });
    const m = step(matchFrom(round, [0, 490]), play(0, '5S'));
    expect(m.status).toBe('MATCH_COMPLETE');
    expect(startNextRound(m)).toEqual({ ok: false, error: { code: 'MATCH_ALREADY_COMPLETE' } });
    expect(applyMatchAction(m, play(1, 'KC'))).toMatchObject({
      ok: false,
      error: { code: 'ROUND_NOT_IN_PROGRESS', status: 'MATCH_COMPLETE' },
    });
  });

  it('startNextRound is rejected while a round is still in progress', () => {
    const m = createMatch(setup3, 1);
    if (!m.ok) throw new Error();
    expect(startNextRound(m.value)).toEqual({
      ok: false,
      error: { code: 'ROUND_STILL_IN_PROGRESS' },
    });
  });

  it('an illegal round action returns ENGINE_ERROR and leaves the match unchanged', () => {
    const m = createMatch(setup3, 1);
    if (!m.ok) throw new Error();
    const snapshot = JSON.stringify(m.value);
    const r = applyMatchAction(m.value, { type: 'DRAW_CARD', playerId: 'P1' });
    expect(r).toMatchObject({
      ok: false,
      error: { code: 'ENGINE_ERROR', error: { code: 'NOT_YOUR_TURN' } },
    });
    expect(JSON.stringify(m.value)).toBe(snapshot);
  });

  it('rejects an inconsistent match state', () => {
    const m = createMatch(setup3, 1);
    if (!m.ok) throw new Error();
    const broken = {
      ...m.value,
      players: m.value.players.map((p) => ({ ...p, cumulativeScore: 7 })),
    };
    expect(applyMatchAction(broken, { type: 'DRAW_CARD', playerId: 'P0' })).toMatchObject({
      ok: false,
      error: { code: 'INVALID_MATCH_STATE' },
    });
  });
});

// ---------------------------------------------------------------- D-21

describe('human eliminated while bots remain (D-21)', () => {
  // P1 (bot) goes out; the human P0 (495 + 30) is eliminated; P2 stays.
  const humanOut = () =>
    step(
      matchFrom(
        makeState({ hands: [['KH', 'QH', 'JD'], ['5S'], ['3C']], discard: ['9S'], current: 1 }),
        [495, 0, 50],
      ),
      play(1, '5S'),
    );

  it('enters AWAITING_HUMAN_DECISION with a typed pending decision; active players preserved', () => {
    const m = humanOut();
    expect(m.status).toBe('AWAITING_HUMAN_DECISION');
    if (m.status !== 'AWAITING_HUMAN_DECISION') return;
    expect(m.pendingDecision).toEqual({
      humanId: 'P0',
      eliminatedInRound: 2,
      activePlayerIds: ['P1', 'P2'],
      options: ['WATCH', 'SKIP_TO_RESULT'],
    });
    expect(m.players.filter((p) => !p.eliminated).map((p) => p.id)).toEqual(['P1', 'P2']);
    expect(startNextRound(m)).toEqual({ ok: false, error: { code: 'HUMAN_DECISION_PENDING' } });
  });

  it.each<HumanEliminationChoice>(['WATCH', 'SKIP_TO_RESULT'])(
    'resolving with %s records the choice and allows the next round (without the human)',
    (choice) => {
      const r = resolveHumanElimination(humanOut(), choice);
      expect(r.ok).toBe(true);
      if (!r.ok) return;
      expect(r.value.status).toBe('ROUND_COMPLETE');
      expect(r.value.humanEliminationChoice).toBe(choice);
      expect('pendingDecision' in r.value).toBe(false);
      const next = startNextRound(r.value);
      expect(next.ok).toBe(true);
      if (next.ok) {
        expect(next.value.round.players[0]).toMatchObject({ eliminated: true, hand: [] });
        expect(next.value.round.currentPlayerId).not.toBe('P0');
      }
    },
  );

  it('WATCH and SKIP_TO_RESULT produce identical match states apart from the recorded choice, and identical play afterwards', () => {
    const run = (choice: HumanEliminationChoice) => {
      const r = resolveHumanElimination(humanOut(), choice);
      if (!r.ok) throw new Error();
      let m: MatchState = r.value;
      for (let i = 0; i < 400 && m.status !== 'MATCH_COMPLETE'; i++) {
        if (m.status === 'ROUND_COMPLETE') {
          const n = startNextRound(m);
          if (!n.ok) throw new Error(JSON.stringify(n.error));
          m = n.value;
          continue;
        }
        if (m.status !== 'ROUND_IN_PROGRESS') throw new Error(m.status);
        const [first] = getLegalActions(m.round, m.round.currentPlayerId as string);
        m = step(m, first!);
      }
      return m;
    };
    const watch = run('WATCH');
    const skip = run('SKIP_TO_RESULT');
    expect({ ...watch, humanEliminationChoice: null }).toEqual({
      ...skip,
      humanEliminationChoice: null,
    });
    expect(watch.status).toBe('MATCH_COMPLETE');
  });

  it('a human eliminated in the round that ends the match does not enter the pending state', () => {
    const round = makeState({ hands: [['KH', 'QH'], ['5S']], discard: ['9S'], current: 1 });
    const m = step(matchFrom(round, [495, 0]), play(1, '5S'));
    expect(m.status).toBe('MATCH_COMPLETE');
    if (m.status === 'MATCH_COMPLETE') {
      expect(m.result.winnerIds).toEqual(['P1']);
      expect(m.result.placements).toEqual([
        { playerId: 'P1', placement: 1 },
        { playerId: 'P0', placement: 2 },
      ]);
    }
  });

  it('rejects resolution when nothing is pending, and invalid choices', () => {
    const m = createMatch(setup3, 3);
    if (!m.ok) throw new Error();
    expect(resolveHumanElimination(m.value, 'WATCH')).toMatchObject({
      ok: false,
      error: { code: 'NO_HUMAN_DECISION_PENDING', status: 'ROUND_IN_PROGRESS' },
    });
    expect(resolveHumanElimination(humanOut(), 'RAGE_QUIT' as never)).toMatchObject({
      ok: false,
      error: { code: 'INVALID_CHOICE' },
    });
  });
});
