import {
  applyRoundToStandings,
  ELIMINATION_THRESHOLD,
  type MatchPlayer,
  type RoundEndReason,
  type RoundScore,
  type StandingsUpdate,
} from '@/engine';

const mp = (seat: number, total: number, eliminatedInRound: number | null = null): MatchPlayer => ({
  id: `P${seat}`,
  name: `P${seat}`,
  isHuman: seat === 0,
  seat,
  cumulativeScore: total,
  eliminated: eliminatedInRound !== null,
  eliminatedInRound,
});

/** points[i] = round points for P{i}; undefined = not taking part (eliminated). */
function roundScore(
  points: (number | undefined)[],
  winnerSeat: number | null,
  roundNumber = 3,
  reason: RoundEndReason = winnerSeat === null ? 'BLOCKED' : 'EMPTIED_HAND',
): RoundScore {
  return {
    roundNumber,
    reason,
    winnerId: winnerSeat === null ? null : `P${winnerSeat}`,
    scores: points.flatMap((p, i) =>
      p === undefined ? [] : [{ playerId: `P${i}`, points: p, cardIds: [] }],
    ),
  };
}

function apply(players: MatchPlayer[], score: RoundScore): StandingsUpdate {
  const r = applyRoundToStandings(players, score);
  if (!r.ok) throw new Error(JSON.stringify(r.error));
  return r.value;
}
const totals = (u: StandingsUpdate) => u.players.map((p) => p.cumulativeScore);
const eliminated = (u: StandingsUpdate) => u.players.map((p) => p.eliminated);

describe('cumulative scoring (R-18)', () => {
  it('adds each round score to the previous total and never resets', () => {
    const u = apply([mp(0, 40), mp(1, 100), mp(2, 0)], roundScore([0, 35, 120], 0));
    expect(totals(u)).toEqual([40, 135, 120]);
    expect(u.outcome).toEqual({ kind: 'CONTINUE' });
  });

  it('eliminated players keep their final total and are not scored again', () => {
    const u = apply([mp(0, 40), mp(1, 530, 2), mp(2, 10)], roundScore([0, undefined, 30], 0));
    expect(totals(u)).toEqual([40, 530, 40]);
    expect(u.players[1]).toMatchObject({ eliminated: true, eliminatedInRound: 2 });
  });
});

describe('elimination at 502 (R-19) with round-winner protection (D-13)', () => {
  it('threshold constant is 502', () => {
    expect(ELIMINATION_THRESHOLD).toBe(502);
  });

  it('501 stays active; exactly 502 is eliminated; over 502 is eliminated', () => {
    const u = apply([mp(0, 0), mp(1, 496), mp(2, 497), mp(3, 400)], roundScore([0, 5, 5, 200], 0));
    expect(totals(u)).toEqual([0, 501, 502, 600]);
    expect(eliminated(u)).toEqual([false, false, true, true]);
    expect(u.eliminatedIds).toEqual(['P2', 'P3']);
    expect(u.players[2]!.eliminatedInRound).toBe(3);
    expect(u.outcome).toEqual({ kind: 'CONTINUE' }); // P0 and P1 remain
  });

  it.each([
    ['reaching exactly 502', 497, 5],
    ['exceeding 502', 480, 100],
  ])('a round winner %s is protected and stays active', (_l, before, pts) => {
    // 7♥ winner keeps cards, so a winner can score points.
    const u = apply(
      [mp(0, before), mp(1, 10), mp(2, 20)],
      roundScore([pts, 30, 40], 0, 3, 'SEVEN_OF_HEARTS'),
    );
    expect(u.players[0]).toMatchObject({ cumulativeScore: before + pts, eliminated: false });
    expect(u.protectedWinnerId).toBe('P0');
    expect(u.outcome).toEqual({ kind: 'CONTINUE' });
  });

  it('other players reaching 502 in the same round are eliminated; the protected winner is not', () => {
    const u = apply(
      [mp(0, 500), mp(1, 480), mp(2, 100)],
      roundScore([10, 30, 20], 0, 4, 'SEVEN_OF_HEARTS'),
    );
    expect(eliminated(u)).toEqual([false, true, false]);
    expect(u.eliminatedIds).toEqual(['P1']);
  });

  it('several players can be eliminated in one round', () => {
    const u = apply(
      [mp(0, 0), mp(1, 450), mp(2, 490), mp(3, 470), mp(4, 10)],
      roundScore([0, 60, 30, 40, 5], 0),
    );
    expect(u.eliminatedIds).toEqual(['P1', 'P2', 'P3']);
    expect(u.outcome).toEqual({ kind: 'CONTINUE' });
  });

  it('a protected winner who is not over 502 is not reported as protected', () => {
    const u = apply([mp(0, 10), mp(1, 10)], roundScore([0, 5], 0));
    expect(u.protectedWinnerId).toBeNull();
  });
});

