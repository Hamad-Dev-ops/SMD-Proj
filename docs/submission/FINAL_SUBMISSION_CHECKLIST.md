# Final Submission Checklist

**Status as of 23 November 2026.**
- ✅ means it exists **and** was verified.
- ⚠️ means partial.
- ☐ means still to do, with the owner shown.

**Nothing has been submitted.** This list prepares the submission only.

**Important:** the official assignment brief and **evaluation rubric are not in the repository**. This checklist is based on the requirements given across the development phases. **Please provide the rubric** so it can be checked item by item; its contents haven't been guessed.

| # | Item | Status | Evidence / where | Remaining action (owner) |
|---|---|---|---|---|
| 1 | Complete source code | ✅ | `app/`, `src/`, `tests/`, configs; Git `main` is clean | — |
| 2 | `package.json` and lockfile | ✅ | `package.json` (v1.0.0, scripts), `package-lock.json` consistent (`npm ls` clean) | — |
| 3 | README | ✅ | `README.md`: overview, objective, game, tech, features, architecture, screenshots section, install, run, tests, structure, persistence, limitations, future work | Add screenshots once captured (you) |
| 4 | GitHub repository | ☐ | No remote configured | Create the repository on GitHub, then `git remote add origin <url>` and `git push -u origin main` (you) |
| 5 | Screenshots | ☐ | Capture list: `docs/screenshots/README.md` (11 required + 3 optional) | Capture on a real Android device (you) |
| 6 | Gameplay screen recording | ☐ | Script: `GAMEPLAY_DEMONSTRATION_SCRIPT.md` | Record on a real Android device (you) |
| 7 | Android runtime verification | ☐ | Plan: `docs/ANDROID_TEST_PLAN.md` (21 cases) | Run the plan on a phone or emulator and record the results (you) |
| 8 | Testing evidence | ✅ | 418/418 tests; `docs/TESTING.md`; phase reports with simulation figures | Optionally save `npm test` output or coverage HTML as an artefact (you) |
| 9 | Architecture documentation | ✅ | `docs/ARCHITECTURE.md`, `docs/submission/ARCHITECTURE_EXPLANATION.md` | — |
| 10 | Game rules and decisions | ✅ | `docs/GAME_RULES.md` (R-xx sourced, D-xx approved) | — |
| 11 | Requirements | ✅ | `docs/REQUIREMENTS.md`; compliance matrix in `docs/PHASE_9_REPORT.md` §1 | — |
| 12 | Phase reports | ✅ | `docs/PHASE_0_REPORT.md` … `PHASE_9_REPORT.md`, `PHASE_3A_AUDIT_REPORT.md` | — |
| 13 | Viva preparation | ✅ | `SOURCE_CODE_VIVA_GUIDE.md`, `VIVA_QUESTIONS_AND_ANSWERS.md`, `VIVA_CHEAT_SHEET.md` | Read and practise (you) |
| 14 | App branding | ✅ | Original icon, adaptive icon and splash; name "502 Card Battle" | Check how it looks on a device launcher (you) |
| 15 | Evaluation rubric | ☐ | Not available | **Provide the rubric** (you) |
| 16 | PDF report | ? | The requirement is unknown | Tell me if a PDF report is required and what format |
| 17 | Optional clean-up | ⚠️ | Unused `react-native-reanimated` / `react-native-worklets` | Approve removal if you want it |

**Before submitting, re-run** `npm run check`. The last result was 418 passed, 0 type errors and 0 lint problems.
