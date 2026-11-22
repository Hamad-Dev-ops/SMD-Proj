# Viva Questions and Answers

**Format for each question:**
- **A** is the technically precise answer.
- **Simply** puts it in everyday words.
- **Source** points to the code.

---

## A. General project

**1. What is the purpose of this project?**
- **A:** It's an offline Android implementation of the card game 502 for one human against 1–5 computer players. It includes the full official rules, multi-round matches with 502-point elimination, results, match history and resume.
- **Simply:** A complete, playable card game for phones that follows the real 502 rules.
- **Source:** `README.md`, `docs/REQUIREMENTS.md`.

**2. Why this game?**
- **A:** 502 has rich rule interactions: stacking penalties, passable penalties, skip chains, a wild suit-changer, an instant round-ender, cumulative elimination and winner protection. That makes it a good test of state modelling, validation and testing, beyond a simple UI exercise.
- **Simply:** It's simple to play but tricky to program correctly, which is a good engineering challenge.

**3. What are the main features?**
- **A:**
  - setup for 2–6 players;
  - an interactive table showing only legal moves;
  - every special card;
  - rule-based bots;
  - round and final results with D-25 placements;
  - Watch or Skip after you're knocked out;
  - Play Again;
  - match history and details;
  - autosave and resume;
  - handling of damaged saved data.
- **Source:** `README.md` §4.

**4. What is React Native?**
- **A:** A framework for building native mobile apps with React. Components written in JavaScript or TypeScript render real native Android and iOS views, not a web page.
- **Simply:** You write React code once and it becomes a real phone app.

**5. Why Expo?**
- **A:**
  - It manages the native project, so `android/` is generated on demand.
  - It provides SDK-matched libraries (`npx expo install`), a dev server and Expo Go for testing on a phone without building an APK.
  - It includes Expo Router and EAS for builds.
- **Simply:** It takes care of the hard Android setup so I can focus on the app.
- **Source:** `app.json`, `package.json`.

**6. Why TypeScript?**
- **A:** Static types catch mistakes at compile time. The project uses `strict` mode with `noUncheckedIndexedAccess`. Discriminated unions model the game states, for example `GameState = RoundInProgressState | RoundOverState`, so impossible states can't be built.
- **Simply:** The compiler checks my code for mistakes before it runs.
- **Source:** `tsconfig.json`, `src/engine/state.ts`.

---

## B. Architecture

**7. Explain the architecture.**
- **A:** There are four layers with one-way dependencies:
  - screens (`app/`);
  - app state (`src/state`, a pure reducer plus a provider for side effects);
  - bots and runner (`src/bots`);
  - a pure game engine (`src/engine`).

  Persistence (`src/services`) and components (`src/components`) sit beside them. The engine is the only authority on the rules.
- **Source:** `docs/submission/ARCHITECTURE_EXPLANATION.md`.

**8. Why separate the engine from the UI?**
- **A:**
  - The rules can be tested quickly without rendering anything (418 tests, 1,000-match simulations).
  - The same rules serve the human UI and the bots.
  - Changing the UI can't break the rules.
  - It's deterministic and reproducible.
- **Simply:** The game logic doesn't depend on how it looks, so I can test it on its own.

**9. What is a pure TypeScript module?**
- **A:** Its functions depend only on their inputs, return new values without modifying their inputs, and have no side effects: no UI, storage, clock or uncontrolled randomness. A lint rule enforces this for `src/engine` and `src/bots`.
- **Simply:** The same input always gives the same output, and nothing else changes.
- **Source:** `eslint.config.js`.

**10. Why is separation of concerns important?**
- **A:** Each module has one reason to change. That makes the code easier to understand, test and maintain. Here, rules, decisions (bots), app state, storage and display are separate.

**11. How does Expo Router work?**
- **A:** It's file-based routing: every file in `app/` is a screen (`app/history/[id].tsx` → `/history/:id`), and `_layout.tsx` defines the navigator (a native stack here). Navigation uses `router.push`, `router.replace` and `router.dismissTo`. Typed routes check paths at compile time.
- **Source:** `app/_layout.tsx`.

