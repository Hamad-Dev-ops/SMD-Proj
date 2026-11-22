import { checkAction, getLegalActions, getPlayableCards, type GameAction } from '@/engine';

import { draw, makeState, pass, pid, play, reject } from './helpers';

describe('legal moves: normal matching (R-06)', () => {
  const s = makeState({
    hands: [
      ['9C', '5C', '9H', 'KD', 'QS'],
      ['3D', '4D'],
    ],
    discard: ['9S'],
  });
  const playable = () =>
    getPlayableCards(s, 'P0')
      .map((c) => c.id)
      .sort();

  it('allows matching suit and matching rank, rejects the rest', () => {
    // top 9♠: 9♣ & 9♥ match rank, Q♠ matches suit; 5♣ and K♦ do not.
    expect(playable()).toEqual(['9C', '9H', 'QS']);
    expect(checkAction(s, play(0, 'QS'))).toBeNull();
    expect(checkAction(s, play(0, '9H'))).toBeNull();
    expect(reject(s, play(0, '5C'))).toEqual({
      code: 'ILLEGAL_CARD',
      cardId: '5C',
      reason: 'DOES_NOT_MATCH',
    });
    expect(reject(s, play(0, 'KD'))).toMatchObject({ reason: 'DOES_NOT_MATCH' });
  });

  it('rejects a card the player does not own', () => {
    expect(reject(s, play(0, '3D'))).toEqual({
      code: 'CARD_NOT_IN_HAND',
      playerId: 'P0',
      cardId: '3D',
    });
    expect(reject(s, play(0, 'XX' as never))).toMatchObject({ code: 'CARD_NOT_IN_HAND' });
  });

  it('rejects out-of-turn actions and unknown players', () => {
    expect(reject(s, play(1, '3D'))).toEqual({
      code: 'NOT_YOUR_TURN',
      playerId: 'P1',
      currentPlayerId: 'P0',
    });
    expect(reject(s, draw(1))).toMatchObject({ code: 'NOT_YOUR_TURN' });
    expect(reject(s, { type: 'DRAW_CARD', playerId: 'ghost' })).toEqual({
      code: 'UNKNOWN_PLAYER',
      playerId: 'ghost',
    });
    expect(reject(s, { type: 'FLY', playerId: 'P0' } as unknown as GameAction)).toMatchObject({
      code: 'INVALID_ACTION',
    });
  });

  it('getLegalActions lists exactly the legal plays plus draw', () => {
    const actions = getLegalActions(s, 'P0');
    expect(actions).toContainEqual(draw(0));
    expect(actions.filter((a) => a.type === 'PLAY_CARD')).toHaveLength(3);
    expect(actions).not.toContainEqual(pass(0));
    expect(getLegalActions(s, pid(1))).toEqual([]); // not their turn
    for (const a of actions) expect(checkAction(s, a)).toBeNull();
  });
});

describe('Jack (R-08, D-03) and 7♥ (R-09) are wild', () => {
  it('a Jack and the 7♥ are playable on anything; a non-final Jack needs a suit', () => {
    const s = makeState({
      hands: [
        ['JD', '7H', '4C'],
        ['3S', '5S'],
      ],
      discard: ['9S'],
    });
    expect(
      getPlayableCards(s, 'P0')
        .map((c) => c.id)
        .sort(),
    ).toEqual(['7H', 'JD']);
    expect(reject(s, play(0, 'JD'))).toEqual({ code: 'SUIT_REQUIRED', cardId: 'JD' });
    expect(reject(s, play(0, 'JD', 'stars' as never))).toEqual({
      code: 'INVALID_SUIT',
      suit: 'stars',
    });
    expect(reject(s, play(0, '7H', 'clubs'))).toEqual({
      code: 'SUIT_NOT_APPLICABLE',
      cardId: '7H',
    });
    // Jack appears once per suit in the legal list.
    expect(
      getLegalActions(s, 'P0').filter((a) => a.type === 'PLAY_CARD' && a.cardId === 'JD'),
    ).toHaveLength(4);
  });

  it('with an active suit, only that suit, a Jack or the 7♥ may be played — rank match is off', () => {
    const s = makeState({
      hands: [
        ['3H', 'JH', '5C', 'JS', '7H', '9D'],
        ['3S', '5S'],
      ],
      discard: ['4D', 'JD'],
      activeSuit: 'clubs',
    });
    expect(
      getPlayableCards(s, 'P0')
        .map((c) => c.id)
        .sort(),
    ).toEqual(['5C', '7H', 'JH', 'JS']);
    // 9♦ matches the Jack's printed suit (diamonds) but not the chosen suit.
    expect(reject(s, play(0, '9D'))).toMatchObject({ reason: 'DOES_NOT_MATCH_ACTIVE_SUIT' });
  });
});

