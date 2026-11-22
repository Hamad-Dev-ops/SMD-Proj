import { chooseBotAction, type BotDecision } from '@/bots';
import {
  applyAction,
  checkAction,
  createInitialRound,
  createSeededRng,
  type GameState,
} from '@/engine';

import { makeState, pid } from '../engine/helpers';

const rng = () => createSeededRng(1);

function decide(state: GameState, seat: number, seed = 1): BotDecision {
  const r = chooseBotAction(state, pid(seat), createSeededRng(seed));
  if (!r.ok) throw new Error(JSON.stringify(r.error));
  expect(checkAction(state, r.value.action)).toBeNull();
  return r.value;
}

describe('bot: only legal actions, applied through the engine', () => {
  it('over 300 bot-only rounds every decision is legal and accepted by applyAction', () => {
    let decisions = 0;
    for (let seed = 0; seed < 300; seed++) {
      const n = 2 + (seed % 5);
      const setup = Array.from({ length: n }, (_, i) => ({
        id: `P${i}`,
        name: `P${i}`,
        isHuman: i === 0,
      }));
      const created = createInitialRound(setup, seed);
      if (!created.ok) throw new Error('setup');
      let s: GameState = created.value;
      const r = createSeededRng(seed + 99);
      for (let step = 0; step < 3000 && s.status === 'IN_PROGRESS'; step++) {
        const d = chooseBotAction(s, s.currentPlayerId, r);
        if (!d.ok) throw new Error(`seed ${seed}: ${JSON.stringify(d.error)}`);
        expect(checkAction(s, d.value.action)).toBeNull();
        const next = applyAction(s, d.value.action);
        if (!next.ok) throw new Error(`seed ${seed}: rejected ${JSON.stringify(next.error)}`);
        s = next.value;
        decisions++;
      }
      expect(s.status).toBe('ROUND_OVER'); // bots that prefer playing finish rounds
    }
    expect(decisions).toBeGreaterThan(5000);
  });
});

describe('bot: normal turns', () => {
  it('plays instead of drawing when a legal play exists', () => {
    const s = makeState({
      hands: [
        ['9D', '4S', 'KC'],
        ['5H', '6H'],
      ],
      discard: ['9S'],
    });
    expect(decide(s, 0).action.type).toBe('PLAY_CARD');
  });

  it('sheds the highest-value ordinary card (K♠ 10 over 4♠ 5)', () => {
    const s = makeState({
      hands: [
        ['KS', '4S', '3D'],
        ['5H', '6H', '7C'],
      ],
      discard: ['9S'],
    });
    expect(decide(s, 0)).toEqual({
      action: { type: 'PLAY_CARD', playerId: 'P0', cardId: 'KS' },
      reason: 'SHED',
    });
  });

  it('draws only when nothing is playable; passes when nothing is drawable either', () => {
    const s = makeState({
      hands: [
        ['3D', '4D'],
        ['5H', '6H'],
      ],
      discard: ['9S'],
    });
    expect(decide(s, 0)).toEqual({ action: { type: 'DRAW_CARD', playerId: 'P0' }, reason: 'DRAW' });
    const ex = makeState({ hands: [['3D', '4D'], ['5H']], discard: ['9S'], drawPile: [], rest: 1 });
    expect(decide(ex, 0)).toEqual({ action: { type: 'PASS', playerId: 'P0' }, reason: 'PASS' });
  });

  it('goes out with its last card, including a final Jack (no suit needed)', () => {
    expect(decide(makeState({ hands: [['4S'], ['5H', '6H']], discard: ['9S'] }), 0).reason).toBe(
      'GO_OUT',
    );
    const j = decide(makeState({ hands: [['JD'], ['5H', '6H']], discard: ['9S'] }), 0);
    expect(j).toEqual({
      action: { type: 'PLAY_CARD', playerId: 'P0', cardId: 'JD' },
      reason: 'GO_OUT',
    });
  });

  it('attacks with a 2 / A♠ / 8 when the next player is about to go out', () => {
    const s = makeState({
      hands: [
        ['KS', '2S', '4S'],
        ['5H', '6H'],
        ['3C', '4C', '5C'],
      ],
      discard: ['9S'],
    });
    expect(decide(s, 0)).toEqual({
      action: { type: 'PLAY_CARD', playerId: 'P0', cardId: '2S' },
      reason: 'ATTACK',
    });
  });

  it('plays a Jack only when no ordinary card is playable, naming its strongest suit', () => {
    const s = makeState({
      hands: [
        ['JS', 'KH', 'QH', '3H', '4C'],
        ['5D', '6D', '7D'],
      ],
      discard: ['9D'],
    });
    // 9♦ on top: no diamond, no 9 → only the Jack. Hearts: 3 cards → name hearts.
    expect(decide(s, 0)).toEqual({
      action: { type: 'PLAY_CARD', playerId: 'P0', cardId: 'JS', chosenSuit: 'hearts' },
      reason: 'PLAY_JACK',
    });
  });

  it('prefers an ordinary card over a Jack', () => {
    const s = makeState({
      hands: [
        ['JS', '4D', 'KH'],
        ['5C', '6C', '7C'],
      ],
      discard: ['9D'],
    });
    expect(decide(s, 0).action).toEqual({ type: 'PLAY_CARD', playerId: 'P0', cardId: '4D' });
  });
});

