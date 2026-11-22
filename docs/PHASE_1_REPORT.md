# Phase 1 Report: Expo Foundation, Project Setup and Navigation

**Date:** 22 November 2026. **Status:** complete, awaiting approval. **Foundation commit:** `019ee43`.

## 1. Environment and compatibility findings

| Check | Result |
|---|---|
| Working directory | `D:\7th Sem\SMD\Project` (it held only the Phase 0 docs). No nested project was created |
| Node / npm | v24.11.0 / 11.18.0 |
| Latest stable Expo SDK | **58** (`expo@58.0.26`, npm `latest` tag on 22 Nov 2026). Its `engines.node` is `^22.13.0 \|\| ^24.3.0 \|\| ^26.0.0 \|\| >=27.0.0`, so **Node 24.11 is supported**. No Node change was needed |
| Expo Go | Expo Go supports the latest SDK. Every dependency is either in the Expo Go bundle or pure JavaScript, so **no development build is required** |
| Java / Android SDK | Unchanged from Phase 0: JDK 21 on PATH, `JAVA_HOME` unset, SDK platforms 35/36/36.1. Not needed for Expo Go |
| Device / emulator | **No device attached and 0 AVDs** (re-checked) |
| `npx expo-doctor` | **20/20 checks passed** |

**Compatibility risks found and how they were handled**
1. Removing `react-dom` (web-only) broke npm resolution. expo-router's Radix dependency then pulled `react-dom@19.3.1`, which conflicts with `react@19.3.0`. Fix: keep `react-dom@19.3.0` pinned. This is now documented in CLAUDE.md.
2. In PowerShell, `npx expo install … -- --save-dev` drops the `--`, so the dev tools went into `dependencies`. Fix: moved them by hand and used Bash for the rest. This is documented too.
3. React Native Testing Library 14 has an **async** API (`await render`, `await fireEvent`). My first test run failed until the tests were updated.
4. `npm audit` reports 22 moderate advisories in transitive dev and tooling packages. I didn't run `audit fix --force`, because it would break SDK version alignment. Re-check this after any SDK patch update.

## 2. Expo SDK and dependency versions

The full table is in [ARCHITECTURE.md §1.1](ARCHITECTURE.md). In summary:
- **Runtime:** expo ~58.0.26, react 19.3.0, react-native 0.88.1, expo-router ~58.0.32, reanimated 4.7.1 + worklets 0.13.0, screens ~4.30.1, safe-area-context ~5.11.1.
- **Dev:** typescript ~6.0.3, jest ~30.5.2, jest-expo ~58.0.15, @testing-library/react-native ^14.1.0, eslint ^9.39 + eslint-config-expo ~58.0.4, prettier ^3.10.

**Template packages removed:** @expo/ui, expo-device, expo-font, expo-glass-effect, expo-image, expo-symbols, expo-web-browser, react-native-web, react-native-gesture-handler. I also removed the template's tabs demo, Expo/React logo images, `scripts/reset-project.js`, `AGENTS.md` (its guidance was folded into CLAUDE.md), and the template's `.claude/settings.json`, which would have enabled a plugin.

## 3. Project structure

```
app/                  _layout, index, setup, game, suit-select, round-results,
                      final-results, history/index, rules, settings
src/components/ui/    AppText, Button, Panel, Screen
src/components/cards/ CardBack, CardSlot
src/theme/            colors.ts, index.ts (spacing, radius, typography, shadow, MIN_TOUCH)
tests/                navigation.test.tsx, theme.test.ts, components/, screens/
assets/images/        app icon, adaptive icon layers, splash
docs/                 Phase 0 docs + this report
```

How this differs from the brief's example list, and why (also recorded in ARCHITECTURE.md §2):
- **Root `app/` instead of the SDK 58 template's `src/app/`.** It matches the brief and the architecture doc, and it's still supported.
- **`src/theme/` and `src/state/` instead of `src/constants/` and `src/context/`.** The brief allowed "or the documented directory".
- **`src/types/` and `src/utils/` not created.** Engine types belong in `src/engine/types.ts`, and nothing generic needs `utils/` yet. Git doesn't track empty folders, so placeholder folders would need dummy files.

## 4. Navigation implementation

- There is one native **Stack** (`app/_layout.tsx`) with a themed header: navy background, gold back button.
- **Home** has no header. Game, Round Results and Final Results hide the back button and disable the back gesture, so leaving a game must be explicit. Game has a "Quit to Home" button with a confirmation dialog.
- **Suit Selection** is a `transparentModal` route over the table.
- Flows that work:
  - Home → Setup / History / Rules / Settings.
  - Setup → Game, passing `opponents` as a route parameter.
  - Game → Suit picker → back.
  - Game → Round Results → Final Results.
  - Final Results → Play Again (`dismissTo('/setup')`) or Home (`dismissTo('/')`).
  - History's empty state → Setup.
- Typed routes are enabled, so `tsc` rejects any path that isn't a real route.
- The buttons on the Game screen are placeholder links ("Suit picker", "End round") so the flow can be reviewed. They'll be replaced by real game events in Phase 4.

## 5. Theme and reusable components

