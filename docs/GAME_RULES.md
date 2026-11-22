# 502 Card Battle — Verified Game Rules

> **Status (updated 22 Nov 2026, Phase 3 review):**
> - Seven decision items are **approved**: D-01, D-03, D-04, D-05–D-08 (approved as one group), D-15, D-18 and D-23.
> - **D-16 / D-17 (draw-pile exhaustion) are pending.** A revised proposal is in §4.2, awaiting review.
> - All other D-xx decisions are still proposals. See the register in §4.3.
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
| R-13a | Skip chains | No limit is stated. Chaining follows from the counter rule. | [R] | Inferred (D-19, proposed) |
| R-14 | Penalty restrictions | "When a 2-penalty, an Ace-penalty or a skip is waiting for you, normal play is paused. You may only answer with the matching card type (a 2, an Ace or an 8) or accept the penalty." Jacks and the 7♥ cannot cancel a penalty. Cancelling with wild cards is a house variant, and the site recommends against it. | [R], [F], [H] | Confirmed. This also rules out the 7♥ under a pending **skip**. |
| **R-14a** *(added in the Phase 3 review)* | Accepting a draw penalty ends the turn | Worked example: "Hina now owes 4 cards. She has no 2, so she draws 4 and her turn ends." Play then moves to the next player. | [R] (example round) | **Confirmed** for a 2-stack. **Inferred** for the A♠ penalty, by analogy. No general sentence states it. |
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
| R-24 | Draw-pile exhaustion | "If the draw pile runs out, every card in the discard pile except the top card is shuffled to become the new draw pile." This is the **only** sentence on any page about running out. [H] adds that with 6 players "the draw pile is tiny, so it is reshuffled often". | [R], [H] | The recycling procedure is Confirmed. Its timing, a shortfall, nothing left to draw, and blocking are all Unclear and **not stated anywhere**: see §4.2 (pending). |
| R-25 | Pending penalty when someone goes out on an ordinary card | Not addressed. | — | Inferred impossible (D-09, proposed) |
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
- **Every officially defined round ending has a winner** (R-16): the player who goes out, or who plays the 7♥. The only exception would be the project-specific *blocked* round proposed in D-16d (§4.2), which is pending.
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
| **D-09** | Penalty pending when someone goes out on an ordinary card | **Cannot happen.** Under a pending penalty, only the matching counter is legal (R-14). | Follows from the confirmed rules, and the engine enforces it. | — | Proposed |
| **D-12** | Everyone crosses 502 and the lowest totals tie | **Joint winners** (recorded as a shared win). | Fair and simple. No official rule exists. | The round winner wins, or the earlier seat wins. | Proposed |
| **D-13** | Round-winner protection vs the "lowest total wins" tie-break | **Protection takes precedence.** The round winner is never eliminated that round. If they are the only player left, they win the game. The tie-break applies only if no protected player remains. | Protection is stated in four places ([R], [F], [H], [C]). Every *officially defined* round ending has a winner, so the tie-break only matters after a round with no winner, i.e. the blocked round proposed in D-16d. | Apply the tie-break first, so the lowest total wins even over a protected winner. | Proposed |
| **D-14** | Starter of the next round when several players tie on fewest round points, or when the 7♥ winner did not score fewest | The **active player with the fewest points scored in the previous round** starts. Ties go to the **round winner** if they are among the tied players. Otherwise the earliest tied player in turn order after the previous round's starter starts. | Follows [R]'s primary rule literally. | The round winner always starts. | Proposed |
| **D-15** | Who starts the first round ("first player to join")? | **The human player (seat 0).** | In single-player mode the human "joins" first. | Random starter. | **Approved** |
| **D-16a–d, D-17** | Draw-pile exhaustion: timing, shortfall, nothing to draw, blocked round | **See §4.2.** This replaces the Phase 0 wording of D-16 and D-17. | — | — | **Pending (revised proposal)** |
| **D-18** | Direction of play | Clockwise, meaning ascending seat index, wrapping around. Eliminated players are skipped. | The rules require only a consistent direction. | — | **Approved** |
| **D-19** | Length of skip chains | Unlimited. Each 8 counter moves the skip one seat on. In a 2-player game, an uncountered 8 means the person who played it plays again. | Follows from R-13. | — | Proposed |
| **D-20** | Top card after a penalty is accepted | The effect is cleared. The next player matches the 2 / A♠ / 8 normally by suit or value. Playing a fresh 2 on it starts a new penalty. | Effects trigger only when a card is played. | — | Proposed |
| **D-21** | The human is eliminated while bots remain | Offer a choice: **Watch** (bots play on, with animation) or **Skip to result** (simulated instantly). The final standings are recorded either way. | Good UX. It doesn't change the rules. | End the game immediately. | Proposed |
| **D-22** | House-rule variants | **Not implemented in the MVP.** They could become optional settings later, if approved. | Keeps scope tight. Standard rules come first. | — | Proposed |
| **D-23** | After dealing, **every** remaining card is a 2/J/A/7♥, so R-05's procedure can never produce a neutral card | **Re-deal**: gather all 52 cards, reshuffle with the game RNG and deal again. The Phase 2 engine detects this (`NO_NEUTRAL_STARTING_CARD`), and the Phase 3 game setup will loop until a deal succeeds. | Only possible with 6 players (10 cards remain and 13 cards are excluded). The probability is about 1.8 × 10⁻⁸, and it occurred 0 times in 200,000 seeded deals. Not covered by the official rules. | — | **Approved** |

