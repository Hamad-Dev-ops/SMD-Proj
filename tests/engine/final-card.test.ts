import type { GameState } from '@/engine';

import { act, eventsOf, handIds, makeState, play, reject } from './helpers';

const outcomeOf = (s: GameState) => (s.status === 'ROUND_OVER' ? s.outcome : null);

describe('final-card behaviour (R-16, R-16a, D-05 … D-09)', () => {
  it('a final ordinary card ends the round with the player as winner', () => {
    const s = act(makeState({ hands: [['5S'], ['3C', 'KC']], discard: ['9S'] }), play(0, '5S'));
    expect(outcomeOf(s)).toEqual({ reason: 'EMPTIED_HAND', winnerId: 'P0' });
    expect(eventsOf(s, 'PENALTY_DRAWN')).toEqual([]);
    expect(eventsOf(s, 'CARD_PLAYED')[0]).toMatchObject({ finalCard: true });
  });

  it('D-05: a final Jack needs no suit and has no effect (a supplied suit is ignored)', () => {
    const s0 = makeState({ hands: [['JD'], ['3C', 'KC']], discard: ['9S'] });
    for (const action of [play(0, 'JD'), play(0, 'JD', 'clubs')]) {
      const s = act(s0, action);
      expect(outcomeOf(s)).toEqual({ reason: 'EMPTIED_HAND', winnerId: 'P0' });
      expect(s.activeSuit).toBeNull();
      expect(eventsOf(s, 'SUIT_SELECTED')).toEqual([]);
    }
  });

  it('D-06: a final 8 has no effect (no skip)', () => {
    const s = act(makeState({ hands: [['8S'], ['3C', 'KC']], discard: ['9S'] }), play(0, '8S'));
    expect(outcomeOf(s)).toEqual({ reason: 'EMPTIED_HAND', winnerId: 'P0' });
    expect(eventsOf(s, 'SKIP_CREATED')).toEqual([]);
  });

  it('D-06: a final countering 8 under a skip also just ends the round', () => {
    const s0 = makeState({
      hands: [['8D'], ['3C', 'KC']],
      discard: ['8S'],
      pending: { kind: 'SKIP', targetId: 'P0' },
    });
    expect(outcomeOf(act(s0, play(0, '8D')))).toEqual({ reason: 'EMPTIED_HAND', winnerId: 'P0' });
  });

  it('R-16a: a final 2 makes the next player draw 2 with no chance to answer', () => {
    const s = act(makeState({ hands: [['2S'], ['2C', 'KC']], discard: ['5S'] }), play(0, '2S'));
    expect(outcomeOf(s)).toEqual({ reason: 'EMPTIED_HAND', winnerId: 'P0' });
    expect(handIds(s, 1)).toHaveLength(4); // still holding the 2♣ — no answer was possible
    expect(eventsOf(s, 'PENALTY_DRAWN')).toEqual([
      {
        type: 'PENALTY_DRAWN',
        playerId: 'P1',
        kind: 'TWO_STACK',
        required: 2,
        drawn: 2,
        forgiven: 0,
        finalCard: true,
      },
    ]);
    expect(eventsOf(s, 'CARDS_DRAWN')[0]).toMatchObject({ reason: 'FINAL_CARD_PENALTY' });
  });

  it('D-07: a final 2 on a stack makes the next player draw the full total (+2)', () => {
    const s0 = makeState({
      hands: [['2C'], ['3C', 'KC'], ['4C', '5C']],
      discard: ['2H', '2S'],
      pending: { kind: 'TWO_STACK', amount: 4, targetId: 'P0' },
    });
    const s = act(s0, play(0, '2C'));
    expect(eventsOf(s, 'PENALTY_DRAWN')[0]).toMatchObject({
      playerId: 'P1',
      required: 6,
      drawn: 6,
    });
    expect(handIds(s, 2)).toHaveLength(2);
  });

  it('R-16a: a final Ace of Spades makes the next player draw 5', () => {
    const s = act(makeState({ hands: [['AS'], ['3C', 'KC']], discard: ['9S'] }), play(0, 'AS'));
    expect(eventsOf(s, 'PENALTY_DRAWN')[0]).toMatchObject({
      kind: 'ACE_OF_SPADES',
      required: 5,
      drawn: 5,
    });
    expect(handIds(s, 1)).toHaveLength(7);
  });

  it('D-08: a final passing Ace makes the next player draw 5', () => {
    const s0 = makeState({
      hands: [['AH'], ['3C', 'KC']],
      discard: ['AS'],
      pending: { kind: 'ACE_OF_SPADES', amount: 5, targetId: 'P0' },
    });
    const s = act(s0, play(0, 'AH'));
    expect(outcomeOf(s)).toEqual({ reason: 'EMPTIED_HAND', winnerId: 'P0' });
    expect(eventsOf(s, 'PENALTY_DRAWN')[0]).toMatchObject({
      playerId: 'P1',
      required: 5,
      drawn: 5,
    });
  });

  it('a final counter Ace with NO pending penalty is ordinary (no penalty)', () => {
    const s = act(makeState({ hands: [['AH'], ['3C', 'KC']], discard: ['4H'] }), play(0, 'AH'));
    expect(eventsOf(s, 'PENALTY_DRAWN')).toEqual([]);
  });

  it('a final-card penalty skips eliminated players and respects a shortfall (D-16b)', () => {
    const s0 = makeState({
      hands: [['2S'], [], ['3C']],
      discard: ['5S'],
      drawPile: [],
      rest: 2,
      eliminated: [1],
    });
    const s = act(s0, play(0, '2S'));
    // Only 5♠ is recyclable after the 2♠ lands on it → 1 drawn, 1 forgiven, target is P2.
    expect(eventsOf(s, 'PENALTY_DRAWN')).toEqual([
      {
        type: 'PENALTY_DRAWN',
        playerId: 'P2',
        kind: 'TWO_STACK',
        required: 2,
        drawn: 1,
        forgiven: 1,
        finalCard: true,
      },
    ]);
    expect(eventsOf(s, 'PENALTY_SHORTFALL')).toHaveLength(1);
    expect(outcomeOf(s)).toEqual({ reason: 'EMPTIED_HAND', winnerId: 'P0' });
  });

  it('the 7♥ as the final card ends the round as SEVEN_OF_HEARTS', () => {
    const s = act(makeState({ hands: [['7H'], ['3C', 'KC']], discard: ['9S'] }), play(0, '7H'));
    expect(outcomeOf(s)).toEqual({ reason: 'SEVEN_OF_HEARTS', winnerId: 'P0' });
  });

  it('D-09: an ordinary final card cannot bypass a pending penalty', () => {
    const s0 = makeState({
      hands: [['5S'], ['3C', 'KC']],
      discard: ['AS'],
      pending: { kind: 'ACE_OF_SPADES', amount: 5, targetId: 'P0' },
    });
    expect(reject(s0, play(0, '5S'))).toMatchObject({ code: 'ILLEGAL_CARD' });
  });
});
