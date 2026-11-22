# Phase 3A: Independent Engine Audit, Edge-Case Verification and Decision Register Review

**Date:** 22 November 2026. **Type:** audit only. No game behaviour, rules or decisions were changed.

## 1. Scope and baseline

- **Baseline commit:** `a88692e` (Phase 3), verified present as HEAD. The history is `019ee43 → 0c45e5b → 5ce7c4c → 39aa9ff → 64bae94 → a88692e`.
- **Scope:**
  - `src/engine/` (all files, read as committed);
  - `tests/engine/` (all suites);
  - `docs/GAME_RULES.md`, `ARCHITECTURE.md`, `TESTING.md`, `PHASE_3_REPORT.md`, `CLAUDE.md`.
- **Method:**
  - code reading against the approved decisions;
  - formal invariant arguments;
  - an independent, *temporary* instrumented simulation (§6.2), deleted afterwards and not committed;
  - the existing quality gate.

## 2. Git working tree

- **At audit start:** clean, with no uncommitted changes.
- **At audit end:** only documentation is changed:
  - this report;
  - three factual corrections, listed in §8 as L-1, L-2 and L-3.

  No source or test files were modified. The temporary audit test file was created and deleted; `git status` confirmed it never reached the tree.

## 3. Zero-card penalty acceptance: is it reachable?

### 3.1 The concern raised

The concern was that an argument like "some counter card exists somewhere" doesn't prove that the *responding* player holds one. **That's correct, and the audit confirms the premise is irrelevant to reachability.**
- In the instrumented run, **99.4% of penalty acceptances (49,037 of 49,324) were made by players holding no counter card.**
- Lacking a counter card is the normal case.

So unreachability can't rest on counter-card availability. The informal phrase in my Phase 3 hand-off message ("impossible for the same kind of reason" as the blocked round) was **wrong in its reasoning**. The two proofs are different. The correct argument, which is the one in GAME_RULES §4.2.2, is about the **discard pile's size**, not about counter cards.

### 3.2 Traced engine behaviour

| Step | Where | Effect on piles |
|---|---|---|
| A penalty is created (2, A♠) | `engine.ts › playCard` | `discardPile ← [...discardPile, card]`, so the length goes up by 1 |
| A penalty is continued (a 2 on a 2-stack; A♥/A♦/A♣ on an A♠ penalty) | `playCard` | Length goes up by 1 |
| Recycling | `piles.ts › drawCards` only | `discardPile ← [top]`, so the length becomes 1 |
| Who calls `drawCards` | `drawCard` (needs `pending === null`, enforced by `rules.ts › checkAction` `DRAW_CARD`); `resolvePenaltyAcceptance` (clears `pending`); the final-card branch of `playCard` (ends the round) | — |
| Actions legal while a penalty is pending | `checkAction`: only `PLAY_CARD` of a counter card, or `ACCEPT_PENALTY` | `DRAW_CARD` → `DRAW_NOT_ALLOWED`; `PASS` → `PASS_NOT_ALLOWED`; `ACCEPT_SKIP` → `NO_SKIP_PENDING` |

### 3.3 Proof (state invariant)

**Invariant I.** In every state reachable from `createInitialRound` through `applyAction`, if `pending` is a 2-stack or A♠ penalty, then `discardPile.length ≥ 2`.

1. **Base case.** `createInitialRound` sets `pending = null`, so I holds.
2. **Transitions that create or continue a penalty** are only `PLAY_CARD` in `playCard`. Before the play, `discardPile.length ≥ 1` (the validator rejects an empty discard pile, and the deal produces exactly one card). The play appends a card, so the length becomes at least 2.
3. **Transitions taken while a penalty is pending** are only a counter play (appends, so the length grows) or `ACCEPT_PENALTY`. Accepting may recycle, but in the *resulting* state `pending = null`. No other action is legal (§3.2), so nothing can shrink the discard pile while the penalty persists.
4. **Transitions with `pending = null`** can't violate I, which only constrains states with a pending penalty.
5. So I holds in every reachable state.

**Corollary.** When `ACCEPT_PENALTY` runs, `drawable = drawPile.length + discardPile.length − 1 ≥ 0 + 2 − 1 = 1`, so at least one card is drawn. Final-card penalties are covered the same way: they're drawn right after the play that appended the final card, so the length is at least 2.