**12. How does state management work?**
- **A:**
  - `GameProvider` holds `useReducer(gameReducer)` in React Context.
  - Screens call `dispatch` with typed commands (`HUMAN_ACTION`, `BOT_STEP`, `NEXT_ROUND`, …).
  - The reducer calls engine and bot functions and returns the new state.
  - Side effects (saving, bot timing) live in the provider's `useEffect`s.
- **Simply:** One central store, changed only by named commands.
- **Source:** `src/state/gameStore.ts`, `src/state/GameContext.tsx`.

---

## C. Game logic

**13. How is the deck generated?**
- **A:** `STANDARD_DECK` is built once from `SUITS × RANKS` (52 frozen card objects with ids like `"QH"`). `createDeck()` returns a fresh copy.
- **Source:** `src/engine/cards.ts`.

**14. How are cards shuffled?**
- **A:** With a Fisher–Yates shuffle (`shuffle` in `random.ts`), driven by a seeded mulberry32 generator (`createSeededRng`). For i from n−1 down to 1, swap position i with a random j between 0 and i inclusive. Every ordering is equally likely, and the same seed gives the same order.
- **Simply:** Like swapping each card with a randomly chosen earlier one, using a "random" sequence you can replay.

**15. How are turns managed?**
- **A:** `GameState.currentPlayerId` stores whose turn it is. After an action, `nextActivePlayerId` moves clockwise (ascending seat number, wrapping around) and skips eliminated players. A pending effect always targets the current player.
- **Source:** `src/engine/turns.ts`.

