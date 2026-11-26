import { Ionicons } from '@expo/vector-icons';
import { Redirect, Tabs } from 'expo-router';
import { useStore } from '../../src/store';
import { useTheme } from '../../src/theme';

export default function TabsLayout() {
  const t = useTheme();
  const onboarded = useStore((s) => s.onboarded);
  if (!onboarded) return <Redirect href="/onboarding" />;
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: t.text,
        tabBarInactiveTintColor: t.sub,
        tabBarStyle: { backgroundColor: t.card, borderTopColor: t.border },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: 'Explorer', tabBarIcon: ({ color, size }) => <Ionicons name="search" color={color as string} size={size} /> }}
      />
      <Tabs.Screen
        name="collection"
        options={{ title: 'Collection', tabBarIcon: ({ color, size }) => <Ionicons name="cube" color={color as string} size={size} /> }}
      />
      <Tabs.Screen
        name="build"
        options={{ title: 'Construire', tabBarIcon: ({ color, size }) => <Ionicons name="construct" color={color as string} size={size} /> }}
      />
      <Tabs.Screen
        name="settings"
        options={{ title: 'Réglages', tabBarIcon: ({ color, size }) => <Ionicons name="settings-sharp" color={color as string} size={size} /> }}
      />
    </Tabs>
  );
}
