# 502 Card Battle — Requirements

> Phase 0 draft. Rule references (R-xx, D-xx) point to [GAME_RULES.md](GAME_RULES.md).
> **D-xx items are project decisions, not official rules.** Their approval status is in [GAME_RULES.md §4.3](GAME_RULES.md). Approved: D-01, D-03–D-08, D-15, D-16a–d, D-17, D-18, D-23, D-24. Still proposed for later phases: D-09, D-12, D-13, D-14, D-19, D-20, D-21, D-22.

## 1. Scope

The app is an **offline, single-player** Android game (Expo / React Native / TypeScript). One human plays the standard 502 rules against 1–5 rule-based computer opponents. It is an original implementation, not a copy of the 502-game.vercel.app website.

## 2. Functional requirements

| ID | Requirement | Acceptance criteria |
|---|---|---|
| FR-01 | **Single-player vs bots** | One human seat (seat 0). Every other seat is a bot. No network is needed to play. |
| FR-02 | **2–6 total players** | Setup allows 1–5 bots. Values outside 2–6 total cannot be selected. |
| FR-03 | **Game setup** | The player enters their name (default "You", max 16 characters) and picks the number of opponents. Bot difficulty is optional (FR-13). A Start button begins a new game. |
| FR-04 | **Deck and dealing** | A 52-card deck with no jokers, shuffled. 7 cards go to each active player. The starting card is neutral (R-05): 2/J/any Ace/7♥ go to the bottom and the next card is turned up. |
| FR-05 | **Legal card selection** | Legal cards are visually highlighted. Illegal cards cannot be played, and tapping one shows a short reason. Matching follows R-06 and the Jack-suit rule (D-03). |
| FR-06 | **Card drawing** | Drawing one card ends the turn (R-07). A drawn card cannot be played until the player's next turn. Drawing is unavailable while a penalty is pending. Accepting the penalty replaces it, and accepting a penalty ends the turn (R-14a; D-24 for the A♠). Drawing is also unavailable when nothing is drawable (D-16c): the player must play a legal card, or Pass only if none exists. |
| FR-07 | **Special cards** | Jack wild + suit choice (R-08). 7♥ ends the round (R-09). 2 stacking +2 (R-10). A♠ draws 5, passed by other Aces, fixed at 5 (R-11/12). 8 skip with 8 counter (R-13). Restrictions R-14 and D-01. Final-card cases R-16a, D-05–D-08. |
| FR-08 | **Pending-effect display** | Any pending penalty or skip, its size and who it targets are always visible. So is any active Jack suit. |
| FR-09 | **Turn management** | Play goes in a fixed direction and skips eliminated players (D-18). There is a clear current-player indicator. Bot turns run automatically with a short, configurable delay. |
| FR-10 | **Suit selection** | Playing a Jack (not as the last card) opens a suit picker. The play is applied only after a suit is chosen. Cancelling returns the Jack to the hand. |
| FR-11 | **Round scoring** | At round end, each player's remaining hand is scored with the R-17 values. The player who went out scores 0. A 7♥ winner scores their hand (R-09a). A breakdown is shown per player. |
| FR-12 | **Cumulative scoring and elimination** | Round scores add to totals. Anyone with a total ≥ 502 is eliminated, except the round winner (R-19, D-13). Several players can be eliminated at once. |
| FR-13 | **Bot decision-making** | Bots use the same legal-move function as the human and never make illegal moves. Optional difficulty: Easy / Normal. |
| FR-14 | **Overall winner** | The game ends when ≤ 1 player remains (R-21). The tie-break follows R-20 / D-12 / D-13. A final results screen shows the winner(s) and standings. |
| FR-15 | **Next rounds** | A new full deck is dealt only to remaining players. The starter is chosen per R-22 / D-14. |
| FR-16 | **Restart / replay** | From final results: "Play again" (same setup) and "New setup". From the game menu: "Restart game" (with confirmation) and "Quit to home" (with confirmation). |
| FR-17 | **Game history** | Each finished game is saved locally: date, players, winner(s), number of rounds, per-round scores and final totals. A history list and detail view are available. History can be cleared, with confirmation. |
| FR-18 | **Rules screen** | An in-app, original-wording summary of the standard rules and card values, linking to the official site as the source. |
| FR-19 | **Settings** *(not implemented. The Phase 1 placeholder had toggles that did nothing and was removed in Phase 6, following the "no dead buttons" brief. Player names are set per match on the New Game screen.)* | Player name. Bot speed (slow/normal/fast). Animations on/off (and reduce-motion). Sound/haptics on/off (if implemented). Optional cloud-sync toggle (bonus). Settings persist. |
| FR-20 | **Human elimination** | If the human is eliminated, offer Watch or Skip to result (D-21). |
| FR-21 | **Draw-pile handling** | Recycle the discard pile (minus its top card) whenever a card is needed and the draw pile is empty, keeping the suit, penalty and turn (R-24, D-17). A penalty shortfall draws what exists and forgives the rest, with required and drawn counts logged and shown to the player (D-16b). While exhausted: a forced play, otherwise Pass (D-16c). After `consecutiveNoProgressCount` reaches the number of active players, the round ends `BLOCKED` with no winner, everyone scores their hand, and there's no protection (D-16d). There must never be a crash, stall, early block or lost card (GAME_RULES.md §4.2). |
| FR-21a | **Blocked-round display** | Round results show "Blocked: no round winner" and the reason. History records `BLOCKED` as a distinct end reason. |
| FR-22 *(bonus)* | **Cloud game history** | Finished games sync to Firestore under the user's anonymous account. Cloud history can be viewed. Gameplay never depends on it. |

