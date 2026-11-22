/**
 * App-level game state (pure, React-free, fully testable).
 *
 * The reducer never implements game rules: every transition calls the engine
 * (applyMatchAction / createMatch) or the bot layer (advanceSession,
 * beginWatch, skipToResult). UI state kept here is only what the engine
 * doesn't model: the active game's id/config, Watch mode, recent event
 * messages and the last error shown to the user.
 */
import {
  advanceSession,
  beginWatch,
  botSeedFor,
  createAutoSession,
  isHumanTurn,
  skipToResult,
  type AutoSession,
  type SessionStep,
} from '@/bots';
import {
  applyMatchAction,
  createMatch,
  type EngineError,
  type GameAction,
  type GameEvent,
  type MatchState,
  type PlayerSetup,
} from '@/engine';

export const MIN_TOTAL_PLAYERS = 2;
export const MAX_TOTAL_PLAYERS = 6;
export const MAX_NAME_LENGTH = 16;
export const HUMAN_ID = 'human';

export interface MatchConfig {
  readonly humanName: string;
  /** One name per opponent (1–5). */
  readonly opponentNames: readonly string[];
}

export interface FeedItem {
  readonly id: number;
  readonly roundNumber: number;
  readonly event: GameEvent;
}

export interface ActiveGame {
  readonly id: string;
  readonly seed: number;
  readonly startedAt: string;
  readonly config: MatchConfig;
  readonly session: AutoSession;
  /** Recent round events for the on-table feed (bounded). */
  readonly feed: readonly FeedItem[];
  readonly nextFeedId: number;
}

export interface GameStoreState {
  readonly game: ActiveGame | null;
  /** A user-facing problem from the last command (never thrown). */
  readonly error: string | null;
}

export const initialGameStoreState: GameStoreState = { game: null, error: null };

export type GameCommand =
  | {
      readonly type: 'START';
      readonly config: MatchConfig;
      readonly seed: number;
      readonly now: string;
    }
  | { readonly type: 'HUMAN_ACTION'; readonly action: GameAction }
  | { readonly type: 'BOT_STEP' }
  | { readonly type: 'NEXT_ROUND' }
  | { readonly type: 'WATCH' }
  | { readonly type: 'SKIP' }
  | { readonly type: 'RESTORE'; readonly game: ActiveGame }
  | { readonly type: 'CLEAR' }
  | { readonly type: 'DISMISS_ERROR' };

const FEED_LIMIT = 30;

// ---------------------------------------------------------------- config

export type ConfigProblem = 'PLAYER_COUNT' | 'EMPTY_NAME' | 'NAME_TOO_LONG' | 'DUPLICATE_NAME';

export function validateConfig(config: MatchConfig): ConfigProblem | null {
  const total = config.opponentNames.length + 1;
  if (total < MIN_TOTAL_PLAYERS || total > MAX_TOTAL_PLAYERS) return 'PLAYER_COUNT';
  const names = [config.humanName, ...config.opponentNames].map((n) => n.trim());
  if (names.some((n) => n.length === 0)) return 'EMPTY_NAME';
  if (names.some((n) => n.length > MAX_NAME_LENGTH)) return 'NAME_TOO_LONG';
  if (new Set(names.map((n) => n.toLowerCase())).size !== names.length) return 'DUPLICATE_NAME';
  return null;
}

export function defaultOpponentNames(count: number): string[] {
  const pool = ['Ava', 'Rafi', 'Noor', 'Theo', 'Mina'];
  return pool.slice(0, Math.max(0, Math.min(5, count)));
}

export function playerSetupFor(config: MatchConfig): PlayerSetup[] {
  return [
    { id: HUMAN_ID, name: config.humanName.trim(), isHuman: true },
    ...config.opponentNames.map((n, i) => ({ id: `bot${i + 1}`, name: n.trim(), isHuman: false })),
  ];
}

export const matchIdFor = (seed: number, startedAt: string) =>
  `m_${Date.parse(startedAt).toString(36)}_${(seed >>> 0).toString(36)}`;

// ---------------------------------------------------------------- helpers

function appendFeed(game: ActiveGame, before: MatchState, after: MatchState): ActiveGame {
  // New events = round-log growth; on a new round, the whole new log.
  const fresh =
    after.roundNumber !== before.roundNumber
      ? after.round.log
      : after.round.log.slice(before.round.log.length);
  if (fresh.length === 0) return game;
  let id = game.nextFeedId;
  const items = fresh.map((event) => ({ id: id++, roundNumber: after.roundNumber, event }));
  return { ...game, feed: [...game.feed, ...items].slice(-FEED_LIMIT), nextFeedId: id };
}

