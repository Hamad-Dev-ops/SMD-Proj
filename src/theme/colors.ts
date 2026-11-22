/**
 * "Midnight Felt & Gold" palette (docs/ARCHITECTURE.md §8).
 * Contrast notes (WCAG): ivory text on navy ≈ 16:1, gold on navy ≈ 8.6:1,
 * navy text on gold ≈ 8.6:1, muted text on navy ≈ 8:1.
 */
export const colors = {
  // Surfaces
  navy: '#0B1626',
  navyRaised: '#14243A',
  navyBorder: '#24395A',
  felt: '#0F3B2E',
  feltDark: '#0A2A21',
  feltEdge: '#1D5C47',

  // Accents
  gold: '#D4AF37',
  goldSoft: '#E8C76A',
  goldDeep: '#9C7C1E',

  // Text
  textPrimary: '#F5EFE0',
  textMuted: '#A9B4C2',
  textOnGold: '#0B1626',

  // Cards
  cardFace: '#FAF6EC',
  cardBorder: '#D9D2C0',
  suitRed: '#B3261E',
  suitBlack: '#1B1B1F',

  // Feedback
  danger: '#E5484D',
  success: '#3DD68C',

  overlay: 'rgba(5, 10, 18, 0.72)',
} as const;

export type ColorToken = keyof typeof colors;
