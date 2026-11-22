/**
 * Whole-state validation, run by `applyAction` before and after every
 * transition. A state that fails is never returned to callers.
 */
import { isAce, isEight, isJack, isSevenOfHearts, isSuit, isTwo } from './cards';
import { describeIssue, validateCardIntegrity, type CardLocation } from './invariants';
import type { GameState } from './state';
import { MAX_PLAYERS, MIN_PLAYERS } from './deck';

export interface StateReport {
  readonly ok: boolean;
  readonly problems: readonly string[];
}

export function stateLocations(state: GameState): CardLocation[] {
  return [
    ...state.players.map((p) => ({ name: `hand:${p.id}`, cards: p.hand })),
    { name: 'drawPile', cards: state.drawPile },
    { name: 'discardPile', cards: state.discardPile },
  ];
}

export function validateGameState(state: GameState): StateReport {
  const problems: string[] = [];
  const add = (p: string) => problems.push(p);

  // 52 cards, each exactly once, all valid.
  for (const issue of validateCardIntegrity(stateLocations(state)).issues)
    add(describeIssue(issue));

  // Players.
  const { players } = state;
  if (players.length < MIN_PLAYERS || players.length > MAX_PLAYERS) {
    add(`Player count ${players.length} outside ${MIN_PLAYERS}–${MAX_PLAYERS}`);
  }
  const ids = new Set<string>();
  players.forEach((p, i) => {
    if (typeof p.id !== 'string' || p.id.length === 0) add(`Player at seat ${i} has no id`);
    if (ids.has(p.id)) add(`Duplicate player id ${p.id}`);
    ids.add(p.id);
    if (p.seat !== i) add(`Player ${p.id} has seat ${p.seat} but is at index ${i}`);
    if (p.eliminated && p.hand.length > 0) add(`Eliminated player ${p.id} holds cards`);
  });
  const active = players.filter((p) => !p.eliminated);
  if (active.length < 2 && state.status === 'IN_PROGRESS') add('Fewer than 2 active players');

  // Piles and counters.
  if (state.discardPile.length === 0) add('Discard pile is empty');
  const top = state.discardPile[state.discardPile.length - 1];
  if (!Number.isInteger(state.consecutiveNoProgressCount) || state.consecutiveNoProgressCount < 0) {
    add(`Invalid consecutiveNoProgressCount ${state.consecutiveNoProgressCount}`);
  }
  if (!Number.isInteger(state.roundNumber) || state.roundNumber < 1) add('Invalid roundNumber');
  if (state.direction !== 'CLOCKWISE') add(`Invalid direction ${String(state.direction)}`);

  // Active suit (D-03): only ever set by a Jack, which must still be on top.
  if (state.activeSuit !== null) {
    if (!isSuit(state.activeSuit)) add(`Invalid active suit ${String(state.activeSuit)}`);
    if (top && !isJack(top)) add('Active suit set but the top card is not a Jack');
  }

  if (state.status === 'IN_PROGRESS') {
    const current = players.find((p) => p.id === state.currentPlayerId);
    if (!current) add(`Current player ${state.currentPlayerId} does not exist`);
    else if (current.eliminated) add(`Current player ${current.id} is eliminated`);
    for (const p of active) {
      if (p.hand.length === 0) add(`Active player ${p.id} has an empty hand mid-round`);
    }
    if (state.consecutiveNoProgressCount >= active.length) {
      add('consecutiveNoProgressCount reached the blocked threshold without ending the round');
    }
    const pending = state.pending;
    if (pending) {
      if (pending.targetId !== state.currentPlayerId)
        add('Pending effect does not target the current player');
      if (pending.kind === 'TWO_STACK') {
        if (
          !Number.isInteger(pending.amount) ||
          pending.amount < 2 ||
          pending.amount > 8 ||
          pending.amount % 2 !== 0
        ) {
          add(`Invalid 2-stack amount ${pending.amount}`);
        }
        if (top && !isTwo(top)) add('2-stack pending but the top card is not a 2');
      } else if (pending.kind === 'ACE_OF_SPADES') {
        // Typed as the literal 5, but states can come from outside (e.g. storage), so check at runtime.
        const amount: number = pending.amount;
        if (amount !== 5) add(`Invalid Ace-of-Spades amount ${amount}`);
        if (top && !isAce(top)) add('Ace penalty pending but the top card is not an Ace');
      } else if (pending.kind === 'SKIP') {
        if (top && !isEight(top)) add('Skip pending but the top card is not an 8');
      } else {
        add('Unknown pending effect');
      }
    }
  } else if (state.status === 'ROUND_OVER') {
    if (state.currentPlayerId !== null) add('Finished round still has a current player');
    if (state.pending !== null) add('Finished round still has a pending effect');
    if (state.activeSuit !== null) add('Finished round still has an active suit');
    const { outcome } = state;
    if (outcome.reason === 'BLOCKED') {
      if (outcome.winnerId !== null) add('Blocked round must have no winner');
    } else {
      const winner = players.find((p) => p.id === outcome.winnerId);
      if (!winner) add(`Round winner ${String(outcome.winnerId)} does not exist`);
      else {
        if (winner.eliminated) add('Round winner is eliminated');
        if (outcome.reason === 'EMPTIED_HAND' && winner.hand.length > 0) {
          add('EMPTIED_HAND winner still holds cards');
        }
      }
      if (outcome.reason === 'SEVEN_OF_HEARTS' && top && !isSevenOfHearts(top)) {
        add('SEVEN_OF_HEARTS outcome but the top card is not the 7♥');
      }
    }
  } else {
    add(`Unknown status ${String((state as { status: unknown }).status)}`);
  }

  return { ok: problems.length === 0, problems };
}
