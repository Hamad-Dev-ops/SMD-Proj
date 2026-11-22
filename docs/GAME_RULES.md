# 502 Card Battle — Verified Game Rules

> Status: **Phase 0 draft — awaiting student/supervisor approval of the decisions in §4.**
> Research date: 22 November 2026. The official `/rules` page states "Updated 6 November 2026".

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

**Precedence policy**
1. Explicit assignment requirements from the course come first.
2. For game mechanics, the official site (`[R]`, then `[F]`, `[H]`, `[S]`, `[C]`) is the reference.
3. Anything the sources leave unsettled gets a *project decision* (D-xx). We label these as our own decisions and never present them as official rules.
4. House-rule variants in `[H]` are **not** part of the standard game. They are excluded from the MVP.

---

## 2. Rule-verification table

| # | Rule | Officially documented behaviour | Source | Confidence |
|---|---|---|---|---|
| R-01 | Objective | Each round, try to empty your hand first. Cards left in hand become penalty points. The "last player under 502 wins". | [R], [Home] | Confirmed |
| R-02 | Players | "502 is a fast shedding card game for 2 to 6 players". 3–5 is recommended. | [R], [Home], [C] | Confirmed |
| R-03 | Deck | "One standard 52-card deck without jokers." Two-deck play is a house variant only. | [R], [H] | Confirmed |
| R-04 | Deal | 7 cards to every player still in the game, for every table size. Dealing 5 cards with 6+ players is a house variant. | [R], [H], [Home] | Confirmed |
| R-05 | Initial discard | Turn up the next card. "If the starting card is a 2, a Jack, any Ace or the 7 of Hearts, put it back at the bottom of the deck and turn up another card. The round must start on a neutral card." An **8 is not excluded**. | [R] | Confirmed. The effect of a starting 8 is Unclear (D-04). |
| R-06 | Matching | Play a card that matches the top discard by **suit or value**, or draw one card. You do exactly one of these. | [R], [H] | Confirmed |
| R-07 | Drawing | Draw exactly one card. Your turn ends immediately. You "cannot play the card you just drew until your next turn". You may draw even when you hold a playable card, but only when no penalty is pending. | [R], [F] | Confirmed |
| R-08 | Jack | "Wild. Can be played on any card." You name a suit and "the next player must follow that suit". The next player may also answer with another Jack or the 7♥, or draw. A Jack **cannot** be played on a pending penalty. | [R], [F], [H] | Confirmed. How long the named suit lasts is Unclear (D-03). |
| R-09 | 7 of Hearts | Wild. It can be played on any card and "ends the round immediately with you as the winner, however many cards you still hold". | [R], [F], [H] | Confirmed |
| R-09a | 7♥ winner's cards | "The cards still in your hand are added to your score". The variant where the winner scores 0 is a house rule only. | [F], [R], [H] | Confirmed |
| R-09b | 7♥ elimination protection | The winner "cannot be eliminated in a round you win". Protection lasts only that round, and they are re-checked after the next round. | [F], [R], [H] | Confirmed |
| R-09c | 7♥ during a pending penalty | [R]: "A Jack or the 7 of Hearts cannot cancel a pending penalty". Also, under a pending penalty "normal play is paused". But the 7♥ row and round-end section say "at any time". | [R] | **Unclear (contradiction)**, see D-01 |
| R-10 | 2 penalty | The next player draws 2. They may answer with another 2, which adds +2 (2, 4, 6, 8) and passes the total on. "The first player who cannot or will not add a 2 draws the whole total." | [R], [H], [F] | Confirmed |
| R-10a | Answering a 2 | "Only a 2 answers a 2." An Ace cannot answer a 2-penalty. | [H], [F] | Confirmed |
| R-11 | Ace of Spades | The next player draws 5. They may "play any other Ace to pass the 5 cards on". | [R], [H] | Confirmed |
| R-11a | Answering A♠ | "Only an Ace answers the Ace of Spades." A 2 cannot answer it. | [H], [F] | Confirmed |
| R-12 | Ace penalty size | "The penalty stays at 5; it never grows." An escalating 5/10/15 Ace penalty is a house variant only. | [R], [F], [H] | Confirmed |
| R-12a | Other Aces | A♥/A♦/A♣ have no effect on their own. Their only power is passing a pending A♠ penalty. | [R] | Confirmed |
| R-13 | 8 skip | "The next player is skipped." They may counter with their own 8 and "the skip moves to the player after them". Otherwise "they lose their turn but do not draw". | [R], [F], [H] | Confirmed |
| R-13a | Skip chains | No limit is stated. Chaining follows from the counter rule. | [R] | Inferred (D-19) |
| R-14 | Penalty restrictions | With a 2-penalty, Ace-penalty or skip pending, "normal play is paused". You may only answer with the matching type (2 / Ace / 8) or accept. Jacks and the 7♥ cannot cancel a penalty. Cancelling with wild cards is a house variant, and the site recommends against it. | [R], [F], [H] | Confirmed |
| R-15 | Turn order | "Play always moves in the same direction around the table." "502 has no reverse card." | [R] | Confirmed. We choose the direction (D-18). |
| R-16 | Round end | The round ends when a player plays their **last card**, or plays the **7♥** at any time. | [R] | Confirmed |
| R-16a | Final 2 / A♠ | "If your final card is a 2 or the Ace of Spades, the next player still has to draw the penalty before the round is scored, and they get no chance to answer it." | [R], [S] | Confirmed |
| R-16b | Final Jack / 8 | Not addressed. | — | Unclear (D-05, D-06) |
| R-17 | Card values | 7♥ and A♠ = **100**. 2, 8, Jack (any suit) = **30**. A♥/A♦/A♣ = **20**. 10, Q, K = **10**. 3, 4, 5, 6, 9 and the other 7s = **5**. Going out scores 0. | [R], [C] | Confirmed |
| R-18 | Cumulative score | "Scores carry over from round to round." | [R] | Confirmed |
| R-19 | Elimination | "anyone whose total is 502 or more is eliminated" (≥ 502). Checked after each round. The round winner is exempt that round. | [R], [C], [F] | Confirmed |
| R-20 | Simultaneous elimination | Several players can be eliminated together. "If that would leave nobody, the player with the lowest total wins." Equal lowest totals are not addressed. | [F], [R], [H] | Confirmed. Ties are Unclear (D-12, D-13). |
| R-21 | Game end | The game ends when one player remains. | [R] | Confirmed |
| R-22 | Next-round starter | "The player who collected the fewest points in the previous round goes first, so the last round's winner always starts." [F] says "normally" the previous winner. First round: "the first player to join the table starts". | [R], [F] | Confirmed in principle. Ties and the 7♥ edge case are Unclear (D-14, D-15). |
| R-23 | New round | Fresh shuffle of the full 52-card deck. Deal 7 to each **remaining** player. Neutral starting card. | [R] | Confirmed |
| R-24 | Draw-pile exhaustion | "every card in the discard pile except the top card is shuffled to become the new draw pile." | [R] | Confirmed. Exhaustion of both piles is Unclear (D-16). |
| R-25 | Pending penalty when someone goes out on an ordinary card | Not addressed. | — | Inferred impossible (D-09) |
| R-26 | Misplays | Only a face-to-face tip: take the card back and draw 1. | [H] | Not applicable. The app blocks illegal moves. |

