/**
 * Deterministic whole-MATCH simulations (Phase 4).
 *
 * Every round action comes from getLegalActions via a seeded picker (test
 * policies, not bot strategy). After every completed round and every new
 * round, independent oracles re-check: cumulative totals, elimination at 502
 * with round-winner protection (D-13), the next starter (D-14), dealing only
 * to active players, the D-21 pending state, and final placements (D-25).
 * Failures are collected with their seed for reproduction.
 */
import {
  applyMatchAction,
  createMatch,
  createSeededRng,
  getLegalActions,
  resolveHumanElimination,
  startNextRound,
  validateMatchState,
  type GameAction,
  type HumanEliminationChoice,
  type MatchPlayer,
  type MatchState,
  type RoundRecord,
  type Rng,
} from '@/engine';

type Policy = 'uniform' | 'shedder';
const ROUND_STEP_CAP = 5_000;
const ROUND_CAP = 200;

function choose(legal: GameAction[], policy: Policy, rng: Rng): GameAction {
  if (policy === 'shedder') {
    const plays = legal.filter((a) => a.type === 'PLAY_CARD' && a.cardId !== '7H');
    if (plays.length > 0) return plays[Math.floor(rng() * plays.length)]!;
  }
  return legal[Math.floor(rng() * legal.length)]!;
}

// ------------------------------------------------------------ oracles

/** D-14, re-implemented independently. */
function oracleStarter(players: readonly MatchPlayer[], rec: RoundRecord): string {
  const pts = new Map(rec.scores.map((s) => [s.playerId, s.points]));
  const active = players.filter((p) => !p.eliminated);
  const min = Math.min(...active.map((p) => pts.get(p.id)!));
  const tied = active.filter((p) => pts.get(p.id) === min).map((p) => p.id);
  if (rec.winnerId && tied.includes(rec.winnerId)) return rec.winnerId;
  const n = players.length;
  const start = players.findIndex((p) => p.id === rec.starterId);
  for (let k = 1; k <= n; k++) {
    const p = players[(start + k) % n]!;
    if (!p.eliminated && tied.includes(p.id)) return p.id;
  }
  throw new Error('oracle: no starter');
}

/** D-25, re-implemented independently (sort + competition ranking). */
function oraclePlacements(players: readonly MatchPlayer[], winners: readonly string[]) {
  const key = (p: MatchPlayer) =>
    winners.includes(p.id) ? [0, 0, 0] : [1, -(p.eliminatedInRound ?? 0), p.cumulativeScore];
  const sorted = [...players].sort((a, b) => {
    const ka = key(a);
    const kb = key(b);
    return ka[0]! - kb[0]! || ka[1]! - kb[1]! || ka[2]! - kb[2]!;
  });
  const out: Record<string, number> = {};
  sorted.forEach((p, i) => {
    const prev = sorted[i - 1];
    out[p.id] = prev && key(prev).join() === key(p).join() ? out[prev.id]! : i + 1;
  });
  return out;
}

interface Stats {
  matches: number;
  rounds: number;
  maxRounds: number;
  protectedWins: number;
  multiEliminations: number;
  humanDecisions: number;
  sharedPlacements: number;
  fallbacks: number;
  byPlayers: Record<number, number>;
}

