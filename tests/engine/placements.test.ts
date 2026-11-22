import { computePlacements, type MatchPlayer, type Placement } from '@/engine';

const mp = (seat: number, total: number, eliminatedInRound: number | null): MatchPlayer => ({
  id: `P${seat}`,
  name: `P${seat}`,
  isHuman: seat === 0,
  seat,
  cumulativeScore: total,
  eliminated: eliminatedInRound !== null,
  eliminatedInRound,
});

function place(players: MatchPlayer[], winners: string[]): Placement[] {
  const r = computePlacements(players, winners);
  if (!r.ok) throw new Error(JSON.stringify(r.error));
  return r.value;
}
const asMap = (ps: Placement[]) => Object.fromEntries(ps.map((p) => [p.playerId, p.placement]));

describe('final placements (D-25)', () => {
  it('the overall winner is 1st; later elimination ranks higher', () => {
    const ps = place([mp(0, 560, 3), mp(1, 530, 1), mp(2, 300, null), mp(3, 600, 2)], ['P2']);
    expect(ps).toEqual([
      { playerId: 'P2', placement: 1 },
      { playerId: 'P0', placement: 2 },
      { playerId: 'P3', placement: 3 },
      { playerId: 'P1', placement: 4 },
    ]);
  });

  it('same elimination round: the lower cumulative score ranks higher', () => {
    const ps = place([mp(0, 100, null), mp(1, 540, 4), mp(2, 510, 4)], ['P0']);
    expect(asMap(ps)).toEqual({ P0: 1, P2: 2, P1: 3 });
  });

  it('exact ties share a placement with competition ranking (1, 2, 2, 4)', () => {
    const ps = place([mp(0, 100, null), mp(1, 520, 4), mp(2, 520, 4), mp(3, 505, 2)], ['P0']);
    expect(asMap(ps)).toEqual({ P0: 1, P1: 2, P2: 2, P3: 4 });
  });

  it('joint winners share 1st (1, 1, 3)', () => {
    const ps = place([mp(0, 510, null), mp(1, 510, null), mp(2, 570, 6)], ['P0', 'P1']);
    expect(asMap(ps)).toEqual({ P0: 1, P1: 1, P2: 3 });
  });

  it('seat order is never used to break an exact tie (only to order the output)', () => {
    const a = asMap(place([mp(0, 100, null), mp(1, 520, 2), mp(2, 520, 2)], ['P0']));
    expect(a.P1).toBe(a.P2);
  });

  it('a later elimination beats a lower total from an earlier round', () => {
    const ps = place([mp(0, 50, null), mp(1, 900, 5), mp(2, 502, 1)], ['P0']);
    expect(asMap(ps)).toEqual({ P0: 1, P1: 2, P2: 3 });
  });

  it('refuses to rank an unfinished match or an invalid winner', () => {
    expect(computePlacements([mp(0, 0, null), mp(1, 0, null)], ['P0'])).toMatchObject({
      ok: false,
      error: { code: 'PLACEMENTS_UNAVAILABLE' },
    });
    expect(computePlacements([mp(0, 0, 1), mp(1, 0, null)], ['P0']).ok).toBe(false);
    expect(computePlacements([mp(0, 0, null), mp(1, 0, 1)], []).ok).toBe(false);
    expect(computePlacements([mp(0, 0, null), mp(1, 0, 1)], ['ghost']).ok).toBe(false);
  });
});
