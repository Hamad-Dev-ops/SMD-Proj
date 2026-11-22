/**
 * Human-readable text for engine events and states. Presentation only: no
 * rules are decided here — everything is read from engine data.
 */
import {
  SUIT_NAME,
  SUIT_SYMBOL,
  getCardById,
  shortLabel,
  type GameEvent,
  type MatchState,
  type PendingEffect,
  type RoundEndReason,
  type Suit,
} from '@/engine';

export type NameOf = (playerId: string | null | undefined) => string;

export function nameLookup(match: MatchState): NameOf {
  const names = new Map(match.players.map((p) => [p.id, p.isHuman ? 'You' : p.name]));
  return (id) => (id ? (names.get(id) ?? id) : 'Nobody');
}

const cardText = (id: string) => {
  const c = getCardById(id);
  return c ? shortLabel(c) : id;
};

/** One line per event, or null for events not worth showing on the table. */
export function describeEvent(e: GameEvent, name: NameOf): string | null {
  switch (e.type) {
    case 'ROUND_STARTED':
      return `Round ${e.roundNumber} — ${name(e.starterId)} ${name(e.starterId) === 'You' ? 'start' : 'starts'}.`;
    case 'CARD_PLAYED':
      return `${name(e.playerId)} played ${cardText(e.cardId)}${e.finalCard ? ' — last card!' : ''}`;
    case 'SUIT_SELECTED':
      return `${name(e.playerId)} called ${SUIT_SYMBOL[e.suit]} ${SUIT_NAME[e.suit]}.`;
    case 'PENALTY_CREATED':
      return `${name(e.targetId)} must draw ${e.amount} or answer.`;
    case 'PENALTY_INCREASED':
      return `Stacked! ${name(e.targetId)} now faces ${e.amount}.`;
    case 'PENALTY_PASSED':
      return `${name(e.playerId)} passed the 5-card penalty to ${name(e.targetId)}.`;
    case 'SKIP_CREATED':
      return `${name(e.targetId)} ${name(e.targetId) === 'You' ? 'are' : 'is'} skipped unless an 8 answers.`;
    case 'SKIP_PASSED':
      return `${name(e.playerId)} bounced the skip to ${name(e.targetId)}.`;
    case 'PLAYER_SKIPPED':
      return `${name(e.playerId)} lost the turn.`;
    case 'PENALTY_DRAWN':
      return e.forgiven > 0
        ? `${name(e.playerId)} drew ${e.drawn} of ${e.required} (${e.forgiven} forgiven — no cards left).`
        : `${name(e.playerId)} drew ${e.drawn} penalty card${e.drawn === 1 ? '' : 's'}.`;
    case 'CARDS_DRAWN':
      return e.reason === 'NORMAL_DRAW' ? `${name(e.playerId)} drew a card.` : null;
    case 'DISCARD_RECYCLED':
      return 'The discard pile was reshuffled into the draw pile.';
    case 'PLAYER_PASSED':
      return `${name(e.playerId)} passed — nothing to play or draw.`;
    case 'ROUND_ENDED':
      return e.reason === 'BLOCKED' ? 'Round blocked.' : `${name(e.winnerId)} won the round!`;
    case 'PENALTY_ACCEPTED':
    case 'PENALTY_SHORTFALL':
    case 'ROUND_BLOCKED':
    case 'DIAGNOSTIC':
      return null;
  }
}

export function pendingText(pending: PendingEffect | null, name: NameOf): string | null {
  if (!pending) return null;
  switch (pending.kind) {
    case 'TWO_STACK':
      return `${name(pending.targetId)}: play a 2 or draw ${pending.amount}`;
    case 'ACE_OF_SPADES':
      return `${name(pending.targetId)}: play an Ace or draw 5`;
    case 'SKIP':
      return `${name(pending.targetId)}: play an 8 or lose the turn`;
  }
}

export function suitLabel(suit: Suit): string {
  return `${SUIT_SYMBOL[suit]} ${SUIT_NAME[suit]}`;
}

export function endReasonText(reason: RoundEndReason): string {
  switch (reason) {
    case 'EMPTIED_HAND':
      return 'went out';
    case 'SEVEN_OF_HEARTS':
      return 'played the 7 of Hearts';
    case 'BLOCKED':
      return 'Round blocked — no winner';
  }
}

export function ordinal(n: number): string {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] ?? s[v] ?? s[0]}`;
}
