# 502 Card Battle — Testing Strategy

> Phase 0 plan, updated in Phase 1. The tooling is now installed: Jest 30, `jest-expo` 58, and React Native Testing Library 14. Tests live in `tests/**/*.test.ts(x)`. **RNTL 14 is async**, so use `await render(...)` and `await fireEvent.press(...)`. Navigation tests use `renderRouter`/`testRouter` from `expo-router/testing-library`, mounting the real screens under the real root layout.

## 1. Approach

- **Engine first, test-driven.** The engine is pure TypeScript, so most tests are fast unit tests that need no React Native runtime.
- **Deterministic fixtures.** The engine takes a seed, and tests can build a `GameState` directly with "stacked" hands, piles and pending effects using a `makeState({...})` helper.
- **Invariant checks.** `assertInvariants(state)` runs after **every** action in every engine test. It checks for 52 cards, unique ids and one location per card.
- **Traceability.** Each test names the rule it covers, e.g. `it('R-10: 2 on 2 stacks to 4')`.

## 2. How tests are run

```powershell
npm test                 # jest (jest-expo preset), all suites
npm run test:watch       # during development
npm run test:coverage    # coverage report (target ≥90% for src/engine and src/bots)
npm run typecheck        # tsc --noEmit
npm run lint             # expo lint
npm run check            # all three
```

**Phases 6–7 suites:**

| Suite | Covers |
|---|---|
| `tests/state/gameStore.test.ts` | Reducer integration against the real engine and bots: start, invalid setup, fresh restart, legal and illegal plays, draw, out-of-turn, Jack suit, 2 and A♠ penalties, 8 skip answered by the bot, 7♥ round end with scoring, BOT_STEP semantics, NEXT_ROUND (D-14), and a full match to placements |
| `tests/screens/setup.test.tsx` | Count of 2–6 including the human, name validation, starting a real match |
| `tests/screens/game.test.tsx` | Table rendering, select-then-play, bot reply, unplayable hint, draw, Jack suit picker and cancel, penalty banner and Take, skip, 7♥ → results, leave confirmation, empty state |
| `tests/screens/results.test.tsx` | Round breakdown, eliminations, protection badge, next round; D-21 Watch and Skip; Watch-mode table; Watch equals Skip; final placements; Play Again resets; Home clears |
| `tests/screens/history.test.tsx` | Empty, list, open, damaged data, storage unavailable, clear, detail read-only, unknown id |
| `tests/services/historyStore.test.ts` | Save and load, ordering, duplicate prevention, corrupt data with backup, invalid entries, old records missing fields, read and write failures, building a record from a real match |
| `tests/services/persistence-flow.test.tsx` | Active-game round trip and validation, resume after a "restart", autosave, history saved exactly once across rerenders and remounts, a failed save keeping the result |
| `tests/e2e/full-match.test.tsx` | **Acceptance run through the real app**: Home → setup (2 players) → a whole match played by tapping → results → final standings → Home → History → detail → restart → history still present |
| `tests/navigation.test.tsx` | Static routes open, Home buttons, setup → table |

Results: **407/407 tests pass** (31 suites, about 80 s). Type check and lint are clean.

**Phase 5 suites (`tests/bots/`):**

| Suite | Covers |
|---|---|
| `strategy.test.ts` | Legality property (300 bot-only rounds, every decision checked and applied); play over draw; shedding order; draw and pass; going out (including a final Jack); attack; Jack suit choice; ordinary card before a Jack; the 7♥ (cheap hand, opponent close, held, last resort); counters and accepts for 2-stacks, the A♠ and skips; refuses eliminated, out-of-turn and finished rounds; determinism and seeded tie-breaks; no mutation |
| `runner.test.ts` | Complete matches for 2–6 players; multiple rounds with totals carried over; reproducibility; setup error; each limit returns `INCOMPLETE` (never a result); step-level legality; totals change only at round completion; human-turn and pending-decision stops; a completed match can't be advanced |
| `watch-skip.test.ts` | 25 seeds reaching D-21. Watch and Skip have identical step sequences, totals, elimination order, round records, results and bot RNG state, and differ only in the recorded choice. Watch steps are displayable. Both refuse when nothing is pending |
| `large-simulation.test.ts` | **1,000 matches** (200 per player count) with independent oracles after every turn (integrity, legality, clockwise turn progression, totals frozen mid-round) and every round (score recomputed from the hands, totals, D-13 elimination, D-14 starter, dealing, D-25 placements). Result: 1,000 complete, 0 failures, 0 incomplete. Takes about 60 s |