### 4.2 Revised proposal: draw-pile exhaustion (D-17, D-16a–D-16d). **PENDING, not approved**

**What the official sources actually say.** I re-checked /rules, /faq and /house-rules on 22 Nov 2026:
- **Confirmed:** R-24, the only sentence on running out: "If the draw pile runs out, every card in the discard pile except the top card is shuffled to become the new draw pile."
- **Confirmed:** R-07, a normal draw ends the turn.
- **Confirmed (for 2-stacks):** R-14a, accepting a draw penalty ends the turn.
- **Confirmed:** R-06, "On a normal turn you do exactly one of these two things": play one card, or draw one card. The word "pass" appears nowhere.
- **Not stated anywhere:**
  - when the reshuffle happens,
  - what happens if fewer cards remain than a penalty requires,
  - what a player does when nothing can be drawn,
  - any blocked, stalemate or no-winner round,
  - any round ending other than R-16.

Everything below that goes beyond those confirmed points is a **project decision**.

**Definitions used below.**
- `drawable = drawPile.length + max(0, discardPile.length − 1)`. These are the cards obtainable right now, including by recycling.
- *Progress* means at least one card was played or drawn.
- `consecutivePasses` is a per-round counter (introduced in §4.2 S4/S5).

**How rare this is.** Scenarios 2 to 5 need almost the whole deck to be in players' hands (`drawable = 0` means hands hold 51 cards). Ordinary play will very rarely get there, but it can happen, especially in 2–3-player games with large 2-stacks. Automated bot-vs-bot simulations of thousands of games may hit it. The engine must still define every case so that it can never crash, stall or lose a card.

#### Scenario 1: draw pile empty, recyclable discard cards available (`drawPile = 0`, `discardPile ≥ 2`). **D-17**

| Aspect | Behaviour |
|---|---|
| Trigger | A card must be drawn: a normal draw (1 card), accepting a penalty (N cards), or a final-card penalty under R-16a, D-07 or D-08. The draw pile is empty **at the moment a card is needed**. This can happen partway through a multi-card draw. |
| State transition | 1. `recycled = discardPile[0 … length−2]` (everything except the top card). 2. `drawPile ← shuffle(recycled, gameRng)`. 3. `discardPile ← [top]`. 4. Continue drawing the cards still owed. The top card, `activeSuit` (D-03) and `pendingEffect` are unchanged. An event "discard pile reshuffled (k cards)" is logged for the UI. |
| Turn ends? | Recycling itself doesn't end or use up the turn. The draw action then ends the turn as usual: a normal draw by R-07 (confirmed), accepting a penalty by R-14a. |
| Remaining penalty | Unaffected. It's drawn in full if `drawable ≥ N`. If not, see Scenario 3. |
| Round end | Not affected. |
| Winner / scores | Not affected. |
| Official status | The **recycling procedure is confirmed** (R-24). **Timing is a project interpretation (D-17)**: recycle lazily, only when a card is actually needed, including partway through a penalty. |
| Consequences | Lazy recycling reuses the most cards and means at most one reshuffle per draw action, because afterwards the discard pile holds only its top card. The alternative, reshuffling eagerly the moment the last card is drawn, recycles fewer cards and triggers shortfalls (Scenario 3) more often. It isn't supported by the text either. |

