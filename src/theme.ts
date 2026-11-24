import * as Haptics from 'expo-haptics';
import { Platform, useColorScheme } from 'react-native';

const light = {
  bg: '#F5F4F0',
  card: '#FFFFFF',
  text: '#16161A',
  sub: '#6B6B76',
  border: '#E6E3DC',
  muted: '#ECEAE4',
  accent: '#F5B700',
  accentInk: '#1E1700',
  danger: '#D93A2B',
  success: '#1F9D55',
  imageBg: '#FFFFFF',
};

const dark: typeof light = {
  bg: '#0E0E10',
  card: '#1A1A1E',
  text: '#F3F3F5',
  sub: '#9A9AA6',
  border: '#2A2A30',
  muted: '#232328',
  accent: '#FFC629',
  accentInk: '#1E1700',
  danger: '#FF5A4A',
  success: '#3DD07F',
  imageBg: '#F4F4F4',
};

export type Theme = typeof light;

export function useTheme(): Theme {
  return useColorScheme() === 'dark' ? dark : light;
}

const native = Platform.OS === 'ios' || Platform.OS === 'android';
export const haptic = {
  tap: () => native && Haptics.selectionAsync(),
  success: () => native && Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
  light: () => native && Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light),
};

export const fmt = (n: number) => n.toLocaleString('fr-FR');
