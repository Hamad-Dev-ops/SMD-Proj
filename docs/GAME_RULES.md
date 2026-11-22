# 502 Card Battle — Verified Game Rules

> **Status (updated 22 Nov 2026, second Phase 3 review):**
> - **Approved:** D-01, D-03–D-09, D-12–D-15, D-16a–D-16d, D-17–D-25 (D-12, D-13, D-14, D-21, D-22 and the new D-25 approved with the Phase 4 brief).
> - **Still proposed:** none.
> - The full register is §4.3.
>
> Research date: 22 November 2026, re-checked for §4.2 the same day. The official `/rules` page states "Updated 6 November 2026".

## 1. Sources

| Key | URL | Loaded? |
|---|---|---|
| **[R]** | https://502-game.vercel.app/rules | Yes (server-rendered HTML, HTTP 200) |
| **[F]** | https://502-game.vercel.app/faq | Yes |
| **[H]** | https://502-game.vercel.app/house-rules | Yes |
| **[S]** | https://502-game.vercel.app/strategy | Yes |
| **[C]** | https://502-game.vercel.app/score-calculator | Yes |
| **[Home]** | https://502-game.vercel.app/ | Yes |

Quoted text below is short and exact. Everything else paraphrases the source.

**Confidence levels**

- **Confirmed**: the sources say it explicitly.
- **Inferred**: strongly implied but not stated outright.
- **Unclear**: the sources don't settle it, or contradict each other. These need a project decision (see §4).

**Decision status:** **Approved** (by the student, for implementation), **Pending** (proposal under review) or **Proposed** (not yet reviewed).

**Precedence policy**
1. Explicit assignment requirements from the course come first.
2. For game mechanics, the official site (`[R]`, then `[F]`, `[H]`, `[S]`, `[C]`) is the reference.
3. Anything the sources leave unsettled gets a *project decision* (D-xx). We label these as our own decisions and never present them as official rules. **Approving a decision makes it a project rule, not an official one.**
4. House-rule variants in `[H]` are **not** part of the standard game. They are excluded from the MVP.

---

## 2. Rule-verification table