#### Scenario 2: draw pile and recyclable discard cards both exhausted (`drawable = 0`). **D-16a**

| Aspect | Behaviour |
|---|---|
| Trigger | After any recycling attempt, `drawPile = 0` and `discardPile = 1` (only the top card). |
| State transition | **None.** Exhaustion is a *derived condition*, not a stored phase. It's usually **temporary**: as soon as anyone plays a card, the previous top card becomes recyclable, so `drawable ≥ 1` again. |
| Turn ends? | Not applicable, because this is a condition, not an action. What players may do in it is Scenario 4. |
| Remaining penalty | See Scenarios 3 and 4. |
| Round end | Exhaustion does **not** end the round by itself. |
| Winner / scores | Not affected. |
| Official status | **Project decision.** No source mentions it. |
| Consequences | The game continues normally. Only actions that need a draw are affected. The alternative, ending the round the moment cards run out, would invent a new round ending and penalise players for an accident of timing. |

#### Scenario 3: a multi-card penalty is due but fewer cards are available (`1 ≤ drawable < N`). **D-16b**

| Aspect | Behaviour |
|---|---|
| Trigger | The player accepts a pending 2-stack or A♠ penalty of N cards, or is the target of a final-card penalty under R-16a, D-07 or D-08. Fewer than N cards can be drawn, even after recycling under Scenario 1. |
| State transition | 1. The player draws all `drawable` cards, recycling once if needed. 2. The remaining `N − drawable` cards are **forgiven**: they're cancelled, not owed later, and no points are added for them. 3. `pendingEffect ← null`. 4. `consecutivePasses ← 0`, because cards moved. 5. The turn passes to the next active player (D-18). |
| Turn ends? | **Yes.** This is R-14a, the same as a full penalty draw. |
| Remaining penalty | **Forgiven** and recorded in the event log ("drew 3 of 6; 3 forgiven") so the UI can explain it. |
| Round end | Not caused by the shortfall. **Exception:** for a final-card penalty, the round ends right after the partial draw, as R-16a requires, and is scored. |
| Winner / scores | Normal case: no effect. Final-card case: the player who went out wins and scores 0. The target scores their whole hand, including the cards they did draw (R-17). |
| Official status | Drawing the penalty and the turn ending are confirmed (R-10, R-11, R-14a). **The shortfall handling is a project decision (D-16b).** |
| Consequences | The penalised player gains slightly by drawing fewer cards. This is rare and transparent. Alternatives were rejected. Carrying the debt forward would need new state and an invented rule for when it must be paid. Converting missing cards into points would invent scoring that contradicts R-17. |

#### Scenario 4: no cards available to draw at all (`drawable = 0`). **D-16c**

| Situation | Behaviour |
|---|---|
| **4a. Normal turn, no pending effect** | Drawing is unavailable. **If the player has at least one legal play, they must play one**, and passing isn't allowed. **If they have no legal play, their only action is PASS**: no cards move, the turn ends, `consecutivePasses += 1`, and play moves to the next active player. Under D-03, a Jack's suit stays active through passes. |
| **4b. A 2-stack or A♠ penalty is pending** | The player may still counter with a 2 or another Ace (R-10, R-11 confirmed); that's a normal play. If they accept, they draw **0**, the **whole penalty is forgiven**, `pendingEffect ← null`, and the turn ends (R-14a). `consecutivePasses` is **unchanged**, because the player was answering a penalty, not showing they had no play. |
| **4c. A skip is pending** | **Unaffected.** A skip never draws (R-13, confirmed). Accepting it loses the turn. `consecutivePasses` is unchanged. |
| **4d. A final-card penalty with nothing to draw** | The target draws 0. The round ends and is scored as in Scenario 3's final-card case. |
| Turn ends? | Yes in every case. A forced play follows the normal play rules. |
| Remaining penalty | Forgiven in full (4b, 4d). |
| Round end | Not by itself. It can lead to Scenario 5. |
| Official status | **Project decision (D-16c).** The official rules give a normal turn exactly two options (R-06) and never describe a turn where drawing is impossible. "Pass" is a **project-specific action** that exists only in this situation. |
| Consequences | **Forcing a play when one exists** keeps play as close as possible to R-06: drawing is the only alternative to playing, and here it's impossible. It also stops a player from passing on purpose to steer the round into a block. The human loses the right to "draw instead of playing", which they couldn't use anyway with no cards left. In the UI, the Draw button is disabled with the message "Nothing left to draw", and Pass appears only when no card is playable. **Alternative:** allow voluntary passing, which reopens deliberate stalling. |