## 3. Non-functional requirements

| ID | Category | Requirement / acceptance criteria |
|---|---|---|
| NFR-01 | Responsive UI | Usable in portrait on Android phones 360–480 dp wide. A 6-player table fits without overlap. Hands of 20+ cards scroll or fan without clipping. Respects safe areas. |
| NFR-02 | Maintainability | TypeScript `strict`. No `any` in the engine. ESLint passes. Consistent formatting. |
| NFR-03 | Modularity | The game engine is pure TypeScript with **no React or React Native imports**. UI, state, engine, bots and services are separate layers. |
| NFR-04 | Error handling | Illegal actions are rejected with typed error results, not exceptions thrown into the UI. An error boundary sits around the game screen. Storage and network failures are caught, and the user sees a non-blocking message. |
| NFR-05 | Performance | 60 fps target for card animations on mid-range devices. A bot decision takes < 50 ms of compute. No unnecessary re-renders of the whole hand. |
| NFR-06 | Accessibility | Every card has an `accessibilityLabel` (e.g. "Queen of Hearts, playable"). Touch targets are ≥ 44–48 dp. Suits are shown by symbol and text, never colour alone. Text contrast is ≥ WCAG AA. Reduce-motion is respected. |
| NFR-07 | State reliability | Game state changes only through a single reducer over pure engine functions. A 52-card conservation invariant is checked in tests and in development builds. |
| NFR-08 | Testability | The engine accepts a seeded RNG, so games are deterministic and reproducible. Engine and bot code have high unit-test coverage (target ≥ 90% lines). |
| NFR-09 | Offline | All core gameplay, local history, rules and settings work with no network. |
| NFR-10 | Privacy | No personal data is required. Firebase (bonus) uses anonymous auth only. |

## 4. Explicit exclusions

- Online multiplayer, room creation, room codes, matchmaking.
- Voice and chat.
- Website guide/strategy content beyond a concise rules screen.
- User accounts and sign-up/login UI (anonymous Firebase auth for the bonus is invisible to the user).
- House-rule variants (D-22), multi-deck play, and the "Rang" game mode listed on the site.
- iOS-specific work. The code stays cross-platform, but only Android is tested.
- Machine-learning or external-API AI opponents.

## 5. Acceptance criteria for project completion

1. A complete game of 2–6 players can be played start to finish against bots on an Android device or emulator.
2. Every R-xx rule and every approved D-xx decision has at least one passing automated test.
3. No illegal move can be made by the human (UI) or by a bot (engine validation).
4. Scores, elimination and the overall winner match a hand-calculated reference in tests.
5. History persists across app restarts.
6. The app runs fully offline.
7. *(Bonus)* Finished games appear in Firestore and in a cloud history view. Gameplay is unaffected when offline.
