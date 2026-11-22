import {
  advanceSession,
  beginWatch,
  botSeedFor,
  createAutoSession,
  skipToResult,
  watchStep,
  type AutoSession,
  type SessionStep,
} from '@/bots';
import { createMatch, validateMatchState } from '@/engine';

/** Play bot-for-human until the human is eliminated with bots remaining (D-21 state). */
function awaitingSession(seed: number, n: number): AutoSession | null {
  const players = Array.from({ length: n }, (_, i) => ({
    id: `P${i}`,
    name: `P${i}`,
    isHuman: i === 0,
  }));
  const m = createMatch(players, seed);
  if (!m.ok) throw new Error('setup');
  let s = createAutoSession(m.value, botSeedFor(seed));
  for (let i = 0; i < 100_000; i++) {
    if (s.match.status === 'AWAITING_HUMAN_DECISION') return s;
    if (s.match.status === 'MATCH_COMPLETE') return null;
    const r = advanceSession(s, { humanIsBot: true });
    if (!r.ok) throw new Error(JSON.stringify(r.error));
    s = r.value.session;
  }
  throw new Error('no progress');
}

function watchAll(start: AutoSession) {
  const begun = beginWatch(start);
  if (!begun.ok) throw new Error(JSON.stringify(begun.error));
  let s = begun.value;
  const steps: SessionStep[] = [];
  while (s.match.status !== 'MATCH_COMPLETE') {
    const r = watchStep(s);
    if (!r.ok) throw new Error(JSON.stringify(r.error));
    steps.push(r.value.step);
    s = r.value.session;
  }
  return { session: s, steps };
}

function skipAll(start: AutoSession) {
  const steps: SessionStep[] = [];
  const o = skipToResult(start, { onStep: (step) => steps.push(step) });
  if (o.kind !== 'COMPLETE') throw new Error(JSON.stringify(o.kind));
  return { session: o.session, steps, outcome: o };
}

const stripChoice = (s: AutoSession) => ({
  ...s,
  match: { ...s.match, humanEliminationChoice: null },
});

describe('D-21 Watch and Skip to Result (Phase 5C)', () => {
  const cases: { seed: number; n: number; start: AutoSession }[] = [];
  for (let seed = 0; cases.length < 25 && seed < 400; seed++) {
    const n = 3 + (seed % 4);
    const start = awaitingSession(seed, n);
    if (start) cases.push({ seed, n, start });
  }

  it('found 25 deterministic seeds that reach the human-elimination decision', () => {
    expect(cases).toHaveLength(25);
  });

  it('both modes start from the same state and execute the same step sequence', () => {
    for (const { start } of cases) {
      const w = watchAll(start);
      const k = skipAll(start);
      expect(w.steps).toEqual(k.steps); // same bot actions, reasons, events and round starts
    }
  });

  it('final cumulative scores, elimination order, round records, winner and placements are identical', () => {
    for (const { seed, start } of cases) {
      const w = watchAll(start).session.match;
      const k = skipAll(start).session.match;
      expect(w.status).toBe('MATCH_COMPLETE');
      expect(k.status).toBe('MATCH_COMPLETE');
      if (w.status !== 'MATCH_COMPLETE' || k.status !== 'MATCH_COMPLETE') continue;
      expect([seed, w.players.map((p) => p.cumulativeScore)]).toEqual([
        seed,
        k.players.map((p) => p.cumulativeScore),
      ]);
      const order = (m: typeof w) => m.rounds.flatMap((r) => r.eliminatedIds);
      expect(order(w)).toEqual(order(k));
      expect(w.rounds).toEqual(k.rounds);
      expect(w.result).toEqual(k.result);
      expect(validateMatchState(w).ok && validateMatchState(k).ok).toBe(true);
    }
  });

  it('the bot RNG progression is identical; the only difference is the recorded choice', () => {
    for (const { start } of cases) {
      const w = watchAll(start).session;
      const k = skipAll(start).session;
      expect(w.botRngState).toBe(k.botRngState);
      expect(w.match.humanEliminationChoice).toBe('WATCH');
      expect(k.match.humanEliminationChoice).toBe('SKIP_TO_RESULT');
      expect(stripChoice(w)).toEqual(stripChoice(k));
    }
  });

  it('watch steps expose displayable actions and round starts', () => {
    const { steps } = watchAll(cases[0]!.start);
    expect(steps.some((s) => s.kind === 'ACTION' && s.events.length > 0)).toBe(true);
    for (const s of steps) {
      if (s.kind === 'ACTION') expect(s.playerId).not.toBe('P0'); // the eliminated human never acts
    }
  });

  it('both modes refuse to run when no decision is pending', () => {
    const m = createMatch(
      [
        { id: 'P0', name: 'You', isHuman: true },
        { id: 'P1', name: 'B', isHuman: false },
      ],
      1,
    );
    if (!m.ok) throw new Error();
    const s = createAutoSession(m.value, 1);
    expect(beginWatch(s)).toEqual({ ok: false, error: { code: 'NO_HUMAN_DECISION_PENDING' } });
    expect(skipToResult(s)).toEqual({
      kind: 'RESOLVE_ERROR',
      error: { code: 'NO_HUMAN_DECISION_PENDING' },
    });
  });
});