### 2.1 Assumptions from the original proposal that the sources contradict

| Common assumption | Verified reality |
|---|---|
| The 7♥ winner scores 0 | **False.** They score the cards left in hand. Scoring 0 is a house variant only. |
| The 7♥ winner is protected forever, or the protection is an "instant game win" | **False.** Protection lasts only the round they win. |
| The Ace-of-Spades penalty grows when passed | **False.** It stays at 5. Growing is a house variant only. |
| A Jack or the 7♥ can cancel a penalty | **False** for the Jack. Contradictory text for the 7♥ (D-01). |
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
- **A round always has a winner.** Every round ends by someone going out or playing the 7♥. We add a deadlock safeguard (D-16).

---

## 4. Ambiguities and proposed project decisions (require approval)

| ID | Ambiguity | Proposed decision | Rationale | Alternative |
|---|---|---|---|---|
| **D-01** | Can the 7♥ be played while a penalty or skip is pending? | **No.** While a penalty is pending, only the matching counter (2 / Ace / 8) or accepting is allowed. | [R] says "normal play is paused" and that the 7♥ "cannot cancel a pending penalty". [F] lists only the 2 and Ace as answers. Two explicit statements outweigh the general "at any time". | Allow the 7♥ to end the round, and the player still draws the penalty first. |
| **D-03** | How long does a Jack's named suit last? | It stays in force **until a card is played on top of it**. It persists through draws and skips. | Otherwise a draw would silently revert to "match a Jack", which makes no sense. | The suit applies only to the very next player. |
| **D-04** | Does a starting 8 skip the first player? | **No.** The starting card has no effect. It only sets the suit and value to match. | The rule's purpose is "a neutral card". Applying an effect nobody played is unexpected. | Skip the first player. |
| **D-05** | Final card is a Jack | The round ends at once. **No suit is chosen.** | No next turn exists. | — |
| **D-06** | Final card is an 8 | The round ends at once. The skip has no effect. | Same reason. | — |
| **D-07** | Final 2 played on an existing stack | The next player draws the **full accumulated total** (e.g. 4 or 6) with no answer. | Consistent with R-10 and R-16a. | — |
| **D-08** | Final card is an Ace passing a pending A♠ penalty | The next player draws **5** with no answer. | A passed penalty must land. This is analogous to R-16a. | — |
| **D-09** | Penalty pending when someone goes out on an ordinary card | **Cannot happen.** Under a pending penalty, only the matching counter is legal (R-14). | Follows from the confirmed rules. The engine enforces it. | — |
| **D-12** | Everyone crosses 502 and the lowest totals tie | **Joint winners** (recorded as a shared win). | Fair and simple. No official rule exists. | The round winner wins, or the earlier seat wins. |
| **D-13** | Round-winner protection vs the "lowest total wins" tie-break | **Protection takes precedence.** The round winner is never eliminated that round. If they are the only player left, they win the game. The tie-break applies only if no protected player remains. | Protection is stated in four places ([R], [F], [H], [C]). Every round has a winner, so in standard play the tie-break effectively never triggers. We keep it as a defensive fallback. | Apply the tie-break first, so the lowest total wins even over a protected winner. |
| **D-14** | Starter of the next round when several players tie on fewest round points, or when the 7♥ winner did not score fewest | The **active player with the fewest points scored in the previous round** starts. Ties go to the **round winner** if they are among the tied players. Otherwise the earliest tied player in turn order after the previous round's starter starts. | Follows [R]'s primary rule literally. The "winner always starts" wording is its usual consequence. | The round winner always starts. |
| **D-15** | Who starts the first round ("first player to join")? | **The human player (seat 0).** | In single-player mode the human "joins" first. | Random starter. |
| **D-16** | The draw pile is empty and the discard pile has only its top card | The player draws as many cards as exist. Any unmet penalty cards are **forgiven**. If no card can be drawn on a normal turn, the player **passes**. If every active player passes in a row, the round ends as **blocked**: the lowest hand value wins the round and everyone scores their hand. | Prevents a crash or infinite loop. Extremely rare with 52 cards. | — |
| **D-17** | When does reshuffling happen? | When a draw is needed and the draw pile is empty. This includes partway through a multi-card penalty. | Literal reading of R-24. | — |
| **D-18** | Direction of play | Clockwise, meaning ascending seat index, wrapping around. Eliminated players are skipped. | The rules require only a consistent direction. | — |
| **D-19** | Length of skip chains | Unlimited. Each 8 counter moves the skip one seat on. In a 2-player game, an uncountered 8 means the person who played it plays again. | Follows from R-13. | — |
| **D-20** | Top card after a penalty is accepted | The effect is cleared. The next player matches the 2 / A♠ / 8 normally by suit or value. Playing a fresh 2 on it starts a new penalty. | Effects trigger only when a card is played. | — |
| **D-21** | The human is eliminated while bots remain | Offer a choice: **Watch** (bots play on, with animation) or **Skip to result** (simulated instantly). The final standings are recorded either way. | Good UX. It doesn't change the rules. | End the game immediately. |
| **D-22** | House-rule variants | **Not implemented in the MVP.** They could become optional settings later, if approved. | Keeps scope tight. Standard rules come first. | — |
| **D-23** *(added Phase 2)* | After dealing, **every** remaining card is a 2/J/A/7♥, so R-05's "put it at the bottom and turn up another" can never produce a neutral card | **Re-deal**: reshuffle all 52 cards and deal again. The Phase 2 engine **detects** this and returns `NO_NEUTRAL_STARTING_CARD` instead of an invalid deal. Applying the re-deal is a Phase 3 action, pending approval. | It's only possible with 6 players (10 cards remain and 13 cards are excluded). The probability is about 1.8 × 10⁻⁸, and it occurred 0 times in 200,000 seeded deals. The official rules don't cover it. | Allow a starting 8 or a normal card from a hand (no basis in the rules). |

