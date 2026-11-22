import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { PlayingCard } from '@/components/cards/PlayingCard';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Panel } from '@/components/ui/Panel';
import { Screen } from '@/components/ui/Screen';
import { ELIMINATION_THRESHOLD, getCardById, type Card, type RoundRecord } from '@/engine';
import { endReasonText, nameLookup } from '@/game/eventText';
import { useGame } from '@/state/GameContext';
import { colors, radius, spacing } from '@/theme';

function ScoreRow(props: {
  name: string;
  isHuman: boolean;
  entry: RoundRecord['scores'][number] | null;
  total: number;
  outThisRound: boolean;
  outEarlier: number | null;
  winner: boolean;
  isProtected: boolean;
  testID: string;
}) {
  const { entry } = props;
  const pct = Math.min(1, props.total / ELIMINATION_THRESHOLD);
  return (
    <View style={[styles.row, props.isHuman && styles.rowHuman]} testID={props.testID}>
      <View style={styles.rowHead}>
        <AppText variant="label" style={styles.flex}>
          {props.name}
          {props.winner ? '  ★' : ''}
        </AppText>
        <AppText
          variant="label"
          tone={entry && entry.points > 0 ? 'danger' : 'muted'}
          testID={`${props.testID}-points`}
        >
          {entry ? `+${entry.points}` : '—'}
        </AppText>
        <AppText variant="label" tone="gold" style={styles.total} testID={`${props.testID}-total`}>
          {props.total}
        </AppText>
      </View>
      {entry && entry.cardIds.length > 0 ? (
        <View style={styles.cards}>
          {entry.cardIds.map((id) => (
            <PlayingCard key={id} card={getCardById(id) as Card} width={26} />
          ))}
        </View>
      ) : null}
      <View
        style={styles.track}
        accessibilityLabel={`${props.total} of ${ELIMINATION_THRESHOLD} points`}
      >
        <View style={[styles.fill, { width: `${pct * 100}%` }, pct >= 1 && styles.fillOut]} />
      </View>
      {props.outThisRound ? (
        <AppText variant="caption" tone="danger" testID={`${props.testID}-out`}>
          Eliminated this round
        </AppText>
      ) : props.outEarlier !== null ? (
        <AppText variant="caption" tone="muted">
          Out since round {props.outEarlier}
        </AppText>
      ) : props.isProtected ? (
        <AppText variant="caption" tone="gold" testID={`${props.testID}-protected`}>
          Over {ELIMINATION_THRESHOLD} but safe — won this round
        </AppText>
      ) : null}
    </View>
  );
}

export default function RoundResultsScreen() {
  const { state, dispatch } = useGame();
  const match = state.game?.session.match ?? null;
  const record = match?.rounds[match.rounds.length - 1] ?? null;

  if (!match || !record || match.status === 'ROUND_IN_PROGRESS') {
    return (
      <Screen testID="screen-round-results">
        <View style={styles.empty}>
          <AppText variant="heading" center>
            No finished round to show
          </AppText>
          <Button
            label={match ? 'Back to the table' : 'Home'}
            onPress={() => (match ? router.replace('/game') : router.dismissTo('/'))}
            testID="btn-empty-back"
          />
        </View>
      </Screen>
    );
  }

  const nameOf = nameLookup(match);
  const winnerName = record.winnerId
    ? match.players.find((p) => p.id === record.winnerId)!.name
    : null;
  const headline =
    record.reason === 'BLOCKED'
      ? endReasonText('BLOCKED')
      : `${nameOf(record.winnerId) === 'You' ? 'You' : winnerName} ${endReasonText(record.reason)}!`;

  const nextRound = () => {
    dispatch({ type: 'NEXT_ROUND' });
    router.replace('/game');
  };

  return (
    <Screen scroll testID="screen-round-results">
      <View style={styles.stack}>
        <Panel highlighted>
          <AppText variant="caption" tone="muted">
            Round {record.roundNumber}
          </AppText>
          <AppText variant="title" tone="gold" testID="round-headline">
            {headline}
          </AppText>
          {record.eliminatedIds.length > 0 ? (
            <AppText tone="danger" testID="round-eliminated">
              Out: {record.eliminatedIds.map((id) => nameOf(id)).join(', ')}
            </AppText>
          ) : null}
        </Panel>

        <Panel title="Scores">
          <View style={styles.legend}>
            <AppText variant="caption" tone="muted" style={styles.flex}>
              Player · cards left
            </AppText>
            <AppText variant="caption" tone="muted">
              Round
            </AppText>
            <AppText variant="caption" tone="muted" style={styles.total}>
              Total
            </AppText>
          </View>
          {match.players.map((p) => {
            const entry = record.scores.find((s) => s.playerId === p.id) ?? null;
            const outThisRound = record.eliminatedIds.includes(p.id);
            return (
              <ScoreRow
                key={p.id}
                name={p.isHuman ? `${p.name} (you)` : p.name}
                isHuman={p.isHuman}
                entry={entry}
                total={p.cumulativeScore}
                outThisRound={outThisRound}
                outEarlier={!outThisRound && p.eliminated ? p.eliminatedInRound : null}
                winner={p.id === record.winnerId}
                isProtected={p.id === record.protectedWinnerId}
                testID={`score-${p.id}`}
              />
            );
          })}
        </Panel>

        {match.status === 'AWAITING_HUMAN_DECISION' ? (
          <Panel title="You're out" highlighted>
            <AppText>
              The computers will play on until one of them wins. How do you want to finish?
            </AppText>
            <Button
              label="Watch"
              onPress={() => {
                dispatch({ type: 'WATCH' });
                dispatch({ type: 'NEXT_ROUND' });
                router.replace('/game');
              }}
              testID="btn-watch"
            />
            <Button
              label="Skip to Result"
              variant="secondary"
              onPress={() => {
                dispatch({ type: 'SKIP' });
                router.replace('/final-results');
              }}
              testID="btn-skip"
            />
          </Panel>
        ) : match.status === 'MATCH_COMPLETE' ? (
          <Button
            label="See Final Results"
            onPress={() => router.replace('/final-results')}
            testID="btn-final"
          />
        ) : (
          <Button
            label={`Start Round ${match.roundNumber + 1}`}
            onPress={nextRound}
            testID="btn-next-round"
          />
        )}
        {state.error ? (
          <AppText tone="danger" center>
            {state.error}
          </AppText>
        ) : null}
        <Button
          label="Home (match is saved)"
          variant="ghost"
          onPress={() => router.dismissTo('/')}
          testID="btn-home"
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stack: { gap: spacing.lg },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.lg },
  legend: { flexDirection: 'row', gap: spacing.md },
  row: {
    paddingVertical: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.navyBorder,
    gap: spacing.xs,
  },
  rowHuman: {
    backgroundColor: colors.navy,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.xs,
  },
  rowHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  flex: { flex: 1 },
  total: { minWidth: 44, textAlign: 'right' },
  cards: { flexDirection: 'row', flexWrap: 'wrap', gap: 3 },
  track: { height: 5, borderRadius: radius.pill, backgroundColor: colors.navy, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: colors.gold },
  fillOut: { backgroundColor: colors.danger },
});
