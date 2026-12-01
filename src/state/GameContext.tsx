/**
 * React binding for the pure game store. Owns side effects only:
 *  - restoring a saved in-progress match on launch (resume),
 *  - auto-saving the active match (debounced),
 *  - saving a finished match to history exactly once (idempotent by id),
 *  - pacing bot turns (useBotTurns) so the human can follow them.
 * No game rules live here.
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import { clearActiveGame, loadActiveGame, saveActiveGame } from '@/services/activeGameStore';
import { buildHistoryRecord, saveMatchRecord } from '@/services/historyStore';

import { BOT_DELAY_MS } from './config';

import {
  botShouldAct,
  gameReducer,
  initialGameStoreState,
  selectMatch,
  type GameCommand,
  type GameStoreState,
  type MatchConfig,
} from './gameStore';

interface GameContextValue {
  readonly state: GameStoreState;
  readonly dispatch: (cmd: GameCommand) => void;
  readonly startMatch: (config: MatchConfig) => void;
  /** True once any saved match has been looked for. */
  readonly hydrated: boolean;
  /** Set if saving the finished match to history failed (the result itself is unaffected). */
  readonly historyError: string | null;
  readonly botDelayMs: number;
}

const GameContext = createContext<GameContextValue | null>(null);

export interface GameProviderProps {
  readonly children: ReactNode;
  /** Pause between bot moves; tests pass 0. */
  readonly botDelayMs?: number;
  /** Disable persistence side effects (tests of pure UI). */
  readonly persist?: boolean;
  readonly initialState?: GameStoreState;
}

let seedCounter = 0;
const freshSeed = () => ((Date.now() & 0x7fffffff) ^ (++seedCounter * 0x9e3779b1)) >>> 0;

export function GameProvider({
  children,
  botDelayMs = BOT_DELAY_MS,
  persist = true,
  initialState = initialGameStoreState,
}: GameProviderProps) {
  const [state, dispatch] = useReducer(gameReducer, initialState);
  const [hydrated, setHydrated] = useState(!persist);
  // Keyed by match id, so a failed save of one match never shows on another match's results.
  const [historyFailure, setHistoryFailure] = useState<{ gameId: string; message: string } | null>(
    null,
  );
  const savedIds = useRef(new Set<string>());

  // ---- restore a saved in-progress match once
  useEffect(() => {
    if (!persist) return;
    let cancelled = false;
    loadActiveGame()
      .then((game) => {
        if (!cancelled && game) dispatch({ type: 'RESTORE', game });
      })
      .finally(() => {
        if (!cancelled) setHydrated(true);
      });
    return () => {
      cancelled = true;
    };
  }, [persist]);

  // ---- persist active match / save finished match to history
  const game = state.game;
  useEffect(() => {
    if (!persist || !hydrated) return;
    if (!game) {
      void clearActiveGame();
      return;
    }
    const match = game.session.match;
    if (match.status === 'MATCH_COMPLETE') {
      if (savedIds.current.has(game.id)) return;
      savedIds.current.add(game.id);
      const record = buildHistoryRecord(game, new Date().toISOString());
      if (!record) return;
      const gameId = game.id;
      void saveMatchRecord(record).then((r) => {
        setHistoryFailure(
          r.ok ? null : { gameId, message: 'This result could not be saved to history.' },
        );
        if (r.ok) void clearActiveGame();
      });
      return;
    }
    const t = setTimeout(() => void saveActiveGame(game), 400);
    return () => clearTimeout(t);
  }, [game, persist, hydrated]);

  const startMatch = useCallback((config: MatchConfig) => {
    dispatch({ type: 'START', config, seed: freshSeed(), now: new Date().toISOString() });
  }, []);

  const historyError =
    historyFailure && historyFailure.gameId === game?.id ? historyFailure.message : null;

  const value = useMemo(
    () => ({ state, dispatch, startMatch, hydrated, historyError, botDelayMs }),
    [state, startMatch, hydrated, historyError, botDelayMs],
  );
  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame(): GameContextValue {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame must be used inside <GameProvider>');
  return ctx;
}

/** Drive bot turns with a short pause while `enabled` (the table screen is visible). */
export function useBotTurns(enabled: boolean) {
  const { state, dispatch, botDelayMs } = useGame();
  const match = selectMatch(state);
  const shouldAct = enabled && botShouldAct(match);
  const stamp = match ? `${match.roundNumber}:${match.round.actionCount}` : '';
  useEffect(() => {
    if (!shouldAct) return;
    const t = setTimeout(() => dispatch({ type: 'BOT_STEP' }), botDelayMs);
    return () => clearTimeout(t);
  }, [shouldAct, stamp, botDelayMs, dispatch]);
}
