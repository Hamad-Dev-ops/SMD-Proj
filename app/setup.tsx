import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Panel } from '@/components/ui/Panel';
import { Screen } from '@/components/ui/Screen';
import { colors, MIN_TOUCH, radius, spacing } from '@/theme';

/** FR-02: 2–6 total players → 1–5 computer opponents. */
const MIN_OPPONENTS = 1;
const MAX_OPPONENTS = 5;

export default function SetupScreen() {
  const [name, setName] = useState('You');
  const [opponents, setOpponents] = useState(3);

  return (
    <Screen scroll testID="screen-setup">
      <View style={styles.stack}>
        <Panel title="Your name">
          <TextInput
            value={name}
            onChangeText={setName}
            maxLength={16}
            accessibilityLabel="Your name"
            placeholder="You"
            placeholderTextColor={colors.textMuted}
            style={styles.input}
          />
        </Panel>

        <Panel title="Opponents">
          <View style={styles.stepper}>
            <Button
              label="−"
              variant="secondary"
              accessibilityHint="Remove an opponent"
              disabled={opponents <= MIN_OPPONENTS}
              onPress={() => setOpponents((n) => Math.max(MIN_OPPONENTS, n - 1))}
              testID="btn-opponents-dec"
            />
            <View style={styles.count} accessibilityLiveRegion="polite">
              <AppText variant="title" tone="gold" testID="opponent-count">
                {opponents}
              </AppText>
              <AppText variant="caption" tone="muted">
                {opponents + 1} players total
              </AppText>
            </View>
            <Button
              label="+"
              variant="secondary"
              accessibilityHint="Add an opponent"
              disabled={opponents >= MAX_OPPONENTS}
              onPress={() => setOpponents((n) => Math.min(MAX_OPPONENTS, n + 1))}
              testID="btn-opponents-inc"
            />
          </View>
        </Panel>

        <Panel title="Seats">
          <View style={styles.seats}>
            {Array.from({ length: opponents + 1 }, (_, i) => (
              <View key={i} style={[styles.seat, i === 0 && styles.seatHuman]}>
                <AppText variant="caption" tone={i === 0 ? 'gold' : 'muted'}>
                  {i === 0 ? name.trim() || 'You' : `Bot ${i}`}
                </AppText>
              </View>
            ))}
          </View>
        </Panel>

        <Button
          label="Start Game"
          onPress={() => router.push({ pathname: '/game', params: { opponents } })}
          testID="btn-start"
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stack: { gap: spacing.lg },
  input: {
    minHeight: MIN_TOUCH,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.navyBorder,
    backgroundColor: colors.navy,
    color: colors.textPrimary,
    paddingHorizontal: spacing.md,
    fontSize: 16,
  },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  count: { alignItems: 'center' },
  seats: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  seat: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.navyBorder,
  },
  seatHuman: { borderColor: colors.gold },
});
