/**
 * Core round-state model (Phase 3).
 *
 * Design goals:
 *  - Discriminated unions make illegal combinations hard to represent:
 *    a finished round has no current player and no pending effect; a
 *    BLOCKED outcome has `winnerId: null`, every other outcome has a winner;
 *    at most one effect can be pending at a time.
 *  - Everything is readonly and serialisable (plain data, RNG state is a
 *    number) so states can be compared, stored and replayed.
 *  - Card types come from Phase 2 (`./types`); nothing is redefined here.
 */
import type { Card, CardId, Suit } from './types';

export type PlayerId = string;

export interface Player {
  readonly id: PlayerId;
  readonly name: string;
  readonly isHuman: boolean;
  /** 0-based table position; play proceeds in ascending seat order (D-18). */
  readonly seat: number;
  readonly hand: readonly Card[];
  /** Eliminated players hold no cards and never receive a turn (D-18). */
  readonly eliminated: boolean;
}

/** 502 has no reverse card (R-15); the direction is fixed (D-18). */
export type TurnDirection = 'CLOCKWISE';

// ---------------------------------------------------------------- effects

/** 2-stack (R-10): amount 2, 4, 6, 8 — grows by 2 per answering 2. */
export interface PendingTwoStack {
  readonly kind: 'TWO_STACK';
  readonly amount: number;
  readonly targetId: PlayerId;
}

/** Ace of Spades (R-11/R-12): always exactly 5; passed on by A♥/A♦/A♣. */
export interface PendingAceOfSpades {
  readonly kind: 'ACE_OF_SPADES';
  readonly amount: 5;
  readonly targetId: PlayerId;
}

export type PendingPenalty = PendingTwoStack | PendingAceOfSpades;
export type PenaltyKind = PendingPenalty['kind'];

/** 8 skip (R-13): the target may counter with an 8 or lose their turn. */
export interface PendingSkip {
  readonly kind: 'SKIP';
  readonly targetId: PlayerId;
}

/** `null` = nothing pending. The target is always the current player. */
export type PendingEffect = PendingPenalty | PendingSkip;

// ---------------------------------------------------------------- outcome

export type RoundEndReason = 'EMPTIED_HAND' | 'SEVEN_OF_HEARTS' | 'BLOCKED';

export type RoundOutcome =
  | { readonly reason: 'EMPTIED_HAND' | 'SEVEN_OF_HEARTS'; readonly winnerId: PlayerId }
  /** D-16d: no round winner, no protection; every hand is scored later. */
  | { readonly reason: 'BLOCKED'; readonly winnerId: null };

// ---------------------------------------------------------------- events

export type DrawReason = 'NORMAL_DRAW' | 'PENALTY' | 'FINAL_CARD_PENALTY';

/**
 * Structured log entries. Plain data, no display text, so they can drive
 * debugging, history and future UI messages. Drawn card identities are
 * deliberately NOT logged (only counts) so the log never leaks hidden hands.
 */
export type GameEvent =
  | {
      readonly type: 'ROUND_STARTED';
      readonly roundNumber: number;
      readonly starterId: PlayerId;
      readonly startingCardId: CardId;
      readonly redeals: number;
    }
  | {
      readonly type: 'CARD_PLAYED';
      readonly playerId: PlayerId;
      readonly cardId: CardId;
      readonly finalCard: boolean;
    }
  | { readonly type: 'SUIT_SELECTED'; readonly playerId: PlayerId; readonly suit: Suit }
  | {
      readonly type: 'PENALTY_CREATED';
      readonly playerId: PlayerId;
      readonly kind: PenaltyKind;
      readonly amount: number;
      readonly targetId: PlayerId;
    }
  | {
      readonly type: 'PENALTY_INCREASED';
      readonly playerId: PlayerId;
      readonly amount: number;
      readonly targetId: PlayerId;
    }
  | {
      readonly type: 'PENALTY_PASSED';
      readonly playerId: PlayerId;
      readonly amount: number;
      readonly targetId: PlayerId;
    }
  | { readonly type: 'SKIP_CREATED'; readonly playerId: PlayerId; readonly targetId: PlayerId }
  | { readonly type: 'SKIP_PASSED'; readonly playerId: PlayerId; readonly targetId: PlayerId }
  | { readonly type: 'PLAYER_SKIPPED'; readonly playerId: PlayerId }
  | {
      readonly type: 'PENALTY_ACCEPTED';
      readonly playerId: PlayerId;
      readonly kind: PenaltyKind;
      readonly amount: number;
    }
  | {
      readonly type: 'CARDS_DRAWN';
      readonly playerId: PlayerId;
      readonly count: number;
      readonly reason: DrawReason;
    }
  | {
      /** Recorded for EVERY penalty draw (D-16b), including complete ones. */
      readonly type: 'PENALTY_DRAWN';
      readonly playerId: PlayerId;
      readonly kind: PenaltyKind;
      readonly required: number;
      readonly drawn: number;
      readonly forgiven: number;
      readonly finalCard: boolean;
    }
  | {
      readonly type: 'PENALTY_SHORTFALL';
      readonly playerId: PlayerId;
      readonly required: number;
      readonly drawn: number;
      readonly forgiven: number;
    }
  | { readonly type: 'DISCARD_RECYCLED'; readonly cards: number }
  | { readonly type: 'PLAYER_PASSED'; readonly playerId: PlayerId }
  | {
      readonly type: 'ROUND_BLOCKED';
      readonly consecutiveNoProgressCount: number;
      readonly activePlayers: number;
    }
  | {
      readonly type: 'ROUND_ENDED';
      readonly reason: RoundEndReason;
      readonly winnerId: PlayerId | null;
    }
  | {
      /** Defensive: a branch the rules make unreachable was taken. Never thrown. */
      readonly type: 'DIAGNOSTIC';
      readonly code: 'ZERO_CARD_PENALTY_ACCEPTED';
      readonly playerId: PlayerId;
      readonly detail: string;
    };

