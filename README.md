# 502 Card Battle

An offline, single-player Android card game built with **React Native, Expo and TypeScript**. You play the shedding card game **502** against 1–5 computer opponents. Empty your hand to win rounds; cards left in your hand become points; anyone who reaches **502 points** is out; the last player standing wins the match.

> A university project for the Software Mobile Development (SMD) course. It is an original implementation of the game described at [502-game.vercel.app](https://502-game.vercel.app/rules); the interface and artwork are original.

---

## 1. Objective

The aim was a complete, well-engineered mobile game rather than a prototype:
- implement every official rule of 502 correctly, plus documented decisions wherever the official rules are silent;
- keep the game logic in a pure, deterministic, fully tested TypeScript engine, separate from the user interface;
- provide rule-based computer opponents, multi-round matches with elimination, and persistent match history.

## 2. The game in brief

- **Setup.** 2–6 players, one 52-card deck, 7 cards each. The round starts on a neutral card.
- **Your turn.** Match the top card by suit or value, or draw one card. Drawing ends your turn.
- **Special cards:**
  - **Jack:** wild; you name a suit.
  - **7♥:** wild; it ends the round at once, with you as the winner.
  - **2:** the next player draws 2, unless they stack another 2 (+2 each time).
  - **A♠:** the next player draws 5, unless they pass it on with another Ace (it stays at 5).
  - **8:** skips the next player, unless they answer with an 8.
- **Scoring.** 7♥ and A♠ score 100; 2, 8 and Jack score 30; the other Aces 20; 10, Q and K score 10; everything else 5. Going out scores 0.
- **Elimination.** A total of 502 or more eliminates you, except that a round winner is safe in the round they win. The player with the fewest points in a round starts the next one.

The full rule specification is in [`docs/GAME_RULES.md`](docs/GAME_RULES.md):
- **R-xx entries** are the official rules, each with its source.
- **D-xx entries** are approved project decisions for cases the official rules don't cover, such as running out of cards, ties and final placements.

## 3. Technologies

| Area | Technology |
|---|---|
| Framework | React Native 0.88 with **Expo SDK 58** (managed workflow, runs in Expo Go) |
| Language | **TypeScript 6** in `strict` mode (`noUncheckedIndexedAccess`) |
| Navigation | **Expo Router 58** (file-based routes in `app/`, typed routes) |
| State | React Context with a pure reducer (`useReducer`) |
| Persistence | `@react-native-async-storage/async-storage` 2.2 (local, on-device) |
| Testing | Jest 30 + `jest-expo`, React Native Testing Library 14, Expo Router testing library |
| Quality | ESLint (`eslint-config-expo`) + Prettier, plus a lint rule that keeps the engine free of UI code |

## 4. Features

- **New game.** Your name, 2–6 players and opponent names, with validation.
- **Game table:**
  - your hand, with legal cards highlighted;
  - opponents' card counts, scores and turn indicator;
  - the draw and discard piles, the suit called by a Jack, and a pending-penalty banner;
  - a short feed of recent events.
- **Every special card works**, including penalty stacking and passing, skip chains, the Jack suit picker, the 7♥ round end, and the special last-card penalties.
- **Computer opponents.** A rule-based strategy: no machine learning or external AI.
- **Round results.** Remaining cards, round points, totals against 502, eliminations, and a badge for a protected round winner.
- **Multi-round matches** through to final placements, with shared places where players tie.
- **If you're knocked out:** **Watch** the computers finish, or **Skip to Result**. Both produce identical standings.
- **Play Again, New Game, Home.**
- **Match History** with a detail view. **Resume** an unfinished match after closing the app.
- **Robustness.** Damaged or missing saved data is handled with a message, never a crash. The Android back button asks before leaving a game.

## 5. Architecture

```
┌────────────── app/  (Expo Router screens: thin, presentational) ───────────────┐
│ Home · New Game · Game Table · Round Results · Match Results · History · Rules │
└───────────────┬──────────────────────────────────────────────────┬─────────────┘
                │ dispatch(command)                                │ read state
        ┌───────▼──────── src/state ─────────────────────┐   src/components (cards, seats,
        │ gameStore.ts  pure reducer (no rules)          │   hand, table, modals, ui kit)
        │ GameContext   side effects: autosave, history, │
        │               bot pacing                       │──► src/services (AsyncStorage:
        └───────┬───────────────────────┬────────────────┘     history, active game)
                │                       │
      ┌─────────▼──────────┐   ┌────────▼──────── src/bots ─────────────┐
      │ src/engine (pure)  │◄──│ strategy.ts  rule-based bot decisions   │
      │ cards, deck, rules │   │ runner.ts    one-step / full-match runs │
      │ engine, scoring,   │   │ watch.ts     Watch & Skip to Result     │
      │ standings, match   │   └─────────────────────────────────────────┘
      └────────────────────┘
```

**Key design points:**
- **One source of truth for the rules.** `src/engine/rules.ts › getLegalActions / checkAction` decides what is legal. The UI and the bots both use it, so neither can make an illegal move.
- **A pure, deterministic engine.** It has no React or Expo imports and no `Math.random`, both enforced by lint. Every shuffle uses a seeded random generator whose state is stored in the game, so a game can be reproduced exactly.
- **Immutable transitions.** `applyAction` and `applyMatchAction` validate the state before and after each step and never modify their inputs.
- **Separate layers.** Bots and the match runner sit outside the engine. The UI talks to the engine only through the reducer.

More detail is in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) and [`docs/submission/ARCHITECTURE_EXPLANATION.md`](docs/submission/ARCHITECTURE_EXPLANATION.md).

