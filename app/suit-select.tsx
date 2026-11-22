import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { colors, MAX_CONTENT_WIDTH, MIN_TOUCH, radius, spacing } from '@/theme';

/**
 * Presentation-only suit list. The real Suit type arrives with the card
 * domain (Phase 2); this screen will then receive/return a typed suit.
 */
const SUITS = [
  { key: 'hearts', name: 'Hearts', symbol: '♥', red: true },
  { key: 'diamonds', name: 'Diamonds', symbol: '♦', red: true },
  { key: 'clubs', name: 'Clubs', symbol: '♣', red: false },
  { key: 'spades', name: 'Spades', symbol: '♠', red: false },
] as const;

export default function SuitSelectScreen() {
  return (
    <View style={styles.backdrop} testID="screen-suit-select">
      <View style={styles.sheet} accessibilityViewIsModal>
        <AppText variant="title" tone="gold" center accessibilityRole="header">
          Name a suit
        </AppText>
        <AppText tone="muted" center>
          The next player must follow the suit you choose.
        </AppText>
        <View style={styles.grid}>
          {SUITS.map((s) => (
            <Pressable
              key={s.key}
              accessibilityRole="button"
              accessibilityLabel={s.name}
              onPress={() => router.back()}
              style={({ pressed }) => [styles.suit, pressed && styles.pressed]}
              testID={`suit-${s.key}`}
            >
              <AppText
                style={[styles.symbol, { color: s.red ? colors.suitRed : colors.suitBlack }]}
              >
                {s.symbol}
              </AppText>
              <AppText variant="label" style={styles.suitName}>
                {s.name}
              </AppText>
            </Pressable>
          ))}
        </View>
        <Button label="Cancel" variant="ghost" onPress={() => router.back()} testID="btn-cancel" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'center',
    padding: spacing.lg,
  },
  sheet: {
    width: '100%',
    maxWidth: MAX_CONTENT_WIDTH,
    alignSelf: 'center',
    backgroundColor: colors.navyRaised,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.gold,
    padding: spacing.xl,
    gap: spacing.md,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md, justifyContent: 'center' },
  suit: {
    width: '46%',
    minHeight: MIN_TOUCH * 2,
    borderRadius: radius.md,
    backgroundColor: colors.cardFace,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.8, transform: [{ scale: 0.97 }] },
  symbol: { fontSize: 40, lineHeight: 46 },
  suitName: { color: colors.suitBlack },
});
