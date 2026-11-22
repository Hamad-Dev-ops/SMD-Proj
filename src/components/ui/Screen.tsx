import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { colors, MAX_CONTENT_WIDTH, spacing } from '@/theme';

export interface ScreenProps {
  children: ReactNode;
  /** 'navy' for menus, 'felt' for the game table. */
  background?: 'navy' | 'felt';
  scroll?: boolean;
  /** Header already handles the top inset on stack screens. */
  edges?: Edge[];
  testID?: string;
}

/** Root container: background, safe area, centred max-width column. */
export function Screen({
  children,
  background = 'navy',
  scroll = false,
  edges = ['bottom', 'left', 'right'],
  testID,
}: ScreenProps) {
  const bg = background === 'felt' ? colors.felt : colors.navy;
  const content = <View style={styles.column}>{children}</View>;

  return (
    <SafeAreaView edges={edges} style={[styles.root, { backgroundColor: bg }]} testID={testID}>
      {scroll ? (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          // Buttons respond on the first tap even while a text field's keyboard is open.
          keyboardShouldPersistTaps="handled"
          testID={testID ? `${testID}-scroll` : undefined}
        >
          {content}
        </ScrollView>
      ) : (
        <View style={styles.fill}>{content}</View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  fill: { flex: 1, padding: spacing.lg },
  // flexGrow: content fills tall screens (centred layouts still work) and scrolls on short ones.
  scrollContent: { flexGrow: 1, padding: spacing.lg, paddingBottom: spacing.xxxl },
  column: { flex: 1, width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center' },
});