- **Palette "Midnight Felt & Gold"** (`src/theme/colors.ts`): navy `#0B1626`, felt `#0F3B2E`, gold `#D4AF37`, ivory text `#F5EFE0`, card face `#FAF6EC`, suit red `#B3261E` and black `#1B1B1F`. An automated test checks that every text/background pair has a **WCAG AA contrast of at least 4.5:1**.
- **Tokens:** a 4-pt spacing scale, radius, serif display typography (system serif, no font package), card shadow, `MIN_TOUCH = 48`, and `MAX_CONTENT_WIDTH = 520` so layouts stay readable on large screens.
- **Components:**
  - `AppText`: variants and tones.
  - `Button`: primary gold, secondary outline, ghost and danger variants. It has an accessibility role and label, a disabled state and a pressed animation.
  - `Panel`: a raised surface with an optional gold highlight.
  - `Screen`: safe area, navy or felt background, optional scroll, centred column.
  - `CardBack`: navy and gold with a "502" monogram, 5:7 ratio.
  - `CardSlot`: a dashed empty pile.
- **Each screen has its own layout:**
  - Home: fanned card backs and a hero title.
  - Setup: name field, opponent stepper (1–5), seat preview.
  - Game: felt table with opponent seats, draw and discard piles, and a hand tray.
  - Suit picker: a modal with four ivory suit tiles.
  - Round Results: score table and a progress bar toward 502.
  - Final Results: champion banner.
  - History: empty state.
  - Rules: section panels.
  - Settings: toggle rows and the app version.

## 6. Git

- `git init -b main`.
- `.gitignore` covers node_modules, `.expo/`, `dist/`, the generated `android/` and `ios/`, keystores and signing keys, `.env*`, Firebase config files, coverage, logs, `.claude/settings.local.json` and Windows files (Thumbs.db, Desktop.ini).
- `.gitattributes` normalises line endings to LF.
- Before the commit I confirmed no secret-like files were staged.
- **Commit `019ee43`:** "chore: Phase 1 Expo foundation (SDK 58, Expo Router, theme, tests)". This report and its doc updates are a second commit.
- No GitHub repository was created.

## 7. Commands executed (main ones)

```
npm view expo dist-tags / engines           # SDK and Node compatibility
npx create-expo-app@5.0.0 card502 --template default --no-install   # in the scratchpad, then selected files copied in
npm install
npx expo install jest-expo jest @types/jest eslint-config-expo …      # SDK-matched versions
npx expo install @testing-library/react-native eslint prettier eslint-config-prettier eslint-plugin-prettier -- --save-dev
npx prettier --write app src tests eslint.config.js
npx tsc --noEmit ; npx expo lint ; npx jest
npx expo-doctor
npx expo export --platform android --output-dir <scratchpad>          # Android bundle build check
CI=1 npx expo start --offline (75 s)                                  # Metro startup + typed-route generation
adb devices ; emulator -list-avds
git init -b main ; git add -A ; git commit
```

## 8. Test results

| Check | Result |
|---|---|
| `npm test`: 4 suites | **25/25 passed** |
| `navigation.test.tsx` | 13 tests: all 9 routes open without crashing at the correct path. Home → Setup/History/Rules/Settings. Setup → Game with `opponents=3`, showing 3 bot seats. Game → Suit picker → Game. Game → Round → Final → Home |
| `components/Button.test.tsx` | 2 tests: role and label, press handling, disabled state |
| `screens/setup.test.tsx` | 1 test: opponent count clamps at 1–5 (FR-02) |
| `theme.test.ts` | 9 tests: WCAG AA contrast |
| `npx tsc --noEmit` (strict, `noUncheckedIndexedAccess`, typed routes) | **0 errors** |
| `npx expo lint` (ESLint + Prettier, `no-explicit-any` = error) | **0 problems** |
| `npx expo-doctor` | **20/20 passed** |
| `npx expo export --platform android` | **Succeeded.** The Hermes bundle is 2.5 MB |
| `npx expo start` | **Metro started** (`packager-status:running`) with the React Compiler enabled |

## 9. Device / emulator verification status

| Category | Items |
|---|---|
| ✅ Done | Type check, lint, unit/component/navigation tests (rendered in the Jest RN environment), dependency health, **Android JS bundle compiles**, Metro dev server starts |
| ❌ Could not be performed | Launching on Android: **no physical device connected and no AVD exists** |
| 📱 Needs a device or emulator | Visual check of layouts at 360–480 dp, safe areas and status bar, native stack animations, the transparent modal appearance, the Quit confirmation dialog, splash and icon, TalkBack |

**The app has not run on Android yet.** To verify it, do either of these:
- Install **Expo Go** (SDK 58) on an Android phone, run `npm start` and scan the QR code. The phone and PC must be on the same Wi-Fi; otherwise use `npx expo start --tunnel`.
- Or create an AVD in Android Studio (Device Manager → Pixel, API 35/36), start it, then run `npm run android`.

## 10. Known issues

- **Not yet verified on a device** (§9).
- The app icon and splash are still the template's generic Expo artwork, recoloured only through the background colours. Original 502 artwork is planned for Phase 7.
- The Rules screen has headings and a one-line summary per section. The full text comes in Phase 6.
- Settings toggles and the Setup name aren't saved. Persistence comes in Phase 6.
- 22 moderate `npm audit` advisories in transitive tooling (§1).
- The display font is the system serif (Android `serif`), which varies by device. A custom font would need `expo-font` again, and that needs approval.
- `app.json` sets `userInterfaceStyle: "dark"`. The app is dark-only by design.

## 11. Recommended next phase

**Phase 2: card domain, deck, shuffling, dealing.** This means pure TypeScript in `src/engine/`: card types, classification helpers, a seeded PRNG with Fisher–Yates shuffle, a deck factory, dealing with the neutral-starting-card rule (R-05, which is confirmed), and an integrity validator. It uses only *confirmed* rules, so no D-xx approval is needed.

Before Phase 3, approval is still needed for the D-xx decisions in [GAME_RULES.md](GAME_RULES.md) §4.
