import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#1E293B',
    background: '#F3F5FA',
    backgroundElement: '#FFFFFF',
    backgroundSelected: '#EEF0FF',
    textSecondary: '#64748B',
  },
  dark: {
    text: '#1E293B',
    background: '#F3F5FA',
    backgroundElement: '#FFFFFF',
    backgroundSelected: '#EEF0FF',
    textSecondary: '#64748B',
  },
} as const;

export const UITheme = {
  bg: '#F3F5FA',
  card: '#FFFFFF',
  border: '#E4E8F2',
  text: '#1E293B',
  textMuted: '#64748B',
  textLight: '#94A3B8',

  primary: '#5347E8',
  primaryDark: '#3E32C8',
  primarySoft: '#EEF0FF',

  teal: '#129488',
  tealLight: '#5EEAD4',
  tealSoft: '#E6F8F6',
  tealBannerBg: '#A7F3D0',

  danger: '#E11D48',
  dangerSoft: '#FFE4E6',

  warning: '#D97706',
  warningSoft: '#FEF3C7',
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = 64;
export const MaxContentWidth = 1440;
