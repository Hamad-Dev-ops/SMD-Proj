import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Panel } from '@/components/ui/Panel';
import { Screen } from '@/components/ui/Screen';
import { spacing } from '@/theme';

/**
 * Section skeleton for the Rules screen (FR-18). Full original-wording
 * content is written in a later phase from docs/GAME_RULES.md.
 */
const SECTIONS = [
  { title: 'Objective', body: 'Empty your hand first each round, and stay under 502 points.' },
  { title: 'Your turn', body: 'Match the top card by suit or value, or draw one card.' },
  { title: 'Special cards', body: 'Jacks, 2s, 8s, the Ace of Spades and the 7 of Hearts.' },
  { title: 'Scoring', body: 'Cards left in your hand count against you.' },
  { title: 'Elimination', body: 'Reach 502 and you are out. Last player standing wins.' },
] as const;

export default function RulesScreen() {
  return (
    <Screen scroll testID="screen-rules">
      <View style={styles.stack}>
        {SECTIONS.map((s) => (
          <Panel key={s.title} title={s.title}>
            <AppText>{s.body}</AppText>
          </Panel>
        ))}
        <AppText variant="caption" tone="muted" center>
          Based on the official rules at 502-game.vercel.app
        </AppText>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({ stack: { gap: spacing.md } });