**Phase 4 suites (`tests/engine/`):**

| Suite | Covers |
|---|---|
| `scoring.test.ts` | Every card-value category (22 cases); all 52 cards (total 855, counts per value); multi-card hands (the official 135 example); empty hand; `EMPTIED_HAND` / `SEVEN_OF_HEARTS` / `BLOCKED` round scores; final-card penalty cards counted for the target; piles never scored; eliminated players excluded; in-progress round rejected |
| `standings.test.ts` | Totals accumulate and don't reset; 501 stays, 502 and 600 are eliminated; a winner reaching or exceeding 502 is protected; same-round eliminations; multiple eliminations; last player standing; a protected sole survivor wins; protection doesn't carry over; the D-12 fallback with single and joint winners; a BLOCKED round with survivors; input validation; no mutation |
| `placements.test.ts` | Winner 1st; later elimination ranks higher; same round ranks by lower total; ties 1-2-2-4 and joint winners 1-1-3; seat never used as a tie-break; a later elimination beats a lower total; unfinished or invalid input rejected |
| `match.test.ts` | D-14: unique lowest score; a tie including the winner; a tie without the winner (exclusive clockwise, starter checked last); an eliminated starter as anchor; eliminated players never chosen. Progression: a regression check that round 1 equals `createInitialRound` exactly; round scoring and records; next round dealt to active players only; D-13 protection; protected winner wins; no round or action after the match ends; engine errors pass through unchanged; an invalid match is rejected. D-21: the pending state and its typed decision; both choices resolve; identical results for Watch and Skip; no pending state when the match ends; invalid resolution rejected |
| `match-simulation.test.ts` | 300 seeded matches (2–6 players × 60, two policies), checked by independent D-13, D-14 and D-25 oracles after every round and every new round. Also: dealing only to active players, D-21 state correctness, exactly one winner (fallback asserted 0), Watch vs Skip giving identical standings over 40 seeds, and reproducibility |

Results: **311/311 tests pass** (20 suites). Engine line coverage is 97.0%.

**Phase 3 suites (`tests/engine/`).** Helpers live in `helpers.ts`:
- `makeState` builds exact states and auto-places unmentioned cards, so all 52 stay accounted for.
- `act` applies an action and asserts `validateGameState`.
- `reject` asserts the error and that the state is unchanged.

| Suite | Covers |
|---|---|
| `setup.test.ts` | 2–6 players, 7 cards each, human starts (also from a non-zero seat), neutral start over 500 seeds with a starting 8 creating no effect, determinism, setup validation, D-23 re-deal (scripted Rng producing a dead deck first), stateful-RNG equivalence |
| `rules.test.ts` | Suit and rank matching, ownership, out of turn, unknown player or action, Jack and 7♥ wild, suit required, active suit disabling rank match, penalty restrictions for 2-stacks, A♠ and skips, D-09, D-20, wrong accept types |
| `specials.test.ts` | 2 create and stack and accept; A♠ create, pass (stays 5) and accept (D-24); 8 skip, counter chains with wrap-around, 2-player replay, counter unchanged on skip accept, eliminated seats skipped; Jack suit persistence, clearing and Jack-on-Jack; 7♥ ends the round with the hand kept, rejected under every pending effect; actions rejected after the round ends |
| `exhaustion.test.ts` | Normal draw, drawn card not playable this turn, recycling (top, suit and turn kept; deterministic; partway through a penalty), 2-stack and A♠ shortfall with logged counts, exhaustion doesn't end the round, forced play vs pass, countering while exhausted, zero-card accept (diagnostic, +1, no PASS event), blocked threshold for 2 and 3 active players, the eliminated-seat exclusion, and no early block |
| `final-card.test.ts` | Ordinary card, Jack (with or without a suit), 8, countering 8, 2, 2 on a stack (+2 total), A♠, passing Ace, counter Ace with nothing pending, final penalty skipping eliminated players with a shortfall, 7♥ as the last card, D-09 |
| `state-integrity.test.ts` | Deep-frozen input never mutated across 60 actions; rejected actions leave the state untouched; 13 corruption cases detected; invalid input rejected |
| `simulation.test.ts` | 3,000 seeded rounds with 3 policies (uniform, hoarder, shedder). Each run checks legality, integrity, that only valid players get turns, a 5,000-step cap and illegal-action probes every 7 steps. It reports failing seeds, checks that the special paths were exercised and that BLOCKED/DIAGNOSTIC never occur, and checks seed reproducibility |

Results: **225/225 tests pass** (15 suites). Engine line coverage is 97.5%.

