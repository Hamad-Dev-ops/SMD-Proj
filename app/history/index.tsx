import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { CardBack } from '@/components/cards/CardBack';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { spacing } from '@/theme';

/** Empty state. Local history (AsyncStorage) is implemented in a later phase. */
export default function HistoryScreen() {
  return (
    <Screen testID="screen-history">
      <View style={styles.empty}>
        <CardBack width={72} style={styles.tilt} />
        <AppText variant="heading" center>
          No games yet
        </AppText>
        <AppText tone="muted" center>
          Finished games will be listed here with winners and scores.
        </AppText>
        <Button label="Play a game" onPress={() => router.push('/setup')} testID="btn-empty-play" />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md },
  tilt: { transform: [{ rotate: '-8deg' }], marginBottom: spacing.md },
});
