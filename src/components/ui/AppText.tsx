import { StyleSheet, Text, type TextProps } from 'react-native';

import { colors, typography, type TypographyVariant } from '@/theme';

type Tone = 'primary' | 'muted' | 'gold' | 'danger';

export interface AppTextProps extends TextProps {
  variant?: TypographyVariant;
  tone?: Tone;
  center?: boolean;
}

const toneColor: Record<Tone, string> = {
  primary: colors.textPrimary,
  muted: colors.textMuted,
  gold: colors.gold,
  danger: colors.danger,
};

/** Themed text. All app text should go through this component. */
export function AppText({
  variant = 'body',
  tone = 'primary',
  center,
  style,
  ...rest
}: AppTextProps) {
  return (
    <Text
      style={[typography[variant], { color: toneColor[tone] }, center && styles.center, style]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({ center: { textAlign: 'center' } });