// ---------------------------------------------------------------- state

interface RoundStateBase {
  readonly roundNumber: number;
  /** Ordered by seat (index === seat). */
  readonly players: readonly Player[];
  readonly direction: TurnDirection;
  /** Top = last element (Phase 2 pile convention). */
  readonly drawPile: readonly Card[];
  /** Never empty. Top = last element. */
  readonly discardPile: readonly Card[];
  /** Suit named by the last Jack; cleared by any other play (D-03). */
  readonly activeSuit: Suit | null;
  /** D-16c/D-16d: +1 PASS or zero-card accept; 0 on any play or successful draw. */
  readonly consecutiveNoProgressCount: number;
  /** mulberry32 state for in-round reshuffles (D-17). */
  readonly rngState: number;
  /** Number of actions applied this round. */
  readonly actionCount: number;
  readonly log: readonly GameEvent[];
}

export interface RoundInProgressState extends RoundStateBase {
  readonly status: 'IN_PROGRESS';
  /** The player who must act. If `pending` is set, it is also the target. */
  readonly currentPlayerId: PlayerId;
  readonly pending: PendingEffect | null;
}

export interface RoundOverState extends RoundStateBase {
  readonly status: 'ROUND_OVER';
  readonly currentPlayerId: null;
  readonly pending: null;
  readonly outcome: RoundOutcome;
}

export type GameState = RoundInProgressState | RoundOverState;
export type RoundStatus = GameState['status'];

// ---------------------------------------------------------------- actions

export type GameAction =
  | {
      readonly type: 'PLAY_CARD';
      readonly playerId: PlayerId;
      readonly cardId: CardId;
      /** Required for a Jack that is not the player's last card (R-08); otherwise must be absent. */
      readonly chosenSuit?: Suit;
    }
  /** Normal draw of one card (R-07). Not allowed while an effect is pending or nothing is drawable. */
  | { readonly type: 'DRAW_CARD'; readonly playerId: PlayerId }
  /** Accept a pending 2-stack or Ace-of-Spades penalty (R-14a, D-24, D-16b). */
  | { readonly type: 'ACCEPT_PENALTY'; readonly playerId: PlayerId }
  /** Accept a pending skip: lose the turn, draw nothing (R-13). */
  | { readonly type: 'ACCEPT_SKIP'; readonly playerId: PlayerId }
  /** Only when nothing is drawable and no card is playable (D-16c). */
  | { readonly type: 'PASS'; readonly playerId: PlayerId };

export type GameActionType = GameAction['type'];

// ---------------------------------------------------------------- errors

export type IllegalCardReason =
  | 'DOES_NOT_MATCH'
  | 'DOES_NOT_MATCH_ACTIVE_SUIT'
  | 'ONLY_TWO_ANSWERS_TWO_STACK'
  | 'ONLY_OTHER_ACE_ANSWERS_ACE_OF_SPADES'
  | 'ONLY_EIGHT_ANSWERS_SKIP';

export type EngineError =
  | { readonly code: 'INVALID_SETUP'; readonly detail: string }
  | { readonly code: 'DEAL_FAILED'; readonly detail: string }
  | { readonly code: 'INVALID_ACTION'; readonly detail: string }
  | { readonly code: 'ROUND_OVER' }
  | { readonly code: 'UNKNOWN_PLAYER'; readonly playerId: string }
  | { readonly code: 'PLAYER_ELIMINATED'; readonly playerId: PlayerId }
  | {
      readonly code: 'NOT_YOUR_TURN';
      readonly playerId: PlayerId;
      readonly currentPlayerId: PlayerId;
    }
  | { readonly code: 'CARD_NOT_IN_HAND'; readonly playerId: PlayerId; readonly cardId: string }
  | { readonly code: 'ILLEGAL_CARD'; readonly cardId: CardId; readonly reason: IllegalCardReason }
  | { readonly code: 'SUIT_REQUIRED'; readonly cardId: CardId }
  | { readonly code: 'SUIT_NOT_APPLICABLE'; readonly cardId: CardId }
  | { readonly code: 'INVALID_SUIT'; readonly suit: unknown }
  | { readonly code: 'DRAW_NOT_ALLOWED'; readonly reason: 'PENALTY_PENDING' | 'SKIP_PENDING' }
  | { readonly code: 'NO_CARDS_TO_DRAW' }
  | { readonly code: 'NO_PENALTY_PENDING' }
  | { readonly code: 'NO_SKIP_PENDING' }
  | {
      readonly code: 'PASS_NOT_ALLOWED';
      readonly reason: 'EFFECT_PENDING' | 'CARDS_AVAILABLE_TO_DRAW' | 'LEGAL_PLAY_AVAILABLE';
    }
  | { readonly code: 'INVALID_STATE'; readonly problems: readonly string[] };

export type EngineErrorCode = EngineError['code'];

/** Players supplied when a game is created. Seats follow array order. */
export interface PlayerSetup {
  readonly id: PlayerId;
  readonly name: string;
  readonly isHuman: boolean;
}
