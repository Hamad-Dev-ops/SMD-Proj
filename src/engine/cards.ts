/**
 * Card identity, the standard 52-card deck, and card classification.
 *
 * Classification follows docs/GAME_RULES.md (R-08 … R-13). This module only
 * *identifies* special cards; it does not implement their effects.
 */
import { RANKS, SUITS, type Card, type CardId, type Rank, type Suit } from './types';

export const DECK_SIZE = SUITS.length * RANKS.length; // 52

const SUIT_LETTER = {
  hearts: 'H',
  diamonds: 'D',
  clubs: 'C',
  spades: 'S',
} as const satisfies Record<Suit, string>;

export const SUIT_NAME: Readonly<Record<Suit, string>> = {
  hearts: 'Hearts',
  diamonds: 'Diamonds',
  clubs: 'Clubs',
  spades: 'Spades',
};

export const SUIT_SYMBOL: Readonly<Record<Suit, string>> = {
  hearts: '♥',
  diamonds: '♦',
  clubs: '♣',
  spades: '♠',
};

export const RANK_NAME: Readonly<Record<Rank, string>> = {
  A: 'Ace',
  '2': 'Two',
  '3': 'Three',
  '4': 'Four',
  '5': 'Five',
  '6': 'Six',
  '7': 'Seven',
  '8': 'Eight',
  '9': 'Nine',
  '10': 'Ten',
  J: 'Jack',
  Q: 'Queen',
  K: 'King',
};

export function cardIdOf(rank: Rank, suit: Suit): CardId {
  return `${rank}${SUIT_LETTER[suit]}`;
}

function makeCard(rank: Rank, suit: Suit): Card {
  return Object.freeze({ id: cardIdOf(rank, suit), suit, rank });
}

/**
 * The canonical deck template, built once and deeply frozen.
 * Order: suits in SUITS order, ranks A→K within each suit.
 */
export const STANDARD_DECK: readonly Card[] = Object.freeze(
  SUITS.flatMap((suit) => RANKS.map((rank) => makeCard(rank, suit))),
);

const CARD_BY_ID: ReadonlyMap<CardId, Card> = new Map(STANDARD_DECK.map((c) => [c.id, c]));

/**
 * Deterministic deck factory: a fresh array (safe to reorder) of the 52
 * canonical, frozen card objects in canonical order. Never returns the
 * template array itself, so callers cannot mutate STANDARD_DECK.
 */
export function createDeck(): Card[] {
  return [...STANDARD_DECK];
}

/** Look up the canonical card for an id, or `undefined` for an unknown id. */
export function getCardById(id: string): Card | undefined {
  return CARD_BY_ID.get(id as CardId);
}

export function isSuit(value: unknown): value is Suit {
  return typeof value === 'string' && (SUITS as readonly string[]).includes(value);
}

export function isRank(value: unknown): value is Rank {
  return typeof value === 'string' && (RANKS as readonly string[]).includes(value);
}

/**
 * True when `value` is structurally a valid card: known suit, known rank,
 * and an id consistent with them.
 */
export function isValidCard(value: unknown): value is Card {
  if (typeof value !== 'object' || value === null) return false;
  const c = value as Partial<Record<keyof Card, unknown>>;
  return isSuit(c.suit) && isRank(c.rank) && c.id === cardIdOf(c.rank, c.suit);
}

// ---------------------------------------------------------------- matching

export const hasRank = (card: Card, rank: Rank): boolean => card.rank === rank;
export const hasSuit = (card: Card, suit: Suit): boolean => card.suit === suit;
export const isRedSuit = (suit: Suit): boolean => suit === 'hearts' || suit === 'diamonds';

// ---------------------------------------------------------- classification

/** Jack (any suit): wild, names a suit (R-08). */
export const isJack = (card: Card): boolean => card.rank === 'J';
/** 2 (any suit): draw-2 penalty, stackable (R-10). */
export const isTwo = (card: Card): boolean => card.rank === '2';
/** 8 (any suit): skip (R-13). */
export const isEight = (card: Card): boolean => card.rank === '8';
/** Any Ace, including the Ace of Spades. */
export const isAce = (card: Card): boolean => card.rank === 'A';
/** Ace of Spades: 5-card penalty (R-11). */
export const isAceOfSpades = (card: Card): boolean => card.rank === 'A' && card.suit === 'spades';
/** 7 of Hearts: wild, ends the round (R-09). Other 7s are ordinary cards. */
export const isSevenOfHearts = (card: Card): boolean => card.rank === '7' && card.suit === 'hearts';
/** Ace of Hearts/Diamonds/Clubs: no effect of its own; can pass an A♠ penalty (R-12a). */
export const isCounterAce = (card: Card): boolean => isAce(card) && !isAceOfSpades(card);

export type SpecialKind = 'jack' | 'sevenOfHearts' | 'two' | 'eight' | 'aceOfSpades' | 'counterAce';

/**
 * Classify a card's special role, or `null` for an ordinary card
 * (3–7 except 7♥, 9, 10, Q, K). Each card has at most one role.
 */
export function specialKindOf(card: Card): SpecialKind | null {
  if (isSevenOfHearts(card)) return 'sevenOfHearts';
  if (isJack(card)) return 'jack';
  if (isTwo(card)) return 'two';
  if (isEight(card)) return 'eight';
  if (isAceOfSpades(card)) return 'aceOfSpades';
  if (isCounterAce(card)) return 'counterAce';
  return null;
}

export const isSpecialCard = (card: Card): boolean => specialKindOf(card) !== null;

/** Wild cards may be played on any card when no penalty is pending (R-08, R-09). */
export const isWildCard = (card: Card): boolean => isJack(card) || isSevenOfHearts(card);

/**
 * R-05 (confirmed): "If the starting card is a 2, a Jack, any Ace or the
 * 7 of Hearts, put it back at the bottom of the deck and turn up another
 * card." An 8 is NOT excluded and is a valid starting card.
 */
export function isNeutralStartingCard(card: Card): boolean {
  return !(isTwo(card) || isJack(card) || isAce(card) || isSevenOfHearts(card));
}

/** Human-readable label, e.g. "Queen of Hearts" (used for accessibility labels). */
export function describeCard(card: Card): string {
  return `${RANK_NAME[card.rank]} of ${SUIT_NAME[card.suit]}`;
}

/** Short label, e.g. "Q♥", "10♠". */
export function shortLabel(card: Card): string {
  return `${card.rank}${SUIT_SYMBOL[card.suit]}`;
}
