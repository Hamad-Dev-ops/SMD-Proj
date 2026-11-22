import {
  cardPoints,
  createDeck,
  handPoints,
  scoreRound,
  STANDARD_DECK,
  type Card,
  type GameState,
} from '@/engine';

import { act, card, makeState, pass, play } from './helpers';

const ids = (xs: string[]) => xs.map(card);

describe('R-17 card values', () => {
  it.each([
    ['7H', 100],
    ['AS', 100],
    ['2H', 30],
    ['2S', 30],
    ['JD', 30],
    ['JC', 30],
    ['8S', 30],
    ['8H', 30],
    ['AH', 20],
    ['AD', 20],
    ['AC', 20],
    ['10S', 10],
    ['QH', 10],
    ['KD', 10],
    ['3C', 5],
    ['4D', 5],
    ['5H', 5],
    ['6S', 5],
    ['9C', 5],
    ['7S', 5], // "the other 7s"
    ['7D', 5],
    ['7C', 5],
  ])('%s scores %i', (id, points) => {
    expect(cardPoints(card(id))).toBe(points);
  });

  it('every one of the 52 cards has a value in the table, totalling 855', () => {
    // 7♥+A♠ 200, 2/J/8 ×12 = 360, other Aces 60, 10/Q/K ×12 = 120, 23 others ×5 = 115.
    expect(handPoints(createDeck())).toBe(855);
    const byValue = new Map<number, number>();
    for (const c of STANDARD_DECK)
      byValue.set(cardPoints(c), (byValue.get(cardPoints(c)) ?? 0) + 1);
    expect(Object.fromEntries(byValue)).toEqual({ 100: 2, 30: 12, 20: 3, 10: 12, 5: 23 });
  });

  it('sums multiple cards, matching the official example (A♠ + J♦ + 4♣ = 135)', () => {
    expect(handPoints(ids(['AS', 'JD', '4C']))).toBe(135);
    expect(handPoints(ids(['7H', 'AS', '2C', 'AH', 'KD', '3S']))).toBe(
      100 + 100 + 30 + 20 + 10 + 5,
    );
  });

  it('an empty hand scores 0', () => {
    expect(handPoints([] as Card[])).toBe(0);
  });
});

const over = (s: GameState) => {
  const r = scoreRound(s);
  if (!r.ok) throw new Error(JSON.stringify(r.error));
  return r.value;
};

describe('scoreRound', () => {
  it('normal ending: the player who went out scores 0, the others score their own hands', () => {
    const s0 = makeState({ hands: [['5S'], ['AS', 'JD', '4C'], ['KH']], discard: ['9S'] });
    const r = over(act(s0, play(0, '5S')));
    expect(r).toEqual({
      roundNumber: 1,
      reason: 'EMPTIED_HAND',
      winnerId: 'P0',
      scores: [
        { playerId: 'P0', points: 0, cardIds: [] },
        { playerId: 'P1', points: 135, cardIds: ['AS', 'JD', '4C'] },
        { playerId: 'P2', points: 10, cardIds: ['KH'] },
      ],
    });
  });

  it('7♥ ending: the winner still scores the cards left in hand (R-09a)', () => {
    const s0 = makeState({
      hands: [
        ['7H', 'AS', '2D'],
        ['5C', '6C'],
      ],
      discard: ['9S'],
    });
    const r = over(act(s0, play(0, '7H')));
    expect(r.reason).toBe('SEVEN_OF_HEARTS');
    expect(r.winnerId).toBe('P0');
    expect(r.scores).toEqual([
      { playerId: 'P0', points: 130, cardIds: ['AS', '2D'] },
      { playerId: 'P1', points: 10, cardIds: ['5C', '6C'] },
    ]);
  });

  it('cards drawn by the target of a final-card penalty count for the target, not the winner', () => {
    const s0 = makeState({
      hands: [['2S'], ['5C']],
      discard: ['9S'],
      drawPile: ['KD', 'QD'],
      rest: 'discardBottom',
    });
    const r = over(act(s0, play(0, '2S')));
    expect(r.scores).toEqual([
      { playerId: 'P0', points: 0, cardIds: [] },
      { playerId: 'P1', points: 5 + 10 + 10, cardIds: ['5C', 'QD', 'KD'] },
    ]);
  });

  it('discard and draw piles are never scored', () => {
    const s0 = makeState({ hands: [['5S'], ['5C']], discard: ['9S'] });
    const r = over(act(s0, play(0, '5S')));
    const total = r.scores.reduce((n, x) => n + x.points, 0);
    expect(total).toBe(5); // only P1's 5♣, though 50 cards remain in the piles
  });

  it('BLOCKED ending: no winner and every participant scores their hand (D-16d)', () => {
    const s0 = makeState({
      hands: [['3D'], ['5H']],
      discard: ['9S'],
      drawPile: [],
      rest: 1,
      counter: 1,
    });
    const r = over(act(s0, pass(0)));
    expect(r.reason).toBe('BLOCKED');
    expect(r.winnerId).toBeNull();
    expect(r.scores[0]).toEqual({ playerId: 'P0', points: 5, cardIds: ['3D'] });
    expect(r.scores[1]!.points).toBe(855 - 5 - 5); // everything except 3♦ and the top 9♠
  });

  it('eliminated players are not scored', () => {
    const s0 = makeState({ hands: [['5S'], [], ['KC']], discard: ['9S'], eliminated: [1] });
    const r = over(act(s0, play(0, '5S')));
    expect(r.scores.map((x) => x.playerId)).toEqual(['P0', 'P2']);
  });

  it('rejects a round that is still in progress', () => {
    expect(scoreRound(makeState({ hands: [['5S'], ['KC']], discard: ['9S'] }))).toEqual({
      ok: false,
      error: { code: 'ROUND_NOT_OVER' },
    });
  });
});
