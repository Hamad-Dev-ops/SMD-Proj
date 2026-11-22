# Phase 8 Report: Android Runtime Testing, Bug Fixing and Stabilization

**Date:** 23 November 2026. **Baseline:** `eaaa6a3` (clean, `main`, 407 tests passing).

## 1. Android environment

| Item | Status |
|---|---|
| Android SDK | Present (`ANDROID_HOME`). Platforms 35/36/36.1, build-tools 35–37, NDK 27.1 |
| ADB | 1.0.41. **No device connected** |
| AVDs | **None** (`emulator -list-avds` is empty) |
| System images | **None installed** (`system-images` is empty) |
| Java | 21.0.8 on PATH. `JAVA_HOME` unset (only matters for local native builds) |
| Expo config | `app.json`: name "502 Card Battle", package `com.smd.cardbattle502`, portrait, dark UI. No `android/` folder (Continuous Native Generation) |
| Dependencies | Expo SDK 58. `expo-doctor` 20/20 |

To keep the environment unchanged, I didn't download a system image (about 1.5 GB) or create an AVD. The steps for both are in [ANDROID_TEST_PLAN.md](ANDROID_TEST_PLAN.md) §1.

## 2. Android runtime testing

**Not performed.** No emulator or device was available. **The app has still never been launched on Android.**

[ANDROID_TEST_PLAN.md](ANDROID_TEST_PLAN.md) now contains a reproducible manual procedure: 21 cases covering the 18 required areas, plus Android back and a small-screen pass. I checked that every case can be reached through the existing UI.

## 3. Automated verification

| Check | Baseline | After Phase 8 |
|---|---|---|
| Jest | 407 / 407 (31 suites) | **418 / 418 (33 suites)**: +11 regression tests, no regressions |
| `tsc --noEmit` | 0 errors | 0 errors |
| `expo lint` | 0 problems | 0 problems |
| `expo-doctor` | 20/20 | 20/20 |
| `expo export --platform android` | Bundle compiled (2.6 MB) | Bundle compiled |

A **compiled Android bundle is not a launched Android app**. It proves the JavaScript compiles for Android. It does not test native rendering, gestures or device behaviour.

## 4. Defects found by inspection, and fixes

All four were found by code inspection and layout arithmetic against common Android screen sizes. They were not seen on a device.

| # | Problem | Files | Fix | Regression test | Commit |
|---|---|---|---|---|---|
| 1 | **The table clipped its controls on small screens.** It used a non-scrolling `Screen`. On a 360×640 dp phone (about 560 dp below the header), the seats, the centre (minimum 200 dp), the feed and the hand area (about 245 dp) add up to more than 630 dp, so the action buttons and "Leave table" were cut off | `src/components/ui/Screen.tsx`, `app/game.tsx` | Scrollable screens use `flexGrow: 1` content, so they fill tall screens and scroll on short ones. The table now scrolls. The centre minimum is 170 dp | `game.test.tsx` "small-screen layout" | `817af01` |
| 2 | **Hand cards became too narrow to tap.** The overlap was capped at 55% of the card width, so with 15 or more cards on 360 dp only about 26 dp of each card showed | `src/components/game/Hand.tsx` | Overlap capped so at least 36 dp of every card is visible (`handLayout()`). Larger hands scroll | `tests/components/Hand.test.ts` (7) | `d9a8adc` |
| 3 | **The first tap with the keyboard open was swallowed.** Scrollable screens defaulted to `keyboardShouldPersistTaps="never"`, so on New Game a button tap while editing a name only closed the keyboard | `Screen.tsx` | `keyboardShouldPersistTaps="handled"` | `setup.test.tsx` | `a71caaa` |
| 4 | **The Android status bar wasn't dimmed behind modals.** Transparent modals don't draw under the status bar without `statusBarTranslucent` | `SuitPickerModal.tsx`, `ConfirmDialog.tsx` | `statusBarTranslucent`, plus testIDs | `tests/components/modals.test.tsx` (2, which also check that Android back closes each modal) | `aec1b99` |

**Reviewed with no change needed:**
- Android back on the table is intercepted and asks for confirmation. Modals close on back.
- On the results screens, back returns Home with the match saved, and Resume returns to the right screen.
- Opponent names are truncated to one line, and feed lines are single-line.
- Card faces scale with the card width.
- Expo's default soft-keyboard mode is resize, so name fields can be scrolled into view.
- Bot timers stop when the table unmounts.

No game rules, engine or bot code changed, and no screens or features were added.

## 5. Remaining limitations

- **No Android launch yet.** Native rendering, real touch, performance, back gestures, app lifecycle and AsyncStorage on a device all remain unverified until the test plan is run.
- Fixes 1–4 are based on layout analysis. They should be confirmed visually on a small device (test plan case 21).
- The app icon and splash screen are still the template's generic artwork. This is scheduled for Phase 9 (release preparation).

**Commits:** `817af01`, `d9a8adc`, `a71caaa`, `aec1b99`, plus this report's commit.