#### Scenario 5: consecutive players can't make progress, so the round is blocked. **D-16d**

| Aspect | Behaviour |
|---|---|
| Detection | `consecutivePasses` counts **PASS** actions (4a) only. It **resets to 0** whenever any card is played or at least one card is drawn. Skip acceptance and zero-card penalty acceptance leave it unchanged. When `consecutivePasses` reaches the **number of active (non-eliminated) players**, the round is **blocked**. |
| Why this is a true deadlock, not a guess | Between consecutive passes no card moves. So the top card, the active suit, every hand and both piles are identical, and every active player has already shown they have no legal play and nothing to draw. Continuing would repeat forever. (Since a Jack or 7♥ is always playable on a normal turn, a blocked round also means no hand holds a wild card.) |
| State transition | The round ends immediately with `endReason = 'blocked'` and **no round winner** (`winnerId = null`). |
| Turn ends? | Yes. The round is over. |
| Remaining penalty | None can be pending, because passes only happen with no pending effect. |
| Winner / scores (recommended **Option A**) | **No round winner.** **Every** active player scores the R-17 value of their whole hand; nobody scores 0. **Elimination:** the normal ≥ 502 check (R-19) applies to **everyone**. **No one is protected**, because the protection applies only to "a round you win" (R-09b, R-19) and nobody won. If this eliminates every remaining player, the confirmed R-20 fallback applies (lowest total wins), with ties per D-12 (proposed). **Next round's starter:** fewest points this round (R-22). Ties follow D-14 (proposed), but with no round winner to favour, the earliest tied player in turn order after this round's starter. The history entry records "Blocked — no round winner". |
| Option B (Phase 0 wording, not recommended) | The lowest hand value "wins" the round and gets elimination protection, and everyone else scores their hand. This hands the protection that the rules reserve for an actual win to someone who never went out. It also needs an extra tie-break for equal hand values. |
| Official status | **Entirely a project decision (D-16d).** It adds a **third, project-specific way to end a round** alongside R-16's two official ways. It exists only because the official rules never consider a turn where nobody can play or draw. |
| Consequences | `RoundResult.winnerId` becomes nullable and `endReason` gains `'blocked'`. These are Phase 3/5 data-model changes. D-13's tie-break, which never triggers in an officially ended round, becomes reachable after a blocked round. |

**Decisions requested.** Please approve or amend each separately:
- **D-17**: lazy recycling.
- **D-16a**: exhaustion is a temporary condition.
- **D-16b**: a shortfall is forgiven.
- **D-16c**: a forced play, otherwise PASS, and a zero-card accept forgives the penalty.
- **D-16d**: blocked-round detection, with **Option A** scoring (no round winner).

### 4.3 Decision-ID register and consistency notes

- **The IDs in use are** D-01, D-03–D-09, D-12–D-15, D-16a–D-16d (replacing the single Phase 0 D-16), D-17–D-23.
- **D-02, D-10 and D-11 are intentionally unused.** They were drafted during the Phase 0 research for questions the sources turned out to settle: Jack on a penalty (R-08, R-14), the 2 vs Ace cross-answer (R-10a, R-11a) and counter matching (§3). They were dropped before publication. Gaps are kept so IDs never change meaning.
- **Approval state (22 Nov 2026):**
  - *Approved:* D-01, D-03, D-04, D-05, D-06, D-07, D-08, D-15, D-18, D-23.
  - *Pending:* D-16a–D-16d, D-17.
  - *Proposed (not yet reviewed):* D-09, D-12, D-13, D-14, D-19, D-20, D-21, D-22.
