import {
  createInitialRound,
  createSeededRng,
  createStatefulRng,
  createDeck,
  dealWithRedeal,
  getCardById,
  isNeutralStartingCard,
  mulberry32Step,
  seedToRngState,
  validateGameState,
  type Card,
  type PlayerSetup,
  type Rng,
} from '@/engine';

const setupOf = (n: number): PlayerSetup[] =>
  Array.from({ length: n }, (_, i) => ({
    id: `P${i}`,
    name: i === 0 ? 'You' : `Bot ${i}`,
    isHuman: i === 0,
  }));

function round(n: number, seed: number) {
  const r = createInitialRound(setupOf(n), seed);
  if (!r.ok) throw new Error(JSON.stringify(r.error));
  return r.value;
}

describe('createInitialRound', () => {
  it.each([2, 3, 4, 5, 6])('%i players: 7 cards each, valid state, human starts (D-15)', (n) => {
    const s = round(n, 42 + n);
    expect(s.status).toBe('IN_PROGRESS');
    expect(s.players).toHaveLength(n);
    s.players.forEach((p, i) => {
      expect(p.hand).toHaveLength(7);
      expect(p.seat).toBe(i);
      expect(p.eliminated).toBe(false);
    });
    expect(s.drawPile).toHaveLength(52 - 7 * n - 1);
    expect(s.discardPile).toHaveLength(1);
    expect(s.currentPlayerId).toBe('P0');
    expect(s.direction).toBe('CLOCKWISE');
    expect(s.pending).toBeNull();
    expect(s.activeSuit).toBeNull();
    expect(s.consecutiveNoProgressCount).toBe(0);
    expect(validateGameState(s)).toEqual({ ok: true, problems: [] });
  });

  it('starts on a neutral card (R-05) across many seeds; a starting 8 creates no skip (D-04)', () => {
    let eights = 0;
    for (let seed = 0; seed < 500; seed++) {
      const s = round(2 + (seed % 5), seed);
      const start = s.discardPile[0] as Card;
      expect(isNeutralStartingCard(start)).toBe(true);
      expect(s.pending).toBeNull();
      if (start.rank === '8') {
        eights++;
        expect(s.currentPlayerId).toBe('P0');
      }
    }
    expect(eights).toBeGreaterThan(0); // the 8 case was actually exercised
  });

  it('the human starts even when not in seat 0', () => {
    const setup: PlayerSetup[] = [
      { id: 'bot-a', name: 'A', isHuman: false },
      { id: 'me', name: 'Me', isHuman: true },
      { id: 'bot-b', name: 'B', isHuman: false },
    ];
    const r = createInitialRound(setup, 1);
    expect(r.ok && r.value.currentPlayerId).toBe('me');
  });

  it('is deterministic for a seed and logs ROUND_STARTED', () => {
    expect(JSON.stringify(round(4, 99))).toBe(JSON.stringify(round(4, 99)));
    expect(JSON.stringify(round(4, 99))).not.toBe(JSON.stringify(round(4, 100)));
    expect(round(3, 5).log[0]).toMatchObject({
      type: 'ROUND_STARTED',
      roundNumber: 1,
      starterId: 'P0',
      redeals: 0,
    });
  });

  it.each([
    [[], 'A game needs 2 to 6 players'],
    [setupOf(1), 'A game needs 2 to 6 players'],
    [setupOf(7), 'A game needs 2 to 6 players'],
    [
      [
        { id: 'a', name: 'A', isHuman: true },
        { id: 'a', name: 'B', isHuman: false },
      ],
      'Duplicate player id a',
    ],
    [
      [
        { id: 'a', name: 'A', isHuman: false },
        { id: 'b', name: 'B', isHuman: false },
      ],
      'Exactly one human player is required (found 0)',
    ],
    [
      [
        { id: 'a', name: 'A', isHuman: true },
        { id: 'b', name: 'B', isHuman: true },
      ],
      'Exactly one human player is required (found 2)',
    ],
    [
      [
        { id: '', name: 'A', isHuman: true },
        { id: 'b', name: 'B', isHuman: false },
      ],
      'Every player needs an id',
    ],
  ] as [PlayerSetup[], string][])('rejects invalid setup %#', (setup, detail) => {
    expect(createInitialRound(setup, 1)).toEqual({
      ok: false,
      error: { code: 'INVALID_SETUP', detail },
    });
  });
});

/**
 * Build an Rng that makes Fisher–Yates produce `target` from the canonical
 * deck, then continues with a seeded generator.
 */
function rngProducing(target: readonly Card[], thenSeed: number): Rng {
  const work = createDeck();
  const values: number[] = [];
  for (let i = work.length - 1; i > 0; i--) {
    const j = work.findIndex((c) => c.id === target[i]!.id);
    values.push((j + 0.5) / (i + 1));
    [work[i], work[j]] = [work[j]!, work[i]!];
  }
  const fallback = createSeededRng(thenSeed);
  let k = 0;
  return () => (k < values.length ? values[k++]! : fallback());
}

describe('D-23 re-deal when no neutral starting card exists', () => {
  // A deck whose bottom 10 cards (left after a 6-player deal) are all 2/J/A/7♥.
  const specials = ['2H', '2D', '2C', '2S', 'JH', 'JD', 'JC', 'AH', 'AS', '7H'];
  const deadDeck = [
    ...specials.map((id) => getCardById(id) as Card),
    ...createDeck().filter((c) => !specials.includes(c.id)),
  ];

  it('the scripted Rng really produces the dead deal first', () => {
    const r = dealWithRedeal(6, rngProducing(deadDeck, 7), 1);
    expect(r).toEqual({
      ok: false,
      error: { code: 'DEAL_FAILED', detail: 'No neutral starting card after 1 deals' },
    });
  });

  it('re-deals with a fresh shuffle and reports the re-deal count', () => {
    const r = dealWithRedeal(6, rngProducing(deadDeck, 7));
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.value.redeals).toBe(1);
      expect(isNeutralStartingCard(r.value.deal.discardPile[0] as Card)).toBe(true);
    }
  });

  it('never manufactures a card: a non-neutral deck always errors rather than succeeding', () => {
    const always = rngProducing(deadDeck, 7);
    let calls = 0;
    const replay: Rng = () => {
      calls++;
      return always();
    };
    expect(dealWithRedeal(6, replay, 1).ok).toBe(false);
    expect(calls).toBe(51); // exactly one shuffle consumed
  });
});

describe('stateful RNG (used for in-round reshuffles)', () => {
  it('matches createSeededRng exactly and can be resumed from its state', () => {
    const a = createSeededRng(2026);
    const b = createStatefulRng(seedToRngState(2026));
    const seqA = Array.from({ length: 10 }, () => a());
    const seqB = Array.from({ length: 5 }, () => b.next());
    const resumed = createStatefulRng(b.state());
    seqB.push(...Array.from({ length: 5 }, () => resumed.next()));
    expect(seqB).toEqual(seqA);
    expect(mulberry32Step(seedToRngState(2026)).value).toBe(seqA[0]);
  });
});