## 6. Screenshots

Screenshots must be taken from the real app running on Android. They have **not been captured yet**, because no device was available during development. [`docs/screenshots/README.md`](docs/screenshots/README.md) lists the required captures, their file names, and the game state each one must show.

## 7. Installation

**Requirements:** Node.js 22.13+ or 24.3+ (developed on 24.11), npm, and Git. To run on a device you need either an Android phone with **Expo Go** (SDK 58) or an Android emulator.

```bash
git clone <repository-url>
cd <repository-folder>
npm install
```

## 8. Running the app

```bash
npm start          # start the Expo dev server; scan the QR code with Expo Go (Android)
npm run android    # start and open on a connected device or running emulator
```

If the phone can't reach the PC (for example on a restricted network), use `npx expo start --tunnel`. Emulator setup steps are in [`docs/ANDROID_TEST_PLAN.md`](docs/ANDROID_TEST_PLAN.md).

## 9. Testing

```bash
npm test               # all 418 tests (33 suites), about 70 s
npm run typecheck      # TypeScript, strict
npm run lint           # ESLint + Prettier
npm run check          # all three
npm run test:coverage  # coverage report
```

| Suite group | What it covers |
|---|---|
| `tests/engine/` | Cards, the seeded shuffle, dealing, every rule and special card, running out of cards, final cards, scoring, elimination, placements, match progression, and round and match simulations |
| `tests/bots/` | Bot legality and strategy, the headless runner, Watch = Skip equivalence, and a **1,000-match simulation** checked by independent rule oracles |
| `tests/state/`, `tests/services/` | Reducer integration against the real engine; persistence (corrupt data, storage failures, duplicate-save prevention, resume) |
| `tests/screens/`, `tests/components/`, `tests/navigation.test.tsx` | Screen behaviour with real engine state |
| `tests/e2e/full-match.test.tsx` | A whole match played through the real app, from Home to Match History, including a simulated restart |

Details are in [`docs/TESTING.md`](docs/TESTING.md).

## 10. Project structure

```
app/                    Expo Router screens (index, setup, game, round-results,
                        final-results, history/index, history/[id], rules, _layout)
src/engine/             Pure game engine: types, cards, random, deck, invariants,
                        state, turns, piles, rules, stateValidation, engine,
                        scoring, standings, placements, match
src/bots/               strategy (bot decisions), runner (automated play), watch (D-21)
src/state/              gameStore (pure reducer), GameContext (provider), config
src/services/           storage, historyStore, activeGameStore (AsyncStorage)
src/components/         cards/, game/, ui/ (reusable themed components)
src/game/               presentation helpers (event text, dates, routes)
src/theme/              colours, spacing, typography
tests/                  Jest suites (see §9)
scripts/                generate-brand-assets.py (app icon / splash artwork)
assets/images/          app icon, Android adaptive-icon layers, splash
docs/                   rules, requirements, architecture, testing, phase reports,
                        submission/ (viva and demo material)
```

## 11. Local persistence

Everything is stored on the device with AsyncStorage. Nothing leaves the phone.

- **The active match** (`502cb.active.v1`) is saved shortly after every change. On launch it is loaded, re-validated by the engine (`validateMatchState`), and offered on Home as **Resume Round N**. Invalid or finished matches are ignored.
- **Match history** (`502cb.history.v1`) stores a small summary of each finished match: players, final scores, placements, winner(s) and round summaries. It is saved **once per match id**, so revisiting the results screen can't create duplicates. The newest 200 matches are kept.
- **Damaged data.** Unreadable entries are skipped with a warning. If the whole list is corrupt, it is backed up before a fresh list starts. If storage is unavailable, a message is shown. A failed save never affects the finished match on screen.

## 12. Known limitations

- **No Android runtime testing yet.** The app has been verified by 418 automated tests and a compiled Android bundle, but it **has not yet been run on an Android device or emulator**. The test plan is in [`docs/ANDROID_TEST_PLAN.md`](docs/ANDROID_TEST_PLAN.md).
- **No settings screen.** Bot speed, sound and animation options aren't implemented. The early placeholder was removed rather than shipping controls that did nothing.
- **Minimal animation.** Apart from press feedback, there are no card animations.
- **One bot strategy**, with no difficulty levels.
- **Local-only, single-player.** There's no cloud sync, online multiplayer or accounts (all out of scope).
- **Two unused packages.** `react-native-reanimated` and `react-native-worklets` are installed from the template but not used. Removing them is pending approval.

## 13. Future improvements

- Run and record the full Android test plan on a phone and a small-screen emulator.
- Card movement animations using Reanimated, or remove the package.
- A settings screen: bot speed, sound and haptics, reduced motion.
- Bot difficulty levels.
- Optional cloud backup of match history (this was the original Firebase bonus idea, and it is not implemented).

## 14. Documentation

| Document | Contents |
|---|---|
| [`docs/GAME_RULES.md`](docs/GAME_RULES.md) | Verified rules (R-xx) and approved decisions (D-xx) |
| [`docs/REQUIREMENTS.md`](docs/REQUIREMENTS.md) | Functional and non-functional requirements |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | Architecture and module responsibilities |
| [`docs/TESTING.md`](docs/TESTING.md) | Test strategy and suites |
| [`docs/ANDROID_TEST_PLAN.md`](docs/ANDROID_TEST_PLAN.md) | Manual Android test procedure |
| `docs/PHASE_*_REPORT.md` | Development reports for each phase |
| [`docs/submission/`](docs/submission/) | Submission, demonstration and viva preparation |
