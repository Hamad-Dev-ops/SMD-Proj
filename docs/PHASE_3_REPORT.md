# Phase 3 Report: Core Game Engine, Turn Management and Special-Card Mechanics

**Date:** 22 November 2026. **Status:** complete, awaiting approval for Phase 4.
**Builds on:** `019ee43`, `0c45e5b`, `5ce7c4c`, `39aa9ff` and `64bae94`. All were verified to exist, the working tree was clean, and the Phase 2 code matched its report.

## 1. Engine architecture

The engine is pure TypeScript in `src/engine/`. ESLint bans React, React Native and Expo imports, `Math.random` and `new Date()` there, and a grep confirmed that no imports or calls slipped in.

```
UI / future bots
      │  GameAction
      ▼
applyAction(state, action) ── validateGameState(in) ── checkAction (rules.ts) ── transition ── validateGameState(out)
      │                                                         ▲
      ▼ Result<GameState, EngineError>                           │ same function
getLegalActions(state, playerId) ────────────────────────────────┘
```

- **One validator.** `checkAction` decides legality. `getLegalActions` builds candidate actions and filters them through `checkAction`, so the two can never disagree.
- **Immutability.** Every transition returns new objects. Tests deep-freeze their inputs, so any mutation would throw.
- **Never a broken state.** `applyAction` validates the state both before and after each transition, and refuses to return an invalid state.
- **Determinism.** The RNG state is a plain number in the state (`rngState`), so each reshuffle can be reproduced from the seed.

## 2. Files

| File | Status |
|---|---|
| `src/engine/state.ts` | **new**: state, action, error and event types |
| `src/engine/turns.ts` | **new**: clockwise turn order, skipping eliminated players |
| `src/engine/piles.ts` | **new**: drawable count, drawing with recycling and shortfall |
| `src/engine/rules.ts` | **new**: the authoritative validator |
| `src/engine/stateValidation.ts` | **new**: whole-state invariants |
| `src/engine/engine.ts` | **new**: `createInitialRound`, `dealWithRedeal`, `applyAction` |
| `src/engine/random.ts` | modified: resumable RNG (`mulberry32Step`, `seedToRngState`, `createStatefulRng`). `createSeededRng` output is unchanged |
| `src/engine/index.ts` | modified: exports |
| `tests/engine/helpers.ts` | **new**: `makeState`, `act`, `reject`, action builders, `deepFreeze` |
| `tests/engine/{setup,rules,specials,exhaustion,final-card,state-integrity,simulation}.test.ts` | **new** |
| `docs/GAME_RULES.md` | D-09, D-19 and D-20 approved; counter wording confirmed; §4.2.4a unreachability finding |
| `docs/ARCHITECTURE.md` (§3.2), `docs/TESTING.md`, `CLAUDE.md` | updated |
| `docs/PHASE_3_REPORT.md` | **new** |

**No changes** were made to the UI (`app/`, `src/components/`, `src/theme/`), to the dependencies, or to the Phase 1 and Phase 2 tests.

## 3. State models and transitions

- **`GameState`** is `RoundInProgressState` (`status: 'IN_PROGRESS'`, `currentPlayerId`, `pending`) or `RoundOverState` (`status: 'ROUND_OVER'`, `currentPlayerId: null`, `pending: null`, `outcome`).
- **Shared fields:**
  - `roundNumber`, `players` (seat order), `direction: 'CLOCKWISE'`;
  - `drawPile`, `discardPile` (the top is the last element);
  - `activeSuit`, `consecutiveNoProgressCount`, `rngState`, `actionCount`, `log`.
- **`pending`** is `null`, or one of:
  - `{kind:'TWO_STACK', amount, targetId}`;
  - `{kind:'ACE_OF_SPADES', amount: 5, targetId}`;
  - `{kind:'SKIP', targetId}`.

  Only one effect can be pending at a time, and its target is always the current player.
