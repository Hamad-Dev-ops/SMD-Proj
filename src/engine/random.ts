/**
 * Randomness for the engine.
 *
 * The engine never uses an uncontrolled random source (Math.random is
 * banned in src/engine by ESLint). Every function that needs randomness
 * takes an injectable `Rng`, so tests can pass a seeded generator and get
 * exactly reproducible results, while the app layer can supply a seed
 * from wherever it likes.
 */

/** A random source returning floats uniformly distributed in [0, 1). */
export type Rng = () => number;

/**
 * Seeded PRNG: mulberry32 (32-bit state, period 2^32). Small, fast and
 * statistically adequate for shuffling cards in a game. Not cryptographic.
 *
 * The same seed always yields the same sequence on every JS engine,
 * because it only uses 32-bit integer arithmetic (Math.imul, >>>).
 */
export function createSeededRng(seed: number): Rng {
  return createStatefulRng(seedToRngState(seed)).next;
}

/** Convert a user seed into a 32-bit generator state (validates the seed). */
export function seedToRngState(seed: number): number {
  if (!Number.isFinite(seed)) {
    throw new RangeError(`Seed must be a finite number, got ${seed}`);
  }
  return Math.trunc(seed) >>> 0;
}

/**
 * One mulberry32 step as a pure function: given a 32-bit state, return the
 * next float in [0, 1) and the next state. Phase 3 stores this state in the
 * (serialisable, immutable) GameState so reshuffles stay reproducible.
 */
export function mulberry32Step(state: number): { value: number; state: number } {
  const next = (state + 0x6d2b79f5) >>> 0;
  let t = next;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return { value: ((t ^ (t >>> 14)) >>> 0) / 4294967296, state: next };
}

export interface StatefulRng {
  /** Draw the next float in [0, 1). */
  readonly next: Rng;
  /** Current 32-bit state; feeding it to createStatefulRng resumes the sequence. */
  readonly state: () => number;
}

/** A local, resumable generator. Same sequence as createSeededRng for the same start. */
export function createStatefulRng(initialState: number): StatefulRng {
  let state = initialState >>> 0;
  return {
    next: () => {
      const step = mulberry32Step(state);
      state = step.state;
      return step.value;
    },
    state: () => state,
  };
}

/**
 * Uniform integer in [0, maxExclusive).
 * Throws on a misbehaving Rng (a programming error, not a game condition).
 */
export function randomInt(rng: Rng, maxExclusive: number): number {
  if (!Number.isInteger(maxExclusive) || maxExclusive <= 0) {
    throw new RangeError(`maxExclusive must be a positive integer, got ${maxExclusive}`);
  }
  const r = rng();
  if (!(r >= 0 && r < 1)) {
    throw new RangeError(`Rng must return a number in [0, 1), got ${r}`);
  }
  return Math.floor(r * maxExclusive);
}

/**
 * Fisher–Yates (Durstenfeld) shuffle. Returns a NEW array; the input is
 * never mutated.
 *
 * Walk i from the last index down to 1 and swap element i with a uniformly
 * chosen j in [0, i]. Every one of the n! permutations is equally likely
 * (given a uniform Rng). The common "swap with any j in [0, n)" variant is
 * biased; this loop deliberately uses the inclusive range [0, i].
 */
export function shuffle<T>(items: readonly T[], rng: Rng): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = randomInt(rng, i + 1);
    const tmp = result[i] as T;
    result[i] = result[j] as T;
    result[j] = tmp;
  }
  return result;
}
