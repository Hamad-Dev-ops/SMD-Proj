# Phase 0 Report — 502 Card Battle

**Date:** 22 November 2026. **Phase:** 0 (discovery and planning only). **Status:** awaiting approval.

Related documents:
- [GAME_RULES.md](GAME_RULES.md)
- [REQUIREMENTS.md](REQUIREMENTS.md)
- [ARCHITECTURE.md](ARCHITECTURE.md)
- [TESTING.md](TESTING.md)
- [../CLAUDE.md](../CLAUDE.md)

## 1. Environment inspection (read-only commands; nothing was installed)

| Tool | Detected version/status | Requirement | Result |
|---|---|---|---|
| Working directory | `D:\7th Sem\SMD\Project`. It was empty and is not a git repo | Clean folder for a new project | ✅ OK. The path contains a space, so we must quote it |
| Node.js | v24.11.0 | An active/maintenance LTS supported by current Expo (Node 20+/22+/24 LTS) | ✅ OK. We'll confirm against the SDK's release notes in Phase 1 |
| npm / npx | 11.18.0 / 11.18.0 | Bundled with Node | ✅ OK |
| Git | 2.51.0.windows.2 | Any recent | ✅ OK. The repo isn't initialised yet (planned for Phase 1) |
| Claude Code | 2.1.226 | — | ✅ OK |
| Java (PATH) | Oracle JDK 21.0.8 LTS (`javac` 21.0.8) | Needed only for local native Android builds. React Native docs recommend JDK 17. Recent Gradle versions run on 17–21 | ⚠️ Probably works. Not needed for Expo Go |
| JAVA_HOME | **Not set** | Gradle prefers it for local builds | ⚠️ Set it later only if local builds are needed |
| Android Studio | Installed at `C:\Program Files\Android\Android Studio` (build AI-261.26222.65). Bundled JBR = OpenJDK 25.0.2 | Optional, for emulator/SDK management | ✅ Installed. ⚠️ JDK 25 may be too new for the project's Gradle, so prefer JDK 17/21 for builds |
| Android SDK | `ANDROID_HOME=C:\Users\Administrator\AppData\Local\Android\Sdk`. Platforms 35, 36, 36.1. Build-tools 35.0.0–37.0.0. NDK 27.1.12297006. cmdline-tools latest. CMake present | API 35/36 for current Expo SDKs | ✅ OK |
| ADB | 1.0.41 (platform-tools 37.0.0), on PATH | Device/emulator connection | ✅ Installed. ⚠️ **No devices attached** |
| Emulator | Binary present and on PATH. `emulator -list-avds` returned **no AVDs** | One AVD, or a physical phone with Expo Go | ❌ **Missing: create an AVD or connect a phone** |
| ANDROID_SDK_ROOT | Not set | Deprecated. `ANDROID_HOME` is enough | ✅ OK |
| EXPO_TOKEN / FIREBASE_TOKEN | Not set (values never displayed) | Not needed now | ✅ OK |

Side effect: running `adb devices` started the ADB server daemon (a user-level process). Nothing else changed.

**Assessment.** The toolchain is suitable for a current Expo project developed with **Expo Go**. The only blocker for on-device testing is the missing AVD or physical device. Local native builds would need the JDK question settled (JDK 17/21 and `JAVA_HOME`). An EAS cloud build avoids that question entirely.

## 2. Rule-verification findings

All six official pages loaded with real content: `/`, `/rules`, `/faq`, `/strategy`, `/house-rules`, `/score-calculator`. The full table is in [GAME_RULES.md](GAME_RULES.md) §2.

**Confirmed by the official sources**
- 2–6 players, one 52-card deck with no jokers, 7 cards each, and a neutral starting card (2/J/any Ace/7♥ go to the bottom).
- Match by suit or value, or draw 1. A drawn card can't be played until your next turn. You may draw even if you hold a playable card.
- **Jack:** wild, and you name a suit. It can't cancel a penalty.
- **7♥:** wild, and ends the round with you as winner. **Your remaining cards are still scored.** You're **protected from elimination only for that round**.
- **2:** draw 2, stacks +2. *Only a 2 answers a 2.*
- **A♠:** draw 5, passed by any other Ace, **fixed at 5**. *Only an Ace answers it.*
- **8:** skip, and can be countered with an 8, which moves the skip on. A skipped player doesn't draw.
- A pending penalty pauses normal play.
- If your final card is a 2 or the A♠, the next player draws with no chance to answer.
- Points: 7♥ and A♠ = 100. 2, 8, J = 30. Other Aces = 20. 10/Q/K = 10. Others = 5.
- Elimination at **≥ 502**, checked after each round. Several players can go out at once. If nobody would remain, the lowest total wins.
- The next round starts with the player who scored fewest last round. A reshuffle of the discard pile (minus the top card) happens when the draw pile runs out.

**Contradictions found in the official text**
1. The 7♥ "at any time" conflicts with the statement that the 7♥ "cannot cancel a pending penalty" → **D-01**.
2. "The last round's winner always starts" isn't always true, because a 7♥ winner may not have the fewest points → **D-14**.
3. Round-winner protection vs "lowest total wins if nobody remains": every officially defined round ending has a winner, so the two can conflict → **D-13**.

**Not documented (decisions needed):** D-03 to D-09, D-12, D-15 to D-22. With the three contradictions above (D-01, D-13, D-14), the full set is D-01, D-03–D-09 and D-12–D-22. See [GAME_RULES.md](GAME_RULES.md) §4.

