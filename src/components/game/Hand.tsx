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
function HandImpl({ cards, playableIds, selectedId, interactive, onSelect }: HandProps) {
  const { width } = useWindowDimensions();
  const cardWidth = width < 380 ? 58 : 66;
  const available = width - spacing.lg * 2;
  const natural = cards.length * (cardWidth + 4);
  const overlap =
    natural > available
      ? Math.min(cardWidth * 0.55, (natural - available) / Math.max(1, cards.length - 1))
      : -4;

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
