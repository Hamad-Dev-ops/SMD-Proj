import { StyleSheet, View } from 'react-native';

import { CardBack } from '@/components/cards/CardBack';
import { CardSlot } from '@/components/cards/CardSlot';
import { PlayingCard } from '@/components/cards/PlayingCard';
import { AppText } from '@/components/ui/AppText';
import { isRedSuit, SUIT_NAME, SUIT_SYMBOL, type Card, type Suit } from '@/engine';
import { colors, radius, spacing } from '@/theme';

export interface TableCenterProps {
  topCard: Card | null;
  drawCount: number;
  activeSuit: Suit | null;
  pendingText: string | null;
  roundNumber: number;
}

export function TableCenter({
  topCard,
  drawCount,
  activeSuit,
  pendingText,
  roundNumber,
}: TableCenterProps) {
  return (
    <View style={styles.wrap}>
      <AppText variant="caption" tone="muted" testID="round-label">
        Round {roundNumber}
      </AppText>
      <View style={styles.piles}>
        <View style={styles.pile} accessible accessibilityLabel={`Draw pile, ${drawCount} cards`}>
          {drawCount > 0 ? <CardBack width={70} /> : <CardSlot label="Empty" width={70} />}
          <AppText variant="caption" tone="muted" testID="draw-count">
            {drawCount} left
          </AppText>
        </View>
        <View style={styles.pile}>
          {topCard ? (
            <PlayingCard card={topCard} width={70} testID="top-card" />
          ) : (
            <CardSlot label="Discard" width={70} />
          )}
          <AppText variant="caption" tone="muted">
            Discard
          </AppText>
        </View>
      </View>
      {activeSuit ? (
        <View
          style={styles.suitBadge}
          accessible
          accessibilityLabel={`Suit called: ${SUIT_NAME[activeSuit]}`}
          testID="active-suit"
        >
          <AppText variant="caption" tone="muted">
            Suit called
          </AppText>
          <AppText
            style={{
              color: isRedSuit(activeSuit) ? colors.suitRed : colors.suitBlack,
              fontSize: 20,
            }}
          >
            {SUIT_SYMBOL[activeSuit]}
          </AppText>
          <AppText variant="label" style={styles.suitName}>
            {SUIT_NAME[activeSuit]}
          </AppText>
        </View>
      ) : null}
      {pendingText ? (
        <View style={styles.pending} accessibilityLiveRegion="polite" testID="pending-banner">
          <AppText variant="label" style={styles.pendingText} center>
            {pendingText}
          </AppText>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: spacing.sm },
  piles: { flexDirection: 'row', gap: spacing.xl },
  pile: { alignItems: 'center', gap: spacing.xs },
  suitBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    backgroundColor: colors.cardFace,
  },
  suitName: { color: colors.suitBlack },
  pending: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.danger,
  },
  pendingText: { color: '#FFFFFF' },
});
