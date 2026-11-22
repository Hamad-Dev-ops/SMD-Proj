import { router, useLocalSearchParams } from 'expo-router';
import { Alert, StyleSheet, View } from 'react-native';

import { CardBack } from '@/components/cards/CardBack';
import { CardSlot } from '@/components/cards/CardSlot';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { colors, radius, spacing } from '@/theme';

/** Placeholder table layout. No game logic until Phase 4. */
export default function GameScreen() {
  const params = useLocalSearchParams<{ opponents?: string }>();
  const parsed = Number(params.opponents);
  const opponents = Number.isInteger(parsed) && parsed >= 1 && parsed <= 5 ? parsed : 3;

  const confirmQuit = () =>
    Alert.alert('Quit game?', 'Progress in this game will be lost.', [
      { text: 'Keep playing', style: 'cancel' },
      { text: 'Quit', style: 'destructive', onPress: () => router.dismissTo('/') },
    ]);

  return (
    <Screen background="felt" testID="screen-game">
      <View style={styles.seats}>
        {Array.from({ length: opponents }, (_, i) => (
          <View key={i} style={styles.seat} accessibilityLabel={`Bot ${i + 1}, waiting`}>
            <AppText variant="label">Bot {i + 1}</AppText>
            <AppText variant="caption" tone="muted">
              — cards · 0 pts
            </AppText>
          </View>
        ))}
      </View>

      <View style={styles.center}>
        <View style={styles.piles}>
          <View style={styles.pile}>
            <CardBack width={72} />
            <AppText variant="caption" tone="muted">
              Draw pile
            </AppText>
          </View>
          <View style={styles.pile}>
            <CardSlot label="Discard" width={72} />
            <AppText variant="caption" tone="muted">
              Discard
            </AppText>
          </View>
        </View>
        <AppText tone="muted" center>
          Gameplay arrives in a later phase.
        </AppText>
      </View>

      <View style={styles.hand}>
        <AppText variant="label" tone="gold">
          Your hand
        </AppText>
        <View style={styles.handArea}>
          <AppText variant="caption" tone="muted">
            Cards will appear here
          </AppText>
        </View>
        <View style={styles.devRow}>
          <Button
            label="Suit picker"
            variant="secondary"
            style={styles.flex}
            onPress={() => router.push('/suit-select')}
            testID="btn-preview-suit"
          />
          <Button
            label="End round"
            variant="secondary"
            style={styles.flex}
            onPress={() => router.push('/round-results')}
            testID="btn-preview-round"
          />
        </View>
        <Button label="Quit to Home" variant="ghost" onPress={confirmQuit} testID="btn-quit" />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  seats: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: spacing.sm },
  seat: {
    minWidth: 92,
    alignItems: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.feltDark,
    borderWidth: 1,
    borderColor: colors.feltEdge,
  },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.lg },
  piles: { flexDirection: 'row', gap: spacing.xxl },
  pile: { alignItems: 'center', gap: spacing.xs },
  hand: { gap: spacing.sm },
  handArea: {
    height: 110,
    borderRadius: radius.lg,
    backgroundColor: colors.feltDark,
    borderWidth: 1,
    borderColor: colors.feltEdge,
    alignItems: 'center',
    justifyContent: 'center',
  },
  devRow: { flexDirection: 'row', gap: spacing.sm },
  flex: { flex: 1 },
});
