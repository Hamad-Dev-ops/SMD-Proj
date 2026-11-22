/**
 * Round scoring (Phase 4A).
 *
 * R-17 (official): 7♥ and A♠ = 100; 2, 8, Jack = 30; A♥/A♦/A♣ = 20;
 * 10, Q, K = 10; every other card (3–6, 9, the other 7s) = 5.
 * Going out scores 0 (an empty hand). The 7♥ winner scores the cards they
 * still hold (R-09a). A BLOCKED round has no winner and every participant
 * scores their hand (D-16d).
 *
 * Only cards in a player's own hand at the end of the round are scored —
 * never the discard pile, the draw pile, or anyone else's cards.
 */
import { isAce, isAceOfSpades, isEight, isJack, isSevenOfHearts, isTwo } from './cards';
import type { PlayerId, RoundEndReason, RoundOverState, GameState } from './state';
import { validateGameState } from './stateValidation';
import { err, ok, type Card, type CardId, type Result } from './types';

/** Points for one card (R-17). The single source of card values. */
export function cardPoints(card: Card): number {
  if (isSevenOfHearts(card) || isAceOfSpades(card)) return 100;
  if (isTwo(card) || isJack(card) || isEight(card)) return 30;
  if (isAce(card)) return 20; // A♥ / A♦ / A♣ (A♠ handled above)
  if (card.rank === '10' || card.rank === 'Q' || card.rank === 'K') return 10;
  return 5;
}

/** Total points of a set of cards. An empty hand scores 0. */
export function handPoints(cards: readonly Card[]): number {
  return cards.reduce((sum, c) => sum + cardPoints(c), 0);
}

export interface PlayerRoundScore {
  readonly playerId: PlayerId;
  /** Points from the cards left in this player's hand. */
  readonly points: number;
  /** The scored cards (public once the round is over). */
  readonly cardIds: readonly CardId[];
}

export interface RoundScore {
  readonly roundNumber: number;
  readonly reason: RoundEndReason;
  /** `null` only for a BLOCKED round. */
  readonly winnerId: PlayerId | null;
  /** One entry per player who took part (not eliminated), in seat order. */
  readonly scores: readonly PlayerRoundScore[];
}

export type ScoringError =
  | { readonly code: 'ROUND_NOT_OVER' }
  | { readonly code: 'INVALID_STATE'; readonly problems: readonly string[] };

/** Score a finished round. Pure; the state is validated first. */
export function scoreRound(state: GameState): Result<RoundScore, ScoringError> {
  if (state.status !== 'ROUND_OVER') return err({ code: 'ROUND_NOT_OVER' });
  const report = validateGameState(state);
  if (!report.ok) return err({ code: 'INVALID_STATE', problems: report.problems });
  return ok(scoreFinishedRound(state));
}

function scoreFinishedRound(state: RoundOverState): RoundScore {
  return {
    roundNumber: state.roundNumber,
    reason: state.outcome.reason,
    winnerId: state.outcome.winnerId,
    scores: state.players
      .filter((p) => !p.eliminated)
      .map((p) => ({
        playerId: p.id,
        points: handPoints(p.hand),
        cardIds: p.hand.map((c) => c.id),
      })),
  };
}