| # | Rule | Officially documented behaviour | Source | Confidence |
|---|---|---|---|---|
| R-01 | Objective | Each round, try to empty your hand first. Cards left in hand become penalty points. The "last player under 502 wins". | [R], [Home] | Confirmed |
| R-02 | Players | "502 is a fast shedding card game for 2 to 6 players". 3–5 is recommended. | [R], [Home], [C] | Confirmed |
| R-03 | Deck | "One standard 52-card deck without jokers." Two-deck play is a house variant only. | [R], [H] | Confirmed |
| R-04 | Deal | 7 cards to every player still in the game, for every table size. Dealing 5 cards with 6+ players is a house variant. | [R], [H], [Home] | Confirmed |
| R-05 | Initial discard | Turn up the next card. "If the starting card is a 2, a Jack, any Ace or the 7 of Hearts, put it back at the bottom of the deck and turn up another card. The round must start on a neutral card." An **8 is not excluded**. | [R] | Confirmed. A starting 8 has no effect: **D-04, approved**. If no neutral card can be turned up: **D-23, approved**. |
| R-06 | Matching | Play a card that matches the top discard by **suit or value**, or draw one card. "On a normal turn you do exactly one of these two things." | [R], [H] | Confirmed |
| R-07 | Drawing | Draw exactly one card. "Your turn ends straight away; you cannot play the card you just drew until your next turn." You may draw even when you hold a playable card, but only when no penalty is pending. | [R], [F] | Confirmed. No page mentions passing, or a turn where drawing is impossible (see §4.2). |
| R-08 | Jack | "Wild. Can be played on any card." You name a suit and "the next player must follow that suit". The next player may also answer with another Jack or the 7♥, or draw. A Jack **cannot** be played on a pending penalty. | [R], [F], [H] | Confirmed. How long the named suit lasts: **D-03, approved**. |
| R-09 | 7 of Hearts | Wild. It can be played on any card and "ends the round immediately with you as the winner, however many cards you still hold". | [R], [F], [H] | Confirmed |
| R-09a | 7♥ winner's cards | "The cards still in your hand are added to your score". The variant where the winner scores 0 is a house rule only. | [F], [R], [H] | Confirmed |
| R-09b | 7♥ elimination protection | The winner "cannot be eliminated in a round you win". Protection lasts only that round, and they are re-checked after the next round. | [F], [R], [H] | Confirmed |
| R-09c | 7♥ during a pending penalty | [R]: "A Jack or the 7 of Hearts cannot cancel a pending penalty". Also, under a pending penalty "normal play is paused". But the 7♥ row and round-end section say "at any time". | [R] | Unclear (contradiction). Resolved by **D-01, approved**. |
| R-10 | 2 penalty | The next player draws 2. They may answer with another 2, which adds +2 (2, 4, 6, 8) and passes the total on. "The first player who cannot or will not add a 2 draws the whole total." | [R], [H], [F] | Confirmed |
| R-10a | Answering a 2 | "Only a 2 answers a 2." An Ace cannot answer a 2-penalty. | [H], [F] | Confirmed |
| R-11 | Ace of Spades | The next player draws 5. They may "play any other Ace to pass the 5 cards on". | [R], [H] | Confirmed |
| R-11a | Answering A♠ | "Only an Ace answers the Ace of Spades." A 2 cannot answer it. | [H], [F] | Confirmed |
| R-12 | Ace penalty size | "The penalty stays at 5; it never grows." An escalating 5/10/15 Ace penalty is a house variant only. | [R], [F], [H] | Confirmed |
| R-12a | Other Aces | A♥/A♦/A♣ have no effect on their own. Their only power is passing a pending A♠ penalty. | [R] | Confirmed |
| R-13 | 8 skip | "The next player is skipped." They may counter with their own 8 and "the skip moves to the player after them". Otherwise "they lose their turn but do not draw". | [R], [F], [H] | Confirmed |
| R-13a | Skip chains | No limit is stated. Chaining follows from the counter rule. | [R] | Inferred. **D-19, approved** |
| R-14 | Penalty restrictions | "When a 2-penalty, an Ace-penalty or a skip is waiting for you, normal play is paused. You may only answer with the matching card type (a 2, an Ace or an 8) or accept the penalty." Jacks and the 7♥ cannot cancel a penalty. Cancelling with wild cards is a house variant, and the site recommends against it. | [R], [F], [H] | Confirmed. This also rules out the 7♥ under a pending **skip**. |
| **R-14a** *(added in the Phase 3 review)* | Accepting a draw penalty ends the turn | Worked example: "Hina now owes 4 cards. She has no 2, so she draws 4 and her turn ends." Play then moves to the next player. | [R] (example round) | **Confirmed** for a 2-stack only. **For the A♠ penalty, it's a project interpretation (D-24, approved).** No official sentence states it. |
| R-15 | Turn order | "Play always moves in the same direction around the table." "502 has no reverse card." | [R] | Confirmed. Clockwise: **D-18, approved**. |
| R-16 | Round end | "The round ends the moment a player: plays their last card, or plays the 7 of Hearts at any time." No other ending is described. | [R] | Confirmed |
| R-16a | Final 2 / A♠ | "If your final card is a 2 or the Ace of Spades, the next player still has to draw the penalty before the round is scored, and they get no chance to answer it." | [R], [S] | Confirmed |
| R-16b | Final Jack / 8, final 2 on a stack, final passing Ace | Not addressed. | — | Unclear. Resolved by **D-05–D-08, approved**. |
| R-17 | Card values | 7♥ and A♠ = **100**. 2, 8, Jack (any suit) = **30**. A♥/A♦/A♣ = **20**. 10, Q, K = **10**. 3, 4, 5, 6, 9 and the other 7s = **5**. Going out scores 0. | [R], [C] | Confirmed |
| R-18 | Cumulative score | "Scores carry over from round to round." | [R] | Confirmed |
| R-19 | Elimination | "anyone whose total is 502 or more is eliminated" (≥ 502). Checked after each round. The round winner is exempt that round. | [R], [C], [F] | Confirmed |
| R-20 | Simultaneous elimination | Several players can be eliminated together. "If that would leave nobody, the player with the lowest total wins." Equal lowest totals are not addressed. | [F], [R], [H] | Confirmed. Ties: D-12, D-13 (proposed). |
| R-21 | Game end | The game ends when one player remains. | [R] | Confirmed |
| R-22 | Next-round starter | "The player who collected the fewest points in the previous round goes first, so the last round's winner always starts." [F] says "normally" the previous winner. First round: "the first player to join the table starts". | [R], [F] | Confirmed in principle. Round 1: **D-15, approved**. Ties and the 7♥ case: D-14 (proposed). |
| R-23 | New round | Fresh shuffle of the full 52-card deck. Deal 7 to each **remaining** player. Neutral starting card. | [R] | Confirmed |
| R-24 | Draw-pile exhaustion | "If the draw pile runs out, every card in the discard pile except the top card is shuffled to become the new draw pile." This is the **only** sentence on any page about running out. [H] adds that with 6 players "the draw pile is tiny, so it is reshuffled often". | [R], [H] | The recycling procedure is Confirmed. Its timing, a shortfall, nothing left to draw, and blocking are **not stated anywhere**. They're resolved by project decisions **D-17, D-16a–d (approved)**: see §4.2. |
| R-25 | Pending penalty when someone goes out on an ordinary card | Not addressed. | — | Inferred impossible. **D-09, approved**; enforced by the validator |
| R-26 | Misplays | Only a face-to-face tip: take the card back and draw 1. | [H] | Not applicable. The app blocks illegal moves. |

