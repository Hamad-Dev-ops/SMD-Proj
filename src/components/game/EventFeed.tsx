import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import type { FeedItem } from '@/state/gameStore';
import { describeEvent, type NameOf } from '@/game/eventText';
import { colors, radius, spacing } from '@/theme';

export interface EventFeedProps {
  items: readonly FeedItem[];
  nameOf: NameOf;
  /** How many recent messages to show. */
  limit?: number;
}

/** The latest few table events, newest last, newest highlighted. */
export function EventFeed({ items, nameOf, limit = 3 }: EventFeedProps) {
  const lines = items
    .map((i) => ({ id: i.id, text: describeEvent(i.event, nameOf) }))
    .filter((l): l is { id: number; text: string } => l.text !== null)
    .slice(-limit);
  return (
    <View style={styles.feed} accessibilityLiveRegion="polite" testID="event-feed">
      {lines.map((l, i) => (
        <AppText
          key={l.id}
          variant="caption"
          tone={i === lines.length - 1 ? 'primary' : 'muted'}
          numberOfLines={1}
        >
          {l.text}
        </AppText>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  feed: {
    minHeight: 52,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.md,
    backgroundColor: colors.feltDark,
    gap: 1,
  },
});