**Zero-card penalty acceptance is therefore unreachable through valid play.**

The bound is **tight**. A minimum of exactly 1 drawable card was observed (§6.2). So shortfalls, where 1 ≤ drawn < required, are very reachable: 46,443 occurred in the audit run.

**Assumptions the proof needs:**
- the state was produced by the engine, not constructed;
- the deal produces exactly one discard;
- `drawCards` is the only code that shrinks the discard pile;
- `checkAction` gates every transition.

All four were verified in the code. The defensive tests in `exhaustion.test.ts` deliberately **construct** states that violate I, a penalty on a one-card discard pile. These are **artificial, constructible-but-unreachable** states, and `validateGameState` intentionally accepts them so the defensive path stays testable.

**Recommendation.** No behaviour change. Keep D-16c's zero-card handling and the `DIAGNOSTIC` event. *Optional, test-only:* assert Invariant I inside `simulation.test.ts`. This needs approval to commit (§10).

## 4. Blocked round: is it reachable?

**Claim (GAME_RULES §4.2.4a):** `BLOCKED` is unreachable in valid play. I re-derived it independently.

1. **When passing is allowed** (`checkAction` `PASS`): `pending === null`, `drawable === 0`, and the player has no playable card.
2. `drawable === 0` means `drawPile.length = 0` and `discardPile.length = 1` (top card T). This state **is reachable**: it was observed in 131,651 states in the audit run.
3. By 52-card integrity, and because `validateGameState` rejects eliminated players holding cards, **all 51 non-top cards are in active players' hands**.
4. **If no suit is active,** the 12 other cards of T's suit are in active hands, and each is playable by suit match (`checkCardRule`). **If suit X is active** (T is a Jack), the cards of suit X in hands number 12 (if T is the Jack of X) or 13, and each is playable. So **some active player Q holds a legal card**, for every player count from 2 to 6 and in both active-suit cases.
5. **The counter.**
   - It increments only on `PASS`, or on a zero-card accept, which is unreachable (§3).
   - It resets on any play or any draw of at least one card.
   - Skip acceptance leaves it unchanged. But a skip exists only immediately after an 8 was played, which reset it.

   Therefore, between a reset and the threshold, the sequence of turns is at most one skip acceptance followed only by passes. During those passes **nothing changes**: no cards move, and the top card, active suit, hands and piles stay identical.
6. Passes advance strictly clockwise through the active players (`turns.ts › nextActivePlayerId`). So A consecutive passes would require **every** active player to pass, including Q. But in that unchanged state Q has a legal card, so `PASS` is rejected for Q (`LEGAL_PLAY_AVAILABLE`, D-16c forced play). This is a contradiction.
7. **Conclusion:** in valid play `consecutiveNoProgressCount ≤ A − 1`, and `BLOCKED` never occurs. This doesn't depend on player count or active suit. The observed maximum was 3, which only occurs with 4 or more players.

**Classification:**
- *Unreachable under valid gameplay*: proven, not merely unobserved in simulations.
- The `BLOCKED` unit tests use **artificial states** (a pre-set counter) to exercise the approved defensive behaviour.

**Recommendation:** no change to D-16d.

## 5. Source-code audit

