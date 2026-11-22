import {
  createDeck,
  createSeededRng,
  dealFromDeck,
  dealLocations,
  dealNewRound,
  getCardById,
  HAND_SIZE,
  isNeutralStartingCard,
  isSpecialCard,
  validateCardIntegrity,
  validateDeal,
  type Card,
  type InitialDeal,
} from '@/engine';

const card = (id: string): Card => getCardById(id) as Card;

function expectOk(result: ReturnType<typeof dealFromDeck>): InitialDeal {
  if (!result.ok) throw new Error(`deal failed: ${JSON.stringify(result.error)}`);
  return result.value;
}

/** Build a deck whose BOTTOM (index 0…) is `bottomIds`, followed by the rest in canonical order. */
function deckWithBottom(bottomIds: string[]): Card[] {
  const bottom = bottomIds.map(card);
  const rest = createDeck().filter((c) => !bottomIds.includes(c.id));
  return [...bottom, ...rest];
}

describe('R-02 / R-04 dealing', () => {
  it.each([2, 3, 4, 5, 6])(
    '%i players: 7 cards each, 1 discard, rest in draw pile, all 52 accounted for',
    (n) => {
      const deal = expectOk(dealNewRound(n, createSeededRng(100 + n)));
      expect(deal.hands).toHaveLength(n);
      deal.hands.forEach((h) => expect(h).toHaveLength(HAND_SIZE));
      expect(deal.discardPile).toHaveLength(1);
      expect(deal.drawPile).toHaveLength(52 - 7 * n - 1);
      expect(validateCardIntegrity(dealLocations(deal)).ok).toBe(true);
      expect(validateDeal(deal)).toEqual({ ok: true, problems: [] });
    },
  );

  it('two players: 14 dealt, 37 in the draw pile', () => {
    const deal = expectOk(dealNewRound(2, createSeededRng(1)));
    expect(deal.drawPile).toHaveLength(37);
  });

  it('six players: 42 dealt, 9 in the draw pile', () => {
    const deal = expectOk(dealNewRound(6, createSeededRng(1)));
    expect(deal.drawPile).toHaveLength(9);
  });

  it('deals round-robin from the top (end) of the deck, seat 0 first', () => {
    // Canonical deck ends …JS, QS, KS — so KS is the top card.
    const deal = expectOk(dealFromDeck(createDeck(), 2));
    expect(deal.hands[0]?.[0]?.id).toBe('KS');
    expect(deal.hands[1]?.[0]?.id).toBe('QS');
    expect(deal.hands[0]?.[1]?.id).toBe('JS');
  });

  it('is deterministic for the same seed and differs for other seeds', () => {
    const ids = (d: InitialDeal) =>
      JSON.stringify([d.hands.map((h) => h.map((c) => c.id)), d.discardPile[0]?.id]);
    const a = expectOk(dealNewRound(4, createSeededRng(77)));
    const b = expectOk(dealNewRound(4, createSeededRng(77)));
    const c = expectOk(dealNewRound(4, createSeededRng(78)));
    expect(ids(a)).toBe(ids(b));
    expect(ids(a)).not.toBe(ids(c));
  });

  it('does not mutate the input deck', () => {
    const deck = createDeck();
    const before = deck.map((c) => c.id);
    dealFromDeck(deck, 3);
    expect(deck.map((c) => c.id)).toEqual(before);
  });
});

