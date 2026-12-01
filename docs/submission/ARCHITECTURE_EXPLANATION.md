# Architecture Explanation

This document explains each subsystem:
- **what** it does;
- **why** it exists;
- **how** it connects to the rest;
- **where** it lives;
- **why this design** was chosen.

All file and function names are the real ones in the repository.

## Layers at a glance

```
Screens (app/)  →  App state (src/state)  →  Bots (src/bots)  →  Engine (src/engine)
      ↑                    ↓
 Components (src/components)    Persistence (src/services → AsyncStorage)
```

Dependencies point **one way only**: screens use state, state uses bots and the engine, and bots use the engine. The engine depends on nothing outside itself. A lint rule (`eslint.config.js`) stops `src/engine` and `src/bots` from importing React, React Native, Expo, `Math.random` or `new Date()`.

---

## 1. Expo and React Native

- **What it does.** React Native renders native Android views from React components written in TypeScript. Expo (SDK 58) supplies the build tooling, the dev server, Expo Go and vetted native modules.
- **Why.** One codebase, quick reloads, and no native Android project to maintain: `android/` is generated on demand (Continuous Native Generation).
- **Where.** `package.json`, `app.json` (name, package `com.smd.cardbattle502`, icon, splash, plugins). The entry point is `expo-router/entry`.
- **Design choice.** The managed workflow and Expo Go let the app run on a phone without Android Studio builds. All dependencies were installed with `npx expo install`, so their versions match the SDK.

## 2. TypeScript

- **What it does.** It provides static types for every module. `strict` and `noUncheckedIndexedAccess` are enabled (`tsconfig.json`).
- **Why.** Card games are full of easy-to-confuse states. Types make many illegal states impossible to represent. Two examples:
  - `GameState` is a union of `RoundInProgressState | RoundOverState`, so a finished round can't have a current player.
  - `RoundOutcome` forces `winnerId: null` exactly when the reason is `'BLOCKED'`.
- **Where.** Everywhere. The core types are in `src/engine/types.ts` (`Suit`, `Rank`, `CardId`, `Card`, `Result`) and `src/engine/state.ts` (`GameState`, `PendingEffect`, `GameAction`, `EngineError`, `GameEvent`).

## 3. Expo Router (navigation)

- **What it does.** File-based navigation: each file in `app/` is a route.
  - `app/_layout.tsx` defines one native stack and wraps it in `GameProvider`.
  - The routes are `index` (Home), `setup`, `game`, `round-results`, `final-results`, `history/index`, `history/[id]` and `rules`.
