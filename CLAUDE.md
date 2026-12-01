# CLAUDE.md — 502 Card Battle

A university SMD course project: an offline single-player **502** card game for Android. Built with **Expo + React Native + TypeScript**. It's an original implementation of the game described at https://502-game.vercel.app/ and does not copy the website.

## Current phase

**Phases 0–10 are complete** (8: stabilization, 9: release audit, 10: submission package in `docs/submission/`). Android device testing, screenshots and the gameplay recording are still manual tasks for the student (reports in `docs/PHASE_N_REPORT.md`, plus `PHASE_3A_AUDIT_REPORT.md`). **The next phase has NOT been approved.**
Each phase needs explicit student approval before any work starts. Never start the next phase on your own.

Decision status is in `docs/GAME_RULES.md` §4.3:
- **Official rules:** the R-xx entries (from the website).
- **Approved project decisions:** D-01, D-03–D-09, D-12–D-15, D-16a–D-16d, D-17–D-25.
- **Proposed (NOT approved):** none at present.

Implement only R-xx rules and approved D-xx decisions. Don't implement any mechanic that depends on a proposed decision.

**Exhaustion terms (D-16/D-17) use these exact names in code:**
- `drawable = drawPile.length + max(0, discardPile.length − 1)` (`drawableCountOf`).
- `consecutiveNoProgressCount`: never `passCounter` or `consecutivePasses`.
  - **+1** on PASS or a zero-card penalty acceptance.
  - **Reset to 0** on any card played or at least one card drawn.
  - **Unchanged** on a skip acceptance.
- When it equals the number of active players, the round ends with outcome `{ reason: 'BLOCKED', winnerId: null }`. This is provably unreachable in valid play (GAME_RULES §4.2.4a) and exists as a defensive guarantee.
- Every penalty draw logs `PENALTY_DRAWN { required, drawn, forgiven }`.

## Phase workflow

| Phase | Scope | Status |
|---|---|---|
| 0 | Discovery, rule verification, planning docs | ✅ |
| 1 | Expo SDK 58 foundation, tooling, theme, navigation with placeholder screens | ✅ |
| 2 | Card domain: cards, seeded shuffle, dealing, card integrity | ✅ |
| 3 | Core round engine: legal moves, turns, all special cards, penalties, exhaustion, blocked rounds, round-end state, simulations | ✅ |
| 4 | Round scoring, cumulative totals, 502 elimination with protection, D-14 starter, placements (D-25), D-21 pending state, match simulations | ✅ |
| 5 | Bot decision engine (`src/bots/strategy.ts`), headless runner (`runner.ts`), D-21 Watch/Skip execution (`watch.ts`), 1,000-match simulation | ✅ |
| 6 + 7 | Playable app: setup, table, bot turns, results, Watch/Skip, replay, local history and resume (AsyncStorage) | ✅ |
| 8–10 | Stabilization, release audit, submission package; final audit (Dec 2026): SDK patch alignment, critical advisory fixed, unused Reanimated removed | ✅ |
| later | Not scheduled. Open items: Android device testing, screenshots, gameplay recording | The student sets the order and scope per phase brief |

At the end of each phase: summarise the changes, list the files, report test results honestly, then **stop and wait for approval**.

## Development restrictions

- Don't install, upgrade or remove packages, or change global or system settings, without approval for the current phase.
- Don't add a dependency unless it's listed in `docs/ARCHITECTURE.md` §1, or the student has approved it.
- Never commit secrets (Firebase config with keys goes in `.env` / `app.config` extras and stays out of git if private).
- Online multiplayer, rooms, chat, voice and login UI are **out of scope** (see `docs/REQUIREMENTS.md` §4).

## Rule-verification policy

- `docs/GAME_RULES.md` is the authoritative rule spec. **R-xx** rules are official. **D-xx** rules are project decisions.
- The official site is the primary reference for mechanics. Course assignment requirements override it where they're explicit.
- **Never invent an "official" rule.** If something isn't specified, add a D-xx entry with a rationale and ask for approval.
- Any code that implements a rule must reference its ID in a test name (e.g. `R-10`, `D-03`).

## Architecture rules

- `src/engine/` is **pure TypeScript**: no React/RN/Expo imports, no `Math.random` (use the seeded RNG in `random.ts`), and no mutation of its inputs. **ESLint enforces this.**
- Pile convention: **the top is the last array element.** Card definitions (suits, ranks, names, symbols) live only in `src/engine/`. UI code imports them from `@/engine`.
- Expected failures return `Result<T, E>` with a typed `code`. Throwing is reserved for programmer errors, such as a bad Rng.
- `rules.getLegalActions` is the **single source of truth** for legality. The UI, bots and `applyAction` all use it.
- State changes only via `engine.applyAction` through `GameContext`'s reducer.
- Bots must choose only from `getLegalActions`. They may read public info only (card counts, top card, scores), never opponents' hands.
- Gameplay must never depend on Firebase or the network.

