import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { PlayingCard } from '@/components/cards/PlayingCard';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Panel } from '@/components/ui/Panel';
import { Screen } from '@/components/ui/Screen';
import { getCardById, type Card } from '@/engine';
import { ordinal } from '@/game/eventText';
import { useGame } from '@/state/GameContext';
import { colors, radius, spacing } from '@/theme';

const TROPHY = getCardById('7H') as Card;

export default function FinalResultsScreen() {
  const { state, dispatch, startMatch, historyError } = useGame();
  const game = state.game;
  const match = game?.session.match ?? null;

  if (!game || !match || match.status !== 'MATCH_COMPLETE') {
    return (
      <Screen testID="screen-final-results">
        <View style={styles.empty}>
          <AppText variant="heading" center>
            No finished match to show
          </AppText>
          <Button label="Home" onPress={() => router.dismissTo('/')} testID="btn-empty-home" />
        </View>
      </Screen>
    );
  }

  const { result } = match;
  const byId = new Map(match.players.map((p) => [p.id, p]));
  const winners = result.winnerIds.map((id) => byId.get(id)!);
  const human = match.players.find((p) => p.isHuman)!;
  const humanPlace = result.placements.find((p) => p.playerId === human.id)!.placement;
  const shared = (place: number) =>
    result.placements.filter((p) => p.placement === place).length > 1;

  const playAgain = () => {
    startMatch(game.config); // brand-new match: fresh deck, zero scores
    router.replace('/game');
  };
  const leave = (to: '/' | '/setup') => {
    dispatch({ type: 'CLEAR' });
    if (to === '/') router.dismissTo('/');
    else router.replace('/setup');
  };

  return (
    <Screen scroll testID="screen-final-results">
      <View style={styles.stack}>
        <View style={styles.banner}>
          <PlayingCard card={TROPHY} width={64} />
          <AppText variant="caption" tone="muted">
            {winners.length > 1 ? 'Joint champions' : 'Champion'}
          </AppText>
          <AppText
            variant="display"
            tone="gold"
            center
            accessibilityRole="header"
            testID="champion"
          >
            {winners.map((w) => (w.isHuman ? 'You!' : w.name)).join(' & ')}
          </AppText>
          <AppText tone="muted" center testID="human-result">
            {humanPlace === 1
              ? `You won in ${result.roundsPlayed} rounds.`
              : `You finished ${ordinal(humanPlace)}${shared(humanPlace) ? ' (shared)' : ''} after ${result.roundsPlayed} rounds.`}
          </AppText>
        </View>

        <Panel title="Final standings">
          {result.placements.map((pl) => {
            const p = byId.get(pl.playerId)!;
            return (
              <View
                key={p.id}
                style={[styles.row, p.isHuman && styles.rowHuman]}
                testID={`place-${p.id}`}
              >
                <AppText
                  variant="heading"
                  tone={pl.placement === 1 ? 'gold' : 'primary'}
                  style={styles.place}
                >
                  {ordinal(pl.placement)}
                  {shared(pl.placement) ? '=' : ''}
                </AppText>
                <View style={styles.flex}>
                  <AppText variant="label">{p.isHuman ? `${p.name} (you)` : p.name}</AppText>
                  <AppText variant="caption" tone="muted">
                    {p.eliminated ? `Out in round ${p.eliminatedInRound}` : 'Last player standing'}
                  </AppText>
                </View>
                <AppText variant="label" tone="gold">
                  {p.cumulativeScore} pts
                </AppText>
              </View>
            );
          })}
        </Panel>

        {historyError ? (
          <AppText tone="danger" center testID="history-error">
            {historyError} Your result is still shown here.
          </AppText>
        ) : (
          <AppText variant="caption" tone="muted" center>
            Saved to Match History.
          </AppText>
        )}

        <Button label="Play Again" onPress={playAgain} testID="btn-play-again" />
        <Button
          label="New Game"
          variant="secondary"
          onPress={() => leave('/setup')}
          testID="btn-new-game"
        />
        <Button label="Home" variant="ghost" onPress={() => leave('/')} testID="btn-home" />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stack: { gap: spacing.lg },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.lg },
  banner: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.lg },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.navyBorder,
  },
  rowHuman: {
    backgroundColor: colors.navy,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.xs,
  },
  place: { minWidth: 48 },
  flex: { flex: 1 },
});
