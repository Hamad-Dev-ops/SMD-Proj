import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Panel } from '@/components/ui/Panel';
import { Screen } from '@/components/ui/Screen';
import { colors, radius, spacing } from '@/theme';

/** Placeholder: real round scoring is implemented in a later phase. */
const PLACEHOLDER_ROWS = ['You', 'Bot 1', 'Bot 2'];

export default function RoundResultsScreen() {
  return (
    <Screen scroll testID="screen-round-results">
      <View style={styles.stack}>
        <Panel highlighted>
          <AppText variant="caption" tone="muted">
            Round winner
          </AppText>
          <AppText variant="title" tone="gold">
            —
          </AppText>
        </Panel>

        <Panel title="Scores">
          <View style={styles.headerRow}>
            <AppText variant="caption" tone="muted" style={styles.nameCol}>
              Player
            </AppText>
            <AppText variant="caption" tone="muted" style={styles.numCol}>
              Round
            </AppText>
            <AppText variant="caption" tone="muted" style={styles.numCol}>
              Total
            </AppText>
          </View>
          {PLACEHOLDER_ROWS.map((p) => (
            <View key={p} style={styles.row}>
              <AppText style={styles.nameCol}>{p}</AppText>
              <AppText style={styles.numCol}>—</AppText>
              <AppText style={styles.numCol}>—</AppText>
            </View>
          ))}
          <View style={styles.track} accessibilityLabel="Progress toward 502">
            <View style={styles.trackFill} />
          </View>
        </Panel>

        <Button label="Next Round" onPress={() => router.back()} testID="btn-next-round" />
        <Button
          label="Final results"
          variant="secondary"
          onPress={() => router.replace('/final-results')}
          testID="btn-preview-final"
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stack: { gap: spacing.lg },
  headerRow: { flexDirection: 'row' },
  row: {
    flexDirection: 'row',
    paddingVertical: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.navyBorder,
  },
  nameCol: { flex: 2 },
  numCol: { flex: 1, textAlign: 'right' },
  track: {
    height: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.navy,
    overflow: 'hidden',
    marginTop: spacing.sm,
  },
  trackFill: { width: '0%', height: '100%', backgroundColor: colors.gold },
});
