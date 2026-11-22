# Phase 4 Report: Scoring, Elimination and Match Progression

**Date:** 22 November 2026. **Baseline:** `5556a46` (Phase 3A audit). The working tree was clean on `main`.
**Commits:** 4A `47877a7` · 4B `b50896b` · 4C (this report's commit; the hash is given in the hand-off message).

## 1. Features implemented

| Stage | Feature | Rules |
|---|---|---|
| 4A | `cardPoints` / `handPoints`, the single source of card values. `scoreRound` scores each participant's own remaining hand: a player who went out scores 0, the 7♥ winner keeps their hand, and in `BLOCKED` every hand counts. Eliminated players and the piles are never scored | R-17, R-09a, D-16d |
| 4B | Cumulative totals. Elimination at 502 or more, with the round winner protected first. Several eliminations in one round. Match over when one active player remains. The lowest-total fallback with joint winners | R-18, R-19, D-13, R-21, R-20, D-12 |
| 4C | `MatchState` machine. Each round is scored automatically when it ends. D-14 next-round starter. Later rounds are dealt to active players only, with D-23 re-deal. `RoundRecord` history. `MatchResult` with D-25 competition-ranked placements. A typed D-21 `AWAITING_HUMAN_DECISION` state and the `resolveHumanElimination` boundary. Whole-match validation before and after every transition | D-14, R-23, D-25, D-21, D-15 |

The decisions approved in the Phase 4 brief (D-12, D-13, D-14 with its clarifications, D-21, D-22, and the new D-25) are recorded in `GAME_RULES.md` §4.1 and §4.3. There are no proposed decisions left.

## 2. Files

| File | Stage | Status |
|---|---|---|
| `src/engine/scoring.ts` | 4A | new |
| `src/engine/standings.ts` | 4B | new |
| `src/engine/placements.ts` | 4C | new |
| `src/engine/match.ts` | 4C | new |
| `src/engine/index.ts` | 4A–4C | modified (exports only) |
| `tests/engine/scoring.test.ts` | 4A | new |
| `tests/engine/standings.test.ts` | 4B | new |
| `tests/engine/placements.test.ts`, `match.test.ts`, `match-simulation.test.ts` | 4C | new |
| `docs/GAME_RULES.md`, `CLAUDE.md` | 4A, 4C | decisions recorded; status and API notes |
| `docs/ARCHITECTURE.md` (§3.3), `docs/TESTING.md`, `docs/PHASE_4_REPORT.md` | 4C | updated / new |

**No Phase 3 source file was modified.** `engine.ts`, `rules.ts`, `state.ts` and the rest are untouched. `createNextRoundState` reuses the exported `dealWithRedeal` and `validateGameState`. A regression test checks that match round 1 is exactly `createInitialRound`'s state.

## 3. Tests

- **New:** 32 in scoring, 22 in standings, 8 in placements, 22 in match and 4 match-level simulation tests. That's **86 new tests**, for **311 in total, all passing** (20 suites). No existing test was changed or removed.
- **Type check** (`tsc --noEmit`, strict): 0 errors. **Lint:** 0 problems.
- **Engine coverage:** 97.0% lines, 87.0% branches, 96.7% functions.
  - `placements.ts`: 100% lines.
  - `scoring.ts`, `standings.ts`: 100% lines.
  - `match.ts`: 93.7% lines. The uncovered lines are defensive validation messages and error branches for states that the transitions can't produce.
- **Engine purity:** only relative imports, and no `Math.random` calls.
- **Android bundle:** `npx expo export --platform android` succeeded.

## 4. Match simulations

**300 complete matches**: 60 for each table size from 2 to 6 players, alternating a uniform and a "shedder" policy, with D-21 choices alternating as well. Every action came from `getLegalActions`. Independent oracles in the test file re-checked the rules after every completed round and every new round:
- totals equal the previous total plus the round points;
- every active non-winner at 502 or more was eliminated, and nobody under 502 was;
- the round winner was never eliminated in the round they won;
- the next starter matched an independent D-14 implementation and is active;
- eliminated players are dealt no cards, and active players are dealt 7;
- the D-21 pending state appears exactly when the human is eliminated and the match continues;
- placements matched an independent D-25 implementation, and 1st place went to exactly the winners.

| Metric | Value |
|---|---|
| Matches completed / failures | **300 / 0** (no failing seeds) |
| Rounds played (max in one match) | 2,739 (16) |
| Step or round caps hit | **0**. The caps are 5,000 actions per round and 200 rounds per match, and no unfinished match was counted as complete |
| Protected round winners (D-13) | 336 |
| Rounds with several eliminations | 150 |
| Human-elimination decisions (D-21) | 102 |
| Matches with shared placements | 9 |
| D-12 lowest-total fallback | **0**, as expected. It is unreachable under D-13 because `BLOCKED` is unreachable |
| Watch vs Skip | Identical `result` and `players` for 40 seeds |

## 5. Limitations and open points

1. **D-21 is a boundary only.** The choice is recorded, and the match continues through the normal `startNextRound` / `applyMatchAction` loop. **No bot strategy, visible watching or headless "skip" runner exists yet.** The equal-standings guarantee holds because the engine never reads the choice. A future skip runner must use the same bot decisions as watching for this to stay true.
2. **D-12 and the R-20 fallback are defensive.** They are tested only with synthetic `BLOCKED` round scores, because they can't be reached in valid play (Phase 3A audit, §4).
3. **Long rounds remain possible** with deliberately draw-heavy play (audit M-1). The simulation policies don't do this. Bot strategy should prefer playing.
4. A `MatchState` keeps the full history and the last round state in memory. That's fine for a match of about 16 rounds at most, and persistence is a later phase.
5. There's still no on-device run (no Android device or emulator).

## 6. Confirmation of scope

**Not implemented:** bots or bot strategy, Firebase, persistence, house-rule variants (D-22), navigation, gameplay UI, animations, and the Watch/Skip UI or runners.
