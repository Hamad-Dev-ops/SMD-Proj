import { handLayout, MIN_EXPOSED_CARD_WIDTH } from '@/components/game/Hand';

describe('handLayout (Phase 8 fix: touch targets on small screens)', () => {
  it('small hands sit side by side without overlap', () => {
    expect(handLayout(360, 5)).toEqual({ cardWidth: 58, overlap: -4 }); // 5 × 62 = 310 ≤ 328
    expect(handLayout(412, 5)).toEqual({ cardWidth: 66, overlap: -4 });
  });

  it.each([
    [360, 8],
    [360, 15],
    [360, 30],
    [412, 20],
    [320, 51],
  ])('width %i with %i cards keeps at least 36dp of every card visible', (w, n) => {
    const { cardWidth, overlap } = handLayout(w, n);
    expect(cardWidth - overlap).toBeGreaterThanOrEqual(MIN_EXPOSED_CARD_WIDTH);
  });

  it('overlaps only as much as needed when the hand can still fit', () => {
    const { cardWidth, overlap } = handLayout(360, 7 + 1); // 8 × 62 = 496 > 328
    expect(overlap).toBeGreaterThan(0);
    expect(cardWidth - overlap).toBeGreaterThanOrEqual(MIN_EXPOSED_CARD_WIDTH);
  });
});