- **`outcome`** is `{reason:'EMPTIED_HAND'|'SEVEN_OF_HEARTS', winnerId}` or `{reason:'BLOCKED', winnerId:null}`.
- **Actions:** `PLAY_CARD {cardId, chosenSuit?}`, `DRAW_CARD`, `ACCEPT_PENALTY`, `ACCEPT_SKIP`, `PASS`.
- **Errors** have typed codes:
  - setup and state: `INVALID_SETUP`, `DEAL_FAILED`, `INVALID_ACTION`, `ROUND_OVER`, `INVALID_STATE`;
  - player: `UNKNOWN_PLAYER`, `PLAYER_ELIMINATED`, `NOT_YOUR_TURN`;
  - playing: `CARD_NOT_IN_HAND`, `ILLEGAL_CARD{reason}`, `SUIT_REQUIRED`, `SUIT_NOT_APPLICABLE`, `INVALID_SUIT`;
  - drawing, accepting and passing: `DRAW_NOT_ALLOWED`, `NO_CARDS_TO_DRAW`, `NO_PENALTY_PENDING`, `NO_SKIP_PENDING`, `PASS_NOT_ALLOWED{reason}`.
- **Initialisation** (`createInitialRound(setup, seed)`):
  - checks 2–6 players, unique ids and exactly one human;
  - deals with re-deal through `dealWithRedeal` (D-23), up to 100 attempts, never altering the deck;
  - the human starts (D-15), play is clockwise, and nothing is pending (D-04);
  - logs `ROUND_STARTED` with the re-deal count.

## 4. Legal-move precedence (`rules.ts`)

The first check that fails decides the error:
1. The action shape must be known.
2. The round must be in progress.
3. The player must exist, be active and have the current turn.
4. Action-specific checks:
   - **`PLAY_CARD`:**
     1. The card must be in the player's hand.
     2. **Pending effect first**: a 2-stack accepts only a 2, an A♠ penalty only A♥/A♦/A♣, a skip only an 8. This also rejects Jacks and the 7♥ under any pending effect (R-14, D-01) and makes going out on an ordinary card impossible (D-09).
     3. Otherwise normal matching: a Jack or the 7♥ is wild. If a suit is active, the card must match it and rank matching is off (D-03). Otherwise suit or rank must match the top card (R-06, and D-20 after an accepted penalty).
     4. Suit choice: a non-final Jack needs a valid suit. A final Jack may omit one, and a supplied suit is ignored (D-05). Other cards must not carry a suit.
   - **`DRAW_CARD`:** nothing may be pending (R-14), and at least one card must be drawable (D-16c).
   - **`ACCEPT_PENALTY`:** a 2-stack or A♠ penalty must be pending. **`ACCEPT_SKIP`:** a skip must be pending.
   - **`PASS`:** nothing pending, nothing drawable, and no playable card (D-16c).

## 5. Special-card implementation

| Card | Behaviour | Rules |
|---|---|---|
| 2 | Creates `TWO_STACK` 2 for the next player. Each answering 2 adds 2 and passes it on (`PENALTY_INCREASED`). Only a 2 answers | R-10, R-10a |
| A♠ | Creates `ACE_OF_SPADES` 5. A♥/A♦/A♣ pass it on (`PENALTY_PASSED`) and it stays 5. With nothing pending, a counter Ace is an ordinary card | R-11, R-12, R-12a |
| 8 | Creates `SKIP` for the next player. An 8 answer moves the skip on (`SKIP_PASSED`) with no limit. Accepting loses the turn and draws nothing. With 2 players, the person who played the 8 plays again | R-13, D-19 |
| Jack | Wild, requires a suit, and sets `activeSuit` until any other card is played. Can't cancel a penalty | R-08, D-03 |
| 7♥ | Wild. Ends the round at once (`SEVEN_OF_HEARTS`) with the player as winner. **Their remaining hand is kept** for later scoring. Rejected under any pending effect | R-09, R-09a, D-01, R-14 |

## 6. Penalty handling

- Accepting a penalty draws `min(required, drawable)` cards, recycling if needed. The rest is forgiven, the penalty clears and the turn ends.
  - For a 2-stack this follows the official worked example (R-14a).
  - For the A♠ it's the approved project interpretation D-24.
  - The shortfall rule is D-16b.
- Every penalty draw logs `PENALTY_DRAWN {required, drawn, forgiven, finalCard}`.
- A shortfall additionally logs `PENALTY_SHORTFALL`.
- Accepting the 2-stack and the A♠ penalty are separate internal operations (`acceptTwoStack`, `acceptAceOfSpades`) that share one draw routine.

