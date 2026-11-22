/**
 * THE authoritative legal-move validator. Human UI, future bots and
 * `applyAction` all use `checkAction` / `getLegalActions`; no other module
 * may define what is legal.
 *
 * Precedence (first failing check wins):
 *   1. Action shape is known                          → INVALID_ACTION
 *   2. Round is in progress                           → ROUND_OVER
 *   3. Player exists, is active, and it is their turn → UNKNOWN_PLAYER / PLAYER_ELIMINATED / NOT_YOUR_TURN
 *   4. Action-specific rules:
 *      PLAY_CARD
 *        a. card is in the player's hand             → CARD_NOT_IN_HAND
 *        b. PENDING EFFECT FIRST (R-14: "normal play is paused"):
 *             2-stack       → only a 2               (R-10a)
 *             Ace of Spades → only A♥/A♦/A♣          (R-11a, R-12a; A♠ can't pass itself)
 *             skip          → only an 8              (R-13)
 *           This also rejects Jacks and the 7♥ under any pending effect
 *           (R-08, R-14, D-01) and makes going out on an ordinary card under a
 *           pending penalty impossible (D-09).
 *        c. otherwise normal matching:
 *             Jack / 7♥ are wild                      (R-08, R-09)
 *             active suit set by a Jack → suit must equal it (D-03)
 *             else same suit OR same rank as top card (R-06; also after an
 *             accepted penalty, D-20)
 *        d. suit choice: a non-final Jack needs a valid chosenSuit (R-08);
 *           a final Jack may omit it (D-05, ignored if given); other cards
 *           must not carry one.
 *      DRAW_CARD   no pending effect (R-07, R-14) and ≥ 1 drawable card (D-16c)
 *      ACCEPT_PENALTY  a 2-stack or Ace-of-Spades penalty is pending
 *      ACCEPT_SKIP     a skip is pending
 *      PASS        no pending effect, 0 drawable, and no playable card (D-16c)
 */
import { isCounterAce, isEight, isJack, isSuit, isTwo, isWildCard } from './cards';
import { drawableCount } from './piles';
import type {
  EngineError,
  GameAction,
  GameState,
  IllegalCardReason,
  Player,
  PlayerId,
  RoundInProgressState,
} from './state';
import { SUITS, type Card } from './types';

const ACTION_TYPES: ReadonlySet<string> = new Set([
  'PLAY_CARD',
  'DRAW_CARD',
  'ACCEPT_PENALTY',
  'ACCEPT_SKIP',
  'PASS',
]);

/** Top card of the discard pile. The pile is never empty in a valid state. */
export function topCard(state: Pick<GameState, 'discardPile'>): Card {
  const top = state.discardPile[state.discardPile.length - 1];
  if (!top) throw new Error('Invalid state: discard pile is empty');
  return top;
}

export function drawableCountOf(state: Pick<GameState, 'drawPile' | 'discardPile'>): number {
  return drawableCount(state.drawPile, state.discardPile);
}

/** Card-level rule (steps 4b–4c). `null` = the card may be played now. */
export function checkCardRule(state: RoundInProgressState, card: Card): IllegalCardReason | null {
  const pending = state.pending;
  if (pending) {
    switch (pending.kind) {
      case 'TWO_STACK':
        return isTwo(card) ? null : 'ONLY_TWO_ANSWERS_TWO_STACK';
      case 'ACE_OF_SPADES':
        return isCounterAce(card) ? null : 'ONLY_OTHER_ACE_ANSWERS_ACE_OF_SPADES';
      case 'SKIP':
        return isEight(card) ? null : 'ONLY_EIGHT_ANSWERS_SKIP';
    }
  }
  if (isWildCard(card)) return null;
  if (state.activeSuit !== null) {
    return card.suit === state.activeSuit ? null : 'DOES_NOT_MATCH_ACTIVE_SUIT';
  }
  const top = topCard(state);
  return card.suit === top.suit || card.rank === top.rank ? null : 'DOES_NOT_MATCH';
}

/** Cards in the current player's hand that may be played now. */
export function getPlayableCards(state: GameState, playerId: PlayerId): Card[] {
  if (state.status !== 'IN_PROGRESS' || state.currentPlayerId !== playerId) return [];
  const player = state.players.find((p) => p.id === playerId);
  if (!player) return [];
  return player.hand.filter((c) => checkCardRule(state, c) === null);
}

