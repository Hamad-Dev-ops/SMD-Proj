/**
 * Gameplay integration through the app reducer — real engine, real bots, no
 * mocks. This is the same code path the screens use.
 */
import { chooseBotAction, isHumanTurn } from '@/bots';
import { createSeededRng, type GameAction, type MatchState } from '@/engine';
import {
  gameReducer,
  initialGameStoreState,
  validateConfig,
  type GameCommand,
  type GameStoreState,
} from '@/state/gameStore';

import { gameFrom, storeWith } from './gameHelpers';

const run = (s: GameStoreState, ...cmds: GameCommand[]) => cmds.reduce(gameReducer, s);
const play = (
  cardId: string,
  chosenSuit?: 'hearts' | 'diamonds' | 'clubs' | 'spades',
): GameCommand => ({
  type: 'HUMAN_ACTION',
  action: (chosenSuit
    ? { type: 'PLAY_CARD', playerId: 'P0', cardId, chosenSuit }
    : { type: 'PLAY_CARD', playerId: 'P0', cardId }) as GameAction,
});
const human = (type: 'DRAW_CARD' | 'ACCEPT_PENALTY' | 'ACCEPT_SKIP' | 'PASS'): GameCommand => ({
  type: 'HUMAN_ACTION',
  action: { type, playerId: 'P0' },
});
const m = (s: GameStoreState): MatchState => s.game!.session.match;
const hand = (s: GameStoreState, seat = 0) => m(s).round.players[seat]!.hand.map((c) => c.id);
const top = (s: GameStoreState) => m(s).round.discardPile.at(-1)!.id;

const config = { humanName: 'Sam', opponentNames: ['Ava', 'Rafi'] };

describe('START', () => {
  it('creates a fresh engine match: 7 cards each, the human starts', () => {
    const s = run(initialGameStoreState, {
      type: 'START',
      config,
      seed: 42,
      now: '2026-11-22T10:00:00.000Z',
    });
    expect(s.error).toBeNull();
    expect(m(s).players.map((p) => [p.name, p.cumulativeScore, p.eliminated])).toEqual([
      ['Sam', 0, false],
      ['Ava', 0, false],
      ['Rafi', 0, false],
    ]);
    expect(m(s).round.players.every((p) => p.hand.length === 7)).toBe(true);
    expect(isHumanTurn(m(s))).toBe(true);
    expect(s.game!.feed[0]!.event.type).toBe('ROUND_STARTED');
    expect(s.game!.id).toMatch(/^m_/);
  });

  it('rejects an invalid configuration without creating a game', () => {
    expect(validateConfig({ humanName: 'A', opponentNames: [] })).toBe('PLAYER_COUNT');
    expect(validateConfig({ humanName: 'A', opponentNames: ['a'] })).toBe('DUPLICATE_NAME');
    const s = run(initialGameStoreState, {
      type: 'START',
      config: { humanName: 'Sam', opponentNames: ['1', '2', '3', '4', '5', '6'] },
      seed: 1,
      now: '2026-11-22T10:00:00.000Z',
    });
    expect(s.game).toBeNull();
    expect(s.error).toMatch(/Invalid setup/);
  });

  it('a new START replaces the old match completely (fresh deck, no carried state)', () => {
    const a = run(initialGameStoreState, {
      type: 'START',
      config,
      seed: 1,
      now: '2026-11-22T10:00:00.000Z',
    });
    const b = run(a, { type: 'START', config, seed: 2, now: '2026-11-22T11:00:00.000Z' });
    expect(b.game!.id).not.toBe(a.game!.id);
    expect(m(b).roundNumber).toBe(1);
    expect(m(b).rounds).toEqual([]);
    expect(hand(b)).not.toEqual(hand(a));
  });
});

describe('human actions go through the engine', () => {
  it('plays a legal card: hand, discard and turn update; the event reaches the feed', () => {
    const s = run(
      storeWith(
        gameFrom({
          hands: [
            ['9S', '4S', 'KD'],
            ['5H', '6H'],
          ],
          discard: ['5S'],
        }),
      ),
      play('9S'),
    );
    expect(hand(s)).toEqual(['4S', 'KD']);
    expect(top(s)).toBe('9S');
    expect(m(s).round.currentPlayerId).toBe('P1');
    expect(s.game!.feed.some((f) => f.event.type === 'CARD_PLAYED')).toBe(true);
  });

  it('rejects an illegal card with a message and leaves the game untouched', () => {
    const start = storeWith(
      gameFrom({
        hands: [
          ['9S', 'KD'],
          ['5H', '6H'],
        ],
        discard: ['5S'],
      }),
    );
    const s = run(start, play('KD'));
    expect(s.error).toBe("That card can't be played now.");
    expect(s.game).toBe(start.game);
  });

  it('draws a card and passes the turn', () => {
    const s = run(
      storeWith(gameFrom({ hands: [['3D'], ['5H', '6H']], discard: ['9S'] })),
      human('DRAW_CARD'),
    );
    expect(hand(s)).toHaveLength(2);
    expect(m(s).round.currentPlayerId).toBe('P1');
  });

  it('refuses a human action when it is a bot’s turn', () => {
    const s = run(
      storeWith(gameFrom({ hands: [['3D'], ['5H', '6H']], discard: ['9S'], current: 1 })),
      human('DRAW_CARD'),
    );
    expect(s.error).toBe("It isn't your turn.");
  });
});

