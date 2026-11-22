/**
 * Draw-pile mechanics: drawable count and drawing with lazy recycling.
 *
 *   R-24 (official): "If the draw pile runs out, every card in the discard
 *   pile except the top card is shuffled to become the new draw pile."
 *   D-17 (approved): recycle lazily, whenever a card is needed and the draw
 *   pile is empty — including partway through a multi-card penalty.
 *   D-16b (approved): if fewer cards exist than required, draw what exists.
 */
import { createStatefulRng, shuffle } from './random';
import type { Card } from './types';

/** Cards obtainable right now, counting recyclable discards (D-16a). */
export function drawableCount(drawPile: readonly Card[], discardPile: readonly Card[]): number {
  return drawPile.length + Math.max(0, discardPile.length - 1);
}

export interface DrawOutcome {
  /** Cards drawn, in draw order. */
  readonly drawn: readonly Card[];
  readonly drawPile: readonly Card[];
  readonly discardPile: readonly Card[];
  readonly rngState: number;
  /** Number of cards recycled from the discard pile (0 if none). */
  readonly recycled: number;
}

/**
 * Draw up to `count` cards from the top (end) of the draw pile, recycling
 * the discard pile (minus its top card) when the draw pile is empty.
 * Pure: inputs are not mutated. At most one recycle can recover cards per
 * call, because a recycle leaves only the top card in the discard pile.
 */
export function drawCards(
  drawPile: readonly Card[],
  discardPile: readonly Card[],
  count: number,
  rngState: number,
): DrawOutcome {
  let draw = [...drawPile];
  let discard = [...discardPile];
  let state = rngState;
  let recycled = 0;
  const drawn: Card[] = [];

  while (drawn.length < count) {
    if (draw.length === 0) {
      if (discard.length <= 1) break; // exhausted (D-16a): nothing left to recycle
      const top = discard[discard.length - 1] as Card;
      const rng = createStatefulRng(state);
      draw = shuffle(discard.slice(0, -1), rng.next);
      state = rng.state();
      recycled += discard.length - 1;
      discard = [top];
      continue;
    }
    drawn.push(draw.pop() as Card);
  }

  return { drawn, drawPile: draw, discardPile: discard, rngState: state, recycled };
}
