import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { describeCard, isRedSuit, SUIT_SYMBOL, type Card } from '@/engine';
import { colors, radius, shadow } from '@/theme';

export interface PlayingCardProps {
  card: Card;
  width?: number;
  /** Highlight as a legal play. */
  playable?: boolean;
  /** Raised and outlined as the current selection. */
  selected?: boolean;
  /** Dimmed (not playable right now). */
  dimmed?: boolean;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/** A face-up playing card. Purely presentational; legality comes from the engine. */
export function PlayingCard({
  card,
  width = 64,
  playable,
  selected,
  dimmed,
  onPress,
  style,
  testID,
}: PlayingCardProps) {
  const height = Math.round(width * 1.4);
  const ink = isRedSuit(card.suit) ? colors.suitRed : colors.suitBlack;
  const symbol = SUIT_SYMBOL[card.suit];
  const corner = Math.max(11, Math.round(width * 0.24));
  const label = `${describeCard(card)}${playable ? ', playable' : dimmed ? ', not playable' : ''}${selected ? ', selected' : ''}`;

  const body = (
    <View
      style={[
        styles.card,
        { width, height },
        playable && styles.playable,
        selected && styles.selected,
        dimmed && styles.dimmed,
        style,
      ]}
    >
      <View style={styles.corner}>
        <AppText style={[styles.rank, { color: ink, fontSize: corner }]}>{card.rank}</AppText>
        <AppText style={{ color: ink, fontSize: corner * 0.9, lineHeight: corner }}>
          {symbol}
        </AppText>
      </View>
      <AppText style={[styles.center, { color: ink, fontSize: width * 0.46 }]}>{symbol}</AppText>
      <View style={[styles.corner, styles.cornerBottom]}>
        <AppText style={[styles.rank, { color: ink, fontSize: corner }]}>{card.rank}</AppText>
      </View>
    </View>
  );

  if (!onPress) {
    return (
      <View accessible accessibilityLabel={label} testID={testID}>
        {body}
      </View>
    );
  }
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: !!selected, disabled: !!dimmed }}
      hitSlop={4}
      testID={testID}
    >
      {body}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.cardFace,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    padding: 4,
    justifyContent: 'center',
    alignItems: 'center',
    ...shadow.card,
  },
  playable: { borderColor: colors.gold, borderWidth: 2 },
  selected: { borderColor: colors.goldSoft, borderWidth: 3, transform: [{ translateY: -12 }] },
  dimmed: { opacity: 0.55 },
  corner: { position: 'absolute', top: 3, left: 5, alignItems: 'center' },
  cornerBottom: {
    top: undefined,
    left: undefined,
    bottom: 3,
    right: 5,
    transform: [{ rotate: '180deg' }],
  },
  rank: { fontWeight: '800' },
  center: { fontWeight: '400' },
});
