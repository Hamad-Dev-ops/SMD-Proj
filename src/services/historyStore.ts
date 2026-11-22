/**
 * Local match history (FR-17). Records are small summaries — never full game
 * states. Saving is idempotent by match id, loading tolerates old or damaged
 * entries, and no function ever throws.
 */
import type { MatchState, RoundEndReason } from '@/engine';
import type { ActiveGame } from '@/state/gameStore';

import { backupRaw, readJson, writeJson } from './storage';

export const HISTORY_KEY = '502cb.history.v1';
export const HISTORY_LIMIT = 200;

export interface HistoryPlayer {
  readonly id: string;
  readonly name: string;
  readonly isHuman: boolean;
  readonly finalScore: number;
  readonly placement: number;
  readonly eliminatedInRound: number | null;
}

export interface HistoryRound {
  readonly roundNumber: number;
  readonly winnerName: string | null;
  readonly reason: RoundEndReason;
  readonly eliminatedNames: readonly string[];
}

export interface MatchHistoryRecord {
  readonly version: 1;
  readonly id: string;
  readonly startedAt: string;
  readonly completedAt: string;
  readonly playerCount: number;
  /** Sorted by placement. */
  readonly players: readonly HistoryPlayer[];
  readonly winnerNames: readonly string[];
  readonly roundsPlayed: number;
  readonly humanPlacement: number | null;
  readonly rounds: readonly HistoryRound[];
}

export interface LoadResult {
  readonly records: readonly MatchHistoryRecord[];
  /** Set when some or all saved data could not be used. */
  readonly warning: string | null;
}

export type SaveResult =
  | { readonly ok: true; readonly duplicate: boolean }
  | { readonly ok: false; readonly error: string };

// ---------------------------------------------------------------- build

export function buildHistoryRecord(
  game: ActiveGame,
  completedAt: string,
): MatchHistoryRecord | null {
  const match: MatchState = game.session.match;
  if (match.status !== 'MATCH_COMPLETE') return null;
  const byId = new Map(match.players.map((p) => [p.id, p]));
  const nameOf = (id: string | null) => (id ? (byId.get(id)?.name ?? id) : null);
  const players = match.result.placements.map((pl) => {
    const p = byId.get(pl.playerId)!;
    return {
      id: p.id,
      name: p.name,
      isHuman: p.isHuman,
      finalScore: p.cumulativeScore,
      placement: pl.placement,
      eliminatedInRound: p.eliminatedInRound,
    };
  });
  return {
    version: 1,
    id: game.id,
    startedAt: game.startedAt,
    completedAt,
    playerCount: players.length,
    players,
    winnerNames: match.result.winnerIds.map((id) => nameOf(id) as string),
    roundsPlayed: match.result.roundsPlayed,
    humanPlacement: players.find((p) => p.isHuman)?.placement ?? null,
    rounds: match.rounds.map((r) => ({
      roundNumber: r.roundNumber,
      winnerName: nameOf(r.winnerId),
      reason: r.reason,
      eliminatedNames: r.eliminatedIds.map((id) => nameOf(id) as string),
    })),
  };
}

// ---------------------------------------------------------------- validate

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;
const str = (v: unknown): string | null => (typeof v === 'string' && v.length > 0 ? v : null);
const int = (v: unknown): number | null =>
  typeof v === 'number' && Number.isInteger(v) && v >= 0 ? v : null;
const REASONS: readonly RoundEndReason[] = ['EMPTIED_HAND', 'SEVEN_OF_HEARTS', 'BLOCKED'];

