import { StyleSheet, View } from 'react-native';

import { CardBack } from '@/components/cards/CardBack';
import { AppText } from '@/components/ui/AppText';
import { colors, radius, spacing } from '@/theme';

export interface PlayerSeatProps {
  name: string;
  cardCount: number;
  totalScore: number;
  isTurn: boolean;
  eliminated: boolean;
  /** Short status such as "Must draw 4" or "Skipped?". */
  badge?: string | null;
  testID?: string;
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((w) => w[0] ?? '')
    .join('')
    .slice(0, 2)
    .toUpperCase();

/** Opponent panel: avatar, name, card count, cumulative score and turn state. */
export function PlayerSeat({
  name,
  cardCount,
  totalScore,
  isTurn,
  eliminated,
  badge,
  testID,
}: PlayerSeatProps) {
  const a11y = `${name}, ${eliminated ? 'eliminated' : `${cardCount} card${cardCount === 1 ? '' : 's'}`}, ${totalScore} points${isTurn ? ', taking their turn' : ''}${badge ? `, ${badge}` : ''}`;
  return (
    <View
      style={[styles.seat, isTurn && styles.turn, eliminated && styles.out]}
      accessible
      accessibilityLabel={a11y}
      testID={testID}
    >
      <View style={[styles.avatar, isTurn && styles.avatarTurn]}>
        <AppText
          variant="label"
          tone={isTurn ? undefined : 'gold'}
          style={isTurn ? styles.avatarTurnText : undefined}
        >
          {initials(name)}
        </AppText>
      </View>
      <AppText variant="label" numberOfLines={1} style={styles.name}>
        {name}
      </AppText>
      <View style={styles.row}>
        {eliminated ? (
          <AppText variant="caption" tone="muted">
            Out
          </AppText>
        ) : (
          <>
            <CardBack width={14} />
            <AppText variant="caption" testID={testID ? `${testID}-count` : undefined}>
              {cardCount}
            </AppText>
          </>
        )}
        <AppText variant="caption" tone="gold">
          {totalScore} pts
        </AppText>
      </View>
      {badge ? (
        <AppText variant="caption" tone="danger" numberOfLines={1}>
          {badge}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  seat: {
    width: 96,
    alignItems: 'center',
    gap: 2,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
    borderRadius: radius.md,
    backgroundColor: colors.feltDark,
    borderWidth: 1,
    borderColor: colors.feltEdge,
  },
  turn: { borderColor: colors.gold, borderWidth: 2 },
  out: { opacity: 0.45 },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1.5,
    borderColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.navy,
  },
  avatarTurn: { backgroundColor: colors.gold },
  avatarTurnText: { color: colors.textOnGold },
  name: { maxWidth: 88 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
});
