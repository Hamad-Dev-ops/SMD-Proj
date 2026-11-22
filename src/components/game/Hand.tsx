import { memo } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { PlayingCard } from '@/components/cards/PlayingCard';
import type { Card, CardId } from '@/engine';
import { spacing } from '@/theme';

export interface HandProps {
  cards: readonly Card[];
  /** Card ids the engine says are legal right now. */
  playableIds: ReadonlySet<CardId>;
  selectedId: CardId | null;
  /** False while it isn't the human's turn: everything is shown but not pressable. */
  interactive: boolean;
  onSelect: (id: CardId) => void;
}

/**
 * The human's hand. Cards overlap more as the hand grows so it stays usable
 * on small screens; it scrolls horizontally when it still doesn't fit.
 */
/** Minimum visible width of each overlapped card, so every card stays tappable. */
export const MIN_EXPOSED_CARD_WIDTH = 36;

/**
 * Card width and overlap for a hand. Cards overlap just enough to fit the
 * screen, but never so much that less than MIN_EXPOSED_CARD_WIDTH of a card
 * shows; beyond that the hand scrolls horizontally instead.
 */
export function handLayout(
  screenWidth: number,
  count: number,
): { cardWidth: number; overlap: number } {
  const cardWidth = screenWidth < 380 ? 58 : 66;
  const available = screenWidth - spacing.lg * 2;
  const natural = count * (cardWidth + 4);
  if (natural <= available || count < 2) return { cardWidth, overlap: -4 };
  const needed = (natural - available) / (count - 1);
  return { cardWidth, overlap: Math.min(cardWidth - MIN_EXPOSED_CARD_WIDTH, needed) };
}

function HandImpl({ cards, playableIds, selectedId, interactive, onSelect }: HandProps) {
  const { width } = useWindowDimensions();
  const { cardWidth, overlap } = handLayout(width, cards.length);

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
      testID="hand"
    >
      {cards.map((card, i) => {
        const playable = playableIds.has(card.id);
        return (
          <View
            key={card.id}
            style={{ marginLeft: i === 0 ? 0 : -overlap, zIndex: card.id === selectedId ? 100 : i }}
          >
            <PlayingCard
              card={card}
              width={cardWidth}
              playable={interactive && playable}
              dimmed={interactive && !playable}
              selected={card.id === selectedId}
              onPress={interactive ? () => onSelect(card.id) : undefined}
              testID={`hand-card-${card.id}`}
            />
          </View>
        );
      })}
    </ScrollView>
  );
}

export const Hand = memo(HandImpl);

const styles = StyleSheet.create({
  row: { paddingTop: spacing.lg, paddingBottom: spacing.xs, paddingHorizontal: spacing.xs },
});
