import {
  advanceSession,
  createAutoSession,
  runMatch,
  runSession,
  type AutoSession,
  type RunOutcome,
} from '@/bots';
import { checkAction, createMatch, validateMatchState, type PlayerSetup } from '@/engine';

const setup = (n: number): PlayerSetup[] =>
  Array.from({ length: n }, (_, i) => ({
    id: `P${i}`,
    name: i === 0 ? 'You' : `Bot ${i}`,
    isHuman: i === 0,
  }));

function complete(o: ReturnType<typeof runMatch>): Extract<RunOutcome, { kind: 'COMPLETE' }> {
  if (o.kind !== 'COMPLETE')
    throw new Error(`not complete: ${JSON.stringify({ ...o, session: undefined })}`);
  return o;
}

describe('runMatch: complete headless matches', () => {
  it.each([2, 3, 4, 5, 6])('completes a %i-player match with a winner and full placements', (n) => {
    const o = complete(runMatch({ players: setup(n), seed: 40 + n }));
    const m = o.session.match;
    expect(m.status).toBe('MATCH_COMPLETE');
    expect(o.result.winnerIds).toHaveLength(1);
    expect(o.result.placements).toHaveLength(n);
    expect(o.result.placements[0]!.placement).toBe(1);
    expect(m.players.filter((p) => !p.eliminated).map((p) => p.id)).toEqual(o.result.winnerIds);
    expect(o.stats.eliminations).toBe(n - 1);
    expect(o.stats.eliminationOrder.map((e) => e.round)).toEqual(
      [...o.stats.eliminationOrder.map((e) => e.round)].sort((a, b) => a - b),
    );
    expect(validateMatchState(m).ok).toBe(true);
  });

  it('plays multiple rounds with cumulative scores carried over', () => {
    const o = complete(runMatch({ players: setup(4), seed: 3 }));
    expect(o.result.roundsPlayed).toBeGreaterThan(1);
    const m = o.session.match;
    for (const p of m.players) {
      expect(p.cumulativeScore).toBe(
        m.rounds.reduce((n, r) => n + (r.scores.find((s) => s.playerId === p.id)?.points ?? 0), 0),
      );
    }
  });

  it('is exactly reproducible from its seed (and differs for another seed)', () => {
    const a = JSON.stringify(runMatch({ players: setup(5), seed: 77 }));
    expect(JSON.stringify(runMatch({ players: setup(5), seed: 77 }))).toBe(a);
    expect(JSON.stringify(runMatch({ players: setup(5), seed: 78 }))).not.toBe(a);
  });

  it('reports a setup error instead of running', () => {
    expect(runMatch({ players: setup(1), seed: 1 })).toMatchObject({ kind: 'SETUP_ERROR' });
  });
});

describe('safety limits never fake a result', () => {
  it.each([
    ['MAX_ACTIONS', { maxActions: 10 }],
    ['MAX_ROUNDS', { maxRounds: 1 }],
    ['MAX_ACTIONS_PER_ROUND', { maxActionsPerRound: 5 }],
  ] as const)('%s → INCOMPLETE with seed, state and diagnostics', (reason, limits) => {
    const o = runMatch({ players: setup(4), seed: 11, limits });
    expect(o.kind).toBe('INCOMPLETE');
    if (o.kind !== 'INCOMPLETE') return;
    expect(o.reason).toBe(reason);
    expect(o.seed).toBe(11);
    expect(o.session.match.status).not.toBe('MATCH_COMPLETE');
    expect(o.diagnostic.roundNumber).toBeGreaterThanOrEqual(1);
    expect(validateMatchState(o.session.match).ok).toBe(true);
    expect('result' in o).toBe(false);
  });
});

describe('advanceSession: step-level guarantees', () => {
  const start = (n: number, seed: number): AutoSession => {
    const m = createMatch(setup(n), seed);
    if (!m.ok) throw new Error();
    return createAutoSession(m.value, seed + 1);
  };

  it('every bot action is legal; scores change only when a round completes', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      let s = start(2 + (seed % 5), seed);
      for (let i = 0; i < 50_000 && s.match.status !== 'MATCH_COMPLETE'; i++) {
        const before = s.match;
        const r = advanceSession(s, { humanIsBot: true, humanEliminationChoice: 'WATCH' });
        if (!r.ok) throw new Error(JSON.stringify(r.error));
        const { step } = r.value;
        if (step.kind === 'ACTION' && before.status === 'ROUND_IN_PROGRESS') {
          expect(checkAction(before.round, step.action)).toBeNull();
        }
        const totalsBefore = before.players.map((p) => p.cumulativeScore).join();
        const totalsAfter = r.value.session.match.players.map((p) => p.cumulativeScore).join();
        if (totalsBefore !== totalsAfter)
          expect(step.kind === 'ACTION' && step.completedRound).toBeTruthy();
        expect(validateMatchState(r.value.session.match).ok).toBe(true);
        s = r.value.session;
      }
      expect(s.match.status).toBe('MATCH_COMPLETE');
    }
  });

  it('stops at the human seat unless the human is bot-controlled', () => {
    const s = start(3, 9); // round 1: the human starts (D-15)
    expect(advanceSession(s)).toEqual({ ok: false, error: { code: 'HUMAN_TURN', playerId: 'P0' } });
    expect(advanceSession(s, { humanIsBot: true }).ok).toBe(true);
  });

  it('stops at a pending human-elimination decision unless a choice is configured', () => {
    let found = false;
    for (let seed = 0; seed < 60 && !found; seed++) {
      const o = runSession(start(4, seed), { humanIsBot: true, seed });
      // Without a configured choice the run halts with HUMAN_DECISION_REQUIRED.
      if (o.kind === 'ERROR') {
        expect(o.error).toEqual({ code: 'HUMAN_DECISION_REQUIRED' });
        expect(o.session.match.status).toBe('AWAITING_HUMAN_DECISION');
        found = true;
      }
    }
    expect(found).toBe(true);
  });

  it('rejects advancing a completed match', () => {
    const o = complete(runMatch({ players: setup(2), seed: 5 }));
    expect(advanceSession(o.session)).toEqual({ ok: false, error: { code: 'MATCH_COMPLETE' } });
  });
});
