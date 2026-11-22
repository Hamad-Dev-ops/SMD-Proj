/**
 * Card-integrity validation.
 *
 * Given every place a card can be (hands, draw pile, discard pile, …),
 * checks that together they hold exactly the 52 standard cards, each in
 * exactly one place, all structurally valid. Returns detailed issues
 * rather than a bare boolean, so a failing test or a dev-mode check says
 * precisely what went wrong and where.
 */
import { isValidCard, STANDARD_DECK } from './cards';
import type { Card, CardId } from './types';

/** A named collection of cards, e.g. `{ name: 'hand:0', cards }`. */
export interface CardLocation {
  readonly name: string;
  readonly cards: readonly unknown[];
}

export type IntegrityIssue =
  /** Not a structurally valid card (bad suit/rank, or id inconsistent with them). */
  | {
      readonly kind: 'INVALID_CARD';
      readonly location: string;
      readonly index: number;
      readonly value: unknown;
    }
  /** The same card id appears more than once (possibly in several locations). */
  | {
      readonly kind: 'DUPLICATE_CARD';
      readonly cardId: CardId;
      readonly locations: readonly string[];
    }
  /** A standard card appears nowhere. */
  | { readonly kind: 'MISSING_CARD'; readonly cardId: CardId }
  /** Total number of entries differs from 52. */
  | { readonly kind: 'WRONG_TOTAL'; readonly expected: number; readonly actual: number };

export interface IntegrityReport {
  readonly ok: boolean;
  readonly issues: readonly IntegrityIssue[];
}

export function validateCardIntegrity(locations: readonly CardLocation[]): IntegrityReport {
  const issues: IntegrityIssue[] = [];
  const seenIn = new Map<CardId, string[]>();
  let total = 0;

  for (const loc of locations) {
    loc.cards.forEach((value, index) => {
      total++;
      if (!isValidCard(value)) {
        issues.push({ kind: 'INVALID_CARD', location: loc.name, index, value });
        return;
      }
      const where = seenIn.get(value.id);
      if (where) where.push(loc.name);
      else seenIn.set(value.id, [loc.name]);
    });
  }

  for (const [cardId, where] of seenIn) {
    if (where.length > 1) issues.push({ kind: 'DUPLICATE_CARD', cardId, locations: where });
  }

  for (const card of STANDARD_DECK) {
    if (!seenIn.has(card.id)) issues.push({ kind: 'MISSING_CARD', cardId: card.id });
  }

  if (total !== STANDARD_DECK.length) {
    issues.push({ kind: 'WRONG_TOTAL', expected: STANDARD_DECK.length, actual: total });
  }

  return { ok: issues.length === 0, issues };
}

/** One-line human-readable description of an issue (for logs and errors). */
export function describeIssue(issue: IntegrityIssue): string {
  switch (issue.kind) {
    case 'INVALID_CARD':
      return `Invalid card at ${issue.location}[${issue.index}]: ${JSON.stringify(issue.value)}`;
    case 'DUPLICATE_CARD':
      return `Duplicate card ${issue.cardId} in ${issue.locations.join(', ')}`;
    case 'MISSING_CARD':
      return `Missing card ${issue.cardId}`;
    case 'WRONG_TOTAL':
      return `Expected ${issue.expected} cards in total, found ${issue.actual}`;
  }
}

/**
 * Throwing variant for tests and `__DEV__` checks only. Game code should use
 * `validateCardIntegrity` and handle the report.
 */
export function assertCardIntegrity(locations: readonly CardLocation[]): void {
  const report = validateCardIntegrity(locations);
  if (!report.ok) {
    throw new Error(`Card integrity violated:\n- ${report.issues.map(describeIssue).join('\n- ')}`);
  }
}

/** Validate that a single array is a complete 52-card deck (any order). */
export function validateDeck(cards: readonly Card[]): IntegrityReport {
  return validateCardIntegrity([{ name: 'deck', cards }]);
}
