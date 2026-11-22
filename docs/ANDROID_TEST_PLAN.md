# Android Runtime Test Procedure

A reproducible manual test of the real app on Android. Every step uses only the existing UI.

**Status (23 Nov 2026): not yet executed.** No Android device or emulator was available (see §1). Record your results in the "Result" column.

## 1. Getting a device

**On this machine (checked 23 Nov 2026):**
- `adb devices` lists nothing.
- `emulator -list-avds` lists nothing.
- `%LOCALAPPDATA%\Android\Sdk\system-images` is empty.
- The SDK platforms (35, 36, 36.1) and build-tools are installed.

**Option A: a physical phone (recommended).**
1. Install **Expo Go** from the Play Store. It must support SDK 58.
2. Put the phone on the same Wi-Fi as the PC.
3. In the project folder, run `npm start`.
4. Scan the QR code with Expo Go. If the network blocks it, run `npx expo start --tunnel` instead.

**Option B: an Android Virtual Device.**
1. Open Android Studio, then **More Actions → Virtual Device Manager → Create device** (the ➕ button).
2. Choose **Phone → Pixel 7** and click **Next**.
3. Under *Recommended*, download an **API 35 or 36 "Google Play" x86_64** image. This is about 1.5 GB. When it finishes, click **Next** and then **Finish**.
4. Press ▶ next to the new device to start it.
5. In the project folder, run `npm run android`. Expo installs Expo Go on the emulator and opens the app.
6. For small-screen checks, also create a **Small Phone** device (720×1280) or a **Pixel 4a**.

## 2. Test cases

To reach a state that's hard to get naturally, keep playing. The app has no cheat or debug mode, and adding one would change production behaviour. Tips are given where a state takes some play to reach.

| # | Area | Steps | Expected | Result |
|---|---|---|---|---|
| 1 | Launch | Open the app | The splash screen appears, then Home with no error screen | |
| 2 | Home | Look at the buttons | New Game, Match History and How to Play are shown. Resume appears only while a match is unfinished | |
| 3 | New Game | Tap **New Game**. Edit your name and an opponent's name. Use − / + | The count stays between 2 and 6 and the opponent fields follow it. An empty or duplicate name disables **Deal the Cards** with a message. With the keyboard open, the first tap on **Deal the Cards** works | |
| 4 | Deal | Choose 4 players and tap **Deal the Cards** | The table shows 7 cards in your hand, 3 opponents with 7 cards each, a non-special starting card, "Round 1" and "Your turn" | |
| 5 | Card interaction | Tap a gold-outlined card, then tap it again (or tap **Play**) | It moves to the discard pile, your hand shrinks and the bots take their turns. A dimmed card shows "That card doesn't match." | |
| 6 | Draw | On your turn, tap **Draw** | You gain one card and the turn passes | |
| 7 | Specials | Play 2s, 8s and Aces as they come up | A 2 shows a red "must draw" badge on the next seat. An 8 shows "Skipped?". The A♠ shows "draw 5", and another Ace passes it on (still 5). The feed describes each one | |
| 8 | Jack | Play a Jack | The suit picker opens. "Keep my Jack" cancels. Choosing a suit shows "Suit called" | |
| 9 | Penalty against you | Wait for a bot to play a 2 or the A♠ on you | The banner reads "You: play a 2 or draw N". Only a 2 (or another Ace) is playable, plus a **Take N** button | |
| 10 | Bots | Watch the opponents | Each bot moves about every 0.7 s. The gold ring follows the current player and the feed updates | |
| 11 | Round end | Go out, or let someone play the 7♥ | After about 1 s, Round Results shows the winner, the cards left, round points and totals | |
| 12 | Scores | Compare totals across rounds | Totals only go up. The bar turns red at 502 or more | |
| 13 | Elimination | Keep playing until someone reaches 502 | "Eliminated this round" appears. A winner over 502 shows "safe — won this round" | |
| 14 | Next round | Tap **Start Round N** | The starter is the player with the fewest points last round. Eliminated players get no cards | |
| 15 | Human out | Keep drawing instead of playing to raise your score, until you pass 502 while 2 or more bots remain | The "You're out" panel offers **Watch** and **Skip to Result**. Watch returns to the table with the bots playing and no hand for you. Skip goes straight to Match Results | |
| 16 | Final results | Finish a match | The champion, placements (shared ones marked "="), scores and "Out in round N". "Saved to Match History." is shown | |
| 17 | Restart | Tap **Play Again**, then try **New Game** and **Home** | Play Again starts a fresh match: round 1, all scores 0, 7 cards each | |
| 18 | History | Home → **Match History** → open an entry | The list shows newest first. The details show standings, scores and rounds. **Clear history** asks first | |
| 19 | Resume | Mid-round, switch to another app and back. Then fully close the app (swipe away) and reopen it | Backgrounding keeps the game as it was. After a full close, Home shows **Resume Round N** and the match continues | |
| 20 | Android back | Press back on the table | The "Leave the table?" dialog appears. Leave goes Home with the match saved. Back closes the suit picker | |
| 21 | Small screen | Repeat 4–9 on a 720×1280 device with 6 players | All controls can be reached (the table scrolls). Cards are at least partly visible and tappable. Seat names are truncated, not overlapping | |

## 3. Reporting

For each failed case, note:
- the device and its Android version;
- the steps you took;
- a screenshot (Android: Power + Volume-down);
- the Metro terminal output.