### 2.1 Assumptions from the original proposal that the sources contradict

| Common assumption | Verified reality |
|---|---|
| The 7♥ winner scores 0 | **False.** They score the cards left in hand. Scoring 0 is a house variant only. |
| The 7♥ winner is protected forever, or the protection is an "instant game win" | **False.** Protection lasts only the round they win. |
| The Ace-of-Spades penalty grows when passed | **False.** It stays at 5. Growing is a house variant only. |
| A Jack or the 7♥ can cancel a penalty | **False** for the Jack. Contradictory text for the 7♥ (resolved by D-01: it can't). |
| A Jack is worth 10, like a face card | **False.** A Jack is 30. |
| Elimination happens only when a total *exceeds* 502 | **False.** It happens at **502 or more**. |
| A drawn card can be played immediately | **False.** Playing it at once is a house variant only. |
| An Ace (any) can answer a 2-penalty | **False.** "Only a 2 answers a 2." |

---

## 3. Derived mechanics (no decision needed)

These follow from the confirmed rules, so they need no approval:

- **Counter cards always match.** A 2 played on a 2, an Ace on an Ace, and an 8 on an 8 all match by value. Countering needs no special matching rule.
- **The A♠ is a normal card for matching.** It can be played on any Spade or any Ace (R-06) and triggers the 5-card penalty. "Any **other** Ace" means the A♠ cannot pass itself. There is only one A♠, so this never comes up.
- **Total cards are conserved.** The draw pile, discard pile and all hands always add up to exactly 52 unique cards.
- **Every officially defined round ending has a winner** (R-16): the player who goes out, or who plays the 7♥. The only exception is the project-specific `BLOCKED` round (D-16d, approved, §4.2), which has **no** round winner. It is provably unreachable in valid play (§4.2.4a) and exists only as a defensive guarantee.
- **A penalty or skip is always created by a play, and a play always leaves ≥ 2 cards in the discard pile.** So at the moment any penalty becomes due, at least one card is drawable (§4.2.3).
- **A wild card is always playable when no penalty is pending.** A player holding a Jack or the 7♥ therefore always has a legal play on a normal turn.

---

## 4. Project decisions

### 4.1 Decision table

| ID | Ambiguity | Decision | Rationale | Alternative | Status |
|---|---|---|---|---|---|
| **D-01** | Can the 7♥ be played while a penalty is pending? | **No.** While a 2-penalty or A♠ penalty is pending, only the matching counter or accepting is allowed. (Under a pending **skip**, R-14 already excludes the 7♥, since only an 8 or accepting is allowed.) | [R] says "normal play is paused" and that the 7♥ "cannot cancel a pending penalty". [F] lists only the 2 and Ace as answers. | Allow the 7♥ to end the round after the player draws the penalty. | **Approved** |
| **D-03** | How long does a Jack's named suit last? | It stays active **until another card is played**. It persists through draws, passes and skips. | Otherwise a draw would silently revert to "match a Jack". | Applies only to the very next player. | **Approved** |
| **D-04** | Does a starting 8 skip the first player? | **No.** The starting card has no effect. It only sets the suit and value to match. The initial discard must be neutral (R-05). | The rule's purpose is "a neutral card". Applying an effect nobody played is unexpected. | Skip the first player. | **Approved** |
| **D-05** | Final card is a Jack | The round ends at once. **No suit is chosen.** | No next turn exists. | — | **Approved** |
| **D-06** | Final card is an 8 | The round ends at once. The skip has no effect. | Same reason. | — | **Approved** |
| **D-07** | Final 2 played on an existing 2-stack | The next player draws the **full accumulated total** (e.g. 4 or 6) with no chance to answer, then the round is scored. *(A final 2 with no stack, or a final A♠, is already covered by R-16a, which is confirmed.)* | Consistent with R-10 and R-16a. | — | **Approved** |
| **D-08** | Final card is an Ace passing a pending A♠ penalty | The next player draws **5** with no chance to answer, then the round is scored. | A passed penalty must land, as in R-16a. | — | **Approved** |
| **D-09** | Penalty pending when someone goes out on an ordinary card | **Cannot happen.** Under a pending penalty, only the matching counter is legal (R-14). | Follows from the confirmed rules, and the engine enforces it. | — | **Approved** |
| **D-12** | Everyone crosses 502 and the lowest totals tie | **Joint winners.** If the R-20 lowest-total tie-break is reached, every player tied at the lowest cumulative score is a joint winner. No seat-order or other tie-break. | Fair and simple. No official rule exists. Under D-13 this is a **defensive fallback**: it can only be reached after a round with no winner (`BLOCKED`), which is unreachable in valid play (§4.2.4a). | (Rejected: the round winner wins, or the earlier seat wins.) | **Approved** |
| **D-13** | Round-winner protection vs the "lowest total wins" tie-break | **Protection takes precedence.** The round winner is never eliminated in the round they win, even at 502 or more. If other players remain active, the match continues with the protected winner still active. If only the protected winner remains, they win the match. The R-20 tie-break applies only if no protected player remains. | Protection is stated in four places ([R], [F], [H], [C]). Every officially defined round ending has a winner, and `BLOCKED` is unreachable (§4.2.4a), so the R-20 fallback is defensive only. | (Rejected: tie-break first.) | **Approved** |
| **D-14** | Starter of the next round | The **active player with the fewest points scored in the previous round** starts. If several active players tie: (1) if the previous round's winner is among them, they start; (2) otherwise, the first tied player found clockwise **after** the previous round's starter. The previous starter is an **exclusive** reference: counting begins at the next seat clockwise, so the starter themselves is considered last. If the previous starter has since been eliminated, their seat is still the reference point and eliminated seats are skipped. An eliminated player is never selected. | Follows [R]'s primary rule literally. Gaps identified in the Phase 3A audit, clarified by the student. | (Rejected: the round winner always starts.) | **Approved** |
| **D-15** | Who starts the first round ("first player to join")? | **The human player (seat 0).** | In single-player mode the human "joins" first. | Random starter. | **Approved** |
| **D-16a** | When is the game "exhausted", and does that end the round? | One condition, `drawable = 0`. It does **not** end the round. See §4.2.2. | §4.2 | End the round (rejected) | **Approved** (with clarification) |
| **D-16b** | Penalty due, but fewer cards available | Draw all available cards, forgive the rest, clear the penalty, end the turn, and log the required vs drawn counts. See §4.2.3. | §4.2 | Carry the debt forward, or convert it to points (rejected) | **Approved** (with clarification) |
| **D-16c** | Turn behaviour while exhausted | A forced play if one is legal, otherwise PASS. Penalties can still be countered. A zero-card accept forgives the penalty. The `consecutiveNoProgressCount` rules apply. See §4.2.2. | §4.2 | Voluntary pass (rejected) | **Approved** (revised as directed) |
| **D-16d** | Nobody can make progress | A `BLOCKED` round with no round winner and no protection. Every active hand is scored, and cumulative scoring and elimination apply normally. See §4.2.4. | §4.2 | Lowest hand "wins" (Option B, rejected) | **Approved** (Option A) |
| **D-17** | When does recycling happen? | Lazily, whenever a card is needed and the draw pile is empty (including partway through a penalty). The active suit, pending penalty and current turn are preserved. See §4.2.1. | §4.2 | Eager reshuffle (rejected) | **Approved** |
| **D-18** | Direction of play | Clockwise, meaning ascending seat index, wrapping around. Eliminated players are skipped. | The rules require only a consistent direction. | — | **Approved** |
| **D-19** | Length of skip chains | Unlimited. Each 8 counter moves the skip one seat on. In a 2-player game, an uncountered 8 means the person who played it plays again. | Follows from R-13. | — | **Approved** |
| **D-20** | Top card after a penalty is accepted | The effect is cleared. The next player matches the 2 / A♠ / 8 normally by suit or value. Playing a fresh 2 on it starts a new penalty. | Effects trigger only when a card is played. | — | **Approved** |
| **D-21** | The human is eliminated while bots remain | The match enters a **typed pending-decision state**. The future UI offers **Watch** (bots play on visibly) or **Skip to Result** (the rest of the match is simulated at once). **Both must produce the same final standings and placements.** If the match ends in the same round, there is no pending decision. | Good UX. It doesn't change the rules. | (Rejected: end the game immediately.) | **Approved** (Phase 4 implements only the state and the resolution boundary; bots, simulation and UI come later) |
| **D-22** | House-rule variants | **Excluded from the MVP.** No optional settings, escalating Ace penalty, playable drawn cards, other thresholds, other deal sizes or extra decks. | Keeps scope tight. Standard rules only. | — | **Approved** |
| **D-23** | After dealing, **every** remaining card is a 2/J/A/7♥, so R-05's procedure can never produce a neutral card | **Re-deal**: gather all 52 cards, reshuffle with the game RNG and deal again. The Phase 2 engine detects this (`NO_NEUTRAL_STARTING_CARD`), and the Phase 3 game setup will loop until a deal succeeds. | Only possible with 6 players (10 cards remain and 13 cards are excluded). The probability is about 1.8 × 10⁻⁸, and it occurred 0 times in 200,000 seeded deals. Not covered by the official rules. | — | **Approved** |
| **D-24** | Does accepting the **A♠** penalty end the turn? | **Yes**, exactly like the 2-stack (R-14a). This is a **project interpretation**: the official example only shows a 2-stack. | Same mechanism ("draw the penalty"). It was approved as part of the D-16b review, which ends the turn after any penalty draw. | Let the player also play after drawing (no basis). | **Approved** |
| **D-25** *(added Phase 4)* | Final placement ranking | (1) The overall match winner (or every joint winner, D-12) is 1st. (2) Among eliminated players, being eliminated in a **later** round ranks higher. (3) Within the same elimination round, the **lower** cumulative score ranks higher. (4) Players tied on every applicable criterion **share** a placement, using competition ranking (1, 2, 2, 4 or 1, 1, 3). Seat order is never a tie-break. | The Phase 3A audit found D-21's "final standings" had no ranking rule. | — | **Approved** |

### 4.2 Draw-pile exhaustion (D-17, D-16a–D-16d). **APPROVED 22 Nov 2026**

**Official basis.** I re-checked /rules, /faq and /house-rules on 22 Nov 2026.

| Point | Status |
|---|---|
| "If the draw pile runs out, every card in the discard pile except the top card is shuffled to become the new draw pile." | **Official (R-24)**. The only sentence about running out |
| A normal draw ends the turn | **Official (R-07)** |
| Accepting a 2-stack penalty ends the turn | **Official (R-14a, worked example)** |
| Accepting the A♠ penalty ends the turn | **Project interpretation (D-24)** |
| "On a normal turn you do exactly one of these two things": play or draw. The word "pass" never appears | **Official (R-06)** |
| When recycling happens, a shortfall, nothing to draw, passing, a blocked round, any round ending beyond R-16 | **Not stated anywhere.** Everything below on these points is an **approved project decision**, not an official rule |

**Terms.**
- `drawable = drawPile.length + max(0, discardPile.length − 1)`. These are the cards obtainable right now, including by recycling.
- **Progress** means a card was played, or at least one card was successfully drawn.
- **`consecutiveNoProgressCount`** is a per-round counter, set to 0 when the round starts.
- **Active players** are the players not eliminated. Elimination happens only between rounds (R-19), so the number of active players, `A`, is constant within a round.

#### 4.2.1 Recycling (D-17). Approved

- **Trigger.** A card must be drawn at a moment when `drawPile` is empty. That moment can be a normal draw, accepting a penalty, or the target's draw for a final-card penalty (R-16a, D-07, D-08).
- **Transition.**
  1. `recycled ← discardPile` minus its top card.
  2. `drawPile ← shuffle(recycled, gameRng)`.
  3. `discardPile ← [top]`.
  4. Continue drawing.
- **Preserved:** the top card, `activeSuit` (D-03), `pendingEffect` and `currentPlayer`.
- **Turn.** Recycling doesn't end or use up a turn. The draw action ends the turn as usual (R-07, R-14a, D-24).
- **At most one recycle per draw action.** After a recycle the discard pile holds only its top card, so a second recycle within the same action can recover nothing.
- **Log:** `DISCARD_RECYCLED { cards: k }`.

#### 4.2.2 Exhaustion condition and turn behaviour (D-16a + D-16c, merged). Approved

**One condition.** The game is *exhausted* exactly when `drawable = 0`, meaning the draw pile is empty and the discard pile holds only its top card. "Only the top discard is left" and "no recyclable cards are available" are the **same** condition. It isn't stored as a separate phase: the engine derives it from the pile sizes.

**Exhaustion never ends the round by itself (D-16a).** Play continues, and it's usually temporary: the next card played turns the previous top card into a recyclable card, so `drawable` becomes 1 or more again.

**Behaviour while exhausted (D-16c):**

| Turn type | Allowed actions | Turn ends? | Counter effect |
|---|---|---|---|
| **Normal turn** (no pending effect) | **Draw is not available.** If at least one legal card exists, the player **must play one**, and passing is not allowed. If no legal card exists, the **only** action is **PASS**: no card moves, and `activeSuit` stays in force. | Yes | **Play:** reset to 0. **PASS:** +1 |
| **Penalty turn** (a 2-stack or A♠ penalty is pending) | The player **may counter** with an eligible card (a 2, or A♥/A♦/A♣), which is a normal play (R-10, R-11). Or they **accept**: they draw 0 cards, the **whole penalty is forgiven**, and `pendingEffect ← null`. | Yes (R-14a, D-24) | **Counter:** reset to 0. **Zero-card accept:** +1. It counts as a no-progress turn but isn't a PASS |
| **Skip turn** (a skip is pending) | Unchanged from R-13: counter with an 8, or accept and lose the turn. A skip never draws, so exhaustion doesn't matter. | Yes | **Counter:** reset to 0. **Accept:** **unchanged** (see the note below) |

> **Note on skip acceptance.** The approved D-16c wording names only "passes" and "zero-card penalty acceptance" as no-progress turns, and only "a play or a draw" as resetting the counter. A skip acceptance is neither, so it **leaves the counter unchanged**. This is safe: a skip only exists right after an 8 was played, and that play already reset the counter to 0.

> **Reachability (proved, and checked by tests in Phase 3).** A zero-card penalty acceptance **can't actually happen**. A penalty only exists immediately after a 2, the A♠ or a passing Ace was played. That play leaves 2 or more cards in the discard pile, so `drawable ≥ 1` when the target acts, and the target always draws at least one card. The same applies to final-card penalties. **A shortfall (§4.2.3) can happen, but a zero-card accept can't.** The behaviour above is still defined, so the engine is total. If it ever triggered, it would increment the counter as approved. The engine will assert in development builds that this branch is never reached.

#### 4.2.3 Penalty shortfall (D-16b). Approved

- **Trigger.** A penalty of N cards is drawn (an accepted 2-stack or A♠, or a final-card penalty), and after **all permitted recycling** (one recycle, §4.2.1) only `m < N` cards can be drawn. Here `m ≥ 1` (§4.2.2 reachability).
- **Transition.**
  1. Draw all `m` cards.
  2. The remaining `N − m` are **forgiven**. They're not owed later, and no points are added.
  3. `pendingEffect ← null`.
  4. `consecutiveNoProgressCount ← 0`, because at least one card was drawn.
  5. **The turn ends** (R-14a for a 2-stack, D-24 for the A♠).
  6. Play passes to the next active player clockwise (D-18).
- **Log:** `PENALTY_DRAWN { playerId, required: N, drawn: m, forgiven: N − m }`. This event is recorded for **every** penalty draw. When nothing is forgiven, `forgiven = 0`.
- **Final-card penalty case.** The round then ends and is scored normally. The player who went out wins and scores 0. The target scores their whole hand, including the `m` cards they drew.

#### 4.2.4 Blocked round (D-16d, Option A). Approved

**The counter.**

| Event | Effect on `consecutiveNoProgressCount` |
|---|---|
| Round starts | set to 0 |
| Any card is played (normal play, counter-play, a forced play while exhausted, the 7♥) | **reset to 0** |
| At least one card is successfully drawn (normal draw, a full or partial penalty draw) | **reset to 0** |
| **PASS** (exhausted, no legal card) | **+1** |
| **Zero-card penalty acceptance** (unreachable, §4.2.2) | **+1** |
| Skip acceptance | unchanged |

**Threshold (exact).** Check **immediately after** each counter increment. If `consecutiveNoProgressCount == A` (the number of active players), the round ends as `BLOCKED`. With 3 active players, the round ends on the **3rd** consecutive no-progress turn, after the third player's pass and before any 4th turn starts.

**Example (3 active players P1 → P2 → P3, exhausted, nobody holds a playable card):**

| Turn | Action | Counter after |
|---|---|---|
| P2 | draws the last drawable card (progress) | 0 |
| P3 | PASS | 1 |
| P1 | PASS | 2 |
| P2 | PASS | **3 = A → round ends `BLOCKED`** |

**Why it can't end a round too early.**
1. Only PASS actually increments in practice (zero-card accepts are unreachable).
2. Between two resets no card is played, so no 8 is played and no new skip can arise. A skip already pending is resolved first, and its acceptance doesn't count.
3. Therefore the `A` no-progress turns are taken by `A` **consecutive active players in clockwise order**: **every** active player exactly once.
4. No card moved during those turns. The top card, `activeSuit`, every hand and both piles are identical, so each player's set of legal moves is the same empty set it was when they passed.
5. **So when the threshold is reached, no active player can play or draw. The block is a proven deadlock, never premature.**

**Why it can't loop forever.**
- Every no-progress turn increments the counter, and the counter can't exceed `A`. **At most `A` consecutive no-progress turns can ever happen**, after which the round ends.
- The counter is reset on every play and draw, so a stale count can't carry over and trigger later. It's also set to 0 at the start of each round.
- *Scope note:* the counter rules out loops **without progress**. Like any shedding game, a round can in theory go on for a long time with progress (players repeatedly drawing and playing). That isn't a deadlock and isn't affected by this rule. Automated bot simulations will use a step cap as a test safeguard (TESTING.md §4).

**Blocked-round transition.**
1. `round.status ← ended`.
2. `endReason ← 'BLOCKED'`, which is distinct from `EMPTIED_HAND` and `SEVEN_OF_HEARTS`.
3. `winnerId ← null`, so there's **no round winner** and the round counts as a win for nobody.
4. **Scoring (later phase):** **every** active player scores the R-17 value of their whole remaining hand, and nobody scores 0.
5. Cumulative totals are updated (R-18).
6. **Elimination:** the normal ≥ 502 check (R-19) applies to **all** active players, with **no round-winner protection** (R-09b protects only "a round you win").
7. **No normal round victory is awarded to the lowest hand.**
8. **Game winner and tie-breaks:**
   - If one player remains, they win (R-21).
   - If nobody would remain, the official fallback applies: "the player with the lowest total wins" (R-20).
   - Equal lowest totals follow **D-12**, and protection precedence follows **D-13** (both approved). After a blocked round D-13's protection clause has nothing to protect, so R-20 applies directly.
9. **Next round's starter:** fewest points this round (R-22). Ties follow **D-14** (approved), and since there's no round winner, the earliest tied player clockwise from this round's starter.

#### 4.2.4a Phase 3 finding: a blocked round is unreachable in valid play

While implementing D-16d, I found that the threshold can never actually be reached from a legitimately dealt game. The proof:

1. A PASS requires `drawable = 0`. That means the draw pile is empty and the discard pile is only its top card T, so **all 51 other cards are in active players' hands**. Eliminated players hold none.
2. If no Jack suit is active, the 12 other cards of T's suit are among those 51. If a Jack suit X is active, at least 12 cards of suit X are. Either way, **some active player holds a legal card**.
3. That player can't pass under D-16c's forced-play rule. When their turn comes they must play, which resets the counter before it reaches A.
4. A zero-card penalty acceptance is unreachable too (§4.2.2).

So `consecutiveNoProgressCount` can rise only to at most A − 1 in real games, and `BLOCKED` never occurs. The 3,000-round Phase 3 simulation confirms this: 0 blocked rounds and 0 diagnostics, against 182 PASS actions and 551 shortfalls.

**What this means.**
- D-16d stays implemented exactly as approved, as a defensive guarantee that the engine can never loop with no progress.
- Its unit tests construct states with the counter pre-set, for example to A − 1. This is the only way to reach the threshold, and such states still satisfy every state invariant.
- No rule changed. Scoring a blocked round (a later phase) still has to be built, but it will only ever run for constructed or corrupted states.

#### 4.2.5 Phase 0 wording replaced

The single Phase 0 D-16 ("the lowest hand value wins the round") and its "pass counter" were **withdrawn**. `consecutiveNoProgressCount` replaces `consecutivePasses`/`passCounter` everywhere.

### 4.3 Decision-ID register

**Official rules** are the R-xx entries in §2: Confirmed / Inferred, taken from the website. **Project decisions** are D-xx entries, chosen by this project. Approval makes a decision binding for implementation, but it doesn't make it official.

| Status (22 Nov 2026) | IDs |
|---|---|
| **Approved project decisions** | D-01, D-03, D-04, D-05, D-06, D-07, D-08, D-09, D-12, D-13, D-14, D-15, D-16a, D-16b, D-16c, D-16d, D-17, D-18, D-19, D-20, D-21, D-22, D-23, D-24, D-25 |
| **Proposed, needed before a later phase** | None at present |
| **Intentionally unused** | D-02, D-10, D-11. Drafted during Phase 0 research for questions the sources settled (R-08/R-14, R-10a/R-11a, §3) and dropped before publication. The gaps are kept so an ID never changes meaning |
| **Withdrawn wording** | The Phase 0 single D-16 (now D-16a–d) |

**Consistency fixes (Phase 3 reviews):**
1. `PHASE_0_REPORT.md` §2 left D-09 out of the list of decisions needed. This has been corrected there.
2. `PHASE_0_REPORT.md` §5's questions covered only some decisions. This register is now authoritative.
3. The first Phase 3 checklist merged the confirmed rule R-16a into D-07/D-08. Their meanings are restated in §4.1.
4. That checklist also left out D-16's winner rule. It was then Option B, and Option A was approved.
5. D-01 originally said "penalty or skip". The skip case is covered by R-14 (confirmed), so D-01 now covers only 2-stack and A♠ penalties.
6. "Every round has a winner" was reworded to "every *officially defined* round ending has a winner".
7. Accepting a penalty ends the turn: this is now sourced (R-14a) for 2-stacks, and labelled a project interpretation (D-24) for the A♠.
8. **The D-16c approval message contained two different counter rules.** One bullet said a zero-card penalty acceptance "does not increment" the counter. The detailed counter rules said to increment it and count it as a no-progress turn. **The detailed rules were followed (+1).** Because this event is provably unreachable (§4.2.2), the two readings produce identical games. **Confirmed by the student in the Phase 3 brief: increment (+1).**
9. **Phase 3:** D-09, D-19 and D-20 were approved. It was also proved and simulated that a `BLOCKED` round is unreachable in valid play (§4.2.4a). It remains as defensive behaviour.

---

## 5. Turn-resolution summary (engine behaviour)

Tags show each step's source. R-xx tags are official rules and D-xx tags are approved project decisions. *(proposed)* marks a later-phase decision that isn't approved yet.

```
drawable = drawPile.length + max(0, discardPile.length − 1)                     [D-16a]

On a player's turn:
  if pendingEffect is DRAW (2-stack, amount N):                                  [R-10, R-14]
      legal = { play any 2 (stack becomes N+2) → counter 0,
                accept: draw min(N, drawable); forgive the rest; log required/drawn;
                        clear effect; turn ends }                                 [R-14a, D-16b, D-16c]
  else if pendingEffect is ACE_OF_SPADES (amount 5):                             [R-11, R-12, R-14]
      legal = { play A♥/A♦/A♣ (penalty passes on, stays 5) → counter 0,
                accept: as above with N = 5; turn ends }                          [D-24, D-16b, D-16c]
  else if pendingEffect is SKIP:                                                 [R-13, R-14]
      legal = { play any 8 (skip moves to next player) → counter 0,
                accept: lose turn, no draw; counter unchanged }                   [D-16c]
  else (normal turn):                                                            [R-06, R-08, R-09]
      target = activeSuit ?? topCard.suit                                         [D-03]
      plays  = cards with suit == target
             ∪ (activeSuit == null ? cards with rank == topCard.rank : ∅)
             ∪ all Jacks ∪ 7♥
      legal  = plays
             ∪ (drawable > 0 ? { draw 1 → counter 0, turn ends } : ∅)             [R-07]
             ∪ (drawable == 0 and plays == ∅ ? { PASS → counter +1, turn ends } : ∅)  [D-16c]
      (drawable == 0 and plays ≠ ∅ → the player must play)                       [D-16c]

Whenever a card must be drawn and drawPile is empty:
      recycle discard minus top (at most once per action); keep suit/effect/turn  [R-24, D-17]

After any counter increment: if consecutiveNoProgressCount == activePlayers
      → round ends: endReason BLOCKED, winnerId null                              [D-16d]

After a card is played (counter ← 0):
  if 7♥                → round ends; player wins and scores their remaining hand. [R-09, R-09a]
  else if hand empty   → final 2 / A♠ / passing Ace: next player draws the applicable
                         penalty (shortfall per D-16b) with no answer;            [R-16a, D-07, D-08]
                         final Jack / 8: no effect;                               [D-05, D-06]
                         round ends, player wins (0).                             [R-16, R-17]
  else apply effect: 2 → DRAW(+2); A♠ → ACE(5); other Ace on ACE → pass on;
       8 → SKIP; Jack → set activeSuit;                                           [R-08…R-13]
       skip chains unlimited [D-19]; effect clears after accept, top matched normally [D-20]
       any non-Jack play clears activeSuit;                                       [D-03]
       advance clockwise past eliminated players.                                 [D-18]
```

With a Jack's suit active, another Jack may be played, because Jacks are wild. A card of another suit can't be played by "matching the value", because the only value to match would be "Jack".