function runMatch(
  seed: number,
  n: number,
  policy: Policy,
  choice: HumanEliminationChoice,
  stats?: Stats,
) {
  const setup = Array.from({ length: n }, (_, i) => ({
    id: `P${i}`,
    name: `P${i}`,
    isHuman: i === 0,
  }));
  const created = createMatch(setup, seed);
  if (!created.ok) return { failure: `create: ${JSON.stringify(created.error)}`, final: null };
  const pick = createSeededRng(seed ^ 0x2545f491);
  let m: MatchState = created.value;
  let steps = 0;

  const fail = (reason: string) => ({
    failure: `seed ${seed} n=${n} ${policy}: ${reason}`,
    final: null,
  });

  while (m.status !== 'MATCH_COMPLETE') {
    if (m.rounds.length > ROUND_CAP) return fail(`round cap ${ROUND_CAP} reached`);
    if (m.status === 'ROUND_IN_PROGRESS') {
      if (++steps > ROUND_STEP_CAP) return fail(`step cap in round ${m.roundNumber}`);
      const cur = m.round.currentPlayerId as string;
      const curP = m.players.find((p) => p.id === cur);
      if (!curP || curP.eliminated) return fail(`eliminated/unknown player ${cur} has the turn`);
      const legal = getLegalActions(m.round, cur);
      if (legal.length === 0) return fail('no legal action');
      const before = m;
      const r = applyMatchAction(m, choose(legal, policy, pick));
      if (!r.ok) return fail(`action rejected: ${JSON.stringify(r.error)}`);
      m = r.value;
      if (!validateMatchState(m).ok)
        return fail(`invalid match: ${validateMatchState(m).problems.join('; ')}`);

      if (m.rounds.length > before.rounds.length) {
        // ---- a round just completed: independent checks
        steps = 0;
        const rec = m.rounds[m.rounds.length - 1]!;
        for (const s of rec.scores) {
          if (s.totalAfter !== s.totalBefore + s.points) return fail('total arithmetic');
          if (m.players.find((p) => p.id === s.playerId)!.cumulativeScore !== s.totalAfter)
            return fail('total mismatch');
        }
        const fallback =
          m.status === 'MATCH_COMPLETE' && m.result.resolution === 'LOWEST_TOTAL_FALLBACK';
        for (const s of rec.scores) {
          const p = m.players.find((x) => x.id === s.playerId)!;
          const over = s.totalAfter >= 502;
          if (s.playerId === rec.winnerId && p.eliminated)
            return fail('protected round winner eliminated (D-13)');
          if (!fallback && s.playerId !== rec.winnerId && over !== p.eliminated)
            return fail(`elimination wrong for ${p.id}`);
        }
        if (rec.protectedWinnerId) stats && stats.protectedWins++;
        if (rec.eliminatedIds.length > 1) stats && stats.multiEliminations++;
        const human = m.players.find((p) => p.isHuman)!;
        const humanJustOut = rec.eliminatedIds.includes(human.id);
        if (
          (m.status === 'AWAITING_HUMAN_DECISION') !==
          (humanJustOut && m.status !== 'MATCH_COMPLETE')
        ) {
          return fail('D-21 pending state wrong');
        }
      }
      continue;
    }
    if (m.status === 'AWAITING_HUMAN_DECISION') {
      stats && stats.humanDecisions++;
      const r = resolveHumanElimination(m, choice);
      if (!r.ok) return fail(`resolve: ${JSON.stringify(r.error)}`);
      m = r.value;
      continue;
    }
    // ROUND_COMPLETE
    const rec = m.rounds[m.rounds.length - 1]!;
    const expected = oracleStarter(m.players, rec);
    const r = startNextRound(m);
    if (!r.ok) return fail(`startNextRound: ${JSON.stringify(r.error)}`);
    const next = r.value;
    if (next.roundStarterId !== expected)
      return fail(`D-14 starter ${next.roundStarterId} ≠ ${expected}`);
    if (next.round.currentPlayerId !== expected) return fail('round current player ≠ starter');
    for (const p of next.round.players) {
      const mpl = next.players.find((x) => x.id === p.id)!;
      if (mpl.eliminated && (p.hand.length > 0 || !p.eliminated))
        return fail('eliminated player dealt in');
      if (!mpl.eliminated && p.hand.length !== 7) return fail('active player not dealt 7');
    }
    m = next;
  }

  // ---- match complete
  const { result } = m;
  if (result.resolution === 'LOWEST_TOTAL_FALLBACK') stats && stats.fallbacks++;
  else if (result.winnerIds.length !== 1) return fail('expected exactly one winner');
  const oracle = oraclePlacements(m.players, result.winnerIds);
  for (const p of result.placements) {
    if (oracle[p.playerId] !== p.placement) return fail(`D-25 placement for ${p.playerId}`);
  }
  if (result.placements.filter((p) => p.placement === 1).length !== result.winnerIds.length)
    return fail('1st place ≠ winners');
  if (new Set(result.placements.map((p) => p.placement)).size < result.placements.length) {
    stats && stats.sharedPlacements++;
  }
  if (stats) {
    stats.matches++;
    stats.rounds += result.roundsPlayed;
    stats.maxRounds = Math.max(stats.maxRounds, result.roundsPlayed);
    stats.byPlayers[n] = (stats.byPlayers[n] ?? 0) + 1;
  }
  return { failure: null, final: m };
}

describe('deterministic match simulations', () => {
  const stats: Stats = {
    matches: 0,
    rounds: 0,
    maxRounds: 0,
    protectedWins: 0,
    multiEliminations: 0,
    humanDecisions: 0,
    sharedPlacements: 0,
    fallbacks: 0,
    byPlayers: {},
  };
  const failures: string[] = [];

  afterAll(() => {
    console.log(JSON.stringify({ ...stats, failures: failures.length }));
  });

  it('300 complete matches (2–6 players, two policies) pass every independent check', () => {
    for (let seed = 0; seed < 300; seed++) {
      const policy: Policy = seed % 2 === 0 ? 'uniform' : 'shedder';
      const choice: HumanEliminationChoice = seed % 3 === 0 ? 'WATCH' : 'SKIP_TO_RESULT';
      const { failure } = runMatch(seed, 2 + (seed % 5), policy, choice, stats);
      if (failure) failures.push(failure);
    }
    expect(failures).toEqual([]);
    expect(stats.matches).toBe(300);
  });

  it('exercised protection, multi-eliminations, the D-21 state and shared placements; the defensive fallback never occurred', () => {
    expect(stats.protectedWins).toBeGreaterThan(0);
    expect(stats.multiEliminations).toBeGreaterThan(0);
    expect(stats.humanDecisions).toBeGreaterThan(0);
    expect(stats.sharedPlacements).toBeGreaterThan(0);
    expect(stats.fallbacks).toBe(0); // unreachable under D-13 (BLOCKED is unreachable)
  });

  it('WATCH and SKIP_TO_RESULT give identical final standings for the same seeds', () => {
    for (let seed = 1000; seed < 1040; seed++) {
      const a = runMatch(seed, 3 + (seed % 4), 'uniform', 'WATCH').final;
      const b = runMatch(seed, 3 + (seed % 4), 'uniform', 'SKIP_TO_RESULT').final;
      expect(a && b).toBeTruthy();
      if (a?.status === 'MATCH_COMPLETE' && b?.status === 'MATCH_COMPLETE') {
        expect(a.result).toEqual(b.result);
        expect(a.players).toEqual(b.players);
      }
    }
  });

  it('a match is exactly reproducible from its seed', () => {
    expect(JSON.stringify(runMatch(7, 4, 'shedder', 'WATCH').final)).toBe(
      JSON.stringify(runMatch(7, 4, 'shedder', 'WATCH').final),
    );
  });
});
