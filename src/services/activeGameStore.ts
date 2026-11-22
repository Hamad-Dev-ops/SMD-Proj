/**
 * Saves the in-progress match so it survives the app being closed or killed
 * (resume from Home). Loaded data is fully validated by the engine before use.
 */
import { validateMatchState, type MatchState } from '@/engine';
import type { ActiveGame } from '@/state/gameStore';

import { readJson, removeKey, writeJson, type StorageResult } from './storage';

export const ACTIVE_GAME_KEY = '502cb.active.v1';

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;

export function parseActiveGame(raw: unknown): ActiveGame | null {
  if (!isObj(raw) || typeof raw.id !== 'string' || typeof raw.seed !== 'number') return null;
  if (typeof raw.startedAt !== 'string' || !isObj(raw.config) || !isObj(raw.session)) return null;
  const session = raw.session;
  if (typeof session.botRngState !== 'number' || !isObj(session.match)) return null;
  const config = raw.config;
  if (typeof config.humanName !== 'string' || !Array.isArray(config.opponentNames)) return null;
  const match = session.match as unknown as MatchState;
  try {
    if (!validateMatchState(match).ok) return null;
  } catch {
    return null; // structurally broken beyond what validation can describe
  }
  if (match.status === 'MATCH_COMPLETE') return null;
  return {
    id: raw.id,
    seed: raw.seed,
    startedAt: raw.startedAt,
    config: { humanName: config.humanName, opponentNames: config.opponentNames.map(String) },
    session: { match, botRngState: session.botRngState },
    feed: Array.isArray(raw.feed) ? (raw.feed as ActiveGame['feed']) : [],
    nextFeedId: typeof raw.nextFeedId === 'number' ? raw.nextFeedId : 0,
  };
}

export async function loadActiveGame(): Promise<ActiveGame | null> {
  const r = await readJson(ACTIVE_GAME_KEY);
  return r.ok ? parseActiveGame(r.value) : null;
}

export const saveActiveGame = (game: ActiveGame): Promise<StorageResult<void>> =>
  writeJson(ACTIVE_GAME_KEY, game);

export const clearActiveGame = (): Promise<StorageResult<void>> => removeKey(ACTIVE_GAME_KEY);
