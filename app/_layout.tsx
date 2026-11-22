import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { colors } from '@/theme';

/**
 * Root navigator: a single native stack. Suit selection is presented as a
 * transparent modal over the game table. Game screens disable the back
 * gesture/header-back where leaving mid-game must be explicit.
 */
export default function RootLayout() {
  return (
    <>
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
        <Stack.Screen name="setup" options={{ title: 'Game Setup' }} />
        <Stack.Screen
          name="game"
          options={{ title: 'Table', headerBackVisible: false, gestureEnabled: false }}
        />
        <Stack.Screen
          name="suit-select"
          options={{
            presentation: 'transparentModal',
            animation: 'fade',
            headerShown: false,
            contentStyle: { backgroundColor: 'transparent' },
          }}
        />
        <Stack.Screen
          name="round-results"
          options={{ title: 'Round Results', headerBackVisible: false, gestureEnabled: false }}
        />
        <Stack.Screen
          name="final-results"
          options={{ title: 'Final Results', headerBackVisible: false, gestureEnabled: false }}
        />
        <Stack.Screen name="history/index" options={{ title: 'Game History' }} />
        <Stack.Screen name="rules" options={{ title: 'Rules' }} />
        <Stack.Screen name="settings" options={{ title: 'Settings' }} />
      </Stack>
    </>
  );
}
