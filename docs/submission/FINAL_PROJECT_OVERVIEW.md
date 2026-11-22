# Final Project Overview: 502 Card Battle

**Course:** Software Mobile Development (SMD). **Platform:** Android (React Native / Expo). **Status:** implementation complete; Android runtime verification, screenshots and recording are still to do (see [FINAL_SUBMISSION_CHECKLIST.md](FINAL_SUBMISSION_CHECKLIST.md)).

## What it is

An offline, single-player version of the card game **502** for Android. One human plays against 1–5 rule-based computer opponents over several rounds:
- Empty your hand to win a round; cards left in your hand count against you.
- Reach 502 points and you're eliminated; the last player standing wins.

## Objective

Build a complete, correct and maintainable mobile game:
1. Implement every official rule (verified from 502-game.vercel.app). Wherever the official rules are silent, use an explicit, approved project decision (`docs/GAME_RULES.md`: R-xx are official, D-xx are approved decisions).
2. Keep the game logic in a pure, deterministic, heavily tested TypeScript engine, separate from the UI.
3. Deliver a polished, accessible app: setup, an interactive table, bots, results, elimination, Watch/Skip, history and resume.

## Delivered

| Area | Delivered |
|---|---|
| Game engine | Cards, seeded shuffle, dealing, legal-move validation, every special card, penalties, running out of cards, round end, scoring, elimination, next-round starter, placements |
| Bots | A rule-based strategy; a headless runner; Watch and Skip to Result (proven identical) |
| App | Home, New Game, Game Table, Round Results, Match Results, Match History and details, How to Play |
| Persistence | Autosave and Resume, match history (AsyncStorage), robust to damaged data |
| Quality | 418 automated tests in 33 suites, including a 1,000-match simulation and an end-to-end run through the real app. Strict TypeScript; lint; `expo-doctor` 20/20 |

## Development process

The work went phase by phase, each with explicit approval, a report and commits:

| Phase | Work |
|---|---|
| 0 | Discovery and planning |
| 1 | Expo foundation |
| 2 | Cards |
| 3 | Round engine |
| 3A | Independent engine audit |
| 4 | Scoring and match progression |
| 5 | Bots and runner |
| 6–7 | The app |
| 8 | Stabilization |
| 9 | Final audit |
| 10 | Submission preparation |

Each phase has a report in `docs/PHASE_*_REPORT.md`.

## Honest limitations

- **The app has not yet been run on an Android device or emulator.** Only automated tests and an Android bundle compile were possible here.
- No settings screen; minimal animation; one bot difficulty; local storage only.
- Two unused template packages (`react-native-reanimated`, `react-native-worklets`) are pending removal approval.

## Where to look

- **Code:** `src/engine/` (rules), `src/bots/` (AI and runner), `src/state/` (app state), `src/services/` (storage), `app/` (screens), `src/components/` (UI).
- **Explanations:** [ARCHITECTURE_EXPLANATION.md](ARCHITECTURE_EXPLANATION.md), [SOURCE_CODE_VIVA_GUIDE.md](SOURCE_CODE_VIVA_GUIDE.md), [VIVA_QUESTIONS_AND_ANSWERS.md](VIVA_QUESTIONS_AND_ANSWERS.md), [VIVA_CHEAT_SHEET.md](VIVA_CHEAT_SHEET.md).
- **Demonstration:** [GAMEPLAY_DEMONSTRATION_SCRIPT.md](GAMEPLAY_DEMONSTRATION_SCRIPT.md).
