import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  buildHistoryRecord,
  clearHistory,
  HISTORY_KEY,
  loadHistory,
  normalizeRecord,
  saveMatchRecord,
  type MatchHistoryRecord,
} from '@/services/historyStore';
import { gameReducer } from '@/state/gameStore';

import { gameFrom, storeWith } from '../state/gameHelpers';

const record = (id: string, completedAt: string, winner = 'Ava'): MatchHistoryRecord => ({
  version: 1,
  id,
  startedAt: completedAt,
  completedAt,
  playerCount: 2,
  players: [
    {
      id: 'bot1',
      name: winner,
      isHuman: false,
      finalScore: 120,
      placement: 1,
      eliminatedInRound: null,
    },
    {
      id: 'human',
      name: 'Sam',
      isHuman: true,
      finalScore: 530,
      placement: 2,
      eliminatedInRound: 4,
    },
  ],
  winnerNames: [winner],
  roundsPlayed: 4,
  humanPlacement: 2,
  rounds: [],
});

beforeEach(async () => {
  await AsyncStorage.clear();
});

describe('match history persistence', () => {
  it('empty storage → empty history, no warning', async () => {
    expect(await loadHistory()).toEqual({ records: [], warning: null });
  });

  it('saves and reloads completed matches, newest first', async () => {
    await saveMatchRecord(record('a', '2026-11-20T10:00:00.000Z'));
    await saveMatchRecord(record('b', '2026-11-22T10:00:00.000Z', 'Rafi'));
    const { records, warning } = await loadHistory();
    expect(warning).toBeNull();
    expect(records.map((r) => r.id)).toEqual(['b', 'a']);
    expect(records[0]!.winnerNames).toEqual(['Rafi']);
  });

  it('saving the same match id twice is a no-op (no duplicates)', async () => {
    expect(await saveMatchRecord(record('a', '2026-11-20T10:00:00.000Z'))).toEqual({
      ok: true,
      duplicate: false,
    });
    expect(await saveMatchRecord(record('a', '2026-11-20T10:00:00.000Z'))).toEqual({
      ok: true,
      duplicate: true,
    });
    expect((await loadHistory()).records).toHaveLength(1);
  });

  it('corrupted JSON: load warns instead of crashing; the next save backs it up and starts fresh', async () => {
    await AsyncStorage.setItem(HISTORY_KEY, '{not json');
    expect(await loadHistory()).toEqual({
      records: [],
      warning: 'Saved history was damaged and could not be read.',
    });
    expect(await saveMatchRecord(record('a', '2026-11-20T10:00:00.000Z'))).toEqual({
      ok: true,
      duplicate: false,
    });
    expect(await AsyncStorage.getItem(`${HISTORY_KEY}.corrupt-backup`)).toBe('{not json');
    expect((await loadHistory()).records).toHaveLength(1);
  });

  it('invalid entries are skipped with a warning; valid ones still load', async () => {
    await AsyncStorage.setItem(
      HISTORY_KEY,
      JSON.stringify([
        record('ok', '2026-11-20T10:00:00.000Z'),
        { id: 'bad' },
        42,
        { ...record('x', 'nope') },
      ]),
    );
    const { records, warning } = await loadHistory();
    expect(records.map((r) => r.id)).toEqual(['ok']);
    expect(warning).toBe('3 saved matches could not be read.');
  });

  it('older records missing optional fields are filled in', () => {
    const r = normalizeRecord({
      id: 'old',
      completedAt: '2026-11-01T10:00:00.000Z',
      players: [
        { name: 'Ava', finalScore: 100, placement: 1 },
        { name: 'Sam', finalScore: 520, placement: 2, isHuman: true },
      ],
    });
    expect(r).toMatchObject({
      id: 'old',
      startedAt: '2026-11-01T10:00:00.000Z',
      playerCount: 2,
      winnerNames: ['Ava'],
      roundsPlayed: 0,
      humanPlacement: 2,
      rounds: [],
    });
    expect(r!.players[0]).toMatchObject({ id: 'Ava', isHuman: false, eliminatedInRound: null });
  });

  it('storage read failure: load reports it; save refuses to overwrite', async () => {
    (AsyncStorage.getItem as jest.Mock).mockImplementationOnce(() =>
      Promise.reject(new Error('disk')),
    );
    (AsyncStorage.getItem as jest.Mock).mockImplementationOnce(() =>
      Promise.reject(new Error('disk')),
    );
    expect(await loadHistory()).toEqual({
      records: [],
      warning: 'History is unavailable right now.',
    });
    expect(await saveMatchRecord(record('a', '2026-11-20T10:00:00.000Z'))).toMatchObject({
      ok: false,
    });
  });

  it('storage write failure returns an error instead of throwing', async () => {
    (AsyncStorage.setItem as jest.Mock).mockImplementationOnce(() =>
      Promise.reject(new Error('full')),
    );
    expect(await saveMatchRecord(record('a', '2026-11-20T10:00:00.000Z'))).toMatchObject({
      ok: false,
    });
  });

  it('clearHistory empties the list', async () => {
    await saveMatchRecord(record('a', '2026-11-20T10:00:00.000Z'));
    await clearHistory();
    expect((await loadHistory()).records).toEqual([]);
  });
});

describe('buildHistoryRecord (from a real finished engine match)', () => {
  it('summarises players, placements, winner and rounds — no full game state', () => {
    let s = storeWith(
      gameFrom(
        { hands: [['KH', 'QH', 'JD'], ['5S'], ['3C', '4C']], discard: ['9S'], current: 1 },
        [495, 0, 50],
      ),
    );
    s = gameReducer(s, { type: 'BOT_STEP' }); // P1 goes out → human eliminated
    s = gameReducer(s, { type: 'SKIP' });
    const rec = buildHistoryRecord(s.game!, '2026-11-22T12:00:00.000Z')!;
    expect(rec.id).toBe(s.game!.id);
    expect(rec.playerCount).toBe(3);
    expect(rec.players.map((p) => p.placement)).toEqual(
      [...rec.players.map((p) => p.placement)].sort(),
    );
    expect(rec.players.find((p) => p.isHuman)).toMatchObject({ name: 'You', eliminatedInRound: 2 });
    expect(rec.winnerNames).toHaveLength(1);
    expect(rec.roundsPlayed).toBe(rec.rounds.length);
    expect(JSON.stringify(rec).length).toBeLessThan(4000); // small summary
    expect(normalizeRecord(JSON.parse(JSON.stringify(rec)))).toEqual(rec); // round-trips
  });

  it('returns null for an unfinished match', () => {
    expect(
      buildHistoryRecord(gameFrom({ hands: [['3D'], ['5H']], discard: ['9S'] }), 'x'),
    ).toBeNull();
  });
});
