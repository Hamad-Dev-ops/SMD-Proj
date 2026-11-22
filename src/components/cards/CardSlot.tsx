import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { colors, radius } from '@/theme';

export interface CardSlotProps {
  label: string;
  width?: number;
}

/** Empty dashed outline marking where a pile will sit on the table. */
export function CardSlot({ label, width = 64 }: CardSlotProps) {
  return (
    <View
      accessibilityLabel={`${label} (empty)`}
      style={[styles.slot, { width, height: Math.round(width * 1.4) }]}
    >
      <AppText variant="caption" tone="muted" center>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  slot: {
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.feltEdge,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 4,
  },
});
