import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { CardBack } from '@/components/cards/CardBack';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Screen } from '@/components/ui/Screen';
import { ordinal } from '@/game/eventText';
import { formatDate } from '@/game/format';
import { clearHistory, loadHistory, type MatchHistoryRecord } from '@/services/historyStore';
import { colors, radius, spacing } from '@/theme';

type Load =
  | { status: 'loading' }
  | { status: 'ready'; records: readonly MatchHistoryRecord[]; warning: string | null };

export default function HistoryScreen() {
  const [load, setLoad] = useState<Load>({ status: 'loading' });
  const [confirmClear, setConfirmClear] = useState(false);

  const refresh = useCallback(() => {
    let cancelled = false;
    void loadHistory().then((r) => {
      if (!cancelled) setLoad({ status: 'ready', records: r.records, warning: r.warning });
    });
    return () => {
      cancelled = true;
    };
  }, []);
  useFocusEffect(refresh);

  if (load.status === 'loading') {
    return (
      <Screen testID="screen-history">
        <View style={styles.center}>
          <ActivityIndicator color={colors.gold} />
          <AppText tone="muted">Loading history…</AppText>
        </View>
      </Screen>
    );
  }

  const { records, warning } = load;
  return (
    <Screen scroll testID="screen-history">
      <View style={styles.stack}>
        {warning ? (
          <View style={styles.warning} testID="history-warning">
            <AppText variant="caption">{warning}</AppText>
          </View>
        ) : null}

        {records.length === 0 ? (
          <View style={styles.center} testID="history-empty">
            <CardBack width={72} style={styles.tilt} />
            <AppText variant="heading" center>
              No games yet
            </AppText>
            <AppText tone="muted" center>
              Finished matches appear here with winners and scores.
            </AppText>
            <Button
              label="New Game"
              onPress={() => router.push('/setup')}
              testID="btn-empty-play"
            />
          </View>
        ) : (
          <>
            {records.map((r) => (
              <Pressable
                key={r.id}
                onPress={() => router.push({ pathname: '/history/[id]', params: { id: r.id } })}
                accessibilityRole="button"
                accessibilityLabel={`Match on ${formatDate(r.completedAt)}, won by ${r.winnerNames.join(' and ')}`}
                style={({ pressed }) => [styles.item, pressed && styles.pressed]}
                testID={`history-item-${r.id}`}
              >
                <View style={styles.flex}>
                  <AppText variant="caption" tone="muted">
                    {formatDate(r.completedAt)} · {r.playerCount} players · {r.roundsPlayed} rounds
                  </AppText>
                  <AppText variant="label">🏆 {r.winnerNames.join(' & ')}</AppText>
                </View>
                {r.humanPlacement !== null ? (
                  <AppText variant="heading" tone={r.humanPlacement === 1 ? 'gold' : 'muted'}>
                    {ordinal(r.humanPlacement)}
                  </AppText>
                ) : null}
              </Pressable>
            ))}
            <Button
              label="Clear history"
              variant="danger"
              onPress={() => setConfirmClear(true)}
              testID="btn-clear"
            />
          </>
        )}
      </View>
      <ConfirmDialog
        visible={confirmClear}
        title="Clear match history?"
        message="All saved results will be deleted. This cannot be undone."
        confirmLabel="Clear"
        destructive
        onConfirm={() => {
          setConfirmClear(false);
          void clearHistory().then(refresh);
        }}
        onCancel={() => setConfirmClear(false)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  stack: { gap: spacing.md },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    paddingVertical: spacing.xxl,
  },
  tilt: { transform: [{ rotate: '-8deg' }], marginBottom: spacing.md },
  warning: {
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.danger,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.navyRaised,
    borderWidth: 1,
    borderColor: colors.navyBorder,
  },
  pressed: { opacity: 0.8 },
  flex: { flex: 1, gap: 2 },
});