describe('special cards (engine rules, UI path)', () => {
  it('Jack + chosen suit sets the active suit; a Jack without a suit is refused', () => {
    const g = storeWith(
      gameFrom({
        hands: [
          ['JS', '4D'],
          ['5H', '6H'],
        ],
        discard: ['9C'],
      }),
    );
    expect(run(g, play('JS')).error).toBe('Choose a suit for your Jack.');
    expect(m(run(g, play('JS', 'hearts'))).round.activeSuit).toBe('hearts');
  });

  it('a 2 puts a penalty on the next player; accepting a pending 2-stack draws it', () => {
    const s = run(
      storeWith(
        gameFrom({
          hands: [
            ['2S', '4D'],
            ['5H', '6H'],
          ],
          discard: ['9S'],
        }),
      ),
      play('2S'),
    );
    expect(m(s).round.pending).toEqual({ kind: 'TWO_STACK', amount: 2, targetId: 'P1' });
    const t = run(
      storeWith(
        gameFrom({
          hands: [['3H'], ['5H', '6H']],
          discard: ['2S'],
          pending: { kind: 'TWO_STACK', amount: 4, targetId: 'P0' },
        }),
      ),
      human('ACCEPT_PENALTY'),
    );
    expect(hand(t)).toHaveLength(5);
    expect(m(t).round.pending).toBeNull();
  });

  it('passing the Ace of Spades penalty with another Ace keeps it at 5', () => {
    const s = run(
      storeWith(
        gameFrom({
          hands: [
            ['AH', '3D'],
            ['5H', '6H'],
          ],
          discard: ['AS'],
          pending: { kind: 'ACE_OF_SPADES', amount: 5, targetId: 'P0' },
        }),
      ),
      play('AH'),
    );
    expect(m(s).round.pending).toEqual({ kind: 'ACE_OF_SPADES', amount: 5, targetId: 'P1' });
  });

  it('an 8 skips the bot; the bot answers through the Phase 5 strategy', () => {
    const s = run(
      storeWith(
        gameFrom({
          hands: [
            ['8S', '4S'],
            ['5H', '6H'],
          ],
          discard: ['9S'],
        }),
      ),
      play('8S'),
      { type: 'BOT_STEP' },
    );
    // Bot (no 8) accepts the skip → the human plays again (2 players, D-19).
    expect(m(s).round.pending).toBeNull();
    expect(isHumanTurn(m(s))).toBe(true);
    expect(s.game!.feed.some((f) => f.event.type === 'PLAYER_SKIPPED')).toBe(true);
  });

  it('the 7♥ ends the round at once and the round is scored', () => {
    const s = run(
      storeWith(
        gameFrom({
          hands: [
            ['7H', 'KS'],
            ['5H', '6H', 'AS'],
          ],
          discard: ['9S'],
        }),
      ),
      play('7H'),
    );
    expect(m(s).status).toBe('ROUND_COMPLETE');
    const rec = m(s).rounds[0]!;
    expect(rec).toMatchObject({ reason: 'SEVEN_OF_HEARTS', winnerId: 'P0' });
    expect(rec.scores.map((x) => x.points)).toEqual([10, 110]);
  });
});

describe('bot turns, rounds and the whole match', () => {
  it('BOT_STEP performs exactly one bot action and is a no-op on the human’s turn', () => {
    const start = storeWith(
      gameFrom({ hands: [['3D'], ['5S', '6H']], discard: ['9S'], current: 1 }),
    );
    const s = run(start, { type: 'BOT_STEP' });
    expect(m(s).round.actionCount).toBe(1);
    expect(isHumanTurn(m(s))).toBe(true);
    expect(run(s, { type: 'BOT_STEP' })).toBe(s);
  });

  it('NEXT_ROUND starts round 2 with the D-14 starter and a fresh deal; totals carry over', () => {
    const done = run(
      storeWith(gameFrom({ hands: [['5S'], ['KH', 'QH'], ['3C']], discard: ['9S'] })),
      play('5S'),
    );
    expect(m(done).status).toBe('ROUND_COMPLETE');
    const s = run(done, { type: 'NEXT_ROUND' });
    expect(m(s).roundNumber).toBe(2);
    expect(m(s).round.currentPlayerId).toBe('P0'); // scored 0 (fewest)
    expect(m(s).players.map((p) => p.cumulativeScore)).toEqual([0, 20, 5]);
    expect(m(s).round.players.map((p) => p.hand.length)).toEqual([7, 7, 7]);
  });

  it('a whole match played through the reducer reaches final placements', () => {
    let s = run(initialGameStoreState, {
      type: 'START',
      config,
      seed: 7,
      now: '2026-11-22T10:00:00.000Z',
    });
    const rng = createSeededRng(3);
    for (let i = 0; i < 20_000 && m(s).status !== 'MATCH_COMPLETE'; i++) {
      const match = m(s);
      if (match.status === 'ROUND_COMPLETE') s = run(s, { type: 'NEXT_ROUND' });
      else if (match.status === 'AWAITING_HUMAN_DECISION') s = run(s, { type: 'WATCH' });
      else if (isHumanTurn(match)) {
        const d = chooseBotAction(match.round, match.round.currentPlayerId!, rng);
        if (!d.ok) throw new Error();
        s = run(s, { type: 'HUMAN_ACTION', action: d.value.action });
      } else s = run(s, { type: 'BOT_STEP' });
      expect(s.error).toBeNull();
    }
    const final = m(s);
    expect(final.status).toBe('MATCH_COMPLETE');
    if (final.status !== 'MATCH_COMPLETE') return;
    expect(final.result.placements).toHaveLength(3);
    expect(final.result.placements[0]!.placement).toBe(1);
    expect(final.rounds.length).toBeGreaterThan(1);
    expect(final.players.filter((p) => p.eliminated)).toHaveLength(2);
  });
});