---

## 5. Turn-resolution summary (proposed engine behaviour)

```
On a player's turn:
  if pendingEffect is DRAW (2-stack, amount N):
      legal = { play any 2 (stack becomes N+2) , accept (draw N, turn ends) }
  else if pendingEffect is ACE_OF_SPADES (amount 5):
      legal = { play any Ace other than A♠ (penalty passes, stays 5), accept (draw 5, turn ends) }
  else if pendingEffect is SKIP:
      legal = { play any 8 (skip moves to next player), accept (lose turn, no draw) }
  else:
      target = activeSuit (from Jack) ?? topCard.suit
      legal  = cards with suit == target
             ∪ (activeSuit == null ? cards with rank == topCard.rank : ∅)
             ∪ all Jacks ∪ 7♥
             ∪ { draw 1 (turn ends) }

After a card is played:
  if 7♥                → round ends, player wins (scores their remaining hand).
  else if hand empty   → apply final 2 / Ace penalty to the next player (no answer), round ends, player wins (0).
  else apply effect: 2 → DRAW(+2), A♠ → ACE(5), other Ace on ACE → pass, 8 → SKIP, Jack → set activeSuit;
       any non-Jack play clears activeSuit; advance turn.
```

Open check for review: with a Jack's suit active, can a card that matches the **Jack's rank** (another Jack) be played? Yes: Jacks are wild. Can a card of another suit but the "same value" be played? There is no value to match except "Jack", so **no**.
