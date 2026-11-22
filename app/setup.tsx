import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Panel } from '@/components/ui/Panel';
import { Screen } from '@/components/ui/Screen';
import { useGame } from '@/state/GameContext';
import {
  defaultOpponentNames,
  MAX_NAME_LENGTH,
  MAX_TOTAL_PLAYERS,
  MIN_TOTAL_PLAYERS,
  validateConfig,
  type ConfigProblem,
  type MatchConfig,
} from '@/state/gameStore';
import { colors, MIN_TOUCH, radius, spacing } from '@/theme';

const PROBLEM_TEXT: Record<ConfigProblem, string> = {
  PLAYER_COUNT: `Choose ${MIN_TOTAL_PLAYERS} to ${MAX_TOTAL_PLAYERS} players.`,
  EMPTY_NAME: 'Every player needs a name.',
  NAME_TOO_LONG: `Names can be at most ${MAX_NAME_LENGTH} characters.`,
  DUPLICATE_NAME: 'Each player needs a different name.',
};

function NameField(props: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  testID: string;
}) {
  return (
    <TextInput
      value={props.value}
      onChangeText={props.onChange}
      maxLength={MAX_NAME_LENGTH}
      accessibilityLabel={props.label}
      placeholder={props.label}
      placeholderTextColor={colors.textMuted}
      style={styles.input}
      autoCorrect={false}
      testID={props.testID}
    />
  );
}

export default function SetupScreen() {
  const { state, startMatch } = useGame();
  const [humanName, setHumanName] = useState('You');
  const [total, setTotal] = useState(4);
  const [names, setNames] = useState<string[]>(defaultOpponentNames(5));
  const [confirmReplace, setConfirmReplace] = useState(false);

  const config: MatchConfig = useMemo(
    () => ({ humanName, opponentNames: names.slice(0, total - 1) }),
    [humanName, names, total],
  );
  const problem = validateConfig(config);
  const activeMatch = state.game && state.game.session.match.status !== 'MATCH_COMPLETE';

  const begin = () => {
    setConfirmReplace(false);
    startMatch(config);
    router.replace('/game');
  };

  return (
    <Screen scroll testID="screen-setup">
      <View style={styles.stack}>
        <Panel title="Your name">
          <NameField
            label="Your name"
            value={humanName}
            onChange={setHumanName}
            testID="input-human-name"
          />
        </Panel>

        <Panel title="Players at the table">
          <View style={styles.stepper}>
            <Button
              label="−"
              variant="secondary"
              accessibilityHint="One fewer player"
              disabled={total <= MIN_TOTAL_PLAYERS}
              onPress={() => setTotal((n) => Math.max(MIN_TOTAL_PLAYERS, n - 1))}
              testID="btn-players-dec"
            />
            <View style={styles.count} accessibilityLiveRegion="polite">
              <AppText variant="title" tone="gold" testID="player-count">
                {total}
              </AppText>
              <AppText variant="caption" tone="muted">
                you + {total - 1} computer
              </AppText>
            </View>
            <Button
              label="+"
              variant="secondary"
              accessibilityHint="One more player"
              disabled={total >= MAX_TOTAL_PLAYERS}
              onPress={() => setTotal((n) => Math.min(MAX_TOTAL_PLAYERS, n + 1))}
              testID="btn-players-inc"
            />
          </View>
        </Panel>

        <Panel title="Opponents">
          {names.slice(0, total - 1).map((n, i) => (
            <NameField
              key={i}
              label={`Opponent ${i + 1} name`}
              value={n}
              onChange={(v) => setNames((prev) => prev.map((x, j) => (j === i ? v : x)))}
              testID={`input-opponent-${i + 1}`}
            />
          ))}
        </Panel>

        <Panel title="Summary" highlighted>
          <AppText testID="setup-summary">
            {total} players · 7 cards each · first to 502 is out · last player standing wins
          </AppText>
          <AppText variant="caption" tone="muted">
            {[humanName.trim() || '—', ...config.opponentNames.map((n) => n.trim() || '—')].join(
              ' → ',
            )}{' '}
            (clockwise)
          </AppText>
        </Panel>

        {problem ? (
          <AppText tone="danger" center testID="setup-error">
            {PROBLEM_TEXT[problem]}
          </AppText>
        ) : null}
        <Button
          label="Deal the Cards"
          disabled={problem !== null}
          onPress={() => (activeMatch ? setConfirmReplace(true) : begin())}
          testID="btn-start"
        />
      </View>
      <ConfirmDialog
        visible={confirmReplace}
        title="Start a new match?"
        message="Your unfinished match will be abandoned."
        confirmLabel="Start new"
        destructive
        onConfirm={begin}
        onCancel={() => setConfirmReplace(false)}
      />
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
});
