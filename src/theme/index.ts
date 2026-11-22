import { Platform } from 'react-native';

export { colors } from './colors';
export type { ColorToken } from './colors';

/** 4-pt spacing scale. */
export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export const radius = {
  sm: 6,
  md: 10,
  lg: 16,
  pill: 999,
} as const;

/** Minimum touch target (dp) — NFR-06. */
export const MIN_TOUCH = 48;

/** Max content width so layouts stay readable on large phones/tablets. */
export const MAX_CONTENT_WIDTH = 520;

const displayFamily = Platform.select({ android: 'serif', ios: 'Georgia', default: 'serif' });

export const typography = {
  display: { fontFamily: displayFamily, fontSize: 44, fontWeight: '700', letterSpacing: 1 },
  title: { fontFamily: displayFamily, fontSize: 28, fontWeight: '700' },
  heading: { fontSize: 20, fontWeight: '700' },
  body: { fontSize: 16, fontWeight: '400', lineHeight: 22 },
  label: { fontSize: 14, fontWeight: '600', letterSpacing: 0.4 },
  caption: { fontSize: 12, fontWeight: '400' },
} as const;

export type TypographyVariant = keyof typeof typography;

export const shadow = {
  card: {
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 5,
  },
} as const;
