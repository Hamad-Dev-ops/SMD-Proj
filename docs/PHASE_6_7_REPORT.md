# Phases 6 + 7 Report: Complete 502 React Native Application

**Date:** 23 November 2026.
**Prerequisite check:** Phase 5 was verified present before any UI work started: the bot engine, the runner, deterministic Watch/Skip, and the 1,000-match simulation.
**Commits:** 6A `cd712d7` · 6B `669c071` · 7A `5054dbc` · 7B (this report's commit).

## 1. Features

- **Home.** Resume the current round (when a match is in progress), New Game, Match History, How to Play.
- **New Game.**
  - Your name, and 2–6 total players with the human counted in.
  - Editable opponent names.
  - Validation: player count, empty names, names longer than 16 characters, duplicates.
  - A summary, and confirmation before abandoning an unfinished match.
- **Game table.** Shows the real engine state:
  - your hand, with playable cards outlined and the rest dimmed;
  - opponent seats with card counts, totals, a turn ring and "Must draw N" / "Skipped?" badges;
  - the draw pile count and top discard;
  - the suit called by a Jack;
  - a pending-penalty banner;
  - the event feed and a status line.
- **Playing a hand:**
  - Select a card, then tap it again (or press Play) to play it.
  - Draw, Take N, Skip my turn and Pass buttons appear only when the engine says they're legal.
  - A Jack opens the suit picker. Cancelling keeps the Jack in your hand.
  - Tapping an unplayable card shows a hint.
- **Bots.** Every opponent move is the Phase 5 `chooseBotAction`, applied through `advanceSession`. Moves are paced at 700 ms so they can be followed.
- **Round results:**
  - the winner and how they won (went out, 7♥ or blocked);
  - each player's leftover cards (shown as mini cards), round points, totals and a bar showing progress to 502;
  - who was eliminated this round or earlier;
  - a "safe — won this round" badge for a protected winner.
- **Next round** goes through the engine progression (the D-14 starter, dealing only to active players).
- **Human eliminated (D-21).** **Watch** resolves the decision with `beginWatch` and returns you to the table, where the bots play on visibly. **Skip to Result** runs the remaining match with `skipToResult`. A test confirms both produce identical standings.
- **Final results.** The champion (or joint champions), D-25 placements with shared ranks (for example "2nd="), final scores, elimination rounds and your result. **Play Again** starts a brand-new match with the same players. New Game and Home are also offered.
- **Persistence:**
  - Each finished match is saved once (by match id) as a small summary.
  - The in-progress match is autosaved and offered as Resume after a restart.
  - Every storage failure or corrupt record is handled with a message, never a crash.
- **Match History.** A list with loading, empty, warning and clear (with confirmation) states, plus a read-only detail screen with standings and a summary of each round.
- **Navigation safety.**
  - In-game screens hide the back button and disable the back gesture.
  - The Android back button or "Leave table" asks for confirmation. The match stays saved.
- **How to Play.** A full original-wording summary of the rules.

## 2. Routes

`/` (Home) · `/setup` · `/game` · `/round-results` · `/final-results` · `/history` · `/history/[id]` · `/rules`.

The Phase 1 placeholders `/settings` (toggles that did nothing) and `/suit-select` (now an in-table modal) were removed. FR-19 Settings is noted as not implemented in `REQUIREMENTS.md`.

## 3. Files

**New:**
- **State:** `src/state/{gameStore.ts, GameContext.tsx, config.ts}`.
- **Services:** `src/services/{storage.ts, historyStore.ts, activeGameStore.ts}`.
- **Presentation helpers:** `src/game/{eventText.ts, format.ts, routes.ts}`.
- **Components:**
  - `src/components/cards/PlayingCard.tsx`;
  - `src/components/game/{PlayerSeat, Hand, TableCenter, EventFeed, SuitPickerModal}.tsx`;
  - `src/components/ui/ConfirmDialog.tsx`.
- **Screens:** `app/history/[id].tsx`.
- **Tests:**
  - `tests/state/{gameHelpers.ts, gameStore.test.ts}`;
  - `tests/screens/{game, results, history}.test.tsx`;
  - `tests/services/{historyStore.test.ts, persistence-flow.test.tsx}`;
  - `tests/e2e/full-match.test.tsx`;
  - `tests/jest.setup.ts`.

**Rewritten:** `app/{_layout, index, setup, game, round-results, final-results, rules, history/index}.tsx`, `tests/navigation.test.tsx`, `tests/screens/setup.test.tsx`.

**Removed:** `app/settings.tsx`, `app/suit-select.tsx`.

**Config:**
- `package.json`: added `@react-native-async-storage/async-storage@2.2.0` via `npx expo install`, as planned in ARCHITECTURE §1; added the Jest `setupFiles` and `testTimeout: 20000`.

**Docs:** `CLAUDE.md`, `ARCHITECTURE.md` (§3.4), `TESTING.md`, `REQUIREMENTS.md` (FR-19 note), this report.

**The engine (`src/engine/`) and bots (`src/bots/`) were not modified.**

## 4. Integration details

- **Engine.** The pure reducer `gameReducer` only calls `createMatch`, `applyMatchAction`, `advanceSession`, `beginWatch` and `skipToResult`. Screens get legality from `getLegalActions`, use the engine's labels and card values, and read scores, records, placements and the D-14 starter straight from `MatchState`. No rule or score is computed in React.
- **Bots.** `useBotTurns` dispatches `BOT_STEP`, which is exactly one `advanceSession` call. The bot RNG stream lives in the saved session, so a resumed game continues the same deterministic sequence.
- **Persistence.**
  - `loadActiveGame` re-validates a restored match with `validateMatchState`.
  - History records are normalised on load: missing optional fields are filled in and unusable entries are skipped with a warning.
  - Saves are idempotent, and damaged data is backed up before a fresh list is started.
  - A failed save shows a warning on the results screen. It never affects the finished match.

## 5. Verification levels

| Level | Status |
|---|---|
| Automated tests | ✅ **407/407 passing** (31 suites), including the end-to-end acceptance run through the real app |
| TypeScript (`tsc --noEmit`, strict, typed routes) | ✅ 0 errors |
| Lint (ESLint + Prettier + engine/bot purity) | ✅ 0 problems |
| `npx expo-doctor` | ✅ 20/20 |
| Android JS bundle (`npx expo export --platform android`) | ✅ Compiled (2.6 MB Hermes bundle) |
| App launched in an Android emulator | ❌ **Not possible.** `adb devices` lists nothing, `emulator -list-avds` lists nothing, and the SDK's `system-images` folder is empty |
| App tested on a physical Android device | ❌ **Not done.** No device was connected |

**I didn't download an emulator image**, which is about 1.5 GB and a system change. The acceptance scenario was verified with automated tests (the end-to-end test drives the real screens, router, provider, engine, bots and storage), **not on Android hardware or an emulator**.

### How to run it on Android

**Option A: a phone (quickest).**
1. Install **Expo Go** from the Play Store. It must support SDK 58.
2. Put the phone and the PC on the same Wi-Fi.
3. Run `npm start` in the project folder and scan the QR code. If the network blocks it, use `npx expo start --tunnel`.

**Option B: an emulator.**
1. In Android Studio, open **More Actions → Virtual Device Manager → Create device**, choose **Pixel 7**, then **Next**.
2. Download a **Google Play** system image, API 35 or 36 (x86_64).
3. Click **Next**, then **Finish**, then press ▶ to start it.
4. In the project, run `npm run android`. This installs Expo Go on the emulator and opens the app.
5. To test a small screen, also create a device like **Pixel 4a** or **Small Phone (720×1280)**.

**Manual checklist once it's running:**
- **The full acceptance scenario:**
  - setup;
  - every special card;
  - round results;
  - elimination;
  - both Watch and Skip;
  - replay;
  - history.
- **Lifecycle:** background and resume the app; kill it and relaunch, checking that Resume and history both work.
- **Android navigation:** the back button on the table shows the confirmation.
- **Small screens:** a hand of 15 or more cards stays scrollable and selectable.

## 6. Known limitations

- **Not yet run on Android** (§5).
- **Settings (FR-19) isn't implemented.** It was removed rather than shipped with controls that did nothing. Bot speed, animations and haptics have no settings.
- **No animations beyond press feedback.** Card movement animations were out of scope.
- **The bot strategy has no difficulty levels.**
- **History keeps the most recent 200 matches.**
- **"Resume" restores the match and the bots' random stream, but not the on-table event feed.** The feed is saved, but older items may be trimmed to the last 30.
- **The FR-01 human seat is fixed.** All-bot play exists only in headless tests.
- **The full suite takes about 80 s**, mainly the 1,000-match simulation (about 57 s).