- **Inconsistencies found and fixed in the Phase 3 review:**
  1. `PHASE_0_REPORT.md` §2 listed the undocumented decisions as "D-03 to D-08, D-12, D-15 to D-22", which left out **D-09**. D-01, D-13 and D-14 appeared only under "contradictions". Corrected there.
  2. `PHASE_0_REPORT.md` §5's questions cover only a subset of the decisions. D-05–D-09, D-17, D-19 and D-20 had no question, and D-17 was never listed. Both reports now point here as the authoritative list.
  3. The Phase 3 approval checklist summarised D-05–D-08 as "a final 2, Ace of Spades or passing Ace makes the next player draw with no answer". A plain final 2 or A♠ is the **confirmed rule R-16a**. D-07 covers a final 2 **on an existing stack** (the full accumulated total), and D-08 covers a final **passing Ace**. The meaning matches the approved wording ("the applicable penalty").
  4. The same checklist summarised D-16 without the Phase 0 winner rule ("lowest hand value wins the round"). That rule is now Option B in §4.2, and Option A is recommended.
  5. The checklist summarised D-01 as "while a penalty is pending". The Phase 0 text said "penalty or skip". The skip case is already settled by **R-14 (confirmed)**, so D-01 now covers only 2-stack and A♠ penalties. The meaning is unchanged.
  6. §3 and D-13 used to say "every round has a winner". That's true only for officially defined round endings, and both have been reworded.
  7. **New rule R-14a:** "accepting a penalty ends the turn" was previously an unlabelled assumption in §5. It's now sourced, from the worked example in [R].

---

## 5. Turn-resolution summary (engine behaviour)

Each step is tagged with its source. **[pending]** marks behaviour from §4.2 that won't be implemented until it's approved.

```
On a player's turn:
  if pendingEffect is DRAW (2-stack, amount N):                                  [R-10, R-14]
      legal = { play any 2 (stack becomes N+2),
                accept: draw N, turn ends }                                       [R-14a]
                (N > drawable → draw what exists, rest forgiven)                  [pending D-16b/c]
  else if pendingEffect is ACE_OF_SPADES (amount 5):                             [R-11, R-12, R-14]
      legal = { play A♥/A♦/A♣ (penalty passes on, stays 5),
                accept: draw 5, turn ends }                                       [R-14a, inferred]
  else if pendingEffect is SKIP:                                                 [R-13, R-14]
      legal = { play any 8 (skip moves to next player), accept: lose turn, no draw }
  else (normal turn):                                                            [R-06, R-08, R-09]
      target = activeSuit ?? topCard.suit                                         [D-03]
      legal  = cards with suit == target
             ∪ (activeSuit == null ? cards with rank == topCard.rank : ∅)
             ∪ all Jacks ∪ 7♥
             ∪ (drawable > 0 ? { draw 1, turn ends } : ∅)                         [R-07; pending D-16c]
             ∪ (drawable == 0 and no card is legal ? { PASS } : ∅)                [pending D-16c]

When a draw needs a card and drawPile is empty: recycle discard minus top          [R-24; pending D-17]

After a card is played:
  if 7♥                → round ends; player wins and scores their remaining hand. [R-09, R-09a]
  else if hand empty   → if the card is a 2 / A♠ / passing Ace: next player draws
                         the applicable penalty with no answer;                   [R-16a, D-07, D-08]
                         final Jack / 8 → no effect;                              [D-05, D-06]
                         round ends, player wins (0).                             [R-16, R-17]
  else apply effect: 2 → DRAW(+2); A♠ → ACE(5); other Ace on ACE → pass on;
       8 → SKIP; Jack → set activeSuit;                                           [R-08…R-13]
       any non-Jack play clears activeSuit;                                       [D-03]
       advance clockwise past eliminated players.                                 [D-18]
  consecutivePasses reaches the number of active players → blocked round           [pending D-16d]
```

With a Jack's suit active, another Jack may be played, because Jacks are wild. A card of another suit can't be played by "matching the value", because the only value to match would be "Jack".
