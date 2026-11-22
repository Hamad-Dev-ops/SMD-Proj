import { colors } from '@/theme';

/** WCAG relative luminance / contrast ratio for #RRGGBB colours. */
function luminance(hex: string): number {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}

describe('theme contrast (NFR-06, WCAG AA ≥ 4.5:1)', () => {
  it.each([
    ['textPrimary on navy', colors.textPrimary, colors.navy],
    ['textMuted on navy', colors.textMuted, colors.navy],
    ['gold on navy', colors.gold, colors.navy],
    ['textOnGold on gold', colors.textOnGold, colors.gold],
    ['textPrimary on felt', colors.textPrimary, colors.felt],
    ['textMuted on felt', colors.textMuted, colors.felt],
    ['textMuted on navyRaised', colors.textMuted, colors.navyRaised],
    ['suitRed on cardFace', colors.suitRed, colors.cardFace],
    ['suitBlack on cardFace', colors.suitBlack, colors.cardFace],
  ])('%s', (_label, fg, bg) => {
    expect(contrast(fg, bg)).toBeGreaterThanOrEqual(4.5);
  });
});
