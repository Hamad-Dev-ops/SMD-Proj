import {
  applyAction,
  createInitialRound,
  getLegalActions,
  validateGameState,
  type GameAction,
  type GameState,
} from '@/engine';

import { deepFreeze, draw, makeState, play } from './helpers';

const setup = [
  { id: 'P0', name: 'You', isHuman: true },
  { id: 'P1', name: 'Bot 1', isHuman: false },
  { id: 'P2', name: 'Bot 2', isHuman: false },
];

describe('immutability', () => {
  it('successful actions never mutate the (deep-frozen) input state', () => {
    const r = createInitialRound(setup, 31);
    if (!r.ok) throw new Error('setup failed');
    let s: GameState = deepFreeze(r.value);
    for (let i = 0; i < 60 && s.status === 'IN_PROGRESS'; i++) {
      const snapshot = JSON.stringify(s);
      const [action] = getLegalActions(s, s.currentPlayerId) as [GameAction];
      const next = applyAction(s, action); // would throw on any write to a frozen object
      expect(next.ok).toBe(true);
      expect(JSON.stringify(s)).toBe(snapshot);
      if (next.ok) s = deepFreeze(next.value);
    }
  });

  it('rejected actions return an error and leave the state untouched', () => {
    const s = deepFreeze(
      makeState({
        hands: [
          ['3D', '4D'],
          ['5H', '6H'],
        ],
        discard: ['9S'],
      }),
    );
    const snapshot = JSON.stringify(s);
    for (const bad of [
      play(0, '3D'),
      play(1, '5H'),
      { type: 'PASS', playerId: 'P0' } as GameAction,
    ]) {
      expect(applyAction(s, bad).ok).toBe(false);
    }
    expect(JSON.stringify(s)).toBe(snapshot);
  });
});

describe('state validation', () => {
  const good = () =>
    makeState({
      hands: [
        ['3D', '4D'],
        ['5H', '6H'],
      ],
      discard: ['9S'],
    });

  it('a valid state passes', () => {
    expect(validateGameState(good())).toEqual({ ok: true, problems: [] });
  });

  it.each<[string, (s: ReturnType<typeof good>) => GameState, RegExp]>([
    [
      'duplicated card',
      (s) => ({ ...s, drawPile: [...s.drawPile, s.discardPile[0]!] }),
      /Duplicate card 9S/,
    ],
    ['missing card', (s) => ({ ...s, drawPile: s.drawPile.slice(1) }), /Missing card/],
    ['unknown current player', (s) => ({ ...s, currentPlayerId: 'ghost' }), /does not exist/],
    [
      'eliminated current player',
      (s) => ({
        ...s,
        players: s.players.map((p, i) => (i === 0 ? { ...p, eliminated: true, hand: [] } : p)),
        drawPile: [...s.drawPile, ...s.players[0]!.hand],
      }),
      /is eliminated/,
    ],
    [
      'pending targets someone else',
      (s) => ({ ...s, discardPile: s.discardPile, pending: { kind: 'SKIP', targetId: 'P1' } }),
      /does not target the current player/,
    ],
    [
      'odd 2-stack',
      (s) => ({ ...s, pending: { kind: 'TWO_STACK', amount: 3, targetId: 'P0' } }),
      /Invalid 2-stack amount 3/,
    ],
    [
      'ace penalty of 10',
      (s) => ({ ...s, pending: { kind: 'ACE_OF_SPADES', amount: 10 as 5, targetId: 'P0' } }),
      /Invalid Ace-of-Spades amount 10/,
    ],
    [
      'active suit without a Jack on top',
      (s) => ({ ...s, activeSuit: 'hearts' }),
      /top card is not a Jack/,
    ],
    [
      'negative counter',
      (s) => ({ ...s, consecutiveNoProgressCount: -1 }),
      /Invalid consecutiveNoProgressCount/,
    ],
    [
      'counter at threshold mid-round',
      (s) => ({ ...s, consecutiveNoProgressCount: 2 }),
      /blocked threshold/,
    ],
    [
      'blocked round with a winner',
      (s) => ({
        ...s,
        status: 'ROUND_OVER',
        currentPlayerId: null,
        pending: null,
        outcome: { reason: 'BLOCKED', winnerId: 'P0' as unknown as null },
      }),
      /Blocked round must have no winner/,
    ],
    [
      'normal win with unknown winner',
      (s) => ({
        ...s,
        status: 'ROUND_OVER',
        currentPlayerId: null,
        pending: null,
        outcome: { reason: 'EMPTIED_HAND', winnerId: 'ghost' },
      }),
      /Round winner ghost does not exist/,
    ],
    [
      'EMPTIED_HAND winner still holding cards',
      (s) => ({
        ...s,
        status: 'ROUND_OVER',
        currentPlayerId: null,
        pending: null,
        outcome: { reason: 'EMPTIED_HAND', winnerId: 'P0' },
      }),
      /still holds cards/,
    ],
  ])('detects: %s', (_label, corrupt, message) => {
    const report = validateGameState(corrupt(good()));
    expect(report.ok).toBe(false);
    expect(report.problems.join('\n')).toMatch(message);
  });

  it('applyAction refuses to run on an invalid input state', () => {
    const s = good();
    const broken = { ...s, drawPile: s.drawPile.slice(1) };
    const r = applyAction(broken, draw(0));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.code).toBe('INVALID_STATE');
  });
});
