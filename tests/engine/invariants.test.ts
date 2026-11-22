import {
  assertCardIntegrity,
  createDeck,
  createSeededRng,
  dealLocations,
  dealNewRound,
  describeIssue,
  validateCardIntegrity,
  validateDeck,
  type Card,
} from '@/engine';

describe('card integrity validation', () => {
  it('accepts a full deck split across several locations', () => {
    const deck = createDeck();
    const report = validateCardIntegrity([
      { name: 'hand:0', cards: deck.slice(0, 7) },
      { name: 'drawPile', cards: deck.slice(7, 51) },
      { name: 'discardPile', cards: deck.slice(51) },
    ]);
    expect(report).toEqual({ ok: true, issues: [] });
  });

  it('accepts a real deal', () => {
    const deal = dealNewRound(5, createSeededRng(3));
    if (!deal.ok) throw new Error('deal failed');
    expect(validateCardIntegrity(dealLocations(deal.value)).ok).toBe(true);
  });

  it('detects a missing card', () => {
    const deck = createDeck().filter((c) => c.id !== '7H');
    const report = validateDeck(deck);
    expect(report.ok).toBe(false);
    expect(report.issues).toContainEqual({ kind: 'MISSING_CARD', cardId: '7H' });
    expect(report.issues).toContainEqual({ kind: 'WRONG_TOTAL', expected: 52, actual: 51 });
  });

  it('detects a card duplicated across locations and names both locations', () => {
    const deck = createDeck();
    const as = deck.find((c) => c.id === 'AS') as Card;
    const report = validateCardIntegrity([
      { name: 'hand:1', cards: [as] },
      { name: 'drawPile', cards: deck },
    ]);
    expect(report.ok).toBe(false);
    expect(report.issues).toContainEqual({
      kind: 'DUPLICATE_CARD',
      cardId: 'AS',
      locations: ['hand:1', 'drawPile'],
    });
  });

  it('detects duplicate-replaces-missing (52 entries but wrong set)', () => {
    const deck = createDeck();
    deck[0] = deck[1] as Card; // AH replaced by a second 2H
    const report = validateDeck(deck);
    expect(report.issues).toEqual(
      expect.arrayContaining([
        { kind: 'DUPLICATE_CARD', cardId: '2H', locations: ['deck', 'deck'] },
        { kind: 'MISSING_CARD', cardId: 'AH' },
      ]),
    );
    expect(report.issues.some((i) => i.kind === 'WRONG_TOTAL')).toBe(false);
  });

  it('detects invalid cards with their location and index', () => {
    const deck: unknown[] = createDeck();
    deck.push({ id: 'JOKER', suit: 'none', rank: 'Joker' });
    deck.push({ id: 'AH', suit: 'spades', rank: 'A' });
    const report = validateCardIntegrity([{ name: 'drawPile', cards: deck }]);
    expect(report.issues).toContainEqual({
      kind: 'INVALID_CARD',
      location: 'drawPile',
      index: 52,
      value: { id: 'JOKER', suit: 'none', rank: 'Joker' },
    });
    expect(report.issues.filter((i) => i.kind === 'INVALID_CARD')).toHaveLength(2);
    expect(report.issues).toContainEqual({ kind: 'WRONG_TOTAL', expected: 52, actual: 54 });
  });

  it('produces readable messages and a throwing assertion for tests/dev', () => {
    const deck = createDeck().slice(1);
    expect(() => assertCardIntegrity([{ name: 'deck', cards: deck }])).toThrow(/Missing card AH/);
    expect(describeIssue({ kind: 'DUPLICATE_CARD', cardId: '2H', locations: ['a', 'b'] })).toBe(
      'Duplicate card 2H in a, b',
    );
    expect(() => assertCardIntegrity([{ name: 'deck', cards: createDeck() }])).not.toThrow();
  });
});