**16. How are legal moves validated?**
- **A:** `checkAction` in `rules.ts` checks, in order:
  1. the round is in progress;
  2. the player exists, is active and has the turn;
  3. the card is in their hand;
  4. **a pending effect first** (only a 2 answers a 2-stack, only A♥/A♦/A♣ answer the A♠, only an 8 answers a skip);
  5. otherwise normal matching (wild cards, the Jack's suit, or the same suit or rank).

  `getLegalActions` lists every action that passes. `applyAction` re-checks every action.
- **Source:** `src/engine/rules.ts`.

**17. How does the Jack work?**
- **A:** It can be played on anything, unless a penalty or skip is pending. A non-final Jack must include `chosenSuit`, which becomes `activeSuit`. The next cards must follow that suit (or be another Jack or the 7♥) until any other card is played (D-03). A final Jack has no effect (D-05).
- **Source:** `rules.ts › checkCardRule`, `engine.ts › playCard`.

**18. How does penalty stacking work?**
- **A:** Playing a 2 creates `{ kind: 'TWO_STACK', amount: 2 }` aimed at the next player. Answering with another 2 adds 2 and passes it on (up to 8). Accepting draws the whole amount and ends the turn. If cards run out, the player draws what exists and the rest is forgiven (D-16b).
- **Source:** `engine.ts › playCard / acceptTwoStack / drawPenalty`.

**19. How does the Ace of Spades work?**
- **A:** It creates `{ kind: 'ACE_OF_SPADES', amount: 5 }`. Only A♥, A♦ or A♣ can answer, which passes the 5 to the next player (it never grows). Accepting draws 5 and ends the turn (D-24).

**20. How does the 8 skip work?**
- **A:** It creates a `SKIP` aimed at the next player, who can answer with an 8 (moving the skip on, with no limit) or accept (losing their turn, with no draw). With two players, an unanswered 8 gives the turn back to the person who played it (D-19).

**21. How does the 7♥ end a round?**
- **A:** It's wild. When played with nothing pending, `playCard` immediately returns a round-over state with `{ reason: 'SEVEN_OF_HEARTS', winnerId }`. The winner still scores the cards in their hand but is protected that round.

**22. How is scoring calculated?**
- **A:** `cardPoints`: 7♥ and A♠ score 100; 2, 8 and Jack score 30; other Aces 20; 10, Q and K score 10; everything else 5. `scoreRound` adds up each active player's remaining hand. Going out scores 0.
- **Source:** `src/engine/scoring.ts`.

**23. How does 502-point elimination work?**
- **A:** `applyRoundToStandings` adds the round's points to each total. Anyone at 502 or more is eliminated, except the round winner (D-13 protection). With one player left, they win. If nobody would remain, the lowest total wins, with ties as joint winners (D-12).
- **Source:** `src/engine/standings.ts`.

**24. Who starts the next round?**
- **A:** `selectNextStarter`: the active player with the fewest points in the round just played. On a tie, the round winner if they're among the tied; otherwise the first tied player clockwise after the previous starter (D-14).

**25. What happens when the draw pile runs out?**
- **A:** `drawCards` shuffles every discard except the top card into a new draw pile (R-24, D-17). If nothing can be drawn at all, a player with a legal card must play it; otherwise they pass (D-16c).

---

## D. Bots

**26. How does the bot choose a card?**
- **A:** `chooseBotAction` follows a fixed priority:
  1. go out;
  2. play the 7♥ when its hand is cheap or an opponent is about to go out;
  3. attack a nearly-empty next player with a 2, the A♠ or an 8;
  4. shed the ordinary card with the highest `shedScore` (points × 10 + same-suit cards kept);
  5. play a Jack;
  6. play the 7♥ as a last resort;
  7. draw or pass.
- **Source:** `src/bots/strategy.ts`.

**27. How does it pick a suit for a Jack?**
- **A:** Using `suitScore`: the suit with the most cards left in its hand, then the most points.

**28. How does it handle penalties?**
- **A:** If it holds a valid answer (a 2, another Ace, or an 8) it plays one; otherwise it accepts.

**29. Does it play high-value cards first?**
- **A:** Yes. `shedScore` weights points × 10, so cards that would cost the most if left in hand go first, and suit depth breaks near-ties. That reduces its score if someone else goes out.

**30. Is the bot AI?**
- **A:** It's **rule-based (heuristic)**: hand-written rules, not machine learning and not generative AI. The seeded RNG only breaks exact ties.

**31. Can the bot cheat?**
- **A:** No. It only chooses from `getLegalActions`, and it reads only its own hand and public information (the top card, opponents' card counts).

---

## E. Persistence

**32. How is a game in progress saved?**
- **A:** After each change, `GameProvider` saves the active game (the match plus the bot RNG state) to AsyncStorage key `502cb.active.v1`, debounced by 400 ms.
- **Source:** `GameContext.tsx`, `activeGameStore.ts`.

**33. How does Resume work?**
- **A:** On launch, `loadActiveGame` reads the saved game. `parseActiveGame` re-validates it with the engine's `validateMatchState`, and the `RESTORE` command loads it. Home shows "Resume Round N", and `resumeRoute` opens the right screen.

**34. How is match history stored?**
- **A:**
  - When a match completes, `buildHistoryRecord` creates a small summary: players, scores, placements, winner(s) and rounds.
  - `saveMatchRecord` saves it to `502cb.history.v1`. It skips the save if that match id already exists, keeps 200 records, and backs up corrupt data.

**35. What if saved data is damaged?**
- **A:**
  - `storage.ts` never throws.
  - `loadHistory` skips unreadable entries and returns a warning, which the history screen displays.
  - A corrupt active game is ignored.
  - A failed history save shows a message, but the finished match is still displayed.

**36. What are the limits of local storage?**
- **A:**
  - The data is on one device only: no sync or backup, and it's lost if the app's data is cleared or the app is uninstalled.
  - AsyncStorage is a simple key-value store, not a database.
  - It isn't encrypted (fine here, since nothing is sensitive).
  - History is capped at 200 matches.

---

## F. Testing

**37. What is unit testing?**
- **A:** Testing one small unit, such as a function, on its own with known inputs and expected outputs. For example, `scoring.test.ts` checks `cardPoints` for every card category.

**38. What is integration testing?**
- **A:** Testing several parts together. For example, `tests/state/gameStore.test.ts` runs the app reducer with the real engine and bots, and `persistence-flow.test.tsx` runs the provider with storage.

**39. How were the game rules tested?**
- **A:**
  - Exact game states are built with `makeState` (`tests/engine/helpers.ts`), then actions are applied with `act` and checked.
  - Every official rule (R-xx) and decision (D-xx) has tests named after it.
  - After each action, `validateGameState` confirms all 52 cards are present.

**40. What are seeded random tests?**
- **A:** Tests that use a fixed seed for the random generator, so the shuffle (and the whole game) is the same every run. Failures can be reproduced, and different seeds explore different games.

**41. Why use simulations?**
- **A:** To explore far more situations than hand-written tests can.
  - **1,000 complete bot matches:** 284,407 turns and 12,059 rounds, with 0 failures. Independent "oracle" checks after every turn and round confirm legality, scoring, elimination, the next starter and placements.
  - **Earlier phases:** 3,000 rounds (Phase 3) and 300 matches (Phase 4).
- **Source:** `tests/bots/large-simulation.test.ts`.

**42. What does code coverage mean?**
- **A:** The percentage of code lines or branches run by the tests. The engine had about 97% line coverage when measured in Phase 4. High coverage shows code was exercised, not that it's correct, which is why oracles and assertions matter too.

**43. How was Android runtime testing done?**
- **A (honest):** **It hasn't been done yet.** No Android device or emulator was available. Verification so far: 418 automated tests (including an end-to-end run through the real app's screens and navigation in Jest) and a successfully compiled Android bundle (`npx expo export --platform android`). A manual Android test plan is ready in `docs/ANDROID_TEST_PLAN.md`.

**44. What limitations remain?**
- **A:**
  - no device testing yet;
  - no settings screen;
  - minimal animations;
  - one bot difficulty;
  - local-only storage;
  - two unused template packages pending removal.

---

## G. Code-level questions

**45. What does `applyAction` do step by step?**
- **A:**
  1. `validateGameState` on the input (rejects a corrupted state);
  2. `checkAction` (rejects illegal moves with a typed error);
  3. the transition (`playCard`, `drawCard`, …), which creates new objects;
  4. `validateGameState` on the output;
  5. return `ok(newState)`.
- **Source:** `src/engine/engine.ts`.

**46. What is `Result<T, E>` and why use it?**
- **A:** `{ ok: true; value } | { ok: false; error }`. Expected failures, such as an illegal move, are ordinary values the caller must handle. They aren't thrown exceptions, which could crash the UI.

**47. Why is `GameState` a union type?**
- **A:** `RoundInProgressState` has a `currentPlayerId` and an optional `pending`. `RoundOverState` has `currentPlayerId: null` and an `outcome`. TypeScript then forces code to check `status` before using these fields.

**48. Why doesn't the 7♥ count as an answer to a 2?**
- **A:** In `checkCardRule`, the pending-effect check comes first, and for a `TWO_STACK` it returns `'ONLY_TWO_ANSWERS_TWO_STACK'` for anything but a 2 (R-14, D-01).

**49. What does `getLegalActions` return for a Jack?**
- **A:** If it isn't the last card, four `PLAY_CARD` actions, one per suit, each with `chosenSuit`. If it's the last card, one action with no suit.

**50. How does `advanceSession` guarantee Watch and Skip are identical?**
- **A:** It's the only function that moves an automated game forward, and it stores the bot RNG state (`botRngState`) in the session. Watch calls it once per step; Skip calls it in a loop. Same inputs give the same sequence.

**51. What is `consecutiveNoProgressCount`?**
- **A:** A counter of turns where no card moved. It increases on a pass, resets when a card is played or drawn, and ends the round as `BLOCKED` at the number of active players (D-16d). It was proven unreachable in valid play (`docs/PHASE_3A_AUDIT_REPORT.md`) and kept as a safety net.

**52. How does the UI know which cards are playable?**
- **A:** `app/game.tsx` calls `getLegalActions(round, human.id)` and collects the `cardId`s of the `PLAY_CARD` actions into `playableIds`. The `Hand` component outlines those cards and dims the rest.

**53. Why use `router.replace` instead of `push` between the table and the results?**
- **A:** So the back-stack doesn't fill up with old table and results screens, and back from the results goes Home (the match is saved) instead of to a stale table.

**54. How is a duplicate history save prevented?**
- **A:** Twice over. `GameProvider` keeps a `savedIds` set, and `saveMatchRecord` checks whether the record's `id` already exists before writing.

**55. What does `handLayout` do?**
- **A:** It works out the card width and overlap for your hand, so the cards fit the screen while keeping at least `MIN_EXPOSED_CARD_WIDTH` (36 dp) of each card tappable. Larger hands scroll instead.
- **Source:** `src/components/game/Hand.tsx`.
