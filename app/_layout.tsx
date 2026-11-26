import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';
import { initPurchases } from '../src/purchases';
import { useHydrated } from '../src/store';
import { useTheme } from '../src/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});
initPurchases();

export default function RootLayout() {
  const scheme = useColorScheme();
  const t = useTheme();
  const hydrated = useHydrated();

  useEffect(() => {
    if (hydrated) SplashScreen.hideAsync().catch(() => {});
  }, [hydrated]);

  const navTheme = scheme === 'dark' ? DarkTheme : DefaultTheme;
  const theme = {
    ...navTheme,
    colors: { ...navTheme.colors, background: t.bg, card: t.card, text: t.text, border: t.border, primary: t.text },
  };

  if (!hydrated) return null;

  return (
    <ThemeProvider value={theme}>
      <StatusBar style="auto" />
      <Stack screenOptions={{ headerBackTitle: 'Retour', contentStyle: { backgroundColor: t.bg } }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="onboarding" options={{ headerShown: false, gestureEnabled: false, animation: 'fade' }} />
        <Stack.Screen name="paywall" options={{ headerShown: false, presentation: 'modal' }} />
        <Stack.Screen name="set/[setNum]" options={{ title: '' }} />
        <Stack.Screen name="check/[setNum]" options={{ title: 'Vérification' }} />
      </Stack>
    </ThemeProvider>
  );
}