## 7. Draw-pile exhaustion (D-16a, D-16c, D-17)

- **Recycling.** When a card is needed and the draw pile is empty, every discard except the top card is shuffled with the stored RNG into a new draw pile, and drawing continues. The top card, `activeSuit`, `pending`, the turn and the hands are all kept. A `DISCARD_RECYCLED {cards}` event is logged.
- **Exhaustion** (`drawable = 0`) never ends the round. In that state:
  - Drawing is rejected with `NO_CARDS_TO_DRAW`.
  - A player with a legal card must play it; passing is rejected with `LEGAL_PLAY_AVAILABLE`.
  - A player without one may only `PASS`.
  - Penalties can still be countered.
  - Accepting a penalty with zero cards available forgives it, ends the turn, adds 1 to the counter and logs a `DIAGNOSTIC` event without crashing.
- No drawing loop is possible. Each draw action recycles at most once, after which the discard pile holds only its top card.

## 8. Blocked-round logic (D-16d)

- **The counter (`consecutiveNoProgressCount`):**
  - Starts at 0.
  - Adds 1 on `PASS` or a zero-card penalty acceptance.
  - Resets to 0 on any play or successful draw (including a partial penalty draw).
  - A skip acceptance leaves it unchanged.
- **The threshold.** Right after each increase, if the count is greater than or equal to the number of **active** players, the round ends: `ROUND_BLOCKED`, then `ROUND_ENDED`. The outcome is `{reason:'BLOCKED', winnerId:null}`, with no winner and no protection, and every hand is kept for later scoring.
- **Tests cover:**
  - the threshold with 2 and 3 active players;
  - excluding eliminated seats from the count;
  - the absence of an early block when the next player plays;
  - a zero-card accept at the threshold.
- **Finding.** In valid play the threshold is **unreachable**, which is proved in GAME_RULES §4.2.4a. When nothing is drawable, all 51 other cards are in hands, including at least 12 that match the top card's suit or the active suit, so someone always has a forced play. The simulations agree: 182 passes and 551 shortfalls, but **0 blocked rounds and 0 diagnostics**. The rule is implemented exactly as approved, as a defensive guarantee. No rule was changed.

## 9. Final-card behaviour

| Last card | Result |
|---|---|
| Ordinary card | `EMPTIED_HAND`, the player wins |
| Jack | No suit needed; a supplied *valid* suit is ignored, an invalid one is rejected with `INVALID_SUIT`; no effect (D-05) |
| 8, including a countering 8 | No skip (D-06) |
| 2 | The next active player draws 2 with no answer (R-16a). On a stack, they draw the total + 2 (D-07) |
| A♠ | The next player draws 5 (R-16a) |
| Passing Ace | The next player draws 5 (D-08) |
| Counter Ace with nothing pending | No penalty |
| 7♥ | `SEVEN_OF_HEARTS` |

- Final-card penalties use the same shortfall rule (D-16b), are logged with `finalCard: true`, and skip eliminated players.
- An ordinary last card can't bypass a pending penalty (D-09).

## 10. Game event log

All 18 event types (corrected in the Phase 3A audit; this report originally said 20):
- **Round lifecycle:** `ROUND_STARTED`, `ROUND_BLOCKED`, `ROUND_ENDED`.
- **Plays:** `CARD_PLAYED {finalCard}`, `SUIT_SELECTED`.
- **Penalties:** `PENALTY_CREATED`, `PENALTY_INCREASED`, `PENALTY_PASSED`, `PENALTY_ACCEPTED`, `PENALTY_DRAWN`, `PENALTY_SHORTFALL`.
- **Skips:** `SKIP_CREATED`, `SKIP_PASSED`, `PLAYER_SKIPPED`.
- **Draws and passes:** `CARDS_DRAWN {count, reason}`, `DISCARD_RECYCLED`, `PLAYER_PASSED`.
- **Diagnostics:** `DIAGNOSTIC`.

Events are plain data with no display text. They record counts, never drawn card identities, so the log doesn't reveal hidden hands.

## 11. Automated test results