| Behaviour | Implementation | Verdict | Evidence (tests) |
|---|---|---|---|
| A 2 adds 2, and only a 2 counters | `playCard` (`isTwo` branch: `amount + 2`); `checkCardRule` `TWO_STACK → isTwo` | ✅ | `specials.test.ts` "2s"; `rules.test.ts` penalty restrictions; max stack 8 observed |
| A♠ creates 5 | `playCard` `isAceOfSpades` | ✅ | `specials` "creates a five-card penalty" |
| A passing Ace keeps 5 | `playCard` `isCounterAce && pending ACE` → amount `5`; `checkCardRule` allows only `isCounterAce` | ✅ | `specials` "stays at 5" |
| Acceptance draws what's available and ends the turn | `resolvePenaltyAcceptance` → `drawPenalty`, `next`, `pending null` | ✅ | `specials`, `exhaustion` |
| A shortfall forgives the rest | `drawPenalty` (`forgiven = required − drawn`, `PENALTY_SHORTFALL`) | ✅ | `exhaustion` shortfall tests |
| A Jack changes the suit and can't cancel penalties | `playCard` Jack branch; `checkCardRule` pending-first | ✅ | `specials` Jack, `rules` |
| An 8 skips, with unlimited chains | `playCard` `isEight` (`SKIP_PASSED`); `acceptSkip` | ✅ | `specials` chains; a chain of 4 observed |
| With 2 players, an uncountered 8 gives another turn | `nextActivePlayerId` with 2 active players | ✅ | `specials` "two players" |
| The 7♥ ends the round | `playCard` (checked before the final-card branch) | ✅ | `specials`, `final-card` |
| A final Jack or 8 has no effect | `finalCardPenalty` returns `null` | ✅ (see L-3) | `final-card` |
| A final 2 or A♠ applies its penalty | `finalCardPenalty`, `drawPenalty(..., true)` | ✅ | `final-card`; 6 final 2s on stacks and 4 final passing Aces observed |
| Recycling keeps the top card and effects | `drawCards` keeps `top`; the callers keep `activeSuit`/`pending` | ✅ | `exhaustion` recycling |
| The counter increments and resets as documented | `playCard` / `drawCard` / `resolvePenaltyAcceptance` reset; `pass` and the zero-card branch → `afterNoProgress`; `acceptSkip` unchanged | ✅ | `exhaustion` blocked tests, `specials` skip test |
| Blocked round follows D-16d | `afterNoProgress` (`count ≥ active` → `BLOCKED`, `winnerId: null`) | ✅ (defensive) | `exhaustion` |
| Rejected actions leave the state unchanged | `applyAction` returns before any transition; transitions are pure | ✅ | `state-integrity`, the `reject` helper |
| Invalid input states are refused | `applyAction` → `validateGameState(input)` | ✅ | `state-integrity` |
| The event log is structured and leaks no cards | `state.ts › GameEvent`; only counts are logged | ✅ (count corrected, L-1) | all suites |

**No Critical, High or Medium code defects were found.** The low-severity items are listed in §8.

## 6. Simulation quality

### 6.1 Committed suite (`tests/engine/simulation.test.ts`)

| Criterion | Status |
|---|---|
| Deterministic seeds | ✅ Fixed seed ranges, plus a seeded picker (`seed ^ 0x5bd1e995`). A reproducibility test compares whole final states |
| All three play styles | ✅ uniform (1,500), hoarder (500), shedder (1,000) |
| State validated after every action | ✅ `validateGameState` in the loop, in addition to `applyAction`'s own checks |
| Illegal actions checked | ⚠️ **Partly.** Every 7th step it tries an out-of-turn draw, an unplayable card or an illegal pass. It doesn't try wrong-type accepts, a draw under a pending effect, or `chosenSuit` misuse. Those are covered by unit tests only |
| Step cap | ✅ 5,000. It was never reached; the maximum was 413 |
| Reproducible failure reports | ✅ `{seed, players, policy, step, reason}` collected and asserted empty |
| Mechanics exercised (from the Phase 3 statistics) | ✅ Recycling (9,233), shortfalls (551), passes (182), skip chains (1,368 counters), Ace passes (380), stack increases (1,406), final-card penalties (140) |
| Not exercised by simulation | ⚠️ **Eliminated seats**: `createInitialRound` never creates them, so D-18 skipping in-game is covered only by unit tests. **`BLOCKED` / zero-card accept**: unreachable by proof (§3, §4) |

### 6.2 Independent audit run (temporary, not committed)

- **Setup:** 1,600 rounds, 400 per policy, 2–6 players, with a 3,000-step cap.
- **Policies:** the three above, plus a new adversarial **"exhauster"** that draws 95% of the time and otherwise prefers penalty cards. It was built to try to reach the zero-card and blocked states.

| Metric | Value |
|---|---|
| Engine failures (rejected legal action, invalid state, no legal action) | **0** |
| Invariant I violations (penalty pending with fewer than 2 discards) | **0** |
| Penalty acceptances / those without any counter card | 49,324 / 49,037 |
| Minimum drawable at acceptance | **1** (the bound is tight) |
| States with nothing drawable / with a penalty also pending | 131,651 / **0** |
| Passes (2 / 3 / 4 / 5 / 6 players) | 331 / 660 / 364 / 526 / 599 |
| Maximum `consecutiveNoProgressCount` | 3 (always below the number of active players) |
| Blocked rounds / diagnostics | **0 / 0** |
| Max 2-stack / longest skip chain | 8 / 4 eights |
| Final-card penalties / with a shortfall / final 2 on a stack / final passing Ace | 43 / 4 / 6 / 4 |
| Rounds cut off at the 3,000-step cap | **35, all exhauster.** The engine still had legal moves; see M-1 |