describe('match end (R-21, D-13, R-20/D-12)', () => {
  it('ends when only one active player remains; that player wins', () => {
    const u = apply([mp(0, 100), mp(1, 490), mp(2, 480)], roundScore([0, 20, 30], 0, 5));
    expect(u.outcome).toEqual({
      kind: 'MATCH_OVER',
      winnerIds: ['P0'],
      resolution: 'LAST_PLAYER_STANDING',
    });
  });

  it('a protected winner over 502 who is the only one left wins the match (D-13)', () => {
    const u = apply(
      [mp(0, 495), mp(1, 490), mp(2, 480)],
      roundScore([20, 20, 30], 0, 5, 'SEVEN_OF_HEARTS'),
    );
    expect(u.players[0]).toMatchObject({ cumulativeScore: 515, eliminated: false });
    expect(u.outcome).toEqual({
      kind: 'MATCH_OVER',
      winnerIds: ['P0'],
      resolution: 'LAST_PLAYER_STANDING',
    });
  });

  it('protection does not carry over: a non-winner already over 502 is eliminated next round', () => {
    const u = apply([mp(0, 520), mp(1, 10), mp(2, 10)], roundScore([5, 0, 10], 1));
    expect(u.players[0]).toMatchObject({ eliminated: true, eliminatedInRound: 3 });
  });

  it('D-12 fallback: if everyone would be eliminated (no round winner), the lowest total wins', () => {
    const u = apply([mp(0, 490), mp(1, 480), mp(2, 470)], roundScore([20, 50, 100], null, 6));
    expect(totals(u)).toEqual([510, 530, 570]);
    expect(u.outcome).toEqual({
      kind: 'MATCH_OVER',
      winnerIds: ['P0'],
      resolution: 'LOWEST_TOTAL_FALLBACK',
    });
    expect(eliminated(u)).toEqual([false, true, true]);
    expect(u.players[1]!.eliminatedInRound).toBe(6);
  });

  it('D-12 fallback: players tied on the lowest total are joint winners (no seat tie-break)', () => {
    const u = apply([mp(0, 490), mp(1, 480), mp(2, 470)], roundScore([20, 30, 100], null, 6));
    expect(totals(u)).toEqual([510, 510, 570]);
    expect(u.outcome).toEqual({
      kind: 'MATCH_OVER',
      winnerIds: ['P0', 'P1'],
      resolution: 'LOWEST_TOTAL_FALLBACK',
    });
    expect(eliminated(u)).toEqual([false, false, true]);
  });

  it('a BLOCKED round that leaves survivors is handled normally (no protection, no fallback)', () => {
    const u = apply([mp(0, 490), mp(1, 10), mp(2, 10)], roundScore([20, 5, 5], null));
    expect(u.eliminatedIds).toEqual(['P0']);
    expect(u.protectedWinnerId).toBeNull();
    expect(u.outcome).toEqual({ kind: 'CONTINUE' });
  });
});

describe('input validation', () => {
  const players = [mp(0, 0), mp(1, 0), mp(2, 0, 1)];
  it.each<[string, RoundScore]>([
    ['missing active player', roundScore([5], 0)],
    ['includes eliminated player', roundScore([0, 5, 5], 0)],
    ['negative points', roundScore([0, -5], 0)],
    ['winner not active', roundScore([0, 5], 2)],
    ['BLOCKED with winner', { ...roundScore([0, 5], 0), reason: 'BLOCKED' }],
    ['non-BLOCKED without winner', { ...roundScore([0, 5], null), reason: 'EMPTIED_HAND' }],
  ])('rejects: %s', (_l, score) => {
    expect(applyRoundToStandings(players, score)).toMatchObject({
      ok: false,
      error: { code: 'ROUND_SCORE_MISMATCH' },
    });
  });

  it('does not mutate its inputs', () => {
    const p = [mp(0, 10), mp(1, 20)];
    const snapshot = JSON.stringify(p);
    apply(p, roundScore([0, 600], 0));
    expect(JSON.stringify(p)).toBe(snapshot);
  });
});