describe('bot: 7 of Hearts', () => {
  it('plays it when the rest of the hand is cheap (≤ 35)', () => {
    const s = makeState({
      hands: [
        ['7H', '4S', '3D'],
        ['5C', '6C', '8C', '9C'],
      ],
      discard: ['9S'],
    });
    expect(decide(s, 0).reason).toBe('PLAY_SEVEN_OF_HEARTS');
  });

  it('plays it when an opponent is about to go out', () => {
    const s = makeState({
      hands: [
        ['7H', 'AS', 'KD', '4S'],
        ['5C', '6C'],
      ],
      discard: ['9S'],
    });
    expect(decide(s, 0).reason).toBe('PLAY_SEVEN_OF_HEARTS');
  });

  it('holds it while the hand is expensive and nobody is close, shedding instead', () => {
    const s = makeState({
      hands: [
        ['7H', 'AS', 'KS', '4D'],
        ['5C', '6C', '8D', '9C'],
      ],
      discard: ['9S'],
    });
    const d = decide(s, 0);
    expect(d.reason).toBe('SHED');
    expect(d.action).toMatchObject({ cardId: 'AS' }); // highest-value legal card
  });

  it('uses it as a last resort rather than drawing', () => {
    const s = makeState({
      hands: [
        ['7H', 'AC', 'KD', '2D'],
        ['5C', '6C', '8D', '9C'],
      ],
      discard: ['9S'],
    });
    expect(decide(s, 0).reason).toBe('LAST_RESORT_SEVEN_OF_HEARTS');
  });
});

describe('bot: penalties and skips', () => {
  it('counters a 2-stack with a 2, otherwise accepts', () => {
    const pending = { kind: 'TWO_STACK', amount: 2, targetId: 'P0' } as const;
    const c = makeState({
      hands: [
        ['2H', '5S'],
        ['5C', '6C'],
      ],
      discard: ['2S'],
      pending,
    });
    expect(decide(c, 0)).toEqual({
      action: { type: 'PLAY_CARD', playerId: 'P0', cardId: '2H' },
      reason: 'COUNTER_PENALTY',
    });
    const a = makeState({
      hands: [
        ['3H', '5S'],
        ['5C', '6C'],
      ],
      discard: ['2S'],
      pending,
    });
    expect(decide(a, 0)).toEqual({
      action: { type: 'ACCEPT_PENALTY', playerId: 'P0' },
      reason: 'ACCEPT_PENALTY',
    });
  });

  it('passes an Ace-of-Spades penalty with another Ace, otherwise accepts', () => {
    const pending = { kind: 'ACE_OF_SPADES', amount: 5, targetId: 'P0' } as const;
    const c = makeState({
      hands: [
        ['AD', '2S'],
        ['5C', '6C'],
      ],
      discard: ['AS'],
      pending,
    });
    expect(decide(c, 0).action).toEqual({ type: 'PLAY_CARD', playerId: 'P0', cardId: 'AD' });
    const a = makeState({
      hands: [
        ['2D', 'JS'],
        ['5C', '6C'],
      ],
      discard: ['AS'],
      pending,
    });
    expect(decide(a, 0).reason).toBe('ACCEPT_PENALTY');
  });

  it('counters a skip with an 8, otherwise accepts it', () => {
    const pending = { kind: 'SKIP', targetId: 'P0' } as const;
    const c = makeState({
      hands: [
        ['8D', '5S'],
        ['5C', '6C'],
      ],
      discard: ['8S'],
      pending,
    });
    expect(decide(c, 0).reason).toBe('COUNTER_SKIP');
    const a = makeState({
      hands: [
        ['3D', '5S'],
        ['5C', '6C'],
      ],
      discard: ['8S'],
      pending,
    });
    expect(decide(a, 0)).toEqual({
      action: { type: 'ACCEPT_SKIP', playerId: 'P0' },
      reason: 'ACCEPT_SKIP',
    });
  });
});

describe('bot: refusals and determinism', () => {
  it('never acts for an eliminated player, out of turn, or after the round', () => {
    const s = makeState({ hands: [['4S', '5S'], [], ['5C']], discard: ['9S'], eliminated: [1] });
    expect(chooseBotAction(s, 'P1', rng())).toEqual({
      ok: false,
      error: { code: 'PLAYER_ELIMINATED', playerId: 'P1' },
    });
    expect(chooseBotAction(s, 'P2', rng())).toEqual({
      ok: false,
      error: { code: 'NOT_BOTS_TURN', playerId: 'P2' },
    });
    expect(chooseBotAction(s, 'ghost', rng())).toMatchObject({
      ok: false,
      error: { code: 'UNKNOWN_PLAYER' },
    });
    const over = applyAction(makeState({ hands: [['7H', '4S'], ['5C']], discard: ['9S'] }), {
      type: 'PLAY_CARD',
      playerId: 'P0',
      cardId: '7H',
    });
    if (!over.ok) throw new Error();
    expect(chooseBotAction(over.value, 'P0', rng())).toEqual({
      ok: false,
      error: { code: 'ROUND_NOT_IN_PROGRESS' },
    });
  });

  it('the same state and seed always give the same decision; ties are broken by the seed', () => {
    // 4♠ and 4♣? Use two equal cards: 5♠ and 5♣ on a 5-rank top: both score 5 with 0 suit depth.
    const s = makeState({
      hands: [
        ['5S', '5C'],
        ['6H', '7D'],
      ],
      discard: ['5D'],
    });
    const picks = new Set<string>();
    for (let seed = 0; seed < 20; seed++) {
      const a = decide(s, 0, seed);
      const b = decide(s, 0, seed);
      expect(a).toEqual(b);
      picks.add((a.action as { cardId: string }).cardId);
    }
    expect([...picks].sort()).toEqual(['5C', '5S']); // both tie candidates get chosen across seeds
  });

  it('does not mutate the state', () => {
    const s = makeState({
      hands: [
        ['KS', '4S'],
        ['5H', '6H'],
      ],
      discard: ['9S'],
    });
    const snap = JSON.stringify(s);
    decide(s, 0);
    expect(JSON.stringify(s)).toBe(snap);
  });
});
