# Phase 2 Report: Card Domain, Deck, Shuffling and Dealing

**Date:** 22 November 2026. **Status:** complete, awaiting approval.

**Rules used (all *Confirmed* in [GAME_RULES.md](GAME_RULES.md)):**
- R-02: 2–6 players.
- R-03: one 52-card deck with no jokers.
- R-04: 7 cards each.
- R-05: neutral starting card.
- R-08 to R-13: used only to *identify* special cards.

No D-xx decision was implemented. One new edge case was found and logged as **proposed D-23** (§4).

## 1. Files

| File | Status |
|---|---|
| `src/engine/types.ts` | new |
| `src/engine/cards.ts` | new |
| `src/engine/random.ts` | new |
| `src/engine/invariants.ts` | new |
| `src/engine/deck.ts` | new |
| `src/engine/index.ts` | new |
| `tests/engine/cards.test.ts` | new |
| `tests/engine/random.test.ts` | new |
| `tests/engine/deck.test.ts` | new |
| `tests/engine/invariants.test.ts` | new |
| `eslint.config.js` | modified: engine-purity rules |
| `app/suit-select.tsx` | modified: suits now come from `@/engine` instead of a duplicated list. No visual change |
| `docs/ARCHITECTURE.md`, `docs/TESTING.md`, `docs/GAME_RULES.md` (D-23), `CLAUDE.md` | modified |
| `docs/PHASE_2_REPORT.md` | new |

## 2. Card model

- `SUITS` and `RANKS` are `as const` tuples. `Suit` and `Rank` are **derived** from them, so the suit and rank lists exist in exactly one place.
- `CardId` is a template-literal type (`` `${Rank}${'H'|'D'|'C'|'S'}` ``), for example `"10H"`, `"AS"` or `"7H"`. It's stable, unique and readable in logs and tests.
- `Card` is `{ readonly id, suit, rank }`. Every card object is frozen, and the 52 canonical objects are shared. Nothing can mutate them, so sharing is safe and cheap.
- **Classification:** `isJack`, `isTwo`, `isEight`, `isAce`, `isAceOfSpades`, `isSevenOfHearts`, `isCounterAce` (A♥/A♦/A♣), and `isWildCard` (Jacks and 7♥). `specialKindOf(card)` returns `'jack' | 'sevenOfHearts' | 'two' | 'eight' | 'aceOfSpades' | 'counterAce' | null`, and `isSpecialCard` builds on it. There are 17 special cards.
- `isNeutralStartingCard` follows R-05 exactly: it excludes 2s, Jacks, **all** Aces and the 7♥. An 8 and the other 7s count as neutral.
- **Guards:** `isSuit`, `isRank` and `isValidCard`. `isValidCard` checks that the suit and rank are known and that the id matches them.
- **Labels:** `describeCard` ("Queen of Hearts", for accessibility), `shortLabel` ("Q♥"), `SUIT_NAME` and `SUIT_SYMBOL`.
- No effects are implemented, and no point values either: R-17 belongs with scoring.

## 3. Deck and shuffle

- `STANDARD_DECK` is a frozen array, in suit order then A→K. `createDeck()` returns a **new** array each call, so callers can reorder it freely while the template stays intact (tested).
- `createSeededRng(seed)` uses **mulberry32**, a 32-bit PRNG that gives identical sequences on every JS engine. It isn't cryptographic, and doesn't need to be for a card game.
- `Rng = () => number` can be injected anywhere. ESLint bans `Math.random` inside `src/engine/`.
- `shuffle(items, rng)` is **Fisher–Yates (Durstenfeld)**. It walks `i` from n−1 down to 1 and swaps with `j ∈ [0, i]`, inclusive. It returns a new array and makes exactly n−1 random draws. The comments explain why the inclusive range matters: the "any j" variant is biased.
- `randomInt` rejects bad bounds and any Rng that returns a value outside [0, 1).

## 4. Dealing algorithm (`dealFromDeck`, `dealNewRound`)

