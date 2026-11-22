import Constants from 'expo-constants';
import { useState } from 'react';
import { StyleSheet, Switch, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Panel } from '@/components/ui/Panel';
import { Screen } from '@/components/ui/Screen';
import { colors, MIN_TOUCH, spacing } from '@/theme';

interface ToggleRowProps {
  label: string;
  description: string;
  value: boolean;
  onChange: (v: boolean) => void;
}

function ToggleRow({ label, description, value, onChange }: ToggleRowProps) {
  return (
    <View style={styles.row}>
      <View style={styles.flex}>
        <AppText variant="label">{label}</AppText>
        <AppText variant="caption" tone="muted">
          {description}
        </AppText>
      </View>
      <Switch
        accessibilityLabel={label}
        value={value}
        onValueChange={onChange}
        trackColor={{ true: colors.goldDeep, false: colors.navyBorder }}
        thumbColor={value ? colors.gold : colors.textMuted}
      />
    </View>
  );
}

/** Local-state only for now; persistence (AsyncStorage) comes in a later phase. */
export default function SettingsScreen() {
  const [animations, setAnimations] = useState(true);
  const [haptics, setHaptics] = useState(true);

  return (
    <Screen scroll testID="screen-settings">
      <View style={styles.stack}>
        <Panel title="Gameplay">
          <ToggleRow
            label="Animations"
            description="Card movement and table effects"
            value={animations}
            onChange={setAnimations}
          />
          <ToggleRow
            label="Haptics"
            description="Vibration feedback on plays"
            value={haptics}
            onChange={setHaptics}
          />
        </Panel>
        <Panel title="About">
          <AppText tone="muted">502 Card Battle · v{Constants.expoConfig?.version ?? '—'}</AppText>
          <AppText variant="caption" tone="muted">
            Settings are not saved yet.
          </AppText>
        </Panel>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stack: { gap: spacing.lg },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: MIN_TOUCH, gap: spacing.md },
  flex: { flex: 1 },
});