**Phase 2 suites (`tests/engine/`):**
- `cards.test.ts`: deck composition, identities, immutability, classification, R-05 neutrality.
- `random.test.ts`: PRNG reproducibility, range, a Fisher–Yates permutation check, non-mutation, the exact swap sequence, and a seeded 60,000-shuffle uniformity check.
- `deck.test.ts`: dealing for 2–6 players, round-robin order, determinism, R-05 cycling with stacked decks, a starting 8, `NO_NEUTRAL_STARTING_CARD`, a 2,000-seed property test, invalid inputs, and `validateDeal`.
- `invariants.test.ts`: missing, duplicate, invalid and wrong-total cards, with locations.

Engine line coverage is 97.7%.

**Phase 1 suites:** `navigation.test.tsx` (every route opens, plus the main flows), `components/Button.test.tsx`, `screens/setup.test.tsx` (FR-02 opponent limits), and `theme.test.ts` (WCAG AA contrast for every text/background token pair).

Manual device testing on Android uses Expo Go or a dev build, with a checklist (§8).

## 3. Engine test suites

| Suite | Critical cases |
|---|---|
| **Deck integrity** | 52 unique cards. 13 per suit. No jokers. Point table matches R-17 for every card (7♥ = 100, A♠ = 100, A♥/A♦/A♣ = 20, 2/8/J = 30, 10/Q/K = 10, others = 5). Shuffle is deterministic for the same seed and different for different seeds. Shuffle is a permutation. |
| **Game setup** | Rejects < 2 or > 6 players. Deals 7 cards each. Draw pile = 52 − 7n − 1. Starting card is never a 2/J/A/7♥ (property test over 1,000 seeds). A rejected starting card goes to the bottom. A starting 8 has no effect (D-04). First-round starter is the human (D-15). |
| **Normal moves** | Suit match. Rank match. Mismatch rejected. Playing out of turn rejected. Playing a card not in hand rejected. Draw takes exactly 1 card and ends the turn. Drawing allowed with a playable card in hand. A drawn card can't be played in the same turn (the turn has already passed). |
| **Jack** | Playable on anything (no penalty). A non-final Jack requires `chosenSuit`. Next player must match the chosen suit, a Jack or the 7♥. A rank-only match on a Jack is rejected. The suit persists after a draw (D-03). The suit clears when a non-Jack card is played. Jack on Jack. Jack rejected on a pending penalty or skip. |
| **7 of Hearts** | Playable on any card and under an active Jack suit. Ends the round immediately. The player wins the round and scores their remaining hand. The player is protected from elimination even at ≥ 502. Rejected while a penalty is pending (D-01). |
| **2 penalty** | Next player targeted with amount 2. 2 on 2 gives 4, then 6, then 8, any suit. Accept draws the full amount and ends the turn. Ace rejected as an answer. Jack and 7♥ rejected. Normal cards rejected. Drawing a single card is rejected (you must accept). |
| **Ace of Spades** | 5-card penalty. A♥/A♦/A♣ pass it, still 5 (never 10). Pass chains through several players. A 2 is rejected as an answer. Other Aces have no effect when played normally. |
| **8 skip** | Next player gets a skip effect. Accept means no draw and the turn passes on. An 8 counter moves the skip to the following player. Chains of 3 or 4. In 2-player games, the person who played the 8 plays again. Eliminated players are not counted in the skip. |
| **Final cards** | Final 2 → next player draws 2 (or the stacked total) with no answer, then the round ends (R-16a, D-07). Final A♠ → 5. Final passing Ace → 5 (D-08). Final Jack → no suit needed, round ends (D-05). Final 8 → round ends (D-06). Penalty-drawn cards are counted in that player's score. |
| **Draw-pile exhaustion** *(D-17, D-16a–d: approved, GAME_RULES.md §4.2)*. Additional required cases: the blocked round ends on exactly the A-th consecutive no-progress turn (2, 3 and 6 active players), not before. A play or a draw at A−1 resets it. A skip accept leaves the counter unchanged. A zero-card accept is unreachable: a property test asserts `drawable ≥ 1` whenever a penalty is due, over the simulations. `PENALTY_DRAWN` logs `{required, drawn, forgiven}`. A blocked round has `winnerId` null, no protection, and everyone scores. | **S1:** a reshuffle keeps the top discard, preserves the active suit and pending effect, and conserves all 52 cards. It happens lazily, including partway through a penalty (draw 6 with 2 left), and at most once per draw. **S2:** exhaustion doesn't end the round, and the next play makes cards drawable again. **S3:** a shortfall draws what exists, forgives the rest, clears the effect, ends the turn, logs `PENALTY_DRAWN {required, drawn, forgiven}` and resets `consecutiveNoProgressCount` to 0. In the final-card case the round is then scored. **S4:** with nothing drawable, Draw is not legal. With a legal play, Pass is not legal. With no legal play, Pass is the only action. A zero-card accept forgives the penalty and adds 1 to `consecutiveNoProgressCount`, though it is not a PASS. A skip is unaffected. **S5:** A consecutive no-progress turns (A = active players; PASS or zero-card accept) block the round. A play or a draw of at least one card resets the count to 0, and a skip accept leaves it unchanged. `endReason` is `BLOCKED`. Blocked round: no winner, everyone scores their hand, no one is protected, and the R-20 fallback still applies. |
| **Scoring** | `handValue` on fixtures (A♠ + J♦ + 4♣ = 135, matching the [R] example). Going out = 0. 7♥ winner scores their hand. Totals accumulate across rounds. Totals equal the sum of `rounds[]`. |
| **Elimination** | 501 survives. 502 is eliminated. 600 is eliminated. Several eliminated at once. The round winner at ≥ 502 survives (D-13) and is eliminated next round if still ≥ 502 and not the winner again. Eliminated players are not dealt in. |
| **Victory and ties** | One player left → winner. Protected winner is the sole survivor → winner (D-13). Fallback tie-break by lowest total. Tied lowest → joint winners (D-12). |
| **Round transition** | Starter = fewest round points. Tie → round winner, else turn order (D-14). After a 7♥ win where another player scored fewer, that player starts. Full 52-card redeal. `roundNumber` increments. Pending effect and active suit are reset. |
| **Immutability** | `applyAction` never mutates the input (state frozen in tests). A rejected action returns the identical state. |

