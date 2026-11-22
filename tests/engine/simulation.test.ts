/**
 * Deterministic whole-round simulations.
 *
 * Every action is chosen from `getLegalActions` (the authoritative
 * validator) by a seeded picker — nothing bypasses the rules. Two policies:
 *   - "uniform": any legal action, uniformly.
 *   - "hoarder": draws whenever drawing is legal (85%), to grow hands and
 *     drive the game into recycling, shortfalls and exhaustion.
 * Periodically an illegal action is attempted and must be rejected without
 * changing the state. Failures are collected with their seed so they can be
 * reproduced with `runRound(seed, players, policy)`.
 */
import {
  applyAction,
  createInitialRound,
  createSeededRng,
  getLegalActions,
  validateGameState,
  type GameAction,
  type GameEvent,
  type GameState,
  type Rng,
} from '@/engine';

type Policy = 'uniform' | 'hoarder' | 'shedder';
const STEP_CAP = 5_000;

interface Failure {
  seed: number;
  players: number;
  policy: Policy;
  step: number;
  reason: string;
}

interface Stats {
  rounds: number;
  steps: number;
  outcomes: Record<string, number>;
  events: Partial<Record<GameEvent['type'], number>>;
  maxSteps: number;
  finalCardPenalties: number;
}

function choose(legal: GameAction[], policy: Policy, rng: Rng): GameAction {
  if (policy === 'hoarder') {
    const drawAction = legal.find((a) => a.type === 'DRAW_CARD');
    if (drawAction && rng() < 0.85) return drawAction;
  }
  if (policy === 'shedder') {
    // Prefer plays, never the 7♥ unless nothing else is legal: rounds end by
    // emptying hands, exercising final-card behaviour.
    const plays = legal.filter((a) => a.type === 'PLAY_CARD' && a.cardId !== '7H');
    if (plays.length > 0) return plays[Math.floor(rng() * plays.length)] as GameAction;
    const nonSeven = legal.filter((a) => !(a.type === 'PLAY_CARD' && a.cardId === '7H'));
    if (nonSeven.length > 0) return nonSeven[Math.floor(rng() * nonSeven.length)] as GameAction;
  }
  return legal[Math.floor(rng() * legal.length)] as GameAction;
}

/** Try an action that must be illegal; return a failure reason or null. */
function probeIllegal(s: GameState & { status: 'IN_PROGRESS' }, rng: Rng): string | null {
  const others = s.players.filter((p) => p.id !== s.currentPlayerId && !p.eliminated);
  const intruder = others[Math.floor(rng() * others.length)];
  const legal = getLegalActions(s, s.currentPlayerId);
  const me = s.players.find((p) => p.id === s.currentPlayerId)!;
  const illegalCard = me.hand.find(
    (c) => !legal.some((a) => a.type === 'PLAY_CARD' && a.cardId === c.id),
  );
  const probes: GameAction[] = [];
  if (intruder) probes.push({ type: 'DRAW_CARD', playerId: intruder.id });
  if (illegalCard)
    probes.push({
      type: 'PLAY_CARD',
      playerId: me.id,
      cardId: illegalCard.id,
      chosenSuit: illegalCard.rank === 'J' ? 'hearts' : undefined,
    } as GameAction);
  if (!legal.some((a) => a.type === 'PASS')) probes.push({ type: 'PASS', playerId: me.id });
  for (const p of probes) {
    const r = applyAction(s, p);
    if (r.ok) return `illegal action accepted: ${JSON.stringify(p)}`;
  }
  return null;
}

