import { drawableCountOf, getLegalActions, type GameState } from '@/engine';

import {
  act,
  acceptPenalty,
  draw,
  eventsOf,
  handIds,
  makeState,
  pass,
  play,
  reject,
  top,
} from './helpers';

const outcomeOf = (s: GameState) => (s.status === 'ROUND_OVER' ? s.outcome : null);

describe('normal draw (R-07)', () => {
  it('draws exactly the top card, ends the turn and resets the no-progress counter', () => {
    const s0 = makeState({
      hands: [
        ['3D', '4D'],
        ['5H', '6H'],
      ],
      discard: ['9S'],
      drawPile: ['KC', 'QC'],
      counter: 1,
    });
    const s1 = act(s0, draw(0));
    expect(handIds(s1, 0)).toEqual(['3D', '4D', 'QC']); // QC was the top (last) card
    expect(s1.drawPile.map((c) => c.id)).toEqual(['KC']);
    expect(s1.currentPlayerId).toBe('P1');
    expect(s1.consecutiveNoProgressCount).toBe(0);
    expect(eventsOf(s1, 'CARDS_DRAWN')).toEqual([
      { type: 'CARDS_DRAWN', playerId: 'P0', count: 1, reason: 'NORMAL_DRAW' },
    ]);
    // The drawn card cannot be played this turn — the turn is already over.
    expect(reject(s1, play(0, 'QC'))).toMatchObject({ code: 'NOT_YOUR_TURN' });
  });

  it('drawing is allowed even when a playable card is held (R-07)', () => {
    const s0 = makeState({
      hands: [
        ['9D', '4S'],
        ['5H', '6H'],
      ],
      discard: ['9S'],
    });
    expect(act(s0, draw(0)).currentPlayerId).toBe('P1');
  });
});

describe('discard recycling (R-24, D-17)', () => {
  it('reshuffles every discard except the top when a card is needed; keeps top, suit and turn order', () => {
    const s0 = makeState({
      hands: [
        ['3D', '4D'],
        ['5H', '6H'],
      ],
      discard: ['9C', 'JS'], // + every unplaced card underneath
      drawPile: [],
      activeSuit: 'diamonds',
    });
    const before = s0.discardPile.length;
    const s1 = act(s0, draw(0));
    expect(top(s1)).toBe('JS');
    expect(s1.discardPile).toHaveLength(1);
    expect(s1.activeSuit).toBe('diamonds');
    expect(s1.drawPile).toHaveLength(before - 1 - 1);
    expect(eventsOf(s1, 'DISCARD_RECYCLED')).toEqual([
      { type: 'DISCARD_RECYCLED', cards: before - 1 },
    ]);
    expect(s1.currentPlayerId).toBe('P1');
    expect(s1.rngState).not.toBe(s0.rngState);
  });

  it('is deterministic for the same rngState', () => {
    const mk = () =>
      makeState({ hands: [['3D'], ['5H']], discard: ['9C', '9S'], drawPile: [], rngState: 7 });
    expect(JSON.stringify(act(mk(), draw(0)))).toBe(JSON.stringify(act(mk(), draw(0))));
  });

  it('recycles partway through a penalty; the penalty amount is unaffected', () => {
    const s0 = makeState({
      hands: [
        ['3D', '4D'],
        ['5H', '6H'],
      ],
      discard: ['9C', '2S'],
      drawPile: ['KC'],
      pending: { kind: 'TWO_STACK', amount: 4, targetId: 'P0' },
    });
    const s1 = act(s0, acceptPenalty(0));
    expect(s1.players[0]!.hand).toHaveLength(2 + 4);
    expect(top(s1)).toBe('2S');
    expect(eventsOf(s1, 'PENALTY_DRAWN')[0]).toMatchObject({ required: 4, drawn: 4, forgiven: 0 });
    expect(eventsOf(s1, 'DISCARD_RECYCLED')).toHaveLength(1);
  });
});