> **Correction (Phase 3 review, 22 Nov 2026):** this list originally left out D-09. The authoritative register, with approval status, is now [GAME_RULES.md §4.3](GAME_RULES.md). D-16 has since been split into D-16a–D-16d, and D-23 was added in Phase 2.

## 3. Technical recommendations

- **Expo** (latest stable SDK at Phase 1 time) + **TypeScript strict** + **expo-router**.
- **A pure TypeScript engine**, with `useReducer` + Context. No Redux.
- **Reanimated** for animations. It ships with the Expo template, so we keep it.
- **AsyncStorage** for settings and local history.
- **jest-expo + React Native Testing Library** for tests.
- **Firebase JS SDK** (bonus only), with anonymous auth and a `users/{uid}/games` collection. Local history stays the source of truth.
- Gesture Handler, haptics and custom fonts are optional or deferred.

The details are in [ARCHITECTURE.md](ARCHITECTURE.md).

## 4. Risks

| Risk | Impact | Mitigation |
|---|---|---|
| Rule ambiguity, or a supervisor who disagrees with a D-xx decision | Rework | Approve the D-xx decisions before Phase 2. Isolate each in one engine function, with named tests |
| Official site changes (it's dated 6 Nov 2026) | Rules drift | Record the research date. GAME_RULES.md is our frozen spec |
| No emulator or device | Can't run the app | Create an AVD in Android Studio, or install Expo Go on a phone (same Wi-Fi, or tunnel mode) |
| Reanimated major-version changes (New Architecture / worklets) | Build errors | Use the versions the template pins. Run `npx expo install --check` |
| JDK mismatch (JAVA_HOME unset, JBR 25) | Local `run:android` builds fail | Use Expo Go for development and EAS Build for the APK. Set JDK 17/21 only if local builds are required |
| Firebase Auth persistence in React Native | Users lose their anonymous identity | Use `initializeAuth` with `getReactNativePersistence(AsyncStorage)`. It's a bonus and can fail without consequence |
| Path with a space | Script or tool failures | Quote paths. If tools break, move the project to a path without spaces |
| Layout for a 6-player table and large hands on small screens | UX issues | Compact seat chips, a horizontally scrollable or fanned hand, and early testing at 360 dp |
| Bot loops or stalls | Game hangs | Bots use only legal actions. The fallback is the first legal action. Simulation tests have step caps. D-16d (approved) covers deadlock |

## 5. Outstanding questions (student/supervisor approval required)

> **Status update (Phase 3 review):**
> - **Approved:** D-01, D-03, D-04, D-05–D-08, D-15, D-16a–d, D-17, D-18, D-23 and D-24.
> - **D-16/D-17:** approved in revised form ([GAME_RULES.md §4.2](GAME_RULES.md)). This answers question 6 below, and Option A was chosen for the blocked round.
> - The remaining questions about D-12–D-14, D-21 and D-22 are still open.
>
> This list never covered every decision: D-05–D-09, D-17, D-19 and D-20 had no question here. The complete list is in GAME_RULES.md §4.3.

1. Approve or amend **D-01**: the 7♥ can't be played while a penalty or skip is pending.
2. Approve **D-03**: the Jack's suit persists until a card is played over it.
3. Approve **D-04**: a starting 8 has no skip effect.
4. Approve **D-12 / D-13**: joint winners on tied lowest totals, and round-winner protection takes precedence over the tie-break.
5. Approve **D-14 / D-15**: the next-round starter tie-break, and that the human starts round 1.
6. Approve **D-16**: the safeguard for exhausting both piles (partial or forgiven draws, blocked round).
7. Approve **D-21**: when the human is eliminated, offer Watch or Skip to result.
8. Approve **D-22**: no house-rule variants in the MVP.
9. Is the Firebase bonus definitely wanted? Does the course require a specific auth method, or is anonymous auth acceptable?
10. Deliverable format: is a debug APK, an EAS build, or an Expo Go demo acceptable for grading?
11. Will you test on a physical phone (Expo Go) or an emulator? If an emulator, create an AVD in Android Studio (e.g. Pixel 7, API 35/36).

## 6. Proposed roadmap

| Phase | Deliverable | Exit criteria |
|---|---|---|
| 1 | `git init`, `create-expo-app` (TypeScript, expo-router), prune the example code, add Jest + RNTL, theme tokens, and 9 placeholder routes | The app launches in Expo Go on Android. `npm test`, `tsc` and lint pass |
| 2 | Engine (`src/engine/*`) with tests written first | All engine suites in TESTING.md §3 pass, with ≥ 90% coverage |
| 3 | Bots with a 500-game simulation | Zero illegal actions or invariant failures |
| 4 | GameContext and the main table UI with the suit picker | A full round is playable on a device |
| 5 | Round/final results, elimination, replay | A full game is playable to a winner |
| 6 | AsyncStorage history and settings, Rules and Settings screens | Data persists across restarts. Works offline |
| 7 | Animations, accessibility, polish | Manual checklist (TESTING.md §8) passes |
| 8 | Firebase bonus | Cloud history works. Offline play is unaffected |
| 9 | Hardening, APK, final report | All acceptance criteria are met |

## 7. Files created in Phase 0

- `CLAUDE.md`
- `docs/GAME_RULES.md`
- `docs/REQUIREMENTS.md`
- `docs/ARCHITECTURE.md`
- `docs/TESTING.md`
- `docs/PHASE_0_REPORT.md`

No application code, packages, Expo project, Firebase project or git repository was created.