describe('penalty restrictions (R-10a, R-11a, R-13, R-14, D-01, D-09)', () => {
  it('2-stack: only a 2 answers; Jack, 7♥, Aces and ordinary cards are rejected; draw is replaced by accept', () => {
    const s = makeState({
      hands: [
        ['2C', 'JH', '7H', 'AD', '5S', '9S'],
        ['3D', '4D'],
      ],
      discard: ['2S'],
      pending: { kind: 'TWO_STACK', amount: 2, targetId: 'P0' },
    });
    expect(getPlayableCards(s, 'P0').map((c) => c.id)).toEqual(['2C']);
    for (const id of ['JH', '7H', 'AD', '5S', '9S']) {
      expect(reject(s, play(0, id, id === 'JH' ? 'hearts' : undefined))).toMatchObject({
        code: 'ILLEGAL_CARD',
        reason: 'ONLY_TWO_ANSWERS_TWO_STACK',
      });
    }
    expect(reject(s, draw(0))).toEqual({ code: 'DRAW_NOT_ALLOWED', reason: 'PENALTY_PENDING' });
    expect(reject(s, pass(0))).toEqual({ code: 'PASS_NOT_ALLOWED', reason: 'EFFECT_PENDING' });
    expect(
      getLegalActions(s, 'P0')
        .map((a) => a.type)
        .sort(),
    ).toEqual(['ACCEPT_PENALTY', 'PLAY_CARD']);
  });

  it('Ace of Spades: only A♥/A♦/A♣ answer; a 2, Jack or 7♥ is rejected', () => {
    const s = makeState({
      hands: [
        ['AH', 'AC', '2S', 'JS', '7H', 'KS'],
        ['3D', '4D'],
      ],
      discard: ['AS'],
      pending: { kind: 'ACE_OF_SPADES', amount: 5, targetId: 'P0' },
    });
    expect(
      getPlayableCards(s, 'P0')
        .map((c) => c.id)
        .sort(),
    ).toEqual(['AC', 'AH']);
    expect(reject(s, play(0, '2S'))).toMatchObject({
      reason: 'ONLY_OTHER_ACE_ANSWERS_ACE_OF_SPADES',
    });
    expect(reject(s, play(0, '7H'))).toMatchObject({
      reason: 'ONLY_OTHER_ACE_ANSWERS_ACE_OF_SPADES',
    });
    expect(reject(s, play(0, 'KS'))).toMatchObject({
      reason: 'ONLY_OTHER_ACE_ANSWERS_ACE_OF_SPADES',
    });
  });

  it('skip: only an 8 answers; drawing is not allowed', () => {
    const s = makeState({
      hands: [
        ['8D', '7H', 'JC', '3H'],
        ['3D', '4D'],
      ],
      discard: ['8H'],
      pending: { kind: 'SKIP', targetId: 'P0' },
    });
    expect(getPlayableCards(s, 'P0').map((c) => c.id)).toEqual(['8D']);
    expect(reject(s, play(0, '3H'))).toMatchObject({ reason: 'ONLY_EIGHT_ANSWERS_SKIP' });
    expect(reject(s, draw(0))).toEqual({ code: 'DRAW_NOT_ALLOWED', reason: 'SKIP_PENDING' });
    expect(
      getLegalActions(s, 'P0')
        .map((a) => a.type)
        .sort(),
    ).toEqual(['ACCEPT_SKIP', 'PLAY_CARD']);
  });

  it('D-09: an ordinary final card cannot be used to go out under a pending penalty', () => {
    const s = makeState({
      hands: [['3S'], ['3D', '4D']],
      discard: ['2S'],
      pending: { kind: 'TWO_STACK', amount: 2, targetId: 'P0' },
    });
    expect(reject(s, play(0, '3S'))).toMatchObject({ reason: 'ONLY_TWO_ANSWERS_TWO_STACK' });
  });

  it('accept actions are rejected when nothing matching is pending', () => {
    const s = makeState({
      hands: [
        ['3S', '4S'],
        ['3D', '4D'],
      ],
      discard: ['9S'],
    });
    expect(reject(s, { type: 'ACCEPT_PENALTY', playerId: 'P0' })).toEqual({
      code: 'NO_PENALTY_PENDING',
    });
    expect(reject(s, { type: 'ACCEPT_SKIP', playerId: 'P0' })).toEqual({ code: 'NO_SKIP_PENDING' });
    const skip = makeState({
      hands: [
        ['3S', '4S'],
        ['3D', '4D'],
      ],
      discard: ['8S'],
      pending: { kind: 'SKIP', targetId: 'P0' },
    });
    expect(reject(skip, { type: 'ACCEPT_PENALTY', playerId: 'P0' })).toEqual({
      code: 'NO_PENALTY_PENDING',
    });
  });

  it('D-20: once a penalty is cleared, the 2 on top is matched normally', () => {
    const s = makeState({
      hands: [
        ['2D', '5S', '9H', '4D'],
        ['3D', '6D'],
      ],
      discard: ['2S'],
    });
    expect(
      getPlayableCards(s, 'P0')
        .map((c) => c.id)
        .sort(),
    ).toEqual(['2D', '5S']);
  });
});
