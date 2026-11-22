/**
 * Initial dealing: hands, draw pile and the neutral starting discard.
 *
 * Pile convention used throughout the engine: the TOP of a pile is the
 * LAST element of its array (draw = take from the end; play = append).
 * The BOTTOM is index 0.
 *
 * Rules applied (docs/GAME_RULES.md, all Confirmed):
 *   R-02  2 to 6 players
 *   R-03  one standard 52-card deck, no jokers
 *   R-04  7 cards to every player
 *   R-05  the starting card must be neutral; a 2, Jack, any Ace or the 7♥
 *         is put back at the bottom of the deck and another card turned up.
 */
import { createDeck, isNeutralStartingCard } from './cards';
import {
  describeIssue,
  validateCardIntegrity,
  validateDeck,
  type CardLocation,
  type IntegrityIssue,
} from './invariants';
import { shuffle, type Rng } from './random';
import { err, ok, type Card, type Result } from './types';

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 6;
export const HAND_SIZE = 7;

export interface InitialDeal {
  /** hands[i] belongs to seat i. */
  readonly hands: readonly (readonly Card[])[];
  /** Remaining cards; top = last element. */
  readonly drawPile: readonly Card[];
  /** Exactly one neutral card. */
  readonly discardPile: readonly Card[];
}

export type DealError =
  | {
      readonly code: 'INVALID_PLAYER_COUNT';
      readonly playerCount: number;
      readonly min: number;
      readonly max: number;
    }
  | { readonly code: 'INVALID_DECK'; readonly issues: readonly IntegrityIssue[] }
  /**
   * Every card left after dealing is a 2, Jack, Ace or 7♥, so the R-05
   * procedure (move to bottom, turn up another) can never produce a
   * neutral card. Possible only in rare 6-player deals (10 cards remain
   * and 13 cards are excluded). The official rules don't cover this; the
   * caller decides what to do (see GAME_RULES.md D-23, proposed: re-deal
   * with a fresh shuffle). We never return an invalid deal instead.
   */
  | { readonly code: 'NO_NEUTRAL_STARTING_CARD'; readonly drawPileSize: number };

export function isValidPlayerCount(n: number): boolean {
  return Number.isInteger(n) && n >= MIN_PLAYERS && n <= MAX_PLAYERS;
}

/**
 * Deal from an already-ordered 52-card deck. Deterministic: the same deck
 * always yields the same deal. The deck array is not mutated.
 *
 * Algorithm:
 *  1. Validate the player count and that `deck` is a complete 52-card deck.
 *  2. Deal round-robin, one card at a time from the top (end), seat 0 first,
 *     until each player holds 7 (like dealing at a real table).
 *  3. Turn up the top card. If it is not neutral, move it to the bottom and
 *     turn up the next; repeat at most once per remaining card so the loop
 *     always terminates. If none is neutral → NO_NEUTRAL_STARTING_CARD.
 */
export function dealFromDeck(
  deck: readonly Card[],
  playerCount: number,
): Result<InitialDeal, DealError> {
  if (!isValidPlayerCount(playerCount)) {
    return err({ code: 'INVALID_PLAYER_COUNT', playerCount, min: MIN_PLAYERS, max: MAX_PLAYERS });
  }
  const deckReport = validateDeck(deck);
  if (!deckReport.ok) return err({ code: 'INVALID_DECK', issues: deckReport.issues });

  const pile = [...deck];
  const hands: Card[][] = Array.from({ length: playerCount }, () => []);
  for (let round = 0; round < HAND_SIZE; round++) {
    for (const hand of hands) {
      hand.push(pile.pop() as Card); // safe: 52 ≥ 6 × 7 + 1
    }
  }

  const attempts = pile.length;
  for (let i = 0; i < attempts; i++) {
    const top = pile.pop() as Card;
    if (isNeutralStartingCard(top)) {
      const result: InitialDeal = { hands, drawPile: pile, discardPile: [top] };
      return ok(result);
    }
    pile.unshift(top); // R-05: back to the bottom of the deck
  }
  return err({ code: 'NO_NEUTRAL_STARTING_CARD', drawPileSize: pile.length });
}

/** Shuffle a fresh standard deck with `rng`, then deal. */
export function dealNewRound(playerCount: number, rng: Rng): Result<InitialDeal, DealError> {
  return dealFromDeck(shuffle(createDeck(), rng), playerCount);
}

/** Named locations for integrity checks: `hand:0`, …, `drawPile`, `discardPile`. */
export function dealLocations(deal: InitialDeal): CardLocation[] {
  return [
    ...deal.hands.map((cards, i) => ({ name: `hand:${i}`, cards })),
    { name: 'drawPile', cards: deal.drawPile },
    { name: 'discardPile', cards: deal.discardPile },
  ];
}

/** Full validation of a deal: card integrity plus the structural rules above. */
export function validateDeal(deal: InitialDeal): { ok: boolean; problems: string[] } {
  const problems = validateCardIntegrity(dealLocations(deal)).issues.map(describeIssue);
  if (!isValidPlayerCount(deal.hands.length))
    problems.push(`Invalid player count ${deal.hands.length}`);
  deal.hands.forEach((h, i) => {
    if (h.length !== HAND_SIZE)
      problems.push(`hand:${i} has ${h.length} cards, expected ${HAND_SIZE}`);
  });
  if (deal.discardPile.length !== 1) {
    problems.push(`discardPile has ${deal.discardPile.length} cards, expected 1`);
  } else if (!isNeutralStartingCard(deal.discardPile[0] as Card)) {
    problems.push(`Starting card ${(deal.discardPile[0] as Card).id} is not neutral (R-05)`);
  }
  return { ok: problems.length === 0, problems };
}
