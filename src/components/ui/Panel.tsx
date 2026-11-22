import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, radius, spacing } from '@/theme';

import { AppText } from './AppText';

export interface PanelProps {
  title?: string;
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Gold border for emphasis (e.g. winner panels). */
  highlighted?: boolean;
}

/** Raised rounded surface used for grouped content. */
export function Panel({ title, children, style, highlighted }: PanelProps) {
  return (
    <View style={[styles.panel, highlighted && styles.highlighted, style]}>
      {title ? (
        <AppText variant="heading" tone="gold" style={styles.title} accessibilityRole="header">
          {title}
        </AppText>
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    backgroundColor: colors.navyRaised,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.navyBorder,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  highlighted: { borderColor: colors.gold, borderWidth: 1.5 },
  title: { marginBottom: spacing.xs },
});
