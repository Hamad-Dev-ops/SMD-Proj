# 502 Card Battle — Proposed Architecture

> Phase 0 proposal, **updated in Phase 1** with the actual SDK and structure. §1.1 and §2 reflect what is now installed.

## 1.1 Installed foundation (Phase 1, Expo SDK 58)

| Package | Version | Role |
|---|---|---|
| expo | ~58.0.26 | SDK |
| react / react-dom / react-native | 19.3.0 / 19.3.0 / 0.88.1 | Runtime (`react-dom` is required by expo-router's peer dependencies) |
| expo-router | ~58.0.32 | Navigation (typed routes enabled) |
| expo-constants, expo-linking | ~58.0.16 / ~58.0.17 | Required by expo-router |
| expo-splash-screen, expo-status-bar, expo-system-ui | ~58.0.x | Splash, status bar, root background |
| react-native-screens, react-native-safe-area-context | ~4.30.1 / ~5.11.1 | Native stack, safe areas |
| ~~react-native-reanimated + react-native-worklets~~ | — | **Removed** in the final audit (never used; animations not implemented) |
| **dev:** typescript, @types/react | ~6.0.3 / ~19.3.0 | |
| **dev:** jest, jest-expo, @types/jest | ~30.5.2 / ~58.0.15 / 30.0.0 | Tests |
| **dev:** @testing-library/react-native | ^14.1.0 | Component and navigation tests (async API) |
| **dev:** eslint, eslint-config-expo, prettier, eslint-config-prettier, eslint-plugin-prettier | ^9.39 / ~58.0.4 / ^3.10 / … | Lint and format |

**Removed from the default template:** `@expo/ui`, `expo-device`, `expo-font`, `expo-glass-effect`, `expo-image`, `expo-symbols`, `expo-web-browser`, `react-native-web`, `react-native-gesture-handler`, and the tabs demo. None are needed yet. Gesture Handler stays deferred (§1), and `expo-font` can return if a custom font is approved.

## 1. Technology choices

| Dependency | What it does | Why we need it | Expo support | Extra native config? | Status |
|---|---|---|---|---|---|
| **expo** (latest stable SDK) | Managed React Native toolchain | Required by the brief | — | No | **Necessary** |
| **typescript** | Static typing | Required by the brief. Catches rule and engine bugs | Built into Expo templates | No | **Necessary** |
| **expo-router** | File-based navigation on top of React Navigation | 8–9 screens. Typed routes. It's the Expo default | First-party | No (template sets it up) | **Necessary** (alternative: plain React Navigation) |
| **react-native-safe-area-context**, **react-native-screens** | Safe areas and native screen containers | Required by expo-router | Included in Expo Go | No | **Necessary** (transitive) |
| **react-native-reanimated** | UI-thread animations | Smooth deal/play/draw animations (FR, NFR-05) | Included in Expo Go. Recent major versions require the New Architecture and `react-native-worklets`. The template handles this | Babel/worklets plugin, configured by the template | **Necessary for polish**, though core gameplay doesn't need it  *(Removed in the final audit: animations were not implemented.)* |
| **react-native-gesture-handler** | Native gestures | Only for drag-to-play. Tap-to-play doesn't need it | Included in Expo Go | Root `GestureHandlerRootView` | **Optional / deferred** |
| **@react-native-async-storage/async-storage** | Key-value persistence | Settings and local game history (FR-17, FR-19). Also Firebase Auth persistence | Included in Expo Go | No | **Necessary** |
| **expo-haptics** | Vibration feedback | Nicer feel for play and errors | First-party | No | Optional |
| **expo-font** / one Google font | Custom typography | Premium look (title font) | First-party | No | Optional |
| **firebase** (JS SDK, modular v10+/v11+) | Firestore and Auth | Bonus cloud history (FR-22) | Works in Expo Go. Pure JS | No native config (unlike `@react-native-firebase`) | **Bonus only** |
| **jest-expo** + **jest** | Test runner with an Expo preset | Engine, bot and component tests | Official Expo testing preset | No | **Necessary** (dev) |
| **@testing-library/react-native** | Component tests | UI interaction tests (TESTING.md §6) | Compatible | No | **Necessary** (dev) |
| **@types/jest** | Typings | TS tests | — | No | Necessary (dev) |

**Deliberately not used**
- **Redux/Zustand**: game state is one reducer over a pure engine. `useReducer` + Context is enough.
- **Lodash**: there's no real need.
- **UUID libraries**: ids come from the seeded RNG or `Date.now()` + counter, or from `expo-crypto` if needed.
- **`@react-native-firebase`**: requires a dev build or native config. The JS SDK is enough for Firestore and anonymous auth.
- **UI kits** (Paper, NativeBase): we build custom themed components, which gives a distinctive look with fewer dependencies.

**State management justification.** All game transitions go through `engine.applyAction(state, action) → Result`, which is pure and deterministic. A React `GameContext` holds the state via `useReducer` and exposes `dispatch`. Bot turns run in an effect that schedules `dispatch(botChooseAction(state))` after a delay. Settings live in a separate small `SettingsContext`. This gives a single source of truth, trivial testing (no React needed for the engine), and no extra library.

## 2. Directory structure

```
502-card-battle/
├── app/                        # expo-router routes (screens only — thin)
│   ├── _layout.tsx             # Root native stack + theme header options
│   ├── index.tsx               # Home
│   ├── setup.tsx               # Game setup
│   ├── game.tsx                # Main table
│   ├── suit-select.tsx         # Suit picker (transparent modal route)  ← Phase 1 change
│   ├── round-results.tsx       # Round results
│   ├── final-results.tsx       # Final results
│   ├── history/
│   │   ├── index.tsx           # History list
│   │   └── [id].tsx            # Game detail (added with history, Phase 6)
│   ├── rules.tsx
│   └── settings.tsx
├── src/
│   ├── engine/                 # PURE TypeScript — no React imports
│   │   ├── types.ts            # Card, Suit, Rank, Player, GameState, Action…
│   │   ├── cards.ts            # deck creation, card ids, point values, labels
│   │   ├── random.ts           # seeded PRNG + Fisher–Yates shuffle
│   │   ├── deck.ts             # deal, starting card, draw w/ reshuffle
│   │   ├── rules.ts            # getLegalActions / isLegal (single source of truth)
│   │   ├── turns.ts            # nextActiveSeat, skip resolution
│   │   ├── scoring.ts          # hand value, round result, elimination, winner
│   │   ├── engine.ts           # createGame, startRound, applyAction (reducer)
│   │   ├── invariants.ts       # 52-card conservation, no duplicates
│   │   └── index.ts            # public API
│   ├── bots/
│   │   └── bot.ts              # chooseAction(state, playerId, difficulty)
│   ├── state/
│   │   ├── GameContext.tsx     # useReducer over engine + bot scheduler
│   │   └── SettingsContext.tsx
│   ├── services/
│   │   ├── storage.ts          # AsyncStorage: settings + local history
│   │   └── firebase/           # (bonus) config.ts, auth.ts, historyRepo.ts
│   ├── components/
│   │   ├── cards/              # CardBack, CardSlot (Phase 1); PlayingCard, Hand, piles later
│   │   ├── table/              # PlayerSeat, PendingEffectBanner, ActiveSuitBadge, TurnIndicator
│   │   └── ui/                 # AppText, Button, Panel, Screen (Phase 1); ConfirmDialog, Toast later
│   ├── theme/                  # colors.ts + index.ts (spacing, radius, typography, shadow)
│   └── content/rulesText.ts    # original-wording rules for the Rules screen
├── tests/                      # all Jest tests, mirroring src/ (← Phase 1: was __tests__/)
│   ├── navigation.test.tsx  theme.test.ts  components/  screens/  (engine/ bots/ services/ later)
├── assets/                     # icon, splash, fonts, (optional) sounds
├── docs/                       # planning & academic documentation
├── CLAUDE.md
├── app.json / tsconfig.json / package.json / jest config
```

**Phase 1 structural decisions**
- **Root `app/`, not the SDK 58 template's `src/app/`.** This matches this document and the course brief, and Expo Router still supports root `app/`. Routes stay visibly separate from `src/` domain code.
- **The suit picker is its own route** (`suit-select`, a transparent modal) rather than a component inside `game.tsx`. The Phase 1 brief lists it as a navigable screen. In Phase 4 it can return the chosen suit through the game context.
- **Tests live in a root `tests/` folder.** The brief asked for this, and Expo's docs forbid tests inside `app/`.
- **No `src/types/`, `src/utils/` or `src/context/` folders.** Domain types live with the engine (`src/engine/types.ts`), state goes in `src/state/` as documented, and nothing generic needs `utils/` yet. Folders are created when their first real file arrives, because git doesn't track empty folders.

**Responsibilities**
- `app/`: routing and screen composition only. Screens read context and render components. They contain no game logic.
- `src/engine/`: the entire rule set. It's deterministic given a seed, and can be tested and run on its own (e.g. bot-vs-bot simulations in Jest).
- `src/bots/`: decision policy only. It calls `rules.getLegalActions` and never builds state.
- `src/state/`: the bridge between the engine and React. It also schedules bot turns and saves finished games.
- `src/services/`: I/O (AsyncStorage, Firebase). Every call is wrapped in try/catch and returns a typed result.
- `src/components/`: presentational, themed and accessible pieces.

## 3. Engine data model (conceptual)

```ts
type Suit = 'hearts' | 'diamonds' | 'clubs' | 'spades';
type Rank = 'A' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K';

interface Card { id: string; suit: Suit; rank: Rank }   // id e.g. "7H", "10S", "AS" — unique per deck

interface Player {
  id: string; name: string; isHuman: boolean; seat: number;
  hand: Card[];
  totalScore: number;
  eliminated: boolean; eliminatedInRound?: number;
  botDifficulty?: 'easy' | 'normal';
}

type PendingEffect =
  | { kind: 'draw2'; amount: number; targetId: string }       // amount 2,4,6,8
  | { kind: 'aceOfSpades'; amount: 5; targetId: string }
  | { kind: 'skip'; targetId: string };

type GameStatus = 'roundInProgress' | 'roundOver' | 'gameOver';

type Action =
  | { type: 'PLAY_CARD'; playerId: string; cardId: string; chosenSuit?: Suit }  // chosenSuit required for a non-final Jack
  | { type: 'DRAW_CARD'; playerId: string }          // only when no pendingEffect
  | { type: 'ACCEPT_PENALTY'; playerId: string }     // draw N / lose turn
  | { type: 'START_NEXT_ROUND' };

interface GameState {
  id: string; seed: number; rngState: number;
  status: GameStatus;
  roundNumber: number;
  players: Player[];               // fixed seat order
  currentPlayerId: string;
  drawPile: Card[];                // top = last element
  discardPile: Card[];
  activeSuit: Suit | null;         // set by a Jack (D-03)
  pendingEffect: PendingEffect | null;
  roundStarterId: string;
  consecutiveNoProgressCount: number; // D-16c/D-16d: +1 PASS or zero-card accept; 0 on play/draw
  rounds: RoundResult[];
  log: GameEvent[];                // for UI messages/animations (bounded)
}

interface RoundResult {
  roundNumber: number;
  winnerId: string | null;          // null only when endReason === 'BLOCKED' (D-16d Option A)
  endReason: 'EMPTIED_HAND' | 'SEVEN_OF_HEARTS' | 'BLOCKED';
  scores: { playerId: string; cards: Card[]; points: number; totalAfter: number }[];
  eliminatedIds: string[];
}

interface GameHistory {           // persisted record
  id: string; startedAt: string; finishedAt: string;
  playerCount: number;
  players: { name: string; isHuman: boolean; finalScore: number; placement: number }[];
  winnerNames: string[];          // array → supports joint winners (D-12)
  humanWon: boolean;
  roundsPlayed: number;
  rounds: { roundNumber: number; winnerName: string; endReason: string; points: Record<string, number> }[];
  appVersion: string;
}

type ActionResult = { ok: true; state: GameState } | { ok: false; error: RuleViolation };
```

### 3.1 Implemented in Phase 2 (card domain)

| File | Contents |
|---|---|
| `src/engine/types.ts` | `SUITS`/`RANKS` constant tuples, with `Suit`/`Rank` **derived** from them so there's a single source of truth. `CardId` template-literal type (`"10H"`, `"AS"`). Readonly `Card`. Generic `Result<T,E>` with `ok`/`err` |
| `src/engine/cards.ts` | `STANDARD_DECK` (frozen, canonical order), `createDeck()` (fresh array), `getCardById`, `cardIdOf`, guards (`isSuit`, `isRank`, `isValidCard`), classification (`isJack`, `isTwo`, `isEight`, `isAce`, `isAceOfSpades`, `isSevenOfHearts`, `isCounterAce`, `isWildCard`, `specialKindOf`, `isSpecialCard`, `isNeutralStartingCard`), labels (`describeCard`, `shortLabel`, `SUIT_NAME`, `SUIT_SYMBOL`) |
| `src/engine/random.ts` | `Rng = () => number`, `createSeededRng(seed)` (mulberry32), `randomInt`, non-mutating Fisher–Yates `shuffle` |
| `src/engine/invariants.ts` | `validateCardIntegrity(locations)` returns `{ok, issues}`, with issue kinds `INVALID_CARD` / `DUPLICATE_CARD` / `MISSING_CARD` / `WRONG_TOTAL`. Also `validateDeck`, `describeIssue`, `assertCardIntegrity` (tests/dev only) |
| `src/engine/deck.ts` | `MIN_PLAYERS`/`MAX_PLAYERS`/`HAND_SIZE`, `dealFromDeck(deck, n)` (deterministic), `dealNewRound(n, rng)`, `dealLocations`, `validateDeal`. Errors: `INVALID_PLAYER_COUNT`, `INVALID_DECK`, `NO_NEUTRAL_STARTING_CARD` (D-23) |
| `src/engine/index.ts` | The public barrel. App code imports from `@/engine` |

**Pile convention:** the top of a pile is the **last** array element and the bottom is index 0. Dealing is round-robin from the top, seat 0 first.

**Purity enforcement:** an ESLint override for `src/engine/**` bans imports of React, React Native and Expo, imports from `@/components`, `@/state`, `@/services` and `@/theme`, any use of `Math.random`, and `new Date()`. Engine files import only each other, using relative paths.

**Scoring values (R-17) are deliberately not in `cards.ts` yet.** They belong with scoring (`scoring.ts`), which is out of scope for Phase 2.

### 3.2 Implemented in Phase 3 (core round engine)

> **The Phase 3 code replaces the conceptual model in §3** where they differ: `state.ts` is authoritative. Main differences: `pending` (not `pendingEffect`), `outcome` (not a separate `RoundResult`), one `GameState` union per round, and scoring fields deferred.

| File | Responsibility |
|---|---|
| `state.ts` | Types only. `Player`, `PendingTwoStack` / `PendingAceOfSpades` / `PendingSkip` (union `PendingEffect`), `RoundOutcome` (`EMPTIED_HAND` / `SEVEN_OF_HEARTS` with `winnerId`, or `BLOCKED` with `winnerId: null`), `GameState = RoundInProgressState \| RoundOverState`, `GameAction` (5 types), `EngineError` (typed codes), `GameEvent` (18 structured event types) and `PlayerSetup` |
| `turns.ts` | `activePlayers`, `findPlayer`, `nextActivePlayerId` (clockwise, skips eliminated players: D-18) |
| `piles.ts` | `drawableCount`, and `drawCards` with lazy recycling (R-24, D-17) and shortfall (D-16b) |
| `rules.ts` | **The only validator.** `checkCardRule`, `checkAction` (documented precedence), `getLegalActions`, `getPlayableCards`, `isLegalAction`, `topCard`, `drawableCountOf` |
| `stateValidation.ts` | `validateGameState`: card integrity, players and seats, piles, counter range and threshold, active suit, pending effect against the top card and target, and round-over consistency |
| `engine.ts` | `createInitialRound(setup, seed)` (D-15, D-23 via `dealWithRedeal`), `applyAction(state, action)`, and internal transitions `playCard`, `drawCard`, `acceptTwoStack`, `acceptAceOfSpades`, `acceptSkip`, `pass` |
| `random.ts` (modified) | Adds `mulberry32Step`, `seedToRngState` and `createStatefulRng`, so the RNG state is a plain number stored in `GameState.rngState`. `createSeededRng` output is unchanged (tested) |

**Transition pipeline (`applyAction`).**
1. `validateGameState(input)`. If invalid, return `INVALID_STATE`.
2. `checkAction`. If illegal, return a typed error; the input is untouched.
3. Run the pure transition, which builds new objects and never mutates.
4. `validateGameState(output)`. A broken state is never returned.
5. Return `ok(newState)`.

**State invariants that the types enforce:**
- At most one pending effect.
- A finished round has `currentPlayerId: null` and `pending: null`.
- A `BLOCKED` outcome has `winnerId: null`.

**Invariants checked at runtime:**
- A pending effect targets the current player and matches the top card (a 2 for a 2-stack, an Ace for the A♠ penalty, an 8 for a skip).
- A 2-stack amount is even, between 2 and 8. The A♠ penalty is exactly 5.
- `activeSuit` is set only while a Jack is on top.
- `0 ≤ consecutiveNoProgressCount < activePlayers` while the round is in progress.
- No active player has an empty hand mid-round.
- An `EMPTIED_HAND` winner holds no cards.

**Events** carry counts but never drawn card ids, so the log can't leak hidden hands to bots or UI.

### 3.3 Implemented in Phase 4 (scoring, elimination, match progression)

| File | Responsibility |
|---|---|
| `scoring.ts` | `cardPoints` (R-17: the single source of card values), `handPoints`, and `scoreRound(roundOver)` → `RoundScore` (each participant's own remaining hand: the winner scores 0 on `EMPTIED_HAND`, keeps their hand on `SEVEN_OF_HEARTS`, and every hand counts on `BLOCKED`) |
| `standings.ts` | `MatchPlayer` (cumulative score, `eliminated`, `eliminatedInRound`), `ELIMINATION_THRESHOLD = 502`, and `applyRoundToStandings` (R-18 totals, R-19 elimination with D-13 protection first, R-21 last player standing, R-20/D-12 joint-winner fallback) |
| `placements.ts` | `computePlacements` (D-25: winners 1st, later elimination higher, then lower total, competition ranking, never a seat tie-break) |
| `match.ts` | `MatchState` (`ROUND_IN_PROGRESS` / `ROUND_COMPLETE` / `AWAITING_HUMAN_DECISION` / `MATCH_COMPLETE`), `createMatch`, `applyMatchAction`, `startNextRound`, `selectNextStarter` (D-14), `createNextRoundState` (deals to active players only, with D-23 re-deal), `resolveHumanElimination` (D-21 boundary), `validateMatchState`, `RoundRecord`, `MatchResult` |

**Match flow:**
1. `createMatch` builds round 1 with Phase 3's `createInitialRound` (D-15).
2. `applyMatchAction` passes the action to `applyAction`. When the round ends, it is scored automatically: `scoreRound`, then `applyRoundToStandings`, then a `RoundRecord`.
3. The match then moves to `MATCH_COMPLETE` (with `MatchResult` and placements), `AWAITING_HUMAN_DECISION` (the human was eliminated this round and the match goes on), or `ROUND_COMPLETE`.
4. `startNextRound` picks the D-14 starter and deals from the stored RNG state.

**Invariants (`validateMatchState`, checked before and after every transition):**
- Seats line up between the match and the round.
- Each cumulative score equals the sum of its recorded round points.
- `eliminated` and `eliminatedInRound` agree.
- Round and match elimination flags match while a round is in progress, and the starter is active.
- Between rounds there are at least 2 active players.
- `AWAITING_HUMAN_DECISION` means the human was eliminated this round.
- In `MATCH_COMPLETE`, every non-winner is eliminated and the placements are complete.

**D-21 boundary.** `HumanEliminationChoice = 'WATCH' | 'SKIP_TO_RESULT'` is recorded as `humanEliminationChoice`. It is presentation metadata only: the rules, dealing and scoring don't read it, so both choices produce identical standings, and this is tested. Bot play, visible watching and headless simulation are later phases.

### 3.4 Implemented in Phases 6–7 (application layer)

| Area | Files | Notes |
|---|---|---|
| Routes | `app/_layout.tsx`, `index` (Home), `setup` (New Game), `game` (table), `round-results`, `final-results`, `history/index`, `history/[id]`, `rules` | The `settings` and `suit-select` placeholders were removed. The suit picker is now a modal inside the table screen |
| State | `src/state/gameStore.ts` (pure reducer), `GameContext.tsx` (provider and effects), `config.ts` (pacing) | `GameProvider` wraps the router, so a match survives navigation |
| Persistence | `src/services/storage.ts`, `historyStore.ts`, `activeGameStore.ts` | Keys `502cb.history.v1` and `502cb.active.v1`. History holds small summaries only |
| Components | `cards/PlayingCard`, `game/{PlayerSeat,Hand,TableCenter,EventFeed,SuitPickerModal}`, `ui/ConfirmDialog` | Presentational. Legality comes from the engine |
| Presentation helpers | `src/game/eventText.ts`, `format.ts`, `routes.ts` | Text only; no rules |

**Data flow:**
- **Human actions.** Taps → `HUMAN_ACTION` → `applyMatchAction`.
- **Bot turns.** `useBotTurns` → `BOT_STEP` → `advanceSession`. These are the same functions the Phase 5 Watch/Skip runners use.
- **Rounds.** At round end the table moves to `round-results`. From there:
  - `NEXT_ROUND` → `advanceSession` → `startNextRound`;
  - `WATCH` → `beginWatch`;
  - `SKIP` → `skipToResult`.
- **Saving.** When `MATCH_COMPLETE` is reached, the provider builds a `MatchHistoryRecord` and saves it once.

## 4. Engine responsibility split

| Responsibility | Module | Notes |
|---|---|---|
| Deck generation | `cards.ts` | 4 × 13 cards with unique ids. `cardPoints(card)` implements R-17. |
| Shuffling | `random.ts` | A seeded PRNG (e.g. mulberry32) with Fisher–Yates. The RNG state is stored in `GameState`, so replays are reproducible. |
| Dealing and starting card | `deck.ts` | Deals 7 to each active player. Moves a special starting card to the bottom and repeats (R-05). Termination is guaranteed because 39 neutral cards exist. |
| Draw with reshuffle | `deck.ts` | `drawCards(state, n)` reshuffles the discard pile minus its top card when needed (R-24, D-17). Shortfall (logged as `PENALTY_DRAWN { required, drawn, forgiven }`), nothing to draw (PASS) and blocking follow the approved D-16a–d (GAME_RULES.md §4.2, pending). |
| Move validation | `rules.ts` | `getLegalActions(state, playerId)` is the **only** place legality is defined. The UI highlighting, the bot and `applyAction` all call it. |
| Special-card resolution | `engine.ts` | A `resolvePlay` switch on card type, following the GAME_RULES §5 pseudocode. |
| Pending effects | `engine.ts` + `rules.ts` | `pendingEffect` restricts legal actions. `ACCEPT_PENALTY` resolves it. |
| Turn advancement | `turns.ts` | `nextActiveSeat(players, fromId)` skips eliminated players. A skip is a `pendingEffect` targeting the next player, so the 8 counter fits naturally. |
| Round completion | `engine.ts` | Triggered by an empty hand or the 7♥. Applies the final-card penalty (R-16a/D-07/D-08) first. |
| Scoring | `scoring.ts` | `handValue(cards)`. `scoreRound(state)` produces a `RoundResult`. |
| Elimination | `scoring.ts` | `≥ 502`, except the round winner (D-13). |
| Game victory | `scoring.ts` | ≤ 1 remaining → `gameOver`. Tie-break per R-20/D-12. |
| Next-round setup | `engine.ts` | Picks the starter per R-22/D-14, then gathers all 52 cards, reshuffles and deals. |
| Bot decisions | `bots/bot.ts` | Pure function of `(state, playerId)`. See §6. |

### 4.1 How correctness is protected
- **Illegal moves.** `applyAction` first checks `currentPlayerId === action.playerId`. It then checks that the action is a member of `getLegalActions`. Otherwise it returns `{ ok: false, error }` and leaves the state unchanged.
- **Duplicate or lost cards.** Cards move only through helper functions (`moveCard`, `drawCards`, `collectAll`). `assertInvariants(state)` checks that there are exactly 52 cards in total, all ids are unique, and every card is in exactly one location. It runs after every action in tests and in `__DEV__`.
- **Score errors.** Points come from a single lookup table. `scoreRound` is tested against hand-computed fixtures, and totals are recomputed from `rounds[]` as a cross-check.
- **Immutability.** The engine returns new state objects and never mutates its input. This is enforced by `Readonly` types and by `Object.freeze` in tests.

## 5. Data flow

```
User tap ─► Screen ─► GameContext.dispatch(action)
                         │
                         ▼
               engine.applyAction(state, action) ──► {ok:false} → toast "Can't play that"
                         │ok
                         ▼
                   new GameState ──► components re-render (memoised Hand / Seat)
                         │
         ┌───────────────┼────────────────────────────┐
         ▼               ▼                            ▼
 current player is bot?  status === 'roundOver'     status === 'gameOver'
  → setTimeout(delay)    → navigate round-results    → build GameHistory
  → bot.chooseAction     → START_NEXT_ROUND           → storage.saveLocal()
  → dispatch                                          → (bonus) firebase.sync()
```

## 6. Bot design (rule-based)

> **Implemented in Phase 5** in `src/bots/` (pure TypeScript, covered by the engine-purity lint rule). The implemented strategy, `strategy.ts › chooseBotAction`, replaces the sketch below:
> 1. Under a pending effect, counter with the best-scoring counter card, or accept.
> 2. On a normal turn, in order:
>    1. Go out with the last card.
>    2. Play the 7♥ if the rest of the hand is worth 35 points or less, or an opponent has 2 or fewer cards.
>    3. If the next player has 2 or fewer cards, attack with a 2, the A♠ or an 8.
>    4. Shed the ordinary card that maximises `points × 10 + same-suit cards kept`.
>    5. Play a Jack, naming the suit with the most cards left, then the most points.
>    6. Play the 7♥ as a last resort.
>    7. Draw, or pass.
>
> **It never draws while a play exists** (audit M-1). The seeded RNG is used only to break exact ties.
>
> `runner.ts`: `AutoSession = { match, botRngState }`. `advanceSession` performs exactly one unit of progress: one bot action through `applyMatchAction`, `startNextRound`, or a D-21 resolution. `runSession` / `runMatch` run to completion with limits, returning `COMPLETE`, `INCOMPLETE` (with seed and diagnostics) or `ERROR`.
>
> `watch.ts`: `beginWatch` with `watchStep` (one `advanceSession` call each), or `skipToResult` (`runSession`). Both use the same function, policy and RNG stream, so they produce identical results (tested).


The bot uses `getLegalActions(state, botId)`. This is the same function the human uses, so the bot can't produce an illegal move.

1. **A penalty is pending.**
   - 2-stack: play a 2 if one is held, since that passes the penalty and sheds 30 points. Otherwise accept.
   - A♠ penalty: play a non-spade Ace if one is held. Otherwise accept.
   - Skip: play an 8 if one is held. Otherwise accept.
   - *Easy* bots counter with only 60% probability.
2. **Winning moves first.** If one card is left and it's legal, play it. If the 7♥ is legal, play it. The *Normal* bot always does, since it ends the round as winner. *Easy* does so with 50% probability, unless the bot's hand value exceeds 60.
3. **Attack when an opponent is close to going out.** If the next player has ≤ 2 cards, prefer, in order, a 2, the A♠, then an 8.
4. **Normal cards.** Among legal non-wild cards, score each by `points(card) × 1.0 + sameSuitCountInHand × 3`. Play the highest score. This sheds expensive cards and keeps suit flexibility.
5. **Jack, kept as the wild fallback.** Play a Jack only if no non-wild legal card exists, or if it's the last card. For the suit, pick the suit with the most cards left in hand. Break ties by higher point total.
6. **Draw.** Draw only when the only legal action is drawing.
7. **Safety net.** The state layer calls `applyAction` with the bot's choice. If that is somehow rejected, it logs the error in dev and dispatches the first legal action, so the game can never stall.

There's no machine learning and no external API. Randomness for Easy bots comes from the seeded RNG, so it stays reproducible.

## 7. Firebase bonus (planned, not configured)

- **Auth.** Anonymous sign-in via `signInAnonymously`, persisted with `initializeAuth` + `getReactNativePersistence(AsyncStorage)`. There's no login UI.
- **Collection.** `users/{uid}/games/{gameId}` holds one document per finished game, shaped like `GameHistory` plus `createdAt: serverTimestamp()` and `schemaVersion: 1`.
- **Writes.** One `setDoc` when a game ends, with idempotent ids (the local game id). Local history is written first and is the source of truth. Unsynced records carry `synced: false` and are retried on app start or when history opens.
- **Reads.** `query(orderBy('finishedAt','desc'), limit(20))` with pagination via `startAfter`.
- **Security rules (sketch).**
  ```
  match /users/{uid}/games/{gameId} {
    allow read, delete: if request.auth != null && request.auth.uid == uid;
    allow create: if request.auth != null && request.auth.uid == uid
                  && request.resource.data.keys().hasAll(['finishedAt','players','winnerNames','roundsPlayed'])
                  && request.resource.data.playerCount >= 2 && request.resource.data.playerCount <= 6;
    allow update: if false;
  }
  ```
- **Loading and errors.** History shows a skeleton while loading, then the cloud list or a "Showing local history — cloud unavailable" banner. Errors map to friendly messages and are never fatal.
- **Offline.** In React Native the JS SDK's Firestore cache is memory-only, since IndexedDB isn't available. So offline support comes from local AsyncStorage history plus a retry queue, not Firestore persistence.
- **Isolation.** Gameplay never imports `services/firebase`. Only the history screen and the end-of-game save hook do. If Firebase config is missing, the feature hides itself.

## 8. UI/UX plan

**Visual identity: "Midnight Felt & Gold"** (original)
- Table: deep forest-green felt `#0F3B2E` with a radial vignette. App chrome is midnight navy `#0B1626`.
- Accent: gold `#D4AF37` / soft gold `#E8C76A` for highlights, turn rings and buttons.
- Cards: ivory face `#FAF6EC`, red suits `#B3261E`, black suits `#1B1B1F`. The card back is navy with a gold geometric "502" monogram.
- Typography: a serif display font for titles and scores (optional `expo-font`). System sans for body text.
- Motion: deal fan-out, card glide to the discard pile, penalty-counter "pulse", and a gold shimmer for the round winner. All animations are disabled under reduce-motion.

| Screen | Purpose | Main UI elements |
|---|---|---|
| Home | Entry point | Logo, Play, History, Rules, Settings. Resume-game card (stretch) |
| Game setup | Configure a game | Name field, opponent stepper (1–5), optional bot difficulty, seat preview, Start |
| Main game | Play | Opponent seats around the top arc (avatar, name, card count, total score, turn ring). Centre: draw pile, discard pile, active-suit badge, pending-effect banner ("Draw 4 — play a 2 or accept"). Bottom: the human's scrollable hand, with legal cards raised and gold-outlined. Action bar: Draw / Accept penalty. Menu (restart/quit) |
| Suit selection | After a Jack | Modal with four large suit buttons (symbol + name), plus Cancel |
| Round results | End of a round | Winner and reason (went out / 7♥). Per-player list of cards left, round points, new total and progress bar toward 502. Eliminated tags. Next round button |
| Final results | End of the game | Champion banner, final standings and placements, rounds played. Play again / New setup / Home |
| Game history | Past games | List (date, players, winner, human win/loss). Detail view with per-round table. Local/cloud indicator. Clear history |
| Rules | Reference | Sections: objective, turn, special cards table, scoring table, elimination, a link to the official source |
| Settings | Preferences | Name, bot speed, animations, haptics, cloud sync toggle (bonus), app version |
