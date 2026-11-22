import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CardBack } from '@/components/cards/CardBack';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { colors, MAX_CONTENT_WIDTH, spacing } from '@/theme';

const FAN = [-14, 0, 14] as const;

export default function HomeScreen() {
  return (
    <SafeAreaView style={styles.root} testID="screen-home">
      <View style={styles.column}>
        <View style={styles.hero}>
          <View style={styles.fan} accessible={false}>
            {FAN.map((deg, i) => (
              <CardBack
                key={deg}
                width={84}
                style={[styles.fanCard, { transform: [{ rotate: `${deg}deg` }], zIndex: i }]}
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
            Shed your hand. Dodge the penalties. Stay under 502.
          </AppText>
        </View>

        <View style={styles.actions}>
          <Button label="Play" onPress={() => router.push('/setup')} testID="btn-play" />
          <Button
            label="Game History"
            variant="secondary"
            onPress={() => router.push('/history')}
            testID="btn-history"
          />
          <View style={styles.row}>
            <Button
              label="Rules"
              variant="ghost"
              onPress={() => router.push('/rules')}
              style={styles.flex}
              testID="btn-rules"
            />
            <Button
              label="Settings"
              variant="ghost"
              onPress={() => router.push('/settings')}
              style={styles.flex}
              testID="btn-settings"
            />
          </View>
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
  fan: { flexDirection: 'row', marginBottom: spacing.xl, height: 130, alignItems: 'flex-end' },
  fanCard: { marginHorizontal: -14 },
  subtitle: { marginTop: -spacing.sm, letterSpacing: 4 },
  actions: { gap: spacing.md },
  row: { flexDirection: 'row', gap: spacing.md },
  flex: { flex: 1 },
});