export function runRound(
  seed: number,
  players: number,
  policy: Policy,
  stats?: Stats,
): { failure: Failure | null; final: GameState | null } {
  const setup = Array.from({ length: players }, (_, i) => ({
    id: `P${i}`,
    name: `P${i}`,
    isHuman: i === 0,
  }));
  const fail = (step: number, reason: string) => ({
    failure: { seed, players, policy, step, reason },
    final: null,
  });
  const created = createInitialRound(setup, seed);
  if (!created.ok) return fail(0, `setup: ${JSON.stringify(created.error)}`);

  const picker = createSeededRng(seed ^ 0x5bd1e995);
  let s: GameState = created.value;
  for (let step = 1; step <= STEP_CAP; step++) {
    if (s.status === 'ROUND_OVER') {
      if (stats) {
        stats.rounds++;
        stats.steps += step - 1;
        stats.maxSteps = Math.max(stats.maxSteps, step - 1);
        stats.outcomes[s.outcome.reason] = (stats.outcomes[s.outcome.reason] ?? 0) + 1;
        stats.finalCardPenalties += s.log.filter(
          (e) => e.type === 'PENALTY_DRAWN' && e.finalCard,
        ).length;
        for (const e of s.log) stats.events[e.type] = (stats.events[e.type] ?? 0) + 1;
      }
      return { failure: null, final: s };
    }
    const current = s.players.find((p) => p.id === s.currentPlayerId);
    if (!current || current.eliminated)
      return fail(step, `invalid player has the turn: ${s.currentPlayerId}`);

    const legal = getLegalActions(s, s.currentPlayerId);
    if (legal.length === 0) return fail(step, 'stuck: no legal action in an in-progress round');

    if (step % 7 === 0) {
      const probe = probeIllegal(s, picker);
      if (probe) return fail(step, probe);
    }

    const action = choose(legal, policy, picker);
    const result = applyAction(s, action);
    if (!result.ok) return fail(step, `legal action rejected: ${JSON.stringify(result.error)}`);
    const report = validateGameState(result.value);
    if (!report.ok) return fail(step, `invalid state: ${report.problems.join('; ')}`);
    s = result.value;
  }
  return fail(STEP_CAP, `step cap ${STEP_CAP} reached`);
}

describe('deterministic round simulations', () => {
  const stats: Stats = {
    rounds: 0,
    steps: 0,
    outcomes: {},
    events: {},
    maxSteps: 0,
    finalCardPenalties: 0,
  };
  const failures: Failure[] = [];

  afterAll(() => {
    // Summary for the Phase 3 report (visible with --verbose / in CI logs).
    console.log(JSON.stringify({ ...stats, failures: failures.length }, null, 2));
  });

  it('1,500 uniform-policy rounds (2–6 players) complete with no failures', () => {
    for (let seed = 0; seed < 1500; seed++) {
      const { failure } = runRound(seed, 2 + (seed % 5), 'uniform', stats);
      if (failure) failures.push(failure);
    }
    expect(failures).toEqual([]);
  });

  it('500 hoarder-policy rounds (exhaustion stress) complete with no failures', () => {
    const before = failures.length;
    for (let seed = 10_000; seed < 10_500; seed++) {
      const { failure } = runRound(seed, 2 + (seed % 5), 'hoarder', stats);
      if (failure) failures.push(failure);
    }
    expect(failures.slice(before)).toEqual([]);
  });

  it('1,000 shedder-policy rounds (avoid 7♥, always play) complete with no failures', () => {
    const before = failures.length;
    for (let seed = 20_000; seed < 21_000; seed++) {
      const { failure } = runRound(seed, 2 + (seed % 5), 'shedder', stats);
      if (failure) failures.push(failure);
    }
    expect(failures.slice(before)).toEqual([]);
  });

  it('exercised the special paths, and never hit the provably unreachable ones', () => {
    expect(stats.outcomes.EMPTIED_HAND ?? 0).toBeGreaterThan(500);
    expect(stats.finalCardPenalties).toBeGreaterThan(0);
    expect(stats.events.DISCARD_RECYCLED ?? 0).toBeGreaterThan(0);
    expect(stats.events.PENALTY_SHORTFALL ?? 0).toBeGreaterThan(0);
    expect(stats.events.PLAYER_PASSED ?? 0).toBeGreaterThan(0);
    expect(stats.events.SKIP_PASSED ?? 0).toBeGreaterThan(0);
    expect(stats.events.PENALTY_PASSED ?? 0).toBeGreaterThan(0);
    expect(stats.outcomes.SEVEN_OF_HEARTS ?? 0).toBeGreaterThan(0);
    expect(stats.outcomes.EMPTIED_HAND ?? 0).toBeGreaterThan(0);
    // §4.2 proofs: these cannot occur in a valid game.
    expect(stats.events.DIAGNOSTIC ?? 0).toBe(0);
    expect(stats.outcomes.BLOCKED ?? 0).toBe(0);
  });

  it('a round is exactly reproducible from its seed', () => {
    const a = runRound(77, 4, 'uniform').final;
    const b = runRound(77, 4, 'uniform').final;
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });
});
