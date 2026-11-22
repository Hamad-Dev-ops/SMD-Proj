/**
 * Test helpers for building exact engine states.
 *
 * `makeState` lets a test specify hands, discard pile and (optionally) the
 * draw pile by card id; every card not mentioned is placed automatically so
 * the 52-card invariant always holds. `act` applies an action and fails the
 * test with a readable message if it is rejected or the result is invalid.
 */
import {
  applyAction,
  getCardById,
  STANDARD_DECK,
  validateGameState,
  type Card,
  type EngineError,
  type GameAction,
  type GameState,
  type PendingEffect,
  type Player,
  type RoundInProgressState,
  type Suit,
} from '@/engine';

export const card = (id: string): Card => {
  const c = getCardById(id);
  if (!c) throw new Error(`Unknown test card ${id}`);
  return c;
};
const cards = (ids: readonly string[]) => ids.map(card);

export interface StateSpec {
  /** One entry per seat; seat 0 is the human ("P0"). */
  hands: string[][];
  /** Bottom → top. Must not be empty. */
  discard: string[];
  /** Bottom → top. If omitted, all unplaced cards go here. */
  drawPile?: string[];
  /**
   * Where to put cards not mentioned anywhere (only used when `drawPile`
   * is given): 'discardBottom' (default) or a seat index to append to that hand.
   */
  rest?: 'discardBottom' | number;
  current?: number;
  pending?: PendingEffect | null;
  activeSuit?: Suit | null;
  counter?: number;
  eliminated?: number[];
  rngState?: number;
}

export const pid = (seat: number) => `P${seat}`;

export function makeState(spec: StateSpec): RoundInProgressState {
  const used = new Set<string>([...spec.hands.flat(), ...spec.discard, ...(spec.drawPile ?? [])]);
  const unplaced = STANDARD_DECK.filter((c) => !used.has(c.id));

  const hands = spec.hands.map((h) => cards(h));
  let discard = cards(spec.discard);
  let drawPile: Card[];
  if (spec.drawPile === undefined) {
    drawPile = unplaced;
  } else {
    drawPile = cards(spec.drawPile);
    const rest = spec.rest ?? 'discardBottom';
    if (rest === 'discardBottom') discard = [...unplaced, ...discard];
    else hands[rest] = [...(hands[rest] ?? []), ...unplaced];
  }

  const players: Player[] = hands.map((hand, seat) => ({
    id: pid(seat),
    name: seat === 0 ? 'You' : `Bot ${seat}`,
    isHuman: seat === 0,
    seat,
    hand,
    eliminated: spec.eliminated?.includes(seat) ?? false,
  }));

  const state: RoundInProgressState = {
    status: 'IN_PROGRESS',
    roundNumber: 1,
    players,
    direction: 'CLOCKWISE',
    drawPile,
    discardPile: discard,
    activeSuit: spec.activeSuit ?? null,
    pending: spec.pending ?? null,
    currentPlayerId: pid(spec.current ?? 0),
    consecutiveNoProgressCount: spec.counter ?? 0,
    rngState: spec.rngState ?? 12345,
    actionCount: 0,
    log: [],
  };
  const report = validateGameState(state);
  if (!report.ok)
    throw new Error(`makeState built an invalid state:\n${report.problems.join('\n')}`);
  return state;
}

/** Apply an action that must succeed; returns the new state. */
export function act(state: GameState, action: GameAction): GameState {
  const result = applyAction(state, action);
  if (!result.ok) {
    throw new Error(`Action ${JSON.stringify(action)} rejected: ${JSON.stringify(result.error)}`);
  }
  expect(validateGameState(result.value).ok).toBe(true);
  return result.value;
}

/** Apply an action that must fail; returns the error and checks the state was not touched. */
export function reject(state: GameState, action: GameAction): EngineError {
  const snapshot = JSON.stringify(state);
  const result = applyAction(state, action);
  if (result.ok) throw new Error(`Action ${JSON.stringify(action)} was unexpectedly accepted`);
  expect(JSON.stringify(state)).toBe(snapshot);
  return result.error;
}

export const play = (seat: number, cardId: string, chosenSuit?: Suit): GameAction =>
  chosenSuit === undefined
    ? { type: 'PLAY_CARD', playerId: pid(seat), cardId: cardId as Card['id'] }
    : { type: 'PLAY_CARD', playerId: pid(seat), cardId: cardId as Card['id'], chosenSuit };
export const draw = (seat: number): GameAction => ({ type: 'DRAW_CARD', playerId: pid(seat) });
export const acceptPenalty = (seat: number): GameAction => ({
  type: 'ACCEPT_PENALTY',
  playerId: pid(seat),
});
export const acceptSkip = (seat: number): GameAction => ({
  type: 'ACCEPT_SKIP',
  playerId: pid(seat),
});
export const pass = (seat: number): GameAction => ({ type: 'PASS', playerId: pid(seat) });

export const handIds = (state: GameState, seat: number) =>
  state.players[seat]!.hand.map((c) => c.id);
export const top = (state: GameState) => state.discardPile[state.discardPile.length - 1]!.id;
export const lastEvents = (state: GameState, n: number) => state.log.slice(-n);
export const eventsOf = <T extends GameState['log'][number]['type']>(state: GameState, type: T) =>
  state.log.filter((e) => e.type === type) as Extract<GameState['log'][number], { type: T }>[];

/** Recursively freeze a value so any mutation attempt throws in strict mode. */
export function deepFreeze<T>(value: T): T {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const v of Object.values(value)) deepFreeze(v);
  }
  return value;
}
