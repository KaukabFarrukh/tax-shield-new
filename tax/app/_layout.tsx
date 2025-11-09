import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

export const unstable_settings = { initialRouteName: 'welcome' };

export default function Layout() {
  return (
    <>
      <StatusBar style="light" />
      <Stack
        initialRouteName="welcome"
        screenOptions={{
          headerStyle: { backgroundColor: '#0b1c16' },
          headerTintColor: '#e5efe9',
          headerTitleStyle: { fontWeight: '800' },
          contentStyle: { backgroundColor: '#0b1c16' },
        }}
      >
        <Stack.Screen name="welcome" options={{ headerShown: false }} />
        <Stack.Screen name="home" options={{ title: 'Tax Shield' }} />
        <Stack.Screen name="expenses" options={{ title: 'Expenses' }} />
        <Stack.Screen name="stats" options={{ title: 'Stats' }} />
        <Stack.Screen name="alerts" options={{ title: 'Alerts' }} />
        <Stack.Screen name="chat" options={{ title: 'AI Coach' }} />
      </Stack>
    </>
  );
}
