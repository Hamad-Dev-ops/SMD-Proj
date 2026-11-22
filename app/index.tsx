import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CardBack } from '@/components/cards/CardBack';
import { PlayingCard } from '@/components/cards/PlayingCard';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { getCardById, type Card } from '@/engine';
import { resumeRoute } from '@/game/routes';
import { useGame } from '@/state/GameContext';
import { colors, MAX_CONTENT_WIDTH, spacing } from '@/theme';

const HERO_CARDS = ['7H', 'AS', 'JD'].map((id) => getCardById(id) as Card);

export default function HomeScreen() {
  const { state, hydrated } = useGame();
  const match = state.game?.session.match ?? null;
  const canResume = !!match && match.status !== 'MATCH_COMPLETE';

  return (
    <SafeAreaView style={styles.root} testID="screen-home">
      <View style={styles.column}>
        <View style={styles.hero}>
          <View style={styles.fan} accessible={false}>
            <CardBack width={74} style={[styles.fanCard, { transform: [{ rotate: '-16deg' }] }]} />
            {HERO_CARDS.map((card, i) => (
              <PlayingCard
                key={card.id}
                card={card}
                width={74}
                style={[styles.fanCard, { transform: [{ rotate: `${-6 + i * 10}deg` }] }]}
              />
            ))}
          </View>
          <AppText variant="display" tone="gold" center accessibilityRole="header">
            502
          </AppText>
          <AppText variant="title" center style={styles.subtitle}>
            Card Battle
          </AppText>
          <AppText tone="muted" center>
            Shed your hand, dodge the penalties, stay under 502.
          </AppText>
        </View>

        <View style={styles.actions}>
          {canResume ? (
            <Button
              label={`Resume Round ${match.roundNumber}`}
              onPress={() => router.push(resumeRoute(match.status))}
              testID="btn-resume"
            />
          ) : null}
          <Button
            label="New Game"
            variant={canResume ? 'secondary' : 'primary'}
            onPress={() => router.push('/setup')}
            disabled={!hydrated}
            testID="btn-play"
          />
          <Button
            label="Match History"
            variant="secondary"
            onPress={() => router.push('/history')}
            testID="btn-history"
          />
          <Button
            label="How to Play"
            variant="ghost"
            onPress={() => router.push('/rules')}
            testID="btn-rules"
          />
          <AppText variant="caption" tone="muted" center>
            Offline · You vs 1–5 computer players
          </AppText>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.navy },
  column: {
    flex: 1,
    width: '100%',
    maxWidth: MAX_CONTENT_WIDTH,
    alignSelf: 'center',
    padding: spacing.xl,
    justifyContent: 'space-between',
  },
  hero: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  fan: { flexDirection: 'row', marginBottom: spacing.xl, height: 120, alignItems: 'flex-end' },
  fanCard: { marginHorizontal: -12 },
  subtitle: { marginTop: -spacing.sm, letterSpacing: 4 },
  actions: { gap: spacing.md },
});
