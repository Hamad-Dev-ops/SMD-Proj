import {
  createDeck,
  DECK_SIZE,
  describeCard,
  getCardById,
  isAce,
  isAceOfSpades,
  isCounterAce,
  isEight,
  isJack,
  isNeutralStartingCard,
  isRank,
  isSevenOfHearts,
  isSpecialCard,
  isSuit,
  isTwo,
  isValidCard,
  isWildCard,
  RANKS,
  shortLabel,
  specialKindOf,
  STANDARD_DECK,
  SUITS,
  type Card,
} from '@/engine';

const card = (id: string): Card => {
  const c = getCardById(id);
  if (!c) throw new Error(`unknown test card ${id}`);
  return c;
};

describe('R-03 standard deck', () => {
  const deck = createDeck();

  it('contains exactly 52 cards', () => {
    expect(deck).toHaveLength(52);
    expect(DECK_SIZE).toBe(52);
  });

  it.each(SUITS)('suit %s has 13 cards, one of each rank', (suit) => {
    const ofSuit = deck.filter((c) => c.suit === suit);
    expect(ofSuit).toHaveLength(13);
    expect(new Set(ofSuit.map((c) => c.rank))).toEqual(new Set(RANKS));
  });

  it.each(RANKS)('rank %s appears exactly four times', (rank) => {
    expect(deck.filter((c) => c.rank === rank)).toHaveLength(4);
  });

  it('has four Aces, Jacks, 2s and 8s', () => {
    expect(deck.filter(isAce)).toHaveLength(4);
    expect(deck.filter(isJack)).toHaveLength(4);
    expect(deck.filter(isTwo)).toHaveLength(4);
    expect(deck.filter(isEight)).toHaveLength(4);
  });

  it('has unique, stable identities consistent with rank + suit', () => {
    expect(new Set(deck.map((c) => c.id)).size).toBe(52);
    expect(deck.every(isValidCard)).toBe(true);
    expect(card('10H')).toMatchObject({ rank: '10', suit: 'hearts' });
    expect(card('AS')).toMatchObject({ rank: 'A', suit: 'spades' });
  });

  it('covers every suit × rank combination (no jokers)', () => {
    for (const suit of SUITS) {
      for (const rank of RANKS) {
        expect(deck.some((c) => c.suit === suit && c.rank === rank)).toBe(true);
      }
    }
  });

  it('is deterministic (same canonical order every time)', () => {
    expect(createDeck().map((c) => c.id)).toEqual(createDeck().map((c) => c.id));
  });

  it('returns a fresh array; the template cannot be mutated', () => {
    const a = createDeck();
    a.reverse().pop();
    expect(createDeck()).toHaveLength(52);
    expect(STANDARD_DECK).toHaveLength(52);
    expect(Object.isFrozen(STANDARD_DECK)).toBe(true);
    expect(Object.isFrozen(STANDARD_DECK[0])).toBe(true);
    expect(() => (STANDARD_DECK as Card[]).pop()).toThrow();
  });

  it('getCardById returns the canonical object or undefined', () => {
    expect(getCardById('QD')).toBe(STANDARD_DECK.find((c) => c.id === 'QD'));
    expect(getCardById('1H')).toBeUndefined();
    expect(getCardById('JOKER')).toBeUndefined();
  });
});

describe('card validation helpers', () => {
  it('isSuit / isRank accept only known values', () => {
    expect(isSuit('hearts')).toBe(true);
    expect(isSuit('Hearts')).toBe(false);
    expect(isSuit(1)).toBe(false);
    expect(isRank('10')).toBe(true);
    expect(isRank('1')).toBe(false);
    expect(isRank('Joker')).toBe(false);
  });

  it('isValidCard rejects malformed cards', () => {
    expect(isValidCard(null)).toBe(false);
    expect(isValidCard({ id: 'AH', suit: 'hearts' })).toBe(false);
    expect(isValidCard({ id: 'AH', suit: 'spades', rank: 'A' })).toBe(false); // id/suit mismatch
    expect(isValidCard({ id: 'XH', suit: 'hearts', rank: 'X' })).toBe(false);
    expect(isValidCard({ id: 'AH', suit: 'hearts', rank: 'A' })).toBe(true);
  });
});

describe('special-card classification (R-08 … R-13)', () => {
  it('identifies the Ace of Spades and 7 of Hearts uniquely', () => {
    const deck = createDeck();
    expect(deck.filter(isAceOfSpades).map((c) => c.id)).toEqual(['AS']);
    expect(deck.filter(isSevenOfHearts).map((c) => c.id)).toEqual(['7H']);
  });

  it('other 7s and Aces are not the special 7♥ / A♠', () => {
    expect(isSevenOfHearts(card('7S'))).toBe(false);
    expect(isAceOfSpades(card('AH'))).toBe(false);
    expect(isCounterAce(card('AH'))).toBe(true);
    expect(isCounterAce(card('AS'))).toBe(false);
  });

  it.each([
    ['JH', 'jack'],
    ['JS', 'jack'],
    ['7H', 'sevenOfHearts'],
    ['2C', 'two'],
    ['8D', 'eight'],
    ['AS', 'aceOfSpades'],
    ['AD', 'counterAce'],
    ['7C', null],
    ['9H', null],
    ['10S', null],
    ['QD', null],
    ['KC', null],
  ] as const)('specialKindOf(%s) = %s', (id, kind) => {
    expect(specialKindOf(card(id))).toBe(kind);
    expect(isSpecialCard(card(id))).toBe(kind !== null);
  });

  it('there are 17 special cards: 4 J, 4 two, 4 eight, 4 A, 7♥', () => {
    expect(createDeck().filter(isSpecialCard)).toHaveLength(17);
  });

  it('wild cards are the four Jacks and the 7♥', () => {
    expect(
      createDeck()
        .filter(isWildCard)
        .map((c) => c.id)
        .sort(),
    ).toEqual(['7H', 'JC', 'JD', 'JH', 'JS']);
  });

  it('R-05: 2s, Jacks, all Aces and 7♥ are not neutral; 8s and 7♠ are', () => {
    for (const id of ['2H', 'JD', 'AC', 'AS', '7H'])
      expect(isNeutralStartingCard(card(id))).toBe(false);
    for (const id of ['8S', '7S', '3D', 'KH', '10C'])
      expect(isNeutralStartingCard(card(id))).toBe(true);
    expect(createDeck().filter(isNeutralStartingCard)).toHaveLength(52 - 13);
  });

  it('describes cards for accessibility', () => {
    expect(describeCard(card('QH'))).toBe('Queen of Hearts');
    expect(describeCard(card('10S'))).toBe('Ten of Spades');
    expect(shortLabel(card('AS'))).toBe('A♠');
  });
});
