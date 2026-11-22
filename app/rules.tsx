import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Panel } from '@/components/ui/Panel';
import { Screen } from '@/components/ui/Screen';
import { spacing } from '@/theme';

/**
 * Original-wording summary of the rules this app implements (FR-18).
 * Source of truth: docs/GAME_RULES.md; official reference: 502-game.vercel.app.
 */
const SECTIONS: { title: string; lines: string[] }[] = [
  {
    title: 'Goal',
    lines: [
      'Be the first to empty your hand each round.',
      'Cards left in your hand are added to your score. Reach 502 and you are out.',
      'The last player still in wins the match.',
    ],
  },
  {
    title: 'Your turn',
    lines: [
      'Play one card that matches the top card by suit or by value — or draw one card.',
      'Drawing ends your turn. You may draw even if you could play.',
      'When nothing can be drawn, you must play if you can; otherwise you pass.',
    ],
  },
  {
    title: 'Special cards',
    lines: [
      'Jack — wild. Name a suit; it stays until another card is played.',
      '7♥ — wild. Ends the round at once with you as the winner (you still score the cards you hold).',
      '2 — next player draws 2, unless they add another 2 (the total grows by 2).',
      'A♠ — next player draws 5, unless they pass it on with another Ace (it stays 5).',
      '8 — next player is skipped, unless they answer with an 8.',
      'While a penalty or skip is waiting, only the matching answer can be played.',
      'Going out with a 2 or an Ace penalty still makes the next player draw.',
    ],
  },
  {
    title: 'Scoring',
    lines: [
      '7♥ and A♠: 100 · 2, 8, Jack: 30 · other Aces: 20 · 10, Q, K: 10 · everything else: 5.',
      'Going out scores 0. Scores carry over from round to round.',
    ],
  },
  {
    title: 'Elimination',
    lines: [
      'After each round, anyone at 502 or more is out — except the round winner, who is safe that round.',
      'The player with the fewest points in a round starts the next one.',
      'Out of the game early? Watch the computers finish, or skip straight to the result.',
    ],
  },
];

export default function RulesScreen() {
  return (
    <Screen scroll testID="screen-rules">
      <View style={styles.stack}>
        {SECTIONS.map((s) => (
          <Panel key={s.title} title={s.title}>
            {s.lines.map((line) => (
              <AppText key={line}>• {line}</AppText>
            ))}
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
