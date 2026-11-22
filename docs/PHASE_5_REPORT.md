# Phase 5 Report: Bot Intelligence and Automated Match Execution

**Date:** 22 November 2026. **Baseline:** `e0bae58` (clean, `main`).
**Commits:** 5A `da6f15f` · 5B `5601578` · 5C (this report's commit).

## 1. Implemented

| Stage | What | Files |
|---|---|---|
| 5A | `chooseBotAction(state, playerId, rng, config?)` returns `{ action, reason }`. It chooses **only** from `getLegalActions`. It counters 2-stacks, A♠ penalties and skips when it can, otherwise accepts. On a normal turn it goes out, plays the 7♥ (when the rest of the hand is worth 35 or less, or an opponent has 2 or fewer cards), attacks a near-empty next player with a 2, A♠ or 8, sheds high-value cards while keeping suit depth, plays a Jack naming its strongest suit, uses the 7♥ as a last resort, and draws or passes only when nothing is playable. The seeded RNG is used only for exact ties. It refuses eliminated players, out-of-turn requests and finished rounds | `src/bots/strategy.ts` |
| 5B | `AutoSession { match, botRngState }`. `advanceSession` performs exactly one unit of progress (a bot action, the next round, or a D-21 resolution), always through the engine's APIs. `runSession` / `runMatch` take limits (`maxActions`, `maxRounds`, `maxActionsPerRound`) and return `COMPLETE`, `INCOMPLETE` (with seed, session and diagnostics) or `ERROR`. The human seat can be bot-controlled, which is how all-bot simulations run | `src/bots/runner.ts` |
| 5C | `beginWatch` with `watchStep` (one visible step per call), or `skipToResult` (runs to the end). Both resolve the D-21 decision through Phase 4's `resolveHumanElimination`, then use the same `advanceSession` with the same policy and RNG stream | `src/bots/watch.ts` |

**Also changed:**
- `src/bots/index.ts` (the barrel file).
- `eslint.config.js`: the purity rule now covers `src/bots/**`.
- Docs: `ARCHITECTURE.md` §6, `TESTING.md`, `CLAUDE.md`.

**No engine (`src/engine/`) file was modified.**

## 2. Tests

- **New:** 18 strategy tests, 15 runner tests, 6 Watch/Skip tests and 1 large simulation.
- **Total:** **351 tests, all passing** (24 suites). No existing test was changed.
- **Type check:** 0 errors. **Lint** (including purity for `src/bots`): 0 problems.

## 3. Large-scale simulation (`tests/bots/large-simulation.test.ts`)

**Setup.** Seeds 0–999 run with `humanIsBot`; the D-21 choice alternates between Watch and Skip.

**After every turn the test checks:**
- integrity;
- that the action was legal in the state before it;
- that the actor was the active current player;
- that the turn passed to the next active player clockwise;
- that totals didn't change mid-round.

**After every round it checks:**
- each score, recomputed from the finished hands with an independent card table;
- the totals;
- elimination at 502 with the winner protected;
- the D-14 starter, against an independent re-implementation;
- that only active players were dealt in.

**At the end of each match it checks** that there is exactly one winner and that placements follow D-25.

| Metric | Value |
|---|---|
| Completed matches | **1,000** (200 each for 2, 3, 4, 5 and 6 players) |
| Failures / incomplete | **0 / 0**, so there are no failure seeds |
| Total turns (bot actions) | 284,407 (284.4 per match) |
| Total rounds | 12,059 (12.06 per match) |
| Eliminations | 3,000 (exactly n − 1 per match) |
| Human-elimination decisions reached | 364 |
| Runtime | about 57 s |

## 4. Watch/Skip equivalence

Tested on **25 deterministic seeds** that reach `AWAITING_HUMAN_DECISION`. Watch (step by step) and Skip produce the **same step sequence**: bot actions, reasons, events and round starts. They also end with identical:
- final cumulative scores;
- elimination order;
- round records;
- winner and placements (`MatchResult`);
- final bot RNG state.

The two sessions are deep-equal once the recorded `humanEliminationChoice` is ignored. **The equivalence holds by construction, and the tests confirm it:** both modes call the same `advanceSession`.

## 5. Limitations

- The bot is a single rule-based policy, with no difficulty levels. The 7♥ threshold and the "danger" card count can be configured through `BotConfig`.
- All-bot simulations put the bot in the human seat. `createMatch` still requires exactly one human seat (FR-01), which is intentional.
- No architectural limitation was found. Phase 4's API supported Watch/Skip without any engine change.
- Not done (out of scope): a React Native gameplay UI, animations and the Watch/Skip screens.
