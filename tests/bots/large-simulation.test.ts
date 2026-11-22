/**
 * Phase 5 large-scale simulation: 1,000 complete bot matches (2–6 players).
 *
 * Validation after every step (via runSession's onStep hook), using oracles
 * written independently of the engine:
 *   every turn  → match/round integrity, action legality (checked against the
 *                 pre-step state), turn passes to the next active player
 *                 clockwise, the actor was active.
 *   every round → scores recomputed from the finished hands with an
 *                 independent card table, totals, elimination at 502 with
 *                 round-winner protection, next starter (D-14), dealing only
 *                 to active players.
 *   match end   → exactly one winner, placements (D-25).
 * Incomplete runs are counted separately and never reported as successes.
 */
import {
  botSeedFor,
  createAutoSession,
  runSession,
  type AutoSession,
  type SessionStep,
} from '@/bots';
import {
  checkAction,
  createMatch,
  nextActivePlayerId,
  validateMatchState,
  type Card,
  type MatchPlayer,
  type MatchState,
  type RoundRecord,
} from '@/engine';

// ------------------------------------------------------------ oracles

const ORACLE_POINTS = (c: Card): number =>
  c.id === '7H' || c.id === 'AS'
    ? 100
    : ['2', '8', 'J'].includes(c.rank)
      ? 30
      : c.rank === 'A'
        ? 20
        : ['10', 'Q', 'K'].includes(c.rank)
          ? 10
          : 5;

function oracleStarter(players: readonly MatchPlayer[], rec: RoundRecord): string {
  const pts = new Map(rec.scores.map((s) => [s.playerId, s.points]));
  const active = players.filter((p) => !p.eliminated);
  const min = Math.min(...active.map((p) => pts.get(p.id)!));
  const tied = active.filter((p) => pts.get(p.id) === min).map((p) => p.id);
  if (rec.winnerId && tied.includes(rec.winnerId)) return rec.winnerId;
  const start = players.findIndex((p) => p.id === rec.starterId);
  for (let k = 1; k <= players.length; k++) {
    const p = players[(start + k) % players.length]!;
    if (!p.eliminated && tied.includes(p.id)) return p.id;
  }
  throw new Error('oracle: no starter');
}

function oraclePlacements(players: readonly MatchPlayer[], winners: readonly string[]) {
  const key = (p: MatchPlayer) =>
    winners.includes(p.id)
      ? '0'
      : `1|${String(1000 - (p.eliminatedInRound ?? 0)).padStart(4, '0')}|${String(p.cumulativeScore).padStart(6, '0')}`;
  const sorted = [...players].sort((a, b) => (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0));
  const out: Record<string, number> = {};
  sorted.forEach((p, i) => {
    const prev = sorted[i - 1];
    out[p.id] = prev && key(prev) === key(p) ? out[prev.id]! : i + 1;
  });
  return out;
}

class Check extends Error {}
const must = (cond: unknown, msg: string) => {
  if (!cond) throw new Check(msg);
};

function validateStep(prev: MatchState, step: SessionStep, next: MatchState) {
  const report = validateMatchState(next);
  must(report.ok, `integrity: ${report.problems.join('; ')}`);

  if (step.kind === 'ACTION') {
    must(prev.status === 'ROUND_IN_PROGRESS', 'action outside a round');
    if (prev.status !== 'ROUND_IN_PROGRESS') return;
    const actor = prev.players.find((p) => p.id === step.playerId);
    must(actor && !actor.eliminated, 'eliminated or unknown actor');
    must(prev.round.currentPlayerId === step.playerId, 'acted out of turn');
    must(checkAction(prev.round, step.action) === null, 'illegal action accepted');

    if (!step.completedRound) {
      must(next.status === 'ROUND_IN_PROGRESS', 'round state');
      if (next.status === 'ROUND_IN_PROGRESS') {
        must(
          next.round.currentPlayerId === nextActivePlayerId(prev.round.players, step.playerId),
          'turn did not pass to the next active player clockwise',
        );
      }
      must(
        next.players.every((p, i) => p.cumulativeScore === prev.players[i]!.cumulativeScore),
        'totals changed mid-round',
      );
      return;
    }

    // ---- round completed
    const rec = step.completedRound;
    const finished = next.round;
    for (const s of rec.scores) {
      const hand = finished.players.find((p) => p.id === s.playerId)!.hand;
      must(s.points === hand.reduce((n, c) => n + ORACLE_POINTS(c), 0), `score for ${s.playerId}`);
      const before = prev.players.find((p) => p.id === s.playerId)!.cumulativeScore;
      must(s.totalBefore === before && s.totalAfter === before + s.points, 'total arithmetic');
      const after = next.players.find((p) => p.id === s.playerId)!;
      must(after.cumulativeScore === s.totalAfter, 'stored total');
      if (s.playerId === rec.winnerId)
        must(!after.eliminated, 'protected winner eliminated (D-13)');
      else must(after.eliminated === s.totalAfter >= 502, `elimination for ${s.playerId}`);
    }
    if (next.status === 'MATCH_COMPLETE') {
      must(next.result.winnerIds.length === 1, 'not exactly one winner');
      must(
        next.result.resolution === 'LAST_PLAYER_STANDING',
        'fallback used (should be unreachable)',
      );
      const oracle = oraclePlacements(next.players, next.result.winnerIds);
      for (const p of next.result.placements)
        must(oracle[p.playerId] === p.placement, `D-25 ${p.playerId}`);
    }
  }

  if (step.kind === 'ROUND_STARTED') {
    must(
      prev.status === 'ROUND_COMPLETE' && next.status === 'ROUND_IN_PROGRESS',
      'round start state',
    );
    const rec = prev.rounds[prev.rounds.length - 1]!;
    must(step.starterId === oracleStarter(prev.players, rec), 'D-14 starter');
    must(next.round.currentPlayerId === step.starterId, 'starter has the turn');
    for (const p of next.round.players) {
      const mpl = next.players.find((x) => x.id === p.id)!;
      must(mpl.eliminated ? p.hand.length === 0 : p.hand.length === 7, 'dealing');
    }
  }
}