**Simulations do not prove correctness for all states.** Over 4,600 rounds and several hundred thousand actions they found no counterexample, and their results agree with the proofs in §3 and §4. The proofs are what establish unreachability.

## 7. Tests executed (actual results)

| Check | Command | Result |
|---|---|---|
| Unit + component + simulation | `npm run check` (`tsc --noEmit` + `expo lint` + `jest`) | **0 type errors, 0 lint problems, 15 suites, 225/225 passed** (27.4 s) |
| Simulation suite alone | `npx jest tests/engine/simulation.test.ts` | 5/5 passed, 0 failures, max 413 steps |
| Engine purity, lint probe | A temporary `src/engine/__probe.ts` with a `react-native` import and `Math.random()` | **2 errors reported, as expected**. File deleted |
| Engine purity, imports | grep for non-relative imports in `src/engine/*.ts` | None |
| Android bundle | `npx expo export --platform android` | **Succeeded** (2.5 MB Hermes bundle) |
| Audit instrumentation | temporary `tests/zz-audit-scratch.test.ts` | Passed. Results in §6.2. File deleted |

## 8. Issues

| ID | Severity | Location | Issue | Action |
|---|---|---|---|---|
| — | **Critical / High** | — | None found | — |
| **M-1** | **Medium** (liveness and design risk, not a rule defect) | Rules as approved (R-07 permits drawing while holding a playable card; D-17 recycling) | A round has **no progress-based termination guarantee**. A player who keeps drawing can extend a round indefinitely: 35 of 400 exhauster rounds ran past 3,000 actions while still legally progressing. D-16d only prevents loops *without* progress. This matches the official rules | **No engine change proposed.** Phase 4+ should make sure bot strategy prefers playing over drawing. Optionally, add a UI or session safeguard only with an approved decision |
| **L-1** | Low (documentation) | `PHASE_3_REPORT.md` §10, `ARCHITECTURE.md` §3.2 | They claimed "20 event types". `state.ts` defines **18** | **Corrected** (factual) |
| **L-2** | Low (documentation and reasoning) | `PHASE_3_REPORT.md` §14; the Phase 3 hand-off message | The zero-card unreachability was cross-referenced to the blocked-round proof (§8), and the hand-off said it held "for the same kind of reason". The real argument is Invariant I (§3.3) | `PHASE_3_REPORT.md` cross-reference **corrected**. This report states the correct proof |
| **L-3** | Low (documentation vs behaviour) | `rules.ts › checkAction` (`PLAY_CARD`, Jack branch); `PHASE_3_REPORT.md` §9 | For a **final** Jack, a supplied *valid* suit is ignored, but an *invalid* suit is rejected (`INVALID_SUIT`). The report said "a supplied suit is ignored". The behaviour is reasonable | Report wording **corrected**. No code change. The code comment "(D-05, ignored if given)" is slightly imprecise; it could be fixed if you approve |
| **L-4** | Low (test gap) | `simulation.test.ts › probeIllegal` | Illegal-action probes don't cover wrong-type accepts, a draw under a pending effect, or `chosenSuit` misuse. These are covered by unit tests only | Optional test-only addition (needs approval) |
| **L-5** | Low (test gap) | `simulation.test.ts` | Eliminated seats are never simulated. Invariant I isn't asserted in the committed tests | Optional test-only additions (needs approval) |
| **L-6** | Low (robustness) | `stateValidation.ts` | Doesn't check `rngState` / `actionCount` are integers, or that exactly one player is human | Optional hardening (needs approval) |
| — | No issue found | All behaviours in §5 | — | — |

## 9. Unresolved decision register (exact entries from `docs/GAME_RULES.md` §4.1)

### D-12

> **Ambiguity:** Everyone crosses 502 and the lowest totals tie
> **Decision:** **Joint winners** (recorded as a shared win).
> **Rationale:** Fair and simple. No official rule exists.
> **Alternative:** The round winner wins, or the earlier seat wins.
> **Status:** Proposed