## 4. Bot tests

- **Legality property test:** for 500 random seeds, bot-vs-bot games of 2–6 players run to `gameOver`. Every bot action is accepted by `applyAction`. Invariants hold throughout. No game exceeds a step cap (e.g. 20,000 actions), so it can't loop forever.
- **Policy unit tests:**
  - Counters a 2 when holding a 2.
  - Passes an A♠ penalty with another Ace.
  - Counters a skip with an 8.
  - Plays its last card.
  - Plays the 7♥ when legal (Normal).
  - Prefers an attack card when the next player has ≤ 2 cards.
  - Keeps a Jack when another legal card exists.
  - Picks the majority suit for a Jack.
  - Draws only when no card is playable.
- Bots never read other players' hands. A test checks that the decision is unchanged when opponents' hands are randomised.

## 5. Replay tests

- "Play again" makes a new game with the same players, all totals at 0, round 1 and a new seed.
- "Restart" in the middle of a game discards the state and starts fresh.
- The same seed with the same action sequence gives an identical final state (determinism).

## 6. UI interaction tests (React Native Testing Library)

- Setup: the stepper limits are 1–5 opponents, and Start navigates to the game.
- Hand: legal cards expose `accessibilityState={{disabled:false}}` and illegal cards are disabled. Tapping a legal card dispatches PLAY_CARD.
- Jack: tapping opens the suit picker. Choosing a suit dispatches the play with that suit. Cancel leaves the hand unchanged.
- The pending-penalty banner shows the amount. The Accept button replaces Draw.
- Round results render points and eliminations. Next round starts round + 1.
- The settings toggle persists (AsyncStorage is mocked).
- The history list renders saved games. The empty state renders.
- Accessibility labels exist on cards and controls.

## 7. Persistence and Firebase tests

- `storage.ts`: save/load/clear history, corrupt JSON → empty list plus an error log (AsyncStorage mocked).
- Firebase repository: the Firebase SDK is mocked. Covers the success path, a network error giving a typed error, local write before cloud, and the retry queue marking items synced.
- Security rules: optionally tested with the Firebase Emulator and `@firebase/rules-unit-testing`. Owner can read and create. Others are denied. Update is denied. The emulator needs Java, which is available.

## 8. Manual Android checklist (each milestone)

Small (360 dp) and large phones. 2- and 6-player tables. A long hand (15+ cards). Rotate or keep portrait lock. Reduce-motion on. Airplane mode (full game plus history). App kill and relaunch (history and settings persist). TalkBack reads cards.

## 9. Acceptance criteria

1. All engine, bot, storage and component suites pass. `tsc --noEmit` and lint are clean.
2. Every R-xx rule and every approved D-xx decision maps to at least one test.
3. The 500-game simulation passes with zero illegal actions and zero invariant violations.
4. Engine and bot coverage is ≥ 90% lines.