function withSession(game: ActiveGame, session: AutoSession): ActiveGame {
  return appendFeed({ ...game, session }, game.session.match, session.match);
}

function engineMessage(e: EngineError): string {
  switch (e.code) {
    case 'NOT_YOUR_TURN':
      return "It isn't your turn.";
    case 'ILLEGAL_CARD':
      return "That card can't be played now.";
    case 'SUIT_REQUIRED':
      return 'Choose a suit for your Jack.';
    case 'NO_CARDS_TO_DRAW':
      return 'There are no cards left to draw.';
    case 'DRAW_NOT_ALLOWED':
      return 'Answer the penalty first.';
    case 'PASS_NOT_ALLOWED':
      return 'You must play a card.';
    default:
      return "That move isn't allowed.";
  }
}

// ---------------------------------------------------------------- reducer

export function gameReducer(state: GameStoreState, cmd: GameCommand): GameStoreState {
  switch (cmd.type) {
    case 'START': {
      const problem = validateConfig(cmd.config);
      if (problem) return { ...state, error: `Invalid setup (${problem}).` };
      const created = createMatch(playerSetupFor(cmd.config), cmd.seed);
      if (!created.ok) return { ...state, error: 'Could not start the match.' };
      const game: ActiveGame = {
        id: matchIdFor(cmd.seed, cmd.now),
        seed: cmd.seed,
        startedAt: cmd.now,
        config: cmd.config,
        session: createAutoSession(created.value, botSeedFor(cmd.seed)),
        feed: created.value.round.log.map((event, i) => ({ id: i, roundNumber: 1, event })),
        nextFeedId: created.value.round.log.length,
      };
      return { game, error: null };
    }

    case 'HUMAN_ACTION': {
      const game = state.game;
      if (!game || !isHumanTurn(game.session.match))
        return { ...state, error: "It isn't your turn." };
      const r = applyMatchAction(game.session.match, cmd.action);
      if (!r.ok) {
        const msg =
          r.error.code === 'ENGINE_ERROR'
            ? engineMessage(r.error.error)
            : "That move isn't allowed.";
        return { ...state, error: msg };
      }
      return { game: withSession(game, { ...game.session, match: r.value }), error: null };
    }

    case 'BOT_STEP': {
      // One bot action only (never round starts or decisions: those are user-driven).
      const game = state.game;
      if (!game || game.session.match.status !== 'ROUND_IN_PROGRESS') return state;
      if (isHumanTurn(game.session.match)) return state;
      const r = advanceSession(game.session);
      if (!r.ok) return { ...state, error: 'A computer player could not move.' };
      return { game: withSession(game, r.value.session), error: null };
    }

    case 'NEXT_ROUND': {
      const game = state.game;
      if (!game || game.session.match.status !== 'ROUND_COMPLETE') return state;
      const r = advanceSession(game.session); // ROUND_COMPLETE → startNextRound (D-14)
      if (!r.ok) return { ...state, error: 'Could not start the next round.' };
      return { game: withSession(game, r.value.session), error: null };
    }

    case 'WATCH': {
      const game = state.game;
      if (!game) return state;
      const r = beginWatch(game.session);
      if (!r.ok) return { ...state, error: 'Nothing to watch.' };
      return { game: { ...game, session: r.value }, error: null };
    }

    case 'SKIP': {
      const game = state.game;
      if (!game) return state;
      const outcome = skipToResult(game.session, { seed: game.seed });
      if (outcome.kind !== 'COMPLETE') {
        return { ...state, error: 'The rest of the match could not be completed.' };
      }
      return { game: { ...game, session: outcome.session }, error: null };
    }

    case 'RESTORE':
      return { game: cmd.game, error: null };
    case 'CLEAR':
      return initialGameStoreState;
    case 'DISMISS_ERROR':
      return { ...state, error: null };
  }
}

// ---------------------------------------------------------------- selectors

export const selectMatch = (s: GameStoreState): MatchState | null => s.game?.session.match ?? null;

export function selectHuman(match: MatchState) {
  return match.players.find((p) => p.isHuman) ?? null;
}

/** True when a bot should act next (game screen drives this with a delay). */
export function botShouldAct(match: MatchState | null): boolean {
  return !!match && match.status === 'ROUND_IN_PROGRESS' && !isHumanTurn(match);
}

export type { SessionStep };