1. **Question.** In the R-20 situation ("if that would leave nobody, the player with the lowest total wins"), what happens when two or more players share the lowest total?
2. **Options.**
   - (a) Joint winners. This is the recommendation.
   - (b) The round winner wins.
   - (c) The earlier seat wins.
3. **Current recommendation:** (a).
4. **Consequences.**
   - (a) records several winners. `GameHistory.winnerNames` is already an array (ARCHITECTURE §3).
   - (b) favours the player who just won the round, which overlaps with D-13's protection logic.
   - (c) is arbitrary and depends on seating.
5. **Affects:** game-winner determination, after elimination. Not scoring, not round progression.
6. **Dependency: D-13, and this dependency is critical.**
   - *Under D-13's recommendation* (protection first), the round winner always survives. Every valid round has a winner (BLOCKED is unreachable, §4). So "nobody would remain" can't happen, and **D-12 and the R-20 fallback become unreachable in valid play.**
   - Under D-13's *alternative*, D-12 becomes reachable.
7. **Completeness.** Option (b) isn't fully defined if the round winner isn't among the tied players. Nothing else is missing.

### D-13

> **Ambiguity:** Round-winner protection vs the "lowest total wins" tie-break
> **Decision:** **Protection takes precedence.** The round winner is never eliminated that round. If they are the only player left, they win the game. The tie-break applies only if no protected player remains.
> **Rationale:** Protection is stated in four places ([R], [F], [H], [C]). Every *officially defined* round ending has a winner, so the tie-break only matters after a round with no winner, i.e. the blocked round proposed in D-16d.
> **Alternative:** Apply the tie-break first, so the lowest total wins even over a protected winner.
> **Status:** Proposed

1. **Question.** Two official statements conflict when every player, including the round winner, reaches 502 or more:
   - R-09b / R-19: the round winner "cannot be eliminated in a round you win";
   - R-20: "if that would leave nobody, the lowest total wins".
2. **Options.**
   - (a) Protection first. This is the recommendation.
   - (b) Tie-break first.
3. **Current recommendation:** (a).
4. **Consequences.**
   - **(a):**
     - A round winner at 502 or more survives. If they're alone, they win the game. If others remain under 502, the game continues, and the winner is re-checked after the next round.
     - Totals never decrease, so a protected player at 502 or more survives each later round only by winning it.
     - **The R-20 fallback is never used in valid play.** Its rationale cites the blocked round, which the audit proves unreachable (§4).
   - **(b):** honours R-20 literally. The lowest total can beat a protected round winner, which overrides the protection sentence stated in four places.
5. **Affects:** elimination and game-winner determination.
6. **Dependency:** decides whether D-12 is reachable (see D-12).
7. **Completeness.** The rationale's reference to "the blocked round proposed in D-16d" is out of date: D-16d is now approved and proven unreachable. The decision itself is complete. Because it changes how an official sentence applies, it **needs an explicit choice**.

### D-14

> **Ambiguity:** Starter of the next round when several players tie on fewest round points, or when the 7♥ winner did not score fewest
> **Decision:** The **active player with the fewest points scored in the previous round** starts. Ties go to the **round winner** if they are among the tied players. Otherwise the earliest tied player in turn order after the previous round's starter starts.
> **Rationale:** Follows [R]'s primary rule literally.
> **Alternative:** The round winner always starts.
> **Status:** Proposed

Related text in GAME_RULES §4.2.4, step 9: for a blocked round, "the earliest tied player clockwise from this round's starter".

1. **Question.** Who starts round N+1, given R-22 ("fewest points in the previous round goes first, so the last round's winner always starts")?
2. **Options.**
   - (a) Fewest round points, with the tie-break above. This is the recommendation.
   - (b) The round winner always starts.
3. **Current recommendation:** (a).
4. **Consequences.**
   - **(a)** After a 7♥ win where the winner kept cards (for example 35 points) and another player scored fewer, that other player starts. This follows R-22's primary sentence.
   - **(b)** Simpler. The winner always starts, following R-22's secondary clause. It disagrees with (a) only after a 7♥ win.
   - After an `EMPTIED_HAND` win, the winner scores 0 and is the only player with 0, so both options pick the winner.
