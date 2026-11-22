import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { colors, radius, shadow } from '@/theme';

export interface CardBackProps {
  width?: number;
  style?: StyleProp<ViewStyle>;
}

/** Decorative card back: navy with a gold "502" monogram. Aspect ratio 5:7. */
export function CardBack({ width = 64, style }: CardBackProps) {
  const height = Math.round(width * 1.4);
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={[styles.card, { width, height }, style]}
    >
      <View style={styles.inner}>
        <AppText tone="gold" style={[styles.mono, { fontSize: width * 0.28 }]}>
          502
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.navyRaised,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.gold,
    padding: 4,
    ...shadow.card,
  },
  inner: {
    flex: 1,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.goldDeep,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mono: { fontWeight: '800', fontFamily: 'serif' },
});