describe('R-05 neutral starting card', () => {
  it('property: over 2,000 seeded deals (2–6 players) the starting card is never 2/J/A/7♥', () => {
    for (let seed = 0; seed < 2000; seed++) {
      const n = 2 + (seed % 5);
      const result = dealNewRound(n, createSeededRng(seed));
      if (!result.ok) {
        expect(result.error.code).toBe('NO_NEUTRAL_STARTING_CARD');
        continue;
      }
      const top = result.value.discardPile[0] as Card;
      expect(isNeutralStartingCard(top)).toBe(true);
      expect(validateDeal(result.value).ok).toBe(true);
    }
  });

  it('a special top card is moved to the bottom and the next card turned up', () => {
    // 6 players take indices 10…51; index 9 (2♥) is the top, then index 8 (5♣).
    const deck = deckWithBottom(['3D', '4D', '5D', '6D', '9D', '10D', 'QD', 'KD', '5C', '2H']);
    const deal = expectOk(dealFromDeck(deck, 6));
    expect(deal.discardPile.map((c) => c.id)).toEqual(['5C']);
    expect(deal.drawPile[0]?.id).toBe('2H'); // now at the bottom
    expect(deal.drawPile).toHaveLength(9);
    expect(validateDeal(deal).ok).toBe(true);
  });

  it('cycles past several special cards in a row', () => {
    const deck = deckWithBottom(['3D', '4D', '5D', '6D', '9D', '10D', '9C', '7H', 'AS', 'JH']);
    const deal = expectOk(dealFromDeck(deck, 6));
    expect(deal.discardPile[0]?.id).toBe('9C');
    // JH, AS, 7H were each moved to the bottom in turn, so the bottom now reads 7H, AS, JH.
    expect(deal.drawPile.slice(0, 3).map((c) => c.id)).toEqual(['7H', 'AS', 'JH']);
  });

  it('an 8 is a valid starting card (not excluded by R-05)', () => {
    const deck = deckWithBottom(['3D', '4D', '5D', '6D', '9D', '10D', 'QD', 'KD', '9C', '8H']);
    const deal = expectOk(dealFromDeck(deck, 6));
    expect(deal.discardPile[0]?.id).toBe('8H');
  });

  it('returns NO_NEUTRAL_STARTING_CARD instead of an invalid deal when only special cards remain', () => {
    // 10 cards remain after a 6-player deal, all of them 2/J/A/7♥.
    const specials = ['2H', '2D', '2C', '2S', 'JH', 'JD', 'JC', 'AH', 'AS', '7H'];
    expect(specials.map(card).every(isSpecialCard)).toBe(true);
    const result = dealFromDeck(deckWithBottom(specials), 6);
    expect(result).toEqual({
      ok: false,
      error: { code: 'NO_NEUTRAL_STARTING_CARD', drawPileSize: 10 },
    });
  });
});

describe('invalid input is rejected', () => {
  it.each([0, 1, 7, 10, -2, 2.5, NaN])('player count %p is rejected', (n) => {
    const result = dealNewRound(n, createSeededRng(1));
    expect(result.ok).toBe(false);
    if (!result.ok)
      expect(result.error).toMatchObject({ code: 'INVALID_PLAYER_COUNT', min: 2, max: 6 });
  });

  it('an incomplete deck is rejected', () => {
    const result = dealFromDeck(createDeck().slice(1), 2);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('INVALID_DECK');
      expect(result.error).toMatchObject({
        issues: expect.arrayContaining([{ kind: 'MISSING_CARD', cardId: 'AH' }]),
      });
    }
  });

  it('a deck with a duplicated card is rejected', () => {
    const deck = createDeck();
    deck[1] = deck[0] as Card;
    const result = dealFromDeck(deck, 2);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('INVALID_DECK');
  });
});

describe('validateDeal catches structural problems', () => {
  it('reports wrong hand size, missing discard and non-neutral start', () => {
    const good = expectOk(dealNewRound(2, createSeededRng(5)));
    const shortHand: InitialDeal = {
      ...good,
      hands: [good.hands[0]!.slice(1), good.hands[1]!],
      drawPile: [...good.drawPile, good.hands[0]![0]!],
    };
    expect(validateDeal(shortHand).problems).toContain('hand:0 has 6 cards, expected 7');

    const special = good.drawPile.find((c) => !isNeutralStartingCard(c)) as Card;
    const swapped: InitialDeal = {
      ...good,
      drawPile: good.drawPile.map((c) => (c.id === special.id ? (good.discardPile[0] as Card) : c)),
      discardPile: [special],
    };
    expect(validateDeal(swapped).problems).toEqual([
      `Starting card ${special.id} is not neutral (R-05)`,
    ]);
  });
});