5. **Affects:** round progression and the next round. Needs round scoring (R-17) first.
6. **Dependencies:** round scoring (not yet implemented). The blocked-round clause is unreachable (§4). **The implementation of round 2 onwards** also needs the deal to support eliminated players and a starter other than the human. `createInitialRound` covers round 1 only (D-15).
7. **Completeness: two gaps.**
   1. "Earliest tied player in turn order **after** the previous round's starter" doesn't say whether the previous starter, if tied, counts first or last. Is it exclusive or inclusive?
   2. It doesn't say what happens if the previous round's starter has since been eliminated. Counting clockwise from their seat still works, but this should be stated.

### D-21

> **Ambiguity:** The human is eliminated while bots remain
> **Decision:** Offer a choice: **Watch** (bots play on, with animation) or **Skip to result** (simulated instantly). The final standings are recorded either way.
> **Rationale:** Good UX. It doesn't change the rules.
> **Alternative:** End the game immediately.
> **Status:** Proposed

1. **Question.** What happens to the game once the human is out?
2. **Options.**
   - (a) A Watch / Skip-to-result choice. This is the recommendation.
   - (b) End immediately.
3. **Current recommendation:** (a).
4. **Consequences.**
   - (a) needs bot strategy, and for "Skip", fast headless simulation, which the engine already supports. Full standings are produced.
   - (b) is simpler but leaves the bots' final order and the game winner **undetermined**, so history records would be incomplete.
5. **Affects:** game progression after elimination, history (FR-17) and UI (FR-20). It doesn't affect scoring rules.
6. **Dependencies:** elimination (R-19), D-12/D-13 for the final winner, bot strategy (a later phase), and the round-2+ deal (see D-14).
7. **Completeness: a gap.** "Final standings are recorded" assumes a **placement order**, but no decision defines how eliminated players are ranked. For example: by the round they were eliminated in, then by total, and what to do with ties in the same round. `GameHistory.players[].placement` (ARCHITECTURE §3) needs this. **This is a missing decision, not an option to invent here.**

### D-22

> **Ambiguity:** House-rule variants
> **Decision:** **Not implemented in the MVP.** They could become optional settings later, if approved.
> **Rationale:** Keeps scope tight. Standard rules come first.
> **Alternative:** —
> **Status:** Proposed

1. **Question.** Should any optional `[H]` variants be supported? Examples: winner scores 0, escalating Ace penalty, drawn card playable at once, 5-card deals for 6+ players, 252/1002 thresholds, two decks.
2. **Options.** Only "not in MVP" is recorded. **No alternative option is documented.**
3. **Current recommendation:** exclude.
4. **Consequences.** Standard rules only. Note that the engine already hard-codes standard values (5-card Ace penalty, 7 cards, 502), so adding variants later would need parameterisation.
5. **Affects:** nothing in the next phase.
6. **Dependencies:** none.
7. **Completeness:** complete as a scope decision. The alternative column is empty.

## 10. Recommendations and approvals needed before Phase 4

**Engine:** trustworthy for Phase 4 as it stands. There are no Critical, High or Medium code defects. No behaviour or rule changes are recommended.

**Decisions required from the student or supervisor:**
1. **D-13** (protection vs tie-break): choose (a) or (b). This is the key decision, since it determines whether D-12 and the R-20 fallback can ever happen.
2. **D-12**: approve joint winners, or another option. It matters only if D-13 (b) is chosen, but should be recorded either way.
3. **D-14**: approve (a) or (b), and **clarify the two gaps**: whether the previous starter counts in the "after" tie-break, and what happens if that starter has been eliminated.
4. **New, missing decision: final placement ordering** for standings and history: how eliminated players and ties are ranked. Needed for D-21 and FR-17.
5. **D-21** and **D-22**: approve or amend. Neither blocks scoring and elimination work, but D-21 blocks the end-of-game flow.
6. **D-13's rationale wording** mentions the blocked round as if it could occur. It could be updated to note §4 of this audit. This is a wording change to a decision record, so it needs approval.

**Optional, test-only or wording changes (each needs approval to commit):**
- Assert Invariant I in `simulation.test.ts` (L-5).
- Broaden the illegal-action probes (L-4).
- Add simulations with eliminated seats once Phase 4 can create them (L-5).
- Make the D-05 code comment precise (L-3).
- Harden validation (L-6).

**Liveness (M-1):** make sure Phase 4+ bot strategy prefers playing over drawing. No rule change is needed.