1. Validate the player count: an integer from 2 to 6, otherwise `INVALID_PLAYER_COUNT`. Validate that the deck has exactly the 52 standard cards, otherwise `INVALID_DECK` with the detailed issues.
2. Deal **round-robin** from the top, one card at a time, starting at seat 0, until everyone has 7. The pile convention is **top = last array element**.
3. Turn up the top card. If it isn't neutral, put it at the **bottom** (R-05) and turn up the next. This repeats at most once per remaining card, so the loop always terminates.
4. If no remaining card is neutral, return `NO_NEUTRAL_STARTING_CARD`. **The engine never returns an invalid deal.** This can only happen with 6 players, because 10 cards remain and 13 cards are excluded. The probability is about 1.8 × 10⁻⁸, and it occurred 0 times in 200,000 seeded deals. The official rules don't cover it, so the remedy is **proposed D-23: re-deal**, which needs approval and belongs to Phase 3.

The result is `{ hands, drawPile, discardPile }`. The input deck is never mutated. The same deck always produces the same deal.

## 5. Integrity validation (`validateCardIntegrity`)

The input is a list of named locations (`hand:0`, `drawPile`, …). The output is `{ ok, issues[] }`, with these issue kinds:
- `INVALID_CARD`: gives the location, index and offending value.
- `DUPLICATE_CARD`: gives the id and **every** location holding it.
- `MISSING_CARD`: gives the id.
- `WRONG_TOTAL`: expected vs actual count.

It also catches "52 entries, but one duplicated and one missing". `describeIssue` produces readable messages. `assertCardIntegrity` throws and is meant for tests and dev checks. `validateDeal` adds the structural checks: hand size 7, exactly one discard, and a neutral start.

## 6. Tests and results

`npm run check`: **typecheck 0 errors, lint 0 problems, 8 suites and 114 tests passed** (89 engine tests plus 25 from Phase 1).

| # | Required test | Where |
|---|---|---|
| 1–4 | 52 cards, 13 per suit, each rank ×4, unique ids | `cards.test.ts` (R-03 block) |
| 5–6 | Shuffle preserves cards; same seed gives same order | `random.test.ts` |
| 7–9 | 2 players, 6 players, and 7 cards each (all 2–6 counts) | `deck.test.ts` (R-02/R-04) |
| 10 | Neutral starting card: 2,000-seed property test, stacked-deck cycling, 8 allowed, no-neutral case | `deck.test.ts` (R-05) |
| 11 | All 52 accounted for after dealing | `deck.test.ts`, `invariants.test.ts` |
| 12 | Invalid player counts: 0, 1, 7, 10, −2, 2.5, NaN | `deck.test.ts` |
| 13 | Invalid or duplicated cards detected | `invariants.test.ts`, `deck.test.ts` |
| 14 | Missing cards detected | `invariants.test.ts` |
| extra | Shuffle uniformity (60,000 seeded shuffles, all 6 permutations within ±5%), exact Fisher–Yates swap order, non-mutation, frozen template, Rng guards | `random.test.ts`, `cards.test.ts` |

All tests are deterministic, because every random input comes from a fixed seed.

**Engine coverage** (`jest --coverage` on `src/engine`): 97.7% lines, 93.8% branches. `index.ts` is a barrel file and reports 0%, which is expected. I also checked the lint guard by linting a throwaway engine file containing `react-native` and `expo-constants` imports, `Math.random()` and `new Date()`. It reported 4 errors, and the file was then deleted.

## 7. Known limitations

- The seeded Rng is a closure, and its internal state can't be read back. Saving and resuming a game mid-shuffle (Phase 3+) will need either the seed plus a draw counter or a state-exposing Rng. This is easy to add when needed.
- `NO_NEUTRAL_STARTING_CARD` is detected but not resolved (D-23 needs approval).
- The engine-purity rule is lint-only. A file-scanning test would need `@types/node`, which I didn't add to avoid a new dependency.
- Still no on-device run (same as Phase 1: no device or AVD).

## 8. Recommended next phase

Phase 3 (core engine, legal moves, turns) **depends on several unapproved D-xx decisions**. See the Phase 3 pre-implementation check in the hand-off message. Those decisions need approval before Phase 3 can start.