describe('penalty shortfall (D-16b)', () => {
  it('draws everything available, forgives the rest, clears the penalty, ends the turn and logs the counts', () => {
    // drawable = 1 (draw pile) + 2 (recyclable) = 3 < 4
    const s0 = makeState({
      hands: [
        ['3D', '4D'],
        ['5H', '6H'],
      ],
      discard: ['5S', '2S', '2H'],
      drawPile: ['3C'],
      rest: 1,
      pending: { kind: 'TWO_STACK', amount: 4, targetId: 'P0' },
      counter: 1,
    });
    expect(drawableCountOf(s0)).toBe(3);
    const s1 = act(s0, acceptPenalty(0));
    expect(s1.players[0]!.hand).toHaveLength(5);
    expect(s1.pending).toBeNull();
    expect(s1.currentPlayerId).toBe('P1');
    expect(s1.consecutiveNoProgressCount).toBe(0); // cards were drawn
    expect(eventsOf(s1, 'PENALTY_DRAWN')).toEqual([
      {
        type: 'PENALTY_DRAWN',
        playerId: 'P0',
        kind: 'TWO_STACK',
        required: 4,
        drawn: 3,
        forgiven: 1,
        finalCard: false,
      },
    ]);
    expect(eventsOf(s1, 'PENALTY_SHORTFALL')).toEqual([
      { type: 'PENALTY_SHORTFALL', playerId: 'P0', required: 4, drawn: 3, forgiven: 1 },
    ]);
    expect(drawableCountOf(s1)).toBe(0);
  });

  it('Ace-of-Spades shortfall works the same way', () => {
    const s0 = makeState({
      hands: [
        ['3D', '4D'],
        ['5H', '6H'],
      ],
      discard: ['KS', 'AS'],
      drawPile: ['3C'],
      rest: 1,
      pending: { kind: 'ACE_OF_SPADES', amount: 5, targetId: 'P0' },
    });
    const s1 = act(s0, acceptPenalty(0));
    expect(eventsOf(s1, 'PENALTY_DRAWN')[0]).toMatchObject({
      kind: 'ACE_OF_SPADES',
      required: 5,
      drawn: 2,
      forgiven: 3,
    });
  });
});

describe('nothing to draw (D-16a, D-16c)', () => {
  // drawPile empty, discard = only the top card, every other card in a hand.
  const exhausted = (p0: string[], extra: Partial<Parameters<typeof makeState>[0]> = {}) =>
    makeState({ hands: [p0, ['5H']], discard: ['9S'], drawPile: [], rest: 1, ...extra });

  it('exhaustion does not end the round', () => {
    const s = exhausted(['3D', '4D']);
    expect(drawableCountOf(s)).toBe(0);
    expect(s.status).toBe('IN_PROGRESS');
  });

  it('with no legal card the only action is PASS; it ends the turn and counts as no progress', () => {
    const s0 = exhausted(['3D', '4D']);
    expect(reject(s0, draw(0))).toEqual({ code: 'NO_CARDS_TO_DRAW' });
    expect(getLegalActions(s0, 'P0')).toEqual([pass(0)]);
    const s1 = act(s0, pass(0));
    expect(s1.currentPlayerId).toBe('P1');
    expect(s1.consecutiveNoProgressCount).toBe(1);
    expect(eventsOf(s1, 'PLAYER_PASSED')).toEqual([{ type: 'PLAYER_PASSED', playerId: 'P0' }]);
  });

  it('with a legal card the player must play it — pass and draw are rejected', () => {
    const s0 = exhausted(['3D', '4S']);
    expect(reject(s0, pass(0))).toEqual({
      code: 'PASS_NOT_ALLOWED',
      reason: 'LEGAL_PLAY_AVAILABLE',
    });
    expect(reject(s0, draw(0))).toEqual({ code: 'NO_CARDS_TO_DRAW' });
    expect(getLegalActions(s0, 'P0')).toEqual([play(0, '4S')]);
  });

  it('pass is rejected while cards are still drawable', () => {
    const s0 = makeState({ hands: [['3D', '4D'], ['5H']], discard: ['9S'] });
    expect(reject(s0, pass(0))).toEqual({
      code: 'PASS_NOT_ALLOWED',
      reason: 'CARDS_AVAILABLE_TO_DRAW',
    });
  });

  it('a pending penalty can still be countered when nothing is drawable', () => {
    const s0 = exhausted(['2D', '4D'], {
      discard: ['2S'],
      pending: { kind: 'TWO_STACK', amount: 2, targetId: 'P0' },
    });
    expect(act(s0, play(0, '2D')).pending).toEqual({
      kind: 'TWO_STACK',
      amount: 4,
      targetId: 'P1',
    });
  });

  it('zero-card penalty acceptance (defensive): forgiven, turn ends, counter +1, diagnostic logged, no crash', () => {
    const s0 = exhausted(['3D', '4D'], {
      discard: ['2S'],
      pending: { kind: 'TWO_STACK', amount: 2, targetId: 'P0' },
    });
    const s1 = act(s0, acceptPenalty(0));
    expect(s1.pending).toBeNull();
    expect(s1.currentPlayerId).toBe('P1');
    expect(s1.consecutiveNoProgressCount).toBe(1);
    expect(handIds(s1, 0)).toEqual(['3D', '4D']);
    expect(eventsOf(s1, 'PENALTY_DRAWN')[0]).toMatchObject({ required: 2, drawn: 0, forgiven: 2 });
    expect(eventsOf(s1, 'DIAGNOSTIC')).toEqual([
      expect.objectContaining({
        type: 'DIAGNOSTIC',
        code: 'ZERO_CARD_PENALTY_ACCEPTED',
        playerId: 'P0',
      }),
    ]);
    expect(eventsOf(s1, 'PLAYER_PASSED')).toEqual([]); // a no-progress turn, but not a PASS
  });
});

