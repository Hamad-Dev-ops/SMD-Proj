import type { GameState } from '@/engine';

import {
  act,
  acceptPenalty,
  acceptSkip,
  eventsOf,
  handIds,
  makeState,
  play,
  reject,
  top,
} from './helpers';

const pendingOf = (s: GameState) => s.pending;

describe('2s (R-10, R-10a, R-14a)', () => {
  // 3 players; P0 to play on 2♠-compatible top 5♠.
  const base = () =>
    makeState({
      hands: [
        ['2S', '9D', '4C'],
        ['2H', '6D', '7D'],
        ['3C', '3H', 'KC'],
      ],
      discard: ['5S'],
    });

  it('playing a 2 creates a 2-card penalty for the next player', () => {
    const s = act(base(), play(0, '2S'));
    expect(pendingOf(s)).toEqual({ kind: 'TWO_STACK', amount: 2, targetId: 'P1' });
    expect(s.currentPlayerId).toBe('P1');
    expect(eventsOf(s, 'PENALTY_CREATED')).toEqual([
      { type: 'PENALTY_CREATED', playerId: 'P0', kind: 'TWO_STACK', amount: 2, targetId: 'P1' },
    ]);
  });

  it('another 2 stacks +2 and passes it on; a non-2 counter is rejected', () => {
    const s1 = act(base(), play(0, '2S'));
    expect(reject(s1, play(1, '6D'))).toMatchObject({ reason: 'ONLY_TWO_ANSWERS_TWO_STACK' });
    const s2 = act(s1, play(1, '2H'));
    expect(pendingOf(s2)).toEqual({ kind: 'TWO_STACK', amount: 4, targetId: 'P2' });
    expect(eventsOf(s2, 'PENALTY_INCREASED')).toHaveLength(1);
  });

  it('accepting draws the whole total, clears the penalty and ends the turn', () => {
    const s1 = act(act(base(), play(0, '2S')), play(1, '2H'));
    const s2 = act(s1, acceptPenalty(2));
    expect(s2.players[2]!.hand).toHaveLength(3 + 4);
    expect(s2.pending).toBeNull();
    expect(s2.currentPlayerId).toBe('P0'); // turn ended, play moved on clockwise
    expect(eventsOf(s2, 'PENALTY_DRAWN')).toEqual([
      {
        type: 'PENALTY_DRAWN',
        playerId: 'P2',
        kind: 'TWO_STACK',
        required: 4,
        drawn: 4,
        forgiven: 0,
        finalCard: false,
      },
    ]);
    expect(s2.consecutiveNoProgressCount).toBe(0);
  });

  it('D-20: after acceptance the 2 on top is matched normally (a new 2 starts a fresh penalty of 2)', () => {
    const s = makeState({
      hands: [
        ['2D', '9C'],
        ['5H', '6H'],
      ],
      discard: ['2S'],
    });
    const s2 = act(s, play(0, '2D'));
    expect(s2.pending).toEqual({ kind: 'TWO_STACK', amount: 2, targetId: 'P1' });
  });
});

describe('Ace of Spades (R-11, R-12, R-12a, D-24)', () => {
  const base = () =>
    makeState({
      hands: [
        ['AS', '9D', '4C'],
        ['AH', '6D', '7D'],
        ['AD', '3H', 'KC'],
        ['5C', '5H', 'QC'],
      ],
      discard: ['9S'],
    });

  it('creates a five-card penalty for the next player', () => {
    const s = act(base(), play(0, 'AS'));
    expect(s.pending).toEqual({ kind: 'ACE_OF_SPADES', amount: 5, targetId: 'P1' });
  });

  it('another Ace passes it on and it stays at 5 (never grows)', () => {
    const s1 = act(act(base(), play(0, 'AS')), play(1, 'AH'));
    expect(s1.pending).toEqual({ kind: 'ACE_OF_SPADES', amount: 5, targetId: 'P2' });
    const s2 = act(s1, play(2, 'AD'));
    expect(s2.pending).toEqual({ kind: 'ACE_OF_SPADES', amount: 5, targetId: 'P3' });
    expect(eventsOf(s2, 'PENALTY_PASSED').map((e) => e.amount)).toEqual([5, 5]);
  });

  it('rejects invalid counters', () => {
    const s1 = act(base(), play(0, 'AS'));
    expect(reject(s1, play(1, '6D'))).toMatchObject({
      reason: 'ONLY_OTHER_ACE_ANSWERS_ACE_OF_SPADES',
    });
  });

  it('accepting draws 5 and ends the turn (D-24)', () => {
    const s = act(act(base(), play(0, 'AS')), acceptPenalty(1));
    expect(s.players[1]!.hand).toHaveLength(3 + 5);
    expect(s.pending).toBeNull();
    expect(s.currentPlayerId).toBe('P2');
    expect(eventsOf(s, 'PENALTY_ACCEPTED')).toEqual([
      { type: 'PENALTY_ACCEPTED', playerId: 'P1', kind: 'ACE_OF_SPADES', amount: 5 },
    ]);
  });

  it('a counter Ace with nothing pending is an ordinary card (R-12a)', () => {
    const s = act(
      makeState({
        hands: [
          ['AH', '9D'],
          ['5C', '6C'],
        ],
        discard: ['4H'],
      }),
      play(0, 'AH'),
    );
    expect(s.pending).toBeNull();
  });

  it('a passed Ace penalty and a 2-stack are never combined', () => {
    const s1 = act(base(), play(0, 'AS'));
    const s2 = act(s1, play(1, 'AH'));
    expect(s2.pending?.kind).toBe('ACE_OF_SPADES');
  });
});

