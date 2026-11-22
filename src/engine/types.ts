/**
 * Core card-domain types. This is the single source of truth for suits and
 * ranks: the union types are derived from the constant tuples, so adding or
 * misspelling a suit/rank anywhere else is a compile error.
 *
 * Pure TypeScript: no React / React Native / Expo imports (enforced by ESLint).
 */

export const SUITS = ['hearts', 'diamonds', 'clubs', 'spades'] as const;
export type Suit = (typeof SUITS)[number];

/** Ordered Ace-low. Order matters only for display/sorting, not for play. */
export const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'] as const;
export type Rank = (typeof RANKS)[number];

/** Stable identity: rank + suit letter, e.g. "AS", "10H", "7H", "JD". */
export type CardId = `${Rank}${'H' | 'D' | 'C' | 'S'}`;

/** Cards are immutable values. The same object may be shared safely. */
export interface Card {
  readonly id: CardId;
  readonly suit: Suit;
  readonly rank: Rank;
}

/** Generic success/failure result. Engine functions never throw for expected failures. */
export type Result<T, E> =
  { readonly ok: true; readonly value: T } | { readonly ok: false; readonly error: E };

export const ok = <T>(value: T): { ok: true; value: T } => ({ ok: true, value });
export const err = <E>(error: E): { ok: false; error: E } => ({ ok: false, error });
