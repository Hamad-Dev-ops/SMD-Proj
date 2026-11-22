# Viva Cheat Sheet: 502 Card Battle

## Overview (in 30 seconds)

An offline Android card game (React Native + Expo + TypeScript): one human against 1–5 rule-based bots.
- Empty your hand to win a round; cards left in your hand are points.
- 502 or more and you're out; the last player standing wins.
- The rules live in a pure, seeded, heavily tested TypeScript engine, separate from the UI.

## Stack

| Tool | Version / note |
|---|---|
| Expo SDK | 58 |
| React Native | 0.88 |
| React | 19.3 |
| TypeScript | 6, strict mode |
| Expo Router | file-based navigation |
| State | Context + `useReducer` |
| Storage | AsyncStorage |
| Testing | Jest 30 + jest-expo + React Native Testing Library 14 |
| Quality | ESLint + Prettier |

## Directories

| Folder | Contents |
|---|---|
| `app/` | Screens: Home, setup, game, round-results, final-results, history, history/[id], rules |
| `src/engine/` | **Rules:** cards, random, deck, rules, engine, scoring, standings, placements, match |
| `src/bots/` | strategy, runner, watch |
| `src/state/` | gameStore (pure reducer), GameContext (side effects) |
| `src/services/` | storage, historyStore, activeGameStore |
| `src/components/` | cards, game, ui |
| `tests/` | 33 suites, 418 tests |

## The five most important functions

1. `rules.ts › getLegalActions / checkAction`: **the only rule authority.**
2. `engine.ts › applyAction`: validate, check, pure transition, validate again.
3. `match.ts › applyMatchAction / startNextRound`: scoring, elimination, next round.
4. `bots/strategy.ts › chooseBotAction`: rule-based bot.
5. `bots/runner.ts › advanceSession`: one automated step; Watch and Skip share it.

## Rules

- 2–6 players, 7 cards each, and a neutral starting card (not a 2, Jack, Ace or 7♥).
- On your turn, match by **suit or value**, or **draw 1** (which ends your turn).

| Card | Effect |
|---|---|
| **Jack** | Wild; name a suit, which lasts until another card is played |
| **7♥** | Wild; ends the round at once (the winner keeps and scores their hand, but is protected) |
| **2** | Next player draws 2, unless they stack a 2 (+2 each, up to 8) |
| **A♠** | Next player draws 5, unless they pass it with A♥/A♦/A♣ (stays 5) |
| **8** | Skips the next player, unless they answer with an 8 (no limit) |

- While a penalty or skip is pending, **only the matching answer** can be played. The Jack and 7♥ can't cancel it.
- Going out with a 2, the A♠ or a passing Ace still makes the next player draw (with no chance to answer).
- If the draw pile runs out, the discards (except the top card) are reshuffled. If there's nothing to draw at all, you must play if you can; otherwise you pass.

## Scoring

| Cards | Points |
|---|---|
| **7♥, A♠** | 100 |
| **2, 8, J** | 30 |
| **Other Aces** | 20 |
| **10, Q, K** | 10 |
| **Rest** | 5 |
| **Going out** | 0 |

- Totals carry over. **502 or more = out**, except the round winner, who is safe that round (D-13).
- Next starter: fewest points in the last round. On a tie, the round winner, else the first tied player clockwise after the last starter (D-14).
- Placements: winner first, then later eliminations, then lower totals. Ties share a place, e.g. 1, 2, 2, 4 (D-25).

## Architecture in one breath

Screens dispatch commands to a **pure reducer**. The reducer calls the **engine** (rules) and **bots** (decisions). The **provider** handles saving and bot timing. The engine never imports React, Expo or `Math.random`, and lint enforces this.

## Test evidence (measured)

- **418/418 tests** in 33 suites; type check and lint clean; `expo-doctor` 20/20; Android bundle compiles.
- **1,000 bot matches:** 0 failures, 0 incomplete, 284,407 turns, 12,059 rounds, all checked by independent oracles.
- **Watch vs Skip:** identical results on 25 seeds.
- **End-to-end:** a whole match through the real app, then history, then a simulated restart.
- **Engine line coverage:** about 97% (Phase 4 measurement).

## Limitations (say these honestly)

- **Not yet run on an Android device or emulator.**
- No settings screen; minimal animation; one bot difficulty.
- Local storage only.
- Two unused template packages pending removal.

## What to demonstrate

Home → New Game → table → play, illegal-card hint, draw, Jack picker, a penalty → bot turns → Round Results → next round → elimination → Match Results → History → detail → (Resume).

## Common questions

- **Why a separate engine?** Testable, reusable by the bots, deterministic.
- **Is the bot AI?** It's rule-based (heuristic), not machine learning.
- **How do you prevent illegal moves?** One validator (`checkAction`), used by both the UI and the bots, and re-checked by `applyAction`.
- **What if saved data is corrupt?** It's validated or skipped with a warning; the app never crashes.
- **What does seeded mean?** The same seed gives the same shuffle, so games are reproducible.
- **How was Android testing done?** Not yet on a device. Automated tests and a compiled bundle only; a plan is ready.