describe('8s (R-13, D-19)', () => {
  it('skips the next player; accepting loses the turn and draws nothing', () => {
    const s0 = makeState({
      hands: [
        ['8S', '9D'],
        ['3H', '6D'],
        ['3C', 'KC'],
      ],
      discard: ['5S'],
    });
    const s1 = act(s0, play(0, '8S'));
    expect(s1.pending).toEqual({ kind: 'SKIP', targetId: 'P1' });
    expect(s1.currentPlayerId).toBe('P1');
    const s2 = act(s1, acceptSkip(1));
    expect(s2.currentPlayerId).toBe('P2');
    expect(handIds(s2, 1)).toEqual(['3H', '6D']);
    expect(eventsOf(s2, 'PLAYER_SKIPPED')).toEqual([{ type: 'PLAYER_SKIPPED', playerId: 'P1' }]);
  });

  it('countering with an 8 moves the skip on; chains have no limit', () => {
    const s0 = makeState({
      hands: [
        ['8S', '9D'],
        ['8H', '6D'],
        ['8D', 'KC'],
        ['8C', '4H'],
      ],
      discard: ['5S'],
    });
    let s = act(s0, play(0, '8S'));
    s = act(s, play(1, '8H'));
    s = act(s, play(2, '8D'));
    s = act(s, play(3, '8C'));
    expect(s.pending).toEqual({ kind: 'SKIP', targetId: 'P0' }); // wrapped around
    expect(eventsOf(s, 'SKIP_PASSED')).toHaveLength(3);
    s = act(s, acceptSkip(0));
    expect(s.currentPlayerId).toBe('P1');
  });

  it('two players: an uncountered 8 gives its player the next turn', () => {
    const s0 = makeState({
      hands: [
        ['8S', '9S', '4S'],
        ['3H', '6D'],
      ],
      discard: ['5S'],
    });
    const s = act(act(s0, play(0, '8S')), acceptSkip(1));
    expect(s.currentPlayerId).toBe('P0');
  });

  it('skip acceptance leaves consecutiveNoProgressCount unchanged', () => {
    const s0 = makeState({
      hands: [
        ['3H', '6D'],
        ['8C', '9C'],
      ],
      discard: ['8S'],
      pending: { kind: 'SKIP', targetId: 'P0' },
      counter: 1,
    });
    expect(act(s0, acceptSkip(0)).consecutiveNoProgressCount).toBe(1);
  });

  it('skips past eliminated players (D-18)', () => {
    const s0 = makeState({
      hands: [['8S', '9D'], [], ['3C', 'KC']],
      discard: ['5S'],
      eliminated: [1],
    });
    const s = act(s0, play(0, '8S'));
    expect(s.pending).toEqual({ kind: 'SKIP', targetId: 'P2' });
    expect(act(s, acceptSkip(2)).currentPlayerId).toBe('P0');
  });
});

