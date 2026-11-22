import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { isRedSuit, SUIT_NAME, SUIT_SYMBOL, SUITS, type Suit } from '@/engine';
import { colors, MAX_CONTENT_WIDTH, MIN_TOUCH, radius, spacing } from '@/theme';

export interface SuitPickerModalProps {
  visible: boolean;
  onChoose: (suit: Suit) => void;
  onCancel: () => void;
}

/** Shown after the human chooses to play a Jack (R-08): a suit must be named. */
export function SuitPickerModal({ visible, onChoose, onCancel }: SuitPickerModalProps) {
  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      testID="suit-picker-modal"
      animationType="fade"
      onRequestClose={onCancel}
    >
      <View style={styles.backdrop}>
        <View style={styles.sheet} accessibilityViewIsModal testID="suit-picker">
          <AppText variant="title" tone="gold" center accessibilityRole="header">
            Name a suit
          </AppText>
          <AppText tone="muted" center>
            The next player must follow it — or answer with a Jack or the 7♥.
          </AppText>
          <View style={styles.grid}>
            {SUITS.map((suit) => (
              <Pressable
                key={suit}
                accessibilityRole="button"
                accessibilityLabel={SUIT_NAME[suit]}
                onPress={() => onChoose(suit)}
                style={({ pressed }) => [styles.suit, pressed && styles.pressed]}
                testID={`suit-${suit}`}
              >
                <AppText
                  style={[
                    styles.symbol,
                    { color: isRedSuit(suit) ? colors.suitRed : colors.suitBlack },
                  ]}
                >
                  {SUIT_SYMBOL[suit]}
                </AppText>
                <AppText variant="label" style={styles.suitName}>
                  {SUIT_NAME[suit]}
                </AppText>
              </Pressable>
            ))}
          </View>
          <Button label="Keep my Jack" variant="ghost" onPress={onCancel} testID="suit-cancel" />
        </View>
      </View>
    </Modal>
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
