# Screenshot Index

**Status: none captured yet.** Every screenshot must come from the real app running on an Android phone (Expo Go) or emulator. Don't use mock-ups or edited images. Save each one in this folder under the exact file name given.

**How to capture:**
- **Phone:** press Power + Volume-down.
- **Emulator:** use the camera icon in the emulator toolbar, or run `adb exec-out screencap -p > docs/screenshots/<name>.png`.

**Format:** portrait only, with the system status bar visible. Avoid notifications. Use the same device for every screenshot.

| # | File name | Screen | State that must be visible | How to reach it | Captured |
|---|---|---|---|---|---|
| 1 | `01-home.png` | Home | Logo with the card fan; New Game, Match History, How to Play | Launch the app with no unfinished match | ☐ |
| 2 | `02-new-game.png` | New Game | Your name filled in, 4 players, opponent names, summary panel | Home → New Game, then set 4 players | ☐ |
| 3 | `03-table-opponents.png` | Game Table | 3 opponent seats with card counts, piles, "Round 1", your 7-card hand, "Your turn" | Deal the Cards, before your first move | ☐ |
| 4 | `04-playable-card.png` | Game Table | Gold-outlined playable cards and dimmed unplayable ones; one card selected (raised) with the **Play** button | On your turn, tap one playable card once | ☐ |
| 5 | `05-jack-suit-picker.png` | Suit picker | "Name a suit" with the four suit tiles | Play a Jack when you hold one; keep playing rounds until you're dealt one | ☐ |
| 6 | `06-pending-penalty.png` | Game Table | The red banner "You: play a 2 or draw N" (or the A♠ version) and the **Take N** button | Wait until a bot plays a 2 or the A♠ on you; it happens naturally within a few rounds | ☐ |
| 7 | `07-round-results.png` | Round Results | Winner headline, cards left as mini cards, round points, totals with progress bars | Finish a round (go out, or let a bot go out) | ☐ |
| 7b | `07b-elimination.png` *(optional)* | Round Results | "Eliminated this round", or the "safe — won this round" badge | Play until someone reaches 502 | ☐ |
| 7c | `07c-watch-or-skip.png` *(optional)* | Round Results | The "You're out" panel with **Watch** and **Skip to Result** | Keep drawing instead of playing to raise your own score until you pass 502 while 2 or more bots remain | ☐ |
| 8 | `08-match-results.png` | Match Results | Champion banner and final placements (including "=" for shared places, if any), scores, "Out in round N" | Finish a match | ☐ |
| 9 | `09-match-history.png` | Match History | At least 2 saved matches, newest first, with winner, date and your placing | Home → Match History, after finishing 2 matches | ☐ |
| 10 | `10-match-details.png` | Match Details | Standings, scores and the round list for one saved match | Tap a history entry | ☐ |
| 11 | `11-how-to-play.png` | How to Play | The Goal, Your turn and Special cards sections | Home → How to Play | ☐ |

Once screenshots exist, embed them in `README.md` §6, for example `![Home](docs/screenshots/01-home.png)`, and tick the "Captured" column.