- **Why.** Routes are easy to see, and typed routes mean a call like `router.push('/history/[id]')` is checked at compile time.
- **How it connects.** Screens navigate with `router.push`, `router.replace` (so in-game screens don't stack up) and `router.dismissTo('/')`. Because the provider sits above the stack, an active match survives navigation.
- **Design choice.** `router.replace` between table → results → table keeps the back-stack short. In-game screens hide the back button, and `app/game.tsx` intercepts the Android back button (`BackHandler`) to show a "Leave the table?" confirmation.

## 4. Card and deck models

- **What it does.** Defines the 52 cards and how they're identified.
  - `SUITS` and `RANKS` are constant tuples, and the types `Suit` and `Rank` are derived from them.
  - A card is `{ id, suit, rank }` with ids like `"10H"` and `"AS"`.
  - `STANDARD_DECK` is frozen; `createDeck()` returns a fresh copy.
  - Classification helpers: `isJack`, `isTwo`, `isEight`, `isAceOfSpades`, `isSevenOfHearts`, `isCounterAce`, `isWildCard`, `isNeutralStartingCard`.
- **Where.** `src/engine/types.ts`, `src/engine/cards.ts`.
- **Design choice.** Card ids are stable strings, so cards are easy to compare, log and test. Freezing the template stops accidental mutation.

## 5. Randomness and shuffling

- **What it does.** `createSeededRng(seed)` is a mulberry32 random generator. `shuffle(items, rng)` is a Fisher–Yates shuffle that returns a new array. `createStatefulRng` / `mulberry32Step` expose the generator's state as a plain number, stored in `GameState.rngState`.
- **Where.** `src/engine/random.ts`.
- **Why this design.** Every game can be reproduced exactly from its seed, which makes the tests deterministic and the simulations repeatable. The engine never calls `Math.random`.

## 6. Dealing and integrity

- **What it does.**
  - `dealFromDeck` / `dealNewRound` (`src/engine/deck.ts`) deal 7 cards round-robin and turn up a **neutral** starting card. A 2, Jack, Ace or 7♥ goes to the bottom of the deck instead (R-05).
  - `dealWithRedeal` (`engine.ts`) re-deals in the very rare case that no neutral card is left (D-23).
  - `validateCardIntegrity` (`invariants.ts`) proves all 52 cards are present exactly once.
  - `validateGameState` (`stateValidation.ts`) checks the whole game state.
- **Why.** Corrupted or duplicated cards are the most damaging bug a card game can have. These checks run before and after every action.

## 7. Game engine: rules and action validation

- **What it does.**
  - **`rules.ts › getLegalActions(state, playerId)` and `checkAction(state, action)` are the single source of truth for what's legal.** The precedence is: action shape, then round in progress, then correct player and turn, then the card in hand, then the pending effect first (only a 2 answers a 2-stack, only another Ace answers the A♠, only an 8 answers a skip), then normal matching (wild cards; the active Jack suit; suit or rank).
  - `engine.ts › applyAction(state, action)` is the only way to change a round: validate the input state, check the action, run a pure transition (`playCard`, `drawCard`, `acceptPenalty`, `acceptSkip`, `pass`), then validate the output state.
- **Where.** `src/engine/rules.ts`, `src/engine/engine.ts`, `turns.ts` (`nextActivePlayerId`: clockwise, skipping eliminated players), `piles.ts` (`drawCards`: reshuffles the discard pile when the draw pile runs out).
- **How it connects.** The UI lists legal moves with `getLegalActions`, the bot chooses from the same list, and both submit through `applyAction` (via `applyMatchAction`).
- **Design choice.** One validator means the UI and the bots can never disagree about the rules. Transitions return new objects, so a rejected action can't half-change the state.

## 8. Special cards and penalties

- **What it does.** `playCard` in `engine.ts`:
  - a 2 creates or grows a `TWO_STACK` penalty (+2);
  - the A♠ creates `ACE_OF_SPADES` 5, and A♥/A♦/A♣ pass it on (it stays at 5);
  - an 8 creates a `SKIP`;
  - a Jack sets `activeSuit`;
  - the 7♥ ends the round at once.
- **The penalty is answered** by `acceptTwoStack` or `acceptAceOfSpades`, which draw the penalty and end the turn. If cards run short, the player draws what exists and the rest is forgiven (D-16b).
- **Last cards.** `finalCardPenalty` makes the next player draw for a last 2, A♠ or passing Ace.
- **No progress.** A counter (`consecutiveNoProgressCount`) guards against rounds where nobody can move (D-16d). It is proven unreachable in valid play and kept as a safety net.
- **Every step is logged** as a typed `GameEvent` (18 types), which drives the on-screen feed.

## 9. Scoring and standings

- **What it does.**
  - `scoring.ts › cardPoints` (R-17 values) and `scoreRound` score each player's own remaining hand.
  - `standings.ts › applyRoundToStandings` adds the round to the cumulative totals and eliminates anyone at 502 or more **except the round winner** (D-13). The match ends when one player remains. If everyone would be eliminated, the lowest total wins, with ties as joint winners (D-12).
  - `placements.ts › computePlacements` ranks the final standings (D-25): winners first, then later eliminations, then lower totals, using competition ranking.
- **Why separate files.** Each rule is small, pure and tested on its own.

## 10. Match progression

- **What it does.** `match.ts` is a state machine with four statuses:
  - `ROUND_IN_PROGRESS`;
  - `ROUND_COMPLETE`;
  - `AWAITING_HUMAN_DECISION` (the human was knocked out and bots remain);
  - `MATCH_COMPLETE`.

  The functions are `createMatch`, `applyMatchAction` (which scores a round automatically when it ends), `startNextRound` (starter chosen by `selectNextStarter`, D-14; cards dealt only to active players by `createNextRoundState`), `resolveHumanElimination`, and `validateMatchState`.
- **How it connects.** The reducer and the runner both call these functions. None of them knows about React.

## 11. Bot strategy

- **What it does.** `src/bots/strategy.ts › chooseBotAction(state, playerId, rng)` is **rule-based, not machine learning.** It always picks from `getLegalActions`.
  - **Under a penalty or skip,** it counters if it can, otherwise accepts.
  - **On a normal turn, in priority order:**
    1. Go out with its last card.
    2. Play the 7♥ if the rest of its hand is worth 35 points or less, or an opponent has 2 or fewer cards (`DEFAULT_BOT_CONFIG`).
    3. If the next player has 2 or fewer cards, attack with a 2, the A♠ or an 8.
    4. Otherwise shed the ordinary card with the best `shedScore` (points × 10 + same-suit cards kept).
    5. Otherwise play a Jack, naming the suit with the best `suitScore` (most cards of that suit, then most points).
    6. Otherwise use the 7♥ as a last resort.
    7. Draw, or pass.
  - **It never draws while a play exists.** The seeded RNG is used only to break exact ties.
- **Why.** The bot plays sensibly, is easy to explain, can be tested deterministically, and can't cheat: it only sees its own hand and public counts.

## 12. Match runner and Watch / Skip

- **What it does.** `src/bots/runner.ts`:
  - `AutoSession = { match, botRngState }`.
  - `advanceSession` performs **exactly one** unit of progress: a bot move via `applyMatchAction`, the next round via `startNextRound`, or resolving the human-elimination decision.
  - `runSession` and `runMatch` loop until the match ends. Their safety limits return `INCOMPLETE`, never a fake result.
  - `src/bots/watch.ts`: `beginWatch` plus `watchStep` (one step at a time) and `skipToResult` (run to the end).
- **Design choice.** Watch and Skip call the **same** function with the same bot random stream, so they produce identical results by construction. A test confirms this over 25 seeds.

## 13. Application state management

- **What it does.**
  - **`src/state/gameStore.ts › gameReducer`** is a pure reducer. It handles `START`, `HUMAN_ACTION`, `BOT_STEP`, `NEXT_ROUND`, `WATCH`, `SKIP`, `RESTORE`, `CLEAR` and `DISMISS_ERROR`, and it only calls engine and bot functions.
  - **`GameContext.tsx › GameProvider`** holds the state with `useReducer` and owns the side effects:
    - restore on launch;
    - autosave (debounced by 400 ms);
    - saving history once per match;
    - bot pacing through `useBotTurns`, which dispatches one `BOT_STEP` every `BOT_DELAY_MS` (700 ms).
- **Why.** There are no rules in React, and the reducer can be tested without rendering anything. Using Context avoids an extra library such as Redux; there's only one game at a time.

## 14. Local persistence and match history

- **What it does.**
  - **`src/services/storage.ts`** wraps AsyncStorage (`readJson`, `writeJson`, `removeKey`, `backupRaw`). These functions never throw.
  - **`activeGameStore.ts`** saves the active match. `parseActiveGame` re-validates it with `validateMatchState` before it is resumed.
  - **`historyStore.ts`:**
    - `buildHistoryRecord` creates a small summary record.
    - `saveMatchRecord` is idempotent by match id, and backs up corrupt data.
    - `normalizeRecord` accepts older records and fills in missing fields.
    - `loadHistory` returns records plus a warning.
- **Why.** Saved data can be damaged or come from an older version. The app must never crash because of it, and history must never contain duplicates.

## 15. UI components

- **What it does.** Themed, presentational components:
  - `PlayingCard`, `CardBack` and `CardSlot` (cards);
  - `PlayerSeat`, `Hand` (whose `handLayout` keeps at least 36 dp of each card tappable), `TableCenter`, `EventFeed` and `SuitPickerModal` (the table);
  - `AppText`, `Button`, `Panel`, `Screen` and `ConfirmDialog` (the general UI kit).
- **Theme.** `src/theme` defines the midnight-navy, felt-green and gold palette. A test checks WCAG AA contrast.
- **Design choice.** Components don't know the rules. Screens pass in legality computed by the engine.

## 16. Testing strategy

- **Unit tests** (`tests/engine`) cover every rule, with a test for each R-xx and D-xx where it applies.
- **Property and simulation tests** cover thousands of seeded rounds and matches, checked by **independent oracles**.
- **Integration tests** (`tests/state`, `tests/services`) run the reducer and persistence against the real engine.
- **UI tests** (`tests/screens`, `tests/components`) render screens with real engine state.
- **An end-to-end test** (`tests/e2e/full-match.test.tsx`) plays a whole match through the real router.
- **Totals:** **419 tests in 33 suites**; engine line coverage is about 97% (measured in Phase 4).
- **Not yet done:** Android device testing (see `docs/ANDROID_TEST_PLAN.md`).