describe('Jack (R-08, D-03)', () => {
  it('sets the chosen suit, which persists through draws until another card is played', () => {
    const s0 = makeState({
      hands: [
        ['JS', '9D'],
        ['3H', '6D'],
        ['3C', 'KC'],
      ],
      discard: ['5S'],
    });
    const s1 = act(s0, play(0, 'JS', 'hearts'));
    expect(s1.activeSuit).toBe('hearts');
    expect(eventsOf(s1, 'SUIT_SELECTED')).toEqual([
      { type: 'SUIT_SELECTED', playerId: 'P0', suit: 'hearts' },
    ]);
    const s2 = act(s1, { type: 'DRAW_CARD', playerId: 'P1' });
    expect(s2.activeSuit).toBe('hearts');
    expect(reject(s2, play(2, 'KC'))).toMatchObject({ reason: 'DOES_NOT_MATCH_ACTIVE_SUIT' });
    const s3 = act(s2, { type: 'DRAW_CARD', playerId: 'P2' });
    expect(s3.activeSuit).toBe('hearts');
    expect(reject(s3, play(0, '9D'))).toMatchObject({ reason: 'DOES_NOT_MATCH_ACTIVE_SUIT' });
  });

  it('the suit clears as soon as another card is played', () => {
    const s0 = makeState({
      hands: [
        ['JS', '9D', '4D'],
        ['3H', '6D'],
        ['3C', 'KC'],
      ],
      discard: ['5S'],
    });
    const s1 = act(act(s0, play(0, 'JS', 'hearts')), play(1, '3H'));
    expect(s1.activeSuit).toBeNull();
    expect(top(s1)).toBe('3H');
  });

  it('a Jack on a Jack sets a new suit', () => {
    const s0 = makeState({
      hands: [
        ['JS', '9D'],
        ['JH', '6D'],
        ['3C', 'KC'],
      ],
      discard: ['5S'],
    });
    const s1 = act(act(s0, play(0, 'JS', 'hearts')), play(1, 'JH', 'clubs'));
    expect(s1.activeSuit).toBe('clubs');
    expect(act(s1, play(2, '3C')).activeSuit).toBeNull();
  });

  it('a Jack cannot cancel a pending penalty', () => {
    const s0 = makeState({
      hands: [
        ['JS', '9D'],
        ['3C', 'KC'],
      ],
      discard: ['2S'],
      pending: { kind: 'TWO_STACK', amount: 2, targetId: 'P0' },
    });
    expect(reject(s0, play(0, 'JS', 'hearts'))).toMatchObject({
      reason: 'ONLY_TWO_ANSWERS_TWO_STACK',
    });
  });
});

describe('7 of Hearts (R-09, R-09a, D-01)', () => {
  it('ends the round immediately; the winner keeps their remaining hand for later scoring', () => {
    const s0 = makeState({
      hands: [
        ['7H', 'KS', 'AS', '2D'],
        ['3C', 'KC'],
      ],
      discard: ['5S'],
    });
    const s = act(s0, play(0, '7H'));
    expect(s.status).toBe('ROUND_OVER');
    if (s.status === 'ROUND_OVER') {
      expect(s.outcome).toEqual({ reason: 'SEVEN_OF_HEARTS', winnerId: 'P0' });
    }
    expect(handIds(s, 0)).toEqual(['KS', 'AS', '2D']);
    expect(s.currentPlayerId).toBeNull();
    expect(eventsOf(s, 'ROUND_ENDED')).toEqual([
      { type: 'ROUND_ENDED', reason: 'SEVEN_OF_HEARTS', winnerId: 'P0' },
    ]);
  });

  it('is playable on an active Jack suit', () => {
    const s0 = makeState({
      hands: [
        ['7H', 'KS'],
        ['3C', 'KC'],
      ],
      discard: ['JD'],
      activeSuit: 'clubs',
    });
    expect(act(s0, play(0, '7H')).status).toBe('ROUND_OVER');
  });

  it.each([
    ['2-stack', { kind: 'TWO_STACK', amount: 2, targetId: 'P0' } as const, '2S'],
    ['Ace of Spades', { kind: 'ACE_OF_SPADES', amount: 5, targetId: 'P0' } as const, 'AS'],
    ['skip (R-14)', { kind: 'SKIP', targetId: 'P0' } as const, '8S'],
  ])('is rejected while a %s is pending', (_label, pending, topId) => {
    const s0 = makeState({
      hands: [
        ['7H', 'KH'],
        ['3C', 'KC'],
      ],
      discard: [topId],
      pending,
    });
    expect(reject(s0, play(0, '7H'))).toMatchObject({ code: 'ILLEGAL_CARD' });
  });

  it('rejects every action once the round is over', () => {
    const s = act(
      makeState({
        hands: [
          ['7H', 'KS'],
          ['3C', 'KC'],
        ],
        discard: ['5S'],
      }),
      play(0, '7H'),
    );
    expect(reject(s, play(1, '3C'))).toEqual({ code: 'ROUND_OVER' });
    expect(reject(s, { type: 'DRAW_CARD', playerId: 'P1' })).toEqual({ code: 'ROUND_OVER' });
  });
});
