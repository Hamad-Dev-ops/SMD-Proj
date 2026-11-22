import { createDeck, createSeededRng, randomInt, shuffle, validateDeck, type Rng } from '@/engine';

const ids = (cards: { id: string }[]) => cards.map((c) => c.id);

describe('createSeededRng', () => {
  it('is reproducible: the same seed yields the same sequence', () => {
    const a = createSeededRng(1234);
    const b = createSeededRng(1234);
    const seqA = Array.from({ length: 20 }, () => a());
    const seqB = Array.from({ length: 20 }, () => b());
    expect(seqA).toEqual(seqB);
  });

  it('different seeds yield different sequences', () => {
    const a = createSeededRng(1);
    const b = createSeededRng(2);
    expect(Array.from({ length: 5 }, () => a())).not.toEqual(Array.from({ length: 5 }, () => b()));
  });

  it('returns floats in [0, 1)', () => {
    const rng = createSeededRng(99);
    for (let i = 0; i < 10_000; i++) {
      const r = rng();
      expect(r).toBeGreaterThanOrEqual(0);
      expect(r).toBeLessThan(1);
    }
  });

  it('rejects non-finite seeds', () => {
    expect(() => createSeededRng(NaN)).toThrow(RangeError);
    expect(() => createSeededRng(Infinity)).toThrow(RangeError);
  });
});

describe('randomInt', () => {
  it('rejects bad bounds and misbehaving Rngs', () => {
    const rng = createSeededRng(1);
    expect(() => randomInt(rng, 0)).toThrow(RangeError);
    expect(() => randomInt(rng, 2.5)).toThrow(RangeError);
    expect(() => randomInt(() => 1, 10)).toThrow(RangeError);
    expect(() => randomInt(() => -0.1, 10)).toThrow(RangeError);
    expect(() => randomInt(() => NaN, 10)).toThrow(RangeError);
  });

  it('maps the Rng range onto [0, n)', () => {
    expect(randomInt(() => 0, 7)).toBe(0);
    expect(randomInt(() => 0.999999, 7)).toBe(6);
  });
});

describe('Fisher–Yates shuffle', () => {
  it('preserves all 52 cards (a permutation)', () => {
    const shuffled = shuffle(createDeck(), createSeededRng(7));
    expect(shuffled).toHaveLength(52);
    expect(validateDeck(shuffled).ok).toBe(true);
    expect(new Set(ids(shuffled))).toEqual(new Set(ids(createDeck())));
  });

  it('does not mutate its input', () => {
    const deck = createDeck();
    const before = ids(deck);
    shuffle(deck, createSeededRng(7));
    expect(ids(deck)).toEqual(before);
  });

  it('is reproducible with the same seed', () => {
    const a = shuffle(createDeck(), createSeededRng(2026));
    const b = shuffle(createDeck(), createSeededRng(2026));
    expect(ids(a)).toEqual(ids(b));
  });

  it('different seeds give different orders, and actually reorder the deck', () => {
    const a = shuffle(createDeck(), createSeededRng(1));
    const b = shuffle(createDeck(), createSeededRng(2));
    expect(ids(a)).not.toEqual(ids(b));
    expect(ids(a)).not.toEqual(ids(createDeck()));
  });

  it('handles empty and single-element arrays', () => {
    expect(shuffle([], createSeededRng(1))).toEqual([]);
    expect(shuffle(['x'], createSeededRng(1))).toEqual(['x']);
  });

  it('uses exactly n − 1 random draws with the inclusive [0, i] range', () => {
    const calls: number[] = [];
    const recording: Rng = () => {
      calls.push(0);
      return 0; // always pick j = 0
    };
    // With j = 0 every step: [a,b,c,d] → i=3 swap(3,0) → [d,b,c,a]; i=2 swap(2,0) → [c,b,d,a]; i=1 swap(1,0) → [b,c,d,a]
    expect(shuffle(['a', 'b', 'c', 'd'], recording)).toEqual(['b', 'c', 'd', 'a']);
    expect(calls).toHaveLength(3);
  });

  it('is unbiased: all 6 permutations of 3 items are ~equally likely (seeded, deterministic)', () => {
    const rng = createSeededRng(42);
    const counts = new Map<string, number>();
    const N = 60_000;
    for (let i = 0; i < N; i++) {
      const key = shuffle([1, 2, 3], rng).join('');
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    expect(counts.size).toBe(6);
    for (const n of counts.values()) {
      expect(Math.abs(n - N / 6) / (N / 6)).toBeLessThan(0.05);
    }
  });
});
