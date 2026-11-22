# Gameplay Demonstration: Recording Plan and Script

**Status: not recorded yet.** Record the **real app** running on an Android phone (Expo Go) or emulator. Use Android's screen recorder, `adb shell screenrecord /sdcard/demo.mp4`, or the emulator's record button.

**Don't edit game states or use any debug tricks.** The app has no cheat mode. Situations that need luck (a Jack in hand, a penalty against you, getting eliminated) are reached by simply playing on. The tips below explain how.

**Suggested length:** 6–9 minutes.

## Before recording

- Fresh launch, portrait, notifications off.
- Use **3 players** (you and 2 bots). The table is readable, and rounds are short enough to show several.
- Optionally finish one quick match beforehand, so Match History already has an entry to compare.

## Script

| Part | Time | Show | Say (suggested) |
|---|---|---|---|
| **A. Introduction** | 0:00–0:40 | Launch the app → Home | "This is 502 Card Battle, an offline Android card game built with React Native, Expo and TypeScript. You play against computer opponents: empty your hand to win a round, cards left count as points, and reaching 502 knocks you out." |
| | | Tap **How to Play** and scroll briefly, then go back | "The rules screen summarises the special cards and scoring." |
| **B. New game** | 0:40–1:20 | **New Game** → type your name → set **3 players** → edit one opponent name → show the summary → **Deal the Cards** | "I can choose 2 to 6 players, including me. Names are validated, so an empty or duplicate name disables Start." |
| **C. Core gameplay** | 1:20–3:30 | The table: point to your 7 cards, the opponents' card counts, the draw and discard piles, "Round 1", "Your turn" | "Everyone gets 7 cards. Gold-outlined cards are the legal plays, worked out by the game engine." |
| | | Tap a playable card once (it rises), then tap again | "One tap selects, the second plays. The bots then take their turns automatically." |
| | | Tap a dimmed card | "An illegal card can't be played; the app explains why." |
| | | On a later turn, tap **Draw** | "Drawing one card ends my turn." |
| | | **Jack** (when you have one): play it → the suit picker → choose a suit → point to "Suit called" | "A Jack is wild. I name a suit, and the next player must follow it." |
| | | **Penalty** (when a bot plays a 2 or the A♠ on you): point to the red banner and **Take N**; answer with a 2 or Ace if you can | "A 2 means draw 2 unless I stack another 2. The Ace of Spades means draw 5 unless I pass it on with another Ace." |
| | | Watch the bots for a few moves; point to the gold turn ring and the event feed | "Bots follow a rule-based strategy: they shed expensive cards, answer penalties, and attack a player who's about to go out." |
| **D. Round end** | 3:30–4:30 | Finish the round (go out, or let someone go out or play the 7♥) → Round Results | "The round ends when someone empties their hand or plays the 7♥. Each player's leftover cards are scored: 7♥ and A♠ are 100; 2s, 8s and Jacks 30; other Aces 20; 10, Q, K 10; the rest 5." |
| **E. Match progression** | 4:30–6:30 | **Start Round 2** → play a little → later Round Results showing totals rising toward 502 | "Scores carry over. The player with the fewest points last round starts the next one." |
| | | When someone reaches 502, show "Eliminated this round" (and the "safe — won this round" badge if it appears) | "At 502 or more you're out, unless you won that round: the winner is protected for that round." |
| | | *(Optional)* If **you** get eliminated: show **Watch** and **Skip to Result** | "If I'm knocked out I can watch the bots finish, or skip straight to the result. Both use the same engine, so the outcome is identical." |
| **F. Results and history** | 6:30–8:00 | The final Match Results: champion, placements, scores | "The final standings rank the winner first, then later eliminations, then lower scores." |
| | | Home → **Match History** → open the match | "Finished matches are saved on the device. This detail view is read-only." |
| | | *(Optional)* Start a match, close the app fully, reopen it → **Resume** | "The match in progress is saved automatically and can be resumed after a restart." |

## Tips for situations that depend on luck

| Situation | How to reach it without cheating |
|---|---|
| Holding a Jack | Jacks are common (4 in 52 cards). Keep playing rounds; tap **Draw** sometimes to see more cards |
| Penalty against you | Bots play 2s and the A♠ often, especially when you're down to few cards |
| Elimination | Takes several rounds: the 1,000-match bot simulation averaged about 12 rounds per match (all table sizes). For a shorter video, record parts A–D, then use a match already in progress for E–F |
| You knocked out (Watch/Skip) | Raise your own score by drawing instead of playing until you pass 502, while both bots are still in |
| Shared placements | Rare; don't rely on them. They're covered by automated tests |

## Checklist

| Item | Covered |
|---|---|
| App launch and Home | ☐ |
| How to Play | ☐ |
| New Game setup (player count, names) | ☐ |
| Initial deal, turn indicator | ☐ |
| Playing a legal card | ☐ |
| Illegal card feedback | ☐ |
| Drawing a card | ☐ |
| Jack and suit picker | ☐ |
| A penalty interaction | ☐ |
| Bot turns | ☐ |
| Round end and Round Results with scoring | ☐ |
| Next round and cumulative totals | ☐ |
| Elimination at 502 | ☐ |
| Watch / Skip *(optional)* | ☐ |
| Match Results and placements | ☐ |
| Match History and details | ☐ |
| Resume after restart *(optional)* | ☐ |