/** Accept a stored record, filling fields that older versions lacked; null if unusable. */
export function normalizeRecord(raw: unknown): MatchHistoryRecord | null {
  if (!isObj(raw)) return null;
  const id = str(raw.id);
  const completedAt = str(raw.completedAt);
  if (!id || !completedAt || Number.isNaN(Date.parse(completedAt))) return null;
  if (!Array.isArray(raw.players) || raw.players.length === 0) return null;

  const players: HistoryPlayer[] = [];
  for (const p of raw.players) {
    if (!isObj(p)) return null;
    const name = str(p.name);
    const finalScore = int(p.finalScore);
    const placement = int(p.placement);
    if (!name || finalScore === null || placement === null || placement < 1) return null;
    players.push({
      id: str(p.id) ?? name,
      name,
      isHuman: p.isHuman === true,
      finalScore,
      placement,
      eliminatedInRound: int(p.eliminatedInRound),
    });
  }
  players.sort((a, b) => a.placement - b.placement);

  const rounds: HistoryRound[] = Array.isArray(raw.rounds)
    ? raw.rounds.flatMap((r): HistoryRound[] => {
        if (!isObj(r) || int(r.roundNumber) === null) return [];
        const reason = REASONS.includes(r.reason as RoundEndReason)
          ? (r.reason as RoundEndReason)
          : 'EMPTIED_HAND';
        return [
          {
            roundNumber: r.roundNumber as number,
            winnerName: str(r.winnerName),
            reason,
            eliminatedNames: Array.isArray(r.eliminatedNames)
              ? r.eliminatedNames.filter((n): n is string => typeof n === 'string')
              : [],
          },
        ];
      })
    : [];

  const winnerNames = Array.isArray(raw.winnerNames)
    ? raw.winnerNames.filter((n): n is string => typeof n === 'string')
    : players.filter((p) => p.placement === 1).map((p) => p.name);

  return {
    version: 1,
    id,
    startedAt: str(raw.startedAt) ?? completedAt,
    completedAt,
    playerCount: int(raw.playerCount) ?? players.length,
    players,
    winnerNames,
    roundsPlayed: int(raw.roundsPlayed) ?? rounds.length,
    humanPlacement: players.find((p) => p.isHuman)?.placement ?? null,
    rounds,
  };
}

// ---------------------------------------------------------------- load/save

export async function loadHistory(): Promise<LoadResult> {
  const r = await readJson(HISTORY_KEY);
  if (!r.ok) {
    return {
      records: [],
      warning:
        r.error === 'corrupt data'
          ? 'Saved history was damaged and could not be read.'
          : 'History is unavailable right now.',
    };
  }
  if (r.value === null) return { records: [], warning: null };
  if (!Array.isArray(r.value))
    return { records: [], warning: 'Saved history was damaged and could not be read.' };
  const records = r.value.map(normalizeRecord).filter((x): x is MatchHistoryRecord => x !== null);
  const dropped = r.value.length - records.length;
  records.sort((a, b) => Date.parse(b.completedAt) - Date.parse(a.completedAt));
  return {
    records,
    warning:
      dropped > 0 ? `${dropped} saved match${dropped === 1 ? '' : 'es'} could not be read.` : null,
  };
}

/** Save a finished match once. Saving the same id again is a no-op. */
export async function saveMatchRecord(record: MatchHistoryRecord): Promise<SaveResult> {
  const r = await readJson(HISTORY_KEY);
  let existing: unknown[];
  if (r.ok && r.value === null) {
    existing = [];
  } else if (r.ok && Array.isArray(r.value)) {
    existing = r.value;
  } else if (r.ok || r.error === 'corrupt data') {
    // Unusable stored value: keep a copy aside, then start a fresh list.
    await backupRaw(HISTORY_KEY);
    existing = [];
  } else {
    return { ok: false, error: r.error }; // storage itself failed: don't overwrite anything
  }

  if (existing.some((e) => isObj(e) && e.id === record.id)) return { ok: true, duplicate: true };
  const next = [record, ...existing].slice(0, HISTORY_LIMIT);
  const w = await writeJson(HISTORY_KEY, next);
  return w.ok ? { ok: true, duplicate: false } : { ok: false, error: w.error };
}

export async function clearHistory(): Promise<SaveResult> {
  const w = await writeJson(HISTORY_KEY, []);
  return w.ok ? { ok: true, duplicate: false } : { ok: false, error: w.error };
}