describe('blocked rounds (D-16d)', () => {
  // 3 active players; nothing drawable. P0 and P1 hold no playable card on 9♠;
  // P2 holds everything else (including all spades/9s/wilds).
  const three = (counter = 0) =>
    makeState({
      hands: [['3D', '4D'], ['5H', '6H'], ['KC']],
      discard: ['9S'],
      drawPile: [],
      rest: 2,
      counter,
    });

  it('the counter starts at zero in a new round', () => {
    expect(three().consecutiveNoProgressCount).toBe(0);
  });

  it('passes increment; a play by the next player resets — no early block', () => {
    let s = act(three(), pass(0));
    s = act(s, pass(1));
    expect(s.consecutiveNoProgressCount).toBe(2);
    expect(s.status).toBe('IN_PROGRESS');
    s = act(s, play(2, 'KS'));
    expect(s.consecutiveNoProgressCount).toBe(0);
  });

  it('a successful draw resets the counter', () => {
    const s0 = makeState({ hands: [['3D'], ['5H']], discard: ['9S'], counter: 1 });
    expect(act(s0, draw(0)).consecutiveNoProgressCount).toBe(0);
  });

  it('ends BLOCKED exactly when the count reaches the number of active players (3), not before', () => {
    let s = act(three(1), pass(0)); // 2 of 3
    expect(s.status).toBe('IN_PROGRESS');
    s = act(s, pass(1)); // 3 of 3
    expect(s.status).toBe('ROUND_OVER');
    expect(outcomeOf(s)).toEqual({ reason: 'BLOCKED', winnerId: null });
    expect(s.currentPlayerId).toBeNull();
    expect(eventsOf(s, 'ROUND_BLOCKED')).toEqual([
      { type: 'ROUND_BLOCKED', consecutiveNoProgressCount: 3, activePlayers: 3 },
    ]);
    expect(eventsOf(s, 'ROUND_ENDED')).toEqual([
      { type: 'ROUND_ENDED', reason: 'BLOCKED', winnerId: null },
    ]);
    expect(reject(s, play(2, 'KS'))).toEqual({ code: 'ROUND_OVER' });
  });

  it('the threshold counts ACTIVE players only (eliminated seats excluded)', () => {
    const s0 = makeState({
      hands: [['3D', '4D'], [], ['5H', '6H'], ['KC']],
      discard: ['9S'],
      drawPile: [],
      rest: 3,
      eliminated: [1],
      counter: 1,
    });
    const s1 = act(s0, pass(0)); // 2 of 3 active
    expect(s1.currentPlayerId).toBe('P2'); // eliminated P1 skipped
    // 3 = active players (P0, P2, P3). If the eliminated seat were counted the threshold would be 4.
    expect(outcomeOf(act(s1, pass(2)))).toEqual({ reason: 'BLOCKED', winnerId: null });
  });

  it('two players: two consecutive no-progress turns block', () => {
    const s0 = makeState({
      hands: [['3D'], ['5H']],
      discard: ['9S'],
      drawPile: [],
      rest: 1,
      counter: 1,
    });
    const s1 = act(s0, pass(0));
    expect(outcomeOf(s1)).toEqual({ reason: 'BLOCKED', winnerId: null });
  });

  it('a zero-card penalty acceptance at the threshold also blocks the round', () => {
    const s0 = makeState({
      hands: [['3D'], ['5H']],
      discard: ['2S'],
      drawPile: [],
      rest: 1,
      counter: 1,
      pending: { kind: 'TWO_STACK', amount: 2, targetId: 'P0' },
    });
    expect(outcomeOf(act(s0, acceptPenalty(0)))).toEqual({ reason: 'BLOCKED', winnerId: null });
  });

  it('a blocked round preserves every hand for later scoring', () => {
    const s0 = makeState({
      hands: [['3D'], ['5H']],
      discard: ['9S'],
      drawPile: [],
      rest: 1,
      counter: 1,
    });
    const s1 = act(s0, pass(0));
    expect(s1.players.reduce((n, p) => n + p.hand.length, 0)).toBe(51);
  });
});
