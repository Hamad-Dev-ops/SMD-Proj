import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { GameProvider } from '@/state/GameContext';
import { colors } from '@/theme';

/**
 * Root navigator. The GameProvider lives above the stack so an active match
 * survives navigation (and is also saved to storage for app restarts).
 * In-game screens hide the back button; leaving the table is confirmed.
 */
export default function RootLayout() {
  return (
    <GameProvider>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.navy },
          headerTintColor: colors.gold,
          headerTitleStyle: { color: colors.textPrimary, fontWeight: '700' },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.navy },
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="setup" options={{ title: 'New Game' }} />
        <Stack.Screen
          name="game"
          options={{ title: '502', headerBackVisible: false, gestureEnabled: false }}
        />
        <Stack.Screen
          name="round-results"
          options={{ title: 'Round Results', headerBackVisible: false, gestureEnabled: false }}
        />
        <Stack.Screen
          name="final-results"
          options={{ title: 'Match Results', headerBackVisible: false, gestureEnabled: false }}
        />
        <Stack.Screen name="history/index" options={{ title: 'Match History' }} />
        <Stack.Screen name="history/[id]" options={{ title: 'Match Details' }} />
        <Stack.Screen name="rules" options={{ title: 'How to Play' }} />
      </Stack>
    </GameProvider>
  );
}
