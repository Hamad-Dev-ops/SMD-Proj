import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Panel } from '@/components/ui/Panel';
import { Screen } from '@/components/ui/Screen';
import { endReasonText, ordinal } from '@/game/eventText';
import { formatDate } from '@/game/format';
import { loadHistory, type MatchHistoryRecord } from '@/services/historyStore';
import { colors, spacing } from '@/theme';

/** Read-only view of one saved match. Viewing never writes to storage. */
export default function HistoryDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [record, setRecord] = useState<MatchHistoryRecord | null | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;
    void loadHistory().then((r) => {
      if (!cancelled) setRecord(r.records.find((x) => x.id === id) ?? null);
    });
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (record === undefined) {
    return (
      <Screen testID="screen-history-detail">
        <View style={styles.center}>
          <ActivityIndicator color={colors.gold} />
        </View>
      </Screen>
    );
  }
  if (record === null) {
    return (
      <Screen testID="screen-history-detail">
        <View style={styles.center}>
          <AppText variant="heading" center>
            Match not found
          </AppText>
          <Button label="Back to history" onPress={() => router.back()} testID="btn-detail-back" />
        </View>
      </Screen>
    );
  }

  const shared = (place: number) => record.players.filter((p) => p.placement === place).length > 1;
  return (
    <Screen scroll testID="screen-history-detail">
      <View style={styles.stack}>
        <Panel highlighted>
          <AppText variant="caption" tone="muted">
            {formatDate(record.completedAt)} · {record.playerCount} players · {record.roundsPlayed}{' '}
            rounds
          </AppText>
          <AppText variant="title" tone="gold" testID="detail-winner">
            🏆 {record.winnerNames.join(' & ')}
          </AppText>
        </Panel>

        <Panel title="Final standings">
          {record.players.map((p) => (
            <View key={p.id} style={styles.row} testID={`detail-player-${p.id}`}>
              <AppText
                variant="label"
                tone={p.placement === 1 ? 'gold' : 'primary'}
                style={styles.place}
              >
                {ordinal(p.placement)}
                {shared(p.placement) ? '=' : ''}
              </AppText>
              <View style={styles.flex}>
                <AppText variant="label">{p.isHuman ? `${p.name} (you)` : p.name}</AppText>
                <AppText variant="caption" tone="muted">
                  {p.eliminatedInRound !== null
                    ? `Out in round ${p.eliminatedInRound}`
                    : 'Last player standing'}
                </AppText>
              </View>
              <AppText variant="label" tone="gold">
                {p.finalScore} pts
              </AppText>
            </View>
          ))}
        </Panel>

        {record.rounds.length > 0 ? (
          <Panel title="Rounds">
            {record.rounds.map((r) => (
              <AppText key={r.roundNumber} variant="caption">
                Round {r.roundNumber}:{' '}
                {r.winnerName
                  ? `${r.winnerName} ${endReasonText(r.reason)}`
                  : endReasonText(r.reason)}
                {r.eliminatedNames.length > 0 ? ` · out: ${r.eliminatedNames.join(', ')}` : ''}
              </AppText>
            ))}
          </Panel>
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stack: { gap: spacing.lg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.navyBorder,
  },
  place: { minWidth: 40 },
  flex: { flex: 1 },
});