function checkTurnOwner(state: GameState, playerId: string): EngineError | Player {
  if (state.status !== 'IN_PROGRESS') return { code: 'ROUND_OVER' };
  const player = state.players.find((p) => p.id === playerId);
  if (!player) return { code: 'UNKNOWN_PLAYER', playerId };
  if (player.eliminated) return { code: 'PLAYER_ELIMINATED', playerId };
  if (state.currentPlayerId !== player.id) {
    return { code: 'NOT_YOUR_TURN', playerId, currentPlayerId: state.currentPlayerId };
  }
  return player;
}

/** `null` if `action` is legal in `state`; otherwise the first rule it breaks. */
export function checkAction(state: GameState, action: GameAction): EngineError | null {
  if (
    typeof action !== 'object' ||
    action === null ||
    !ACTION_TYPES.has((action as { type?: unknown }).type as string)
  ) {
    return { code: 'INVALID_ACTION', detail: 'Unknown action type' };
  }
  const owner = checkTurnOwner(state, action.playerId);
  if ('code' in owner) return owner;
  const player = owner;
  const s = state as RoundInProgressState; // checkTurnOwner guarantees IN_PROGRESS

  switch (action.type) {
    case 'PLAY_CARD': {
      const card = player.hand.find((c) => c.id === action.cardId);
      if (!card) return { code: 'CARD_NOT_IN_HAND', playerId: player.id, cardId: action.cardId };
      const reason = checkCardRule(s, card);
      if (reason) return { code: 'ILLEGAL_CARD', cardId: card.id, reason };
      const isFinal = player.hand.length === 1;
      if (isJack(card)) {
        if (action.chosenSuit === undefined) {
          if (!isFinal) return { code: 'SUIT_REQUIRED', cardId: card.id };
        } else if (!isSuit(action.chosenSuit)) {
          return { code: 'INVALID_SUIT', suit: action.chosenSuit };
        }
      } else if (action.chosenSuit !== undefined) {
        return { code: 'SUIT_NOT_APPLICABLE', cardId: card.id };
      }
      return null;
    }
    case 'DRAW_CARD':
      if (s.pending) {
        return {
          code: 'DRAW_NOT_ALLOWED',
          reason: s.pending.kind === 'SKIP' ? 'SKIP_PENDING' : 'PENALTY_PENDING',
        };
      }
      return drawableCountOf(s) > 0 ? null : { code: 'NO_CARDS_TO_DRAW' };
    case 'ACCEPT_PENALTY':
      return s.pending && s.pending.kind !== 'SKIP' ? null : { code: 'NO_PENALTY_PENDING' };
    case 'ACCEPT_SKIP':
      return s.pending?.kind === 'SKIP' ? null : { code: 'NO_SKIP_PENDING' };
    case 'PASS':
      if (s.pending) return { code: 'PASS_NOT_ALLOWED', reason: 'EFFECT_PENDING' };
      if (drawableCountOf(s) > 0) {
        return { code: 'PASS_NOT_ALLOWED', reason: 'CARDS_AVAILABLE_TO_DRAW' };
      }
      if (player.hand.some((c) => checkCardRule(s, c) === null)) {
        return { code: 'PASS_NOT_ALLOWED', reason: 'LEGAL_PLAY_AVAILABLE' };
      }
      return null;
  }
}

export function isLegalAction(state: GameState, action: GameAction): boolean {
  return checkAction(state, action) === null;
}

/**
 * Every legal action for `playerId` (empty if it is not their turn or the
 * round is over). A non-final Jack appears once per suit. Built by filtering
 * candidates through `checkAction`, so it can never disagree with it.
 */
export function getLegalActions(state: GameState, playerId: PlayerId): GameAction[] {
  if (state.status !== 'IN_PROGRESS' || state.currentPlayerId !== playerId) return [];
  const player = state.players.find((p) => p.id === playerId);
  if (!player) return [];

  const candidates: GameAction[] = [];
  for (const card of player.hand) {
    if (isJack(card) && player.hand.length > 1) {
      for (const suit of SUITS) {
        candidates.push({ type: 'PLAY_CARD', playerId, cardId: card.id, chosenSuit: suit });
      }
    } else {
      candidates.push({ type: 'PLAY_CARD', playerId, cardId: card.id });
    }
  }
  candidates.push(
    { type: 'DRAW_CARD', playerId },
    { type: 'ACCEPT_PENALTY', playerId },
    { type: 'ACCEPT_SKIP', playerId },
    { type: 'PASS', playerId },
  );
  return candidates.filter((a) => checkAction(state, a) === null);
}