## App layer (Phases 6–7)

- `src/state/gameStore.ts` is a **pure reducer** (`START`, `HUMAN_ACTION`, `BOT_STEP`, `NEXT_ROUND`, `WATCH`, `SKIP`, `RESTORE`, `CLEAR`) that only calls engine and bot APIs. `GameContext.tsx` owns the side effects: restore and autosave of the active game, saving the history record once per match id, and bot pacing (`useBotTurns`).
- Screens read legality only from `getLegalActions`. They never decide rules or compute scores.
- `src/services/` (`storage.ts`, `historyStore.ts`, `activeGameStore.ts`): AsyncStorage calls never throw, loaded data is validated, and history saves are idempotent.
- UI pacing lives in `src/state/config.ts`. Tests mock it to 0. Note that `renderRouter` installs Jest **fake timers**, so advance them in router-based tests.

## Coding standards

- TypeScript `strict: true`. No `any` in engine or bot code. Prefer discriminated unions.
- Function components and hooks only. Memoise heavy lists (the hand, seats).
- Naming: `PascalCase` for components and types, `camelCase` for functions and variables, and kebab-case route files in `app/`.
- Keep screens thin and put logic in the engine, state or services layers.
- Every interactive element needs an `accessibilityLabel` and a touch target of at least 44 dp.
- Service calls return typed results and never throw into the UI.
- Tests: Jest (`jest-expo`) and React Native Testing Library. Engine tests build exact states with `makeState` and apply actions with `act` (`tests/engine/helpers.ts`), which asserts `validateGameState` after every action.
- Engine API: matches go through `createMatch`, `applyMatchAction`, `startNextRound` and `resolveHumanElimination` (`match.ts`); rounds through `createInitialRound` / `applyAction`. All return `Result`. Card values come only from `scoring.ts › cardPoints`. Legality comes only from `checkAction` / `getLegalActions` (`src/engine/rules.ts`).

## Commands

```powershell
npm start               # = npx expo start (scan the QR code with Expo Go on Android)
npm run android         # start and open on a connected device/emulator
npm test                # Jest (jest-expo preset), tests in tests/**/*.test.ts(x)
npm run test:coverage   # with coverage
npm run typecheck       # tsc --noEmit (run `npm start` once first to generate typed routes)
npm run lint            # expo lint (ESLint flat config + Prettier)
npm run format          # prettier --write .
npm run check           # typecheck + lint + test (run before every commit)
npx expo-doctor         # dependency/config health check
```

## Expo / tooling conventions (SDK 58)

- **Expo SDK 58** (RN 0.88, React 19.3, TypeScript 6). Expo changes between SDKs, so check the versioned docs at `https://docs.expo.dev/versions/v58.0.0/` rather than relying on memory.
- **Always add packages with `npx expo install <pkg>`.** For dev deps, run it from Bash as `npx expo install <pkg> -- --save-dev`, because PowerShell drops the bare `--`.
- Keep `react-dom` pinned to the same version as `react`. expo-router's peer dependencies need it, and removing it breaks npm resolution.
- Routes live in **root `app/`**, not the template's `src/app/`. Non-route code goes in `src/`, imported via `@/…`. Never put tests inside `app/`.
- Tests live in `tests/`, mirroring the source layout. **React Native Testing Library v14 is async**: `await render(...)` and `await fireEvent.press(...)`.
- For navigation tests, use `renderRouter` / `testRouter` from `expo-router/testing-library`.
- `ios/` and `android/` are generated (CNG) and git-ignored. Never edit them by hand.

## Environment notes (Windows, verified 2026-11-22)

- Node 24.11.0, npm 11.18.0, Git 2.51, Java 21.0.8 (system), Android SDK at `%LOCALAPPDATA%\Android\Sdk` (`ANDROID_HOME` set), Android Studio installed.
- **No AVD (emulator image) is configured and no device is connected** (re-checked in Phase 1). The app has not run on Android yet.
- `JAVA_HOME` is not set, and Android Studio's bundled JBR is JDK 25. This only matters for local native builds (`expo run:android`), not for Expo Go.
- The project path contains a space (`D:\7th Sem\...`). Always quote paths in commands.
