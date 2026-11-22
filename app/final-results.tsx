import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { CardBack } from '@/components/cards/CardBack';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Panel } from '@/components/ui/Panel';
import { Screen } from '@/components/ui/Screen';
import { spacing } from '@/theme';

/** Placeholder: champion and standings will come from the engine later. */
export default function FinalResultsScreen() {
  return (
    <Screen scroll testID="screen-final-results">
      <View style={styles.stack}>
        <View style={styles.banner}>
          <CardBack width={56} />
          <AppText variant="caption" tone="muted">
            Champion
          </AppText>
          <AppText variant="display" tone="gold" center accessibilityRole="header">
            —
          </AppText>
        </View>

        <Panel title="Final standings">
          <AppText tone="muted">Standings will be shown here once games can be played.</AppText>
        </Panel>

        <Button
          label="Play Again"
          onPress={() => router.dismissTo('/setup')}
          testID="btn-play-again"
        />
        <Button
          label="Home"
          variant="secondary"
          onPress={() => router.dismissTo('/')}
          testID="btn-home"
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stack: { gap: spacing.lg },
  banner: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xl },
});