| Command | Result |
|---|---|
| `npm run check` (typecheck + lint + Jest) | **0 type errors, 0 lint problems, 15 suites, 225/225 tests passed** |
| Engine coverage (`jest tests/engine --coverage`) | **97.5% lines**, 90.5% branches, 94.4% functions. `index.ts` and `state.ts` show 0% because they contain only exports and types |
| `npx expo export --platform android` | **Succeeded**: the UI still builds (2.5 MB Hermes bundle) |
| Engine purity grep (imports of React/RN/Expo/`@/`, `Math.random`, `new Date`) | None, apart from comments |

The test categories requested in the brief map to suites as follows (details in TESTING.md):

| Category | Suite |
|---|---|
| Setup | `setup.test.ts` |
| Legal moves | `rules.test.ts` |
| 2s, A♠, 8s, Jack, 7♥ | `specials.test.ts` |
| Drawing and exhaustion, blocked rounds | `exhaustion.test.ts` |
| Final cards | `final-card.test.ts` |
| Integrity and immutability | `state-integrity.test.ts` |
| Simulation | `simulation.test.ts` |

## 12. Simulation results

**3,000 seeded rounds, 2–6 players, three policies**, all choosing only from `getLegalActions`. Every 7 steps the test also tries illegal actions (an out-of-turn draw, an unplayable card, an invalid pass), and each must be rejected.

| Policy | Rounds | Seeds | Failures |
|---|---|---|---|
| uniform | 1,500 | 0–1,499 | 0 |
| hoarder (draws 85% of the time, for exhaustion stress) | 500 | 10,000–10,499 | 0 |
| shedder (avoids the 7♥, always plays) | 1,000 | 20,000–20,999 | 0 |

**Totals across all 3,000 rounds:**
- **Actions:** 145,288 in total, with at most **413** in one round (the cap is 5,000, and it was never reached).
- **Outcomes:** 1,971 rounds ended on the 7♥ and 1,029 by a player emptying their hand.
- **Plays:** 81,120 cards played and 12,657 suits selected.
- **Penalties:** 6,069 created, 1,406 increased, 380 passed on, 6,191 penalty draws, 140 last-card penalties and 551 shortfalls.
- **Skips:** 4,768 created and 1,368 passed on.
- **Draws and passes:** 9,233 reshuffles and 182 passes.
- **Never occurred:** BLOCKED rounds and DIAGNOSTIC events, both 0 and both asserted.

**There are no failing seeds to report.** Any failure would be listed with its seed, player count, policy and step, and `runRound(seed, players, policy)` reproduces it exactly. Reproducibility of a full round is itself tested.

## 13. TypeScript and lint

`tsc --noEmit` (strict, `noUncheckedIndexedAccess`) reports **0 errors**. `expo lint` (ESLint and Prettier, with the engine-purity rules) reports **0 problems**.

## 14. Known limitations

- `BLOCKED` (proof: §8 and GAME_RULES §4.2.4a) and the zero-card accept (proof: GAME_RULES §4.2.2, a different argument based on discard-pile size; re-verified in `PHASE_3A_AUDIT_REPORT.md`) can't be reached through legal play. Their tests build states directly, with the counter pre-set or a penalty on a single-card discard pile. These states pass every invariant but couldn't arise in a game.
- `validateGameState` runs twice per action. It was not profiled separately. The whole engine test run, including the 145,288 simulated actions, completes in roughly 15 s on this machine, which is fast enough for interactive play. Phase 4 can skip the input check for states the engine produced itself, if profiling ever shows a need.
- The log keeps everything for the current round, with no cap. Over the simulations the maximum was about 413 actions, so this is fine for now.
- Unreachable defensive branches are not covered: `turns.ts` error throws and a few `stateValidation` messages. This explains the lower per-file coverage.
- The simulation pickers are test policies, not bot strategy.
- There's still no on-device run (no Android device or emulator).

## 15. Deferred to later phases (not implemented)

- Round scoring (R-17), including blocked-round scoring.
- Cumulative totals and 502 elimination (R-18, R-19).
- Tournament or multi-round progression and the next-round starter (R-22, D-14).
- The game winner and tie-breaks (R-20, R-21, D-12, D-13).
- Bot strategy.
- `GameContext` and UI integration, including suit-picker wiring.
- History, Firebase, animations.

The engine already preserves everything later scoring needs: the winner's remaining hand, a `BLOCKED` outcome with no winner, and `eliminated` flags.