// ------------------------------------------------------------ run

const MATCHES = 1000;

describe('Phase 5 large-scale simulation', () => {
  const summary = {
    completed: 0,
    failures: [] as string[],
    incomplete: [] as string[],
    turns: 0,
    rounds: 0,
    eliminations: 0,
    humanDecisions: 0,
    byPlayers: {} as Record<number, number>,
  };

  afterAll(() => {
    console.log(
      JSON.stringify({
        ...summary,
        failures: summary.failures.length,
        incomplete: summary.incomplete.length,
        avgRoundsPerMatch: +(summary.rounds / Math.max(1, summary.completed)).toFixed(2),
        avgTurnsPerMatch: +(summary.turns / Math.max(1, summary.completed)).toFixed(1),
        failureSeeds: summary.failures.slice(0, 10),
        incompleteSeeds: summary.incomplete.slice(0, 10),
      }),
    );
  });

  it(`${MATCHES} complete matches pass every per-turn and per-round check`, () => {
    for (let seed = 0; seed < MATCHES; seed++) {
      const n = 2 + (seed % 5);
      const players = Array.from({ length: n }, (_, i) => ({
        id: `P${i}`,
        name: `P${i}`,
        isHuman: i === 0,
      }));
      const created = createMatch(players, seed);
      if (!created.ok) {
        summary.failures.push(`seed ${seed}: setup`);
        continue;
      }
      let prev: AutoSession = createAutoSession(created.value, botSeedFor(seed));
      let failure: string | null = null;
      const outcome = runSession(prev, {
        seed,
        humanIsBot: true,
        humanEliminationChoice: seed % 2 === 0 ? 'WATCH' : 'SKIP_TO_RESULT',
        limits: { maxActions: 100_000, maxActionsPerRound: 10_000, maxRounds: 300 },
        onStep: (step, session) => {
          if (failure) return;
          try {
            if (step.kind === 'HUMAN_DECISION_RESOLVED') summary.humanDecisions++;
            validateStep(prev.match, step, session.match);
          } catch (e) {
            failure = `seed ${seed} (n=${n}) round ${prev.match.roundNumber}: ${(e as Error).message}`;
          }
          prev = session;
        },
      });
      if (failure) summary.failures.push(failure);
      else if (outcome.kind === 'INCOMPLETE')
        summary.incomplete.push(`seed ${seed}: ${outcome.reason}`);
      else if (outcome.kind === 'ERROR')
        summary.failures.push(`seed ${seed}: ${JSON.stringify(outcome.error)}`);
      else {
        summary.completed++;
        summary.turns += outcome.stats.actions;
        summary.rounds += outcome.stats.rounds;
        summary.eliminations += outcome.stats.eliminations;
        summary.byPlayers[n] = (summary.byPlayers[n] ?? 0) + 1;
      }
    }
    expect(summary.failures).toEqual([]);
    expect(summary.incomplete).toEqual([]);
    expect(summary.completed).toBe(MATCHES);
    expect(summary.humanDecisions).toBeGreaterThan(0);
  });
});
