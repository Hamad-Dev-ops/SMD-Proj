# Source Code Viva Guide

A guided tour of the code, so you can explain it yourself.

**For each file:**
- its **responsibility**;
- its **key exports**;
- the **main logic**, in plain language;
- how it **connects** to other files;
- **likely questions**, marked **Q**.

**Tip:** open each file while you read its section. The function names are exactly as they appear in the code.

---

## A. Application entry and navigation

### `app/_layout.tsx`
- **Responsibility.** The root of the app. It wraps everything in `<GameProvider>` and defines one `<Stack>` navigator with the screen titles.
- **Logic.** The game provider sits **above** the stack, so moving between screens doesn't lose the match. In-game screens set `headerBackVisible: false` and `gestureEnabled: false`.
- **Q:** *Why is the provider above the navigator?* So that every screen shares one game state, and the match survives navigation.

### Expo Router basics
- Each file in `app/` is a route: `app/game.tsx` → `/game`, `app/history/[id].tsx` → `/history/:id`.
- `package.json` sets `"main": "expo-router/entry"`, so the router starts the app.

---

## B. Home and New Game

### `app/index.tsx` (Home)
- **Responsibility.** The title, the card fan, and the Resume, New Game, Match History and How to Play buttons.
- **Logic.**
  - `useGame()` gives the state.
  - If a match exists and isn't complete, it shows **Resume Round N**, which uses `resumeRoute(status)` (`src/game/routes.ts`) to pick `/game`, `/round-results` or `/final-results`.
  - "New Game" is disabled until `hydrated` is true, meaning the saved game has been checked.
- **Q:** *How does Resume know where to go?* From the match `status`.

### `app/setup.tsx` (New Game)
- **Responsibility.** Your name, the player count (2–6, with the human included), opponent names, a summary, and Start.
- **Logic.**
  - `config` is built with `useMemo`.
  - `validateConfig(config)` (from `gameStore.ts`) returns a problem code. `PROBLEM_TEXT` turns it into a message, and the Start button is disabled while there's a problem.
  - `begin()` calls `startMatch(config)` and then `router.replace('/game')`.
  - If a match is already running, a `ConfirmDialog` asks before abandoning it.
- **Q:** *How do you stop an invalid setup?* `validateConfig` checks the count (2–6), empty names, the length (16 or fewer) and duplicates.

---

## C. Card and deck models

### `src/engine/types.ts`
- **Key exports:** `SUITS`, `RANKS` (constant tuples); `Suit`, `Rank` (types derived from them); `CardId` (a template-literal type such as `"10H"`); `Card`; `Result<T, E>` with the helpers `ok(...)` and `err(...)`.
- **Q:** *Why derive types from tuples?* Then the list of suits exists in one place, and a typo becomes a compile error.
- **Q:** *What is `Result`?* A tagged success-or-failure value, used instead of throwing exceptions for expected failures.

### `src/engine/cards.ts`
- **Key exports:**
  - `STANDARD_DECK` (frozen), `createDeck()`, `getCardById()`;
  - classifiers: `isJack`, `isTwo`, `isEight`, `isAce`, `isAceOfSpades`, `isSevenOfHearts`, `isCounterAce`, `isWildCard`, `specialKindOf`;
  - `isNeutralStartingCard` (R-05);
  - labels: `describeCard` ("Queen of Hearts"), `shortLabel` ("Q♥").
- **Q:** *What makes a starting card neutral?* It isn't a 2, a Jack, any Ace or the 7♥. An 8 is allowed and has no effect (D-04).

### `src/engine/random.ts`
- **Key exports:** `createSeededRng`, `seedToRngState`, `mulberry32Step`, `createStatefulRng`, `randomInt`, `shuffle`.
- **Logic.**
  - `shuffle` is **Fisher–Yates**: walk from the last index down, swapping each position with a random position at or below it. Every ordering is equally likely.
  - mulberry32 is a small seeded generator. Its state is a single 32-bit number, which is stored in the game state.
- **Q:** *Why not `Math.random()`?* With a seed, a game can be reproduced exactly, which is essential for tests and for Watch/Skip giving identical results.

### `src/engine/deck.ts`, `invariants.ts`
- **Deck functions:** `dealFromDeck(deck, n)` deals 7 cards round-robin from the top (the **end of the array**). It turns up the next card; if that card isn't neutral, it moves to the bottom and the next one is tried.
- **`validateCardIntegrity`** reports `MISSING_CARD`, `DUPLICATE_CARD`, `INVALID_CARD` and `WRONG_TOTAL`.
- **Q:** *How do you know no card is lost?* Every test action, and every engine action, checks that all 52 cards are present exactly once.

---

## D. Game engine

### `src/engine/state.ts`
- **Key types:**
  - `Player`;
  - `PendingEffect`: `TWO_STACK` with an amount, `ACE_OF_SPADES` (always 5), or `SKIP`, each with a `targetId`;
  - `RoundOutcome`;
  - `GameState`, which is `RoundInProgressState | RoundOverState`;
  - `GameAction`: `PLAY_CARD`, `DRAW_CARD`, `ACCEPT_PENALTY`, `ACCEPT_SKIP`, `PASS`;
  - `EngineError` (typed codes);
  - `GameEvent` (18 kinds).
- **Q:** *How do types prevent illegal states?* A finished round has `currentPlayerId: null`, a pending effect is a single optional value (so two effects can't be pending at once), and a `BLOCKED` outcome must have `winnerId: null`.

### `src/engine/rules.ts` (the most important file)
- **Key exports:** `checkAction`, `getLegalActions`, `checkCardRule`, `getPlayableCards`, `topCard`, `drawableCountOf`.
- **`checkCardRule(state, card)`:**
  - **If something is pending,** only the matching answer is allowed: a 2 for a 2-stack, A♥/A♦/A♣ for the A♠, an 8 for a skip.
  - **Otherwise:** the Jack and 7♥ are wild. If a Jack's suit is active, the card's suit must equal it. If not, the card must match the top card's suit or rank.
- **`checkAction`** checks in order: the round, the player, whose turn it is, then the rules for that action.
  - **PASS** is allowed only if nothing is pending, nothing can be drawn and no card is playable.
  - **A non-final Jack** must include `chosenSuit`.
- **`getLegalActions`** builds every candidate action and keeps those where `checkAction` returns null. A Jack appears once per suit.
- **Q:** *Where are the rules?* Only here. The UI and the bot both use `getLegalActions`, and `applyAction` calls `checkAction`.
- **Q:** *Why can't the 7♥ cancel a 2?* Because the pending-effect check comes first (R-14, D-01).

### `src/engine/engine.ts`
- **Key exports:** `createInitialRound(setup, seed)`, `applyAction(state, action)`, `dealWithRedeal`.
- **The `applyAction` pipeline:**
  1. `validateGameState(input)`;
  2. `checkAction`;
  3. the transition;
  4. `validateGameState(output)`;
  5. return `ok(newState)` or an error.
- **Transitions:**
  - **`playCard`:** removes the card and appends it to the discard pile.
    - The 7♥ makes the round end immediately (`SEVEN_OF_HEARTS`).
    - If the hand is now empty, a final 2, A♠ or passing Ace makes the next player draw (`finalCardPenalty`), then the round ends (`EMPTIED_HAND`).
    - Otherwise the card's effect applies: a Jack sets `activeSuit`; a 2 adds to the stack; the A♠ sets 5; another Ace passes the 5 on; an 8 creates a skip.
  - **`drawCard`:** draws 1 card; the turn passes.
  - **`acceptTwoStack` / `acceptAceOfSpades`:** use `drawPenalty`, which draws what's available. Any shortfall is forgiven and logged with `PENALTY_DRAWN { required, drawn, forgiven }`. The turn then ends.
  - **`acceptSkip`:** the player loses their turn.
  - **`pass`:** used only when nothing can be played or drawn.
  - **`afterNoProgress`:** counts turns with no progress and ends the round as `BLOCKED` at the threshold. This is defensive: it can't happen in valid play.
- **Q:** *What happens to an illegal action?* It returns an error, and the original state is untouched because transitions create new objects.

### `src/engine/turns.ts`, `piles.ts`
- **`nextActivePlayerId(players, fromId)`** walks clockwise (ascending seat number, wrapping around) and skips eliminated players.
- **`drawCards(drawPile, discardPile, count, rngState)`:** if the draw pile is empty, it shuffles every discard except the top card into a new draw pile (R-24, D-17), then keeps drawing.
- **Q:** *How does a skip work with 2 players?* The next player is skipped, so play returns to the person who played the 8 (D-19).

### `src/engine/stateValidation.ts`
- **`validateGameState`** checks:
  - card integrity;
  - seats;
  - that a pending effect matches the top card and targets the current player;
  - that a 2-stack is even and between 2 and 8;
  - that `activeSuit` is only set while a Jack is on top;
  - that the counter is within range;
  - that the round-over state is consistent.

---

## E. Scoring, elimination and placements

### `src/engine/scoring.ts`
- **`cardPoints(card)`:** 7♥ and A♠ 100; 2, Jack and 8 score 30; other Aces 20; 10, Q and K score 10; everything else 5.
- **`scoreRound(state)`:** each active player scores their own remaining hand. Going out scores 0.
- **Q:** *Does the 7♥ winner score 0?* No. They score the cards they still hold (R-09a), but they're protected that round.

### `src/engine/standings.ts`
- **`applyRoundToStandings(players, score)`:**
  1. Add the round's points to each player's total.
  2. Find everyone at `ELIMINATION_THRESHOLD` (502) or more, **except the round winner** (D-13). If someone would remain, eliminate them, recording `eliminatedInRound`.
  3. If one player is left, the match is over (`LAST_PLAYER_STANDING`). If nobody would be left, the lowest total wins, with ties as joint winners (`LOWEST_TOTAL_FALLBACK`, D-12).
- **Q:** *Can the round winner be eliminated?* Not in the round they win. They're checked again after the next round.

### `src/engine/placements.ts`
- **`computePlacements(players, winnerIds)`:** winners first; then later elimination ranks higher; within the same round, a lower total ranks higher. A player's placement is 1 plus the number of players strictly better (competition ranking, e.g. 1, 2, 2, 4).

### `src/engine/match.ts`
- **Key exports:** `createMatch`, `applyMatchAction`, `startNextRound`, `resolveHumanElimination`, `selectNextStarter`, `createNextRoundState`, `validateMatchState`.
- **Logic.** When a round ends, `applyMatchAction` calls `completeRound`, which runs `scoreRound`, then `applyRoundToStandings`, then saves a `RoundRecord`. The status then becomes:
  - `MATCH_COMPLETE`, with `MatchResult` and placements;
  - `AWAITING_HUMAN_DECISION`, if the human was eliminated in this round and bots remain;
  - or `ROUND_COMPLETE`.
- **`selectNextStarter` (D-14):** the active player with the fewest points in the round just played. On a tie, the round winner if tied; otherwise the first tied player clockwise *after* the previous starter.
- **Q:** *How is the next round dealt?* `createNextRoundState` deals only to active players. Eliminated seats keep an empty hand and never get a turn.

---

## F. Bots and the runner

### `src/bots/strategy.ts`
- **`chooseBotAction(state, playerId, rng)`:** rule-based, **not** AI or machine learning. The decision order is listed in ARCHITECTURE_EXPLANATION §11.
- **Helpers:**
  - `best(items, score, rng)` picks the highest-scoring item, using the seed to break ties;
  - `shedScore` = points × 10 + same-suit cards kept;
  - `suitScore` = (cards of that suit) × 1000 + their points.
- **Q:** *Can the bot cheat?* No. It reads only its own hand and public information (the top card, card counts), and it chooses from `getLegalActions`.

### `src/bots/runner.ts`
- **`AutoSession { match, botRngState }`**.
- **`advanceSession`** performs one step. It uses `createStatefulRng(botRngState)` for the decision, applies the action with `applyMatchAction`, and returns the new `botRngState`.
- **`runSession` / `runMatch`** loop until the match ends. If they hit `DEFAULT_RUN_LIMITS` they return `INCOMPLETE` with diagnostics.
- **Q:** *Why keep the bot's random state in the session?* So a saved or resumed game and the Watch/Skip modes all continue the same deterministic sequence.

### `src/bots/watch.ts`
- **Functions:** `beginWatch`, `watchStep` and `skipToResult`, which share `advanceSession`.
- **Q:** *How do you know Watch and Skip agree?* `tests/bots/watch-skip.test.ts` compares the step sequences and final results over 25 seeds. They're identical apart from the recorded choice.

---

## G. App state and persistence

### `src/state/gameStore.ts`
- **`gameReducer(state, command)`** is pure:
  - `START` → `createMatch` + `createAutoSession`;
  - `HUMAN_ACTION` → `applyMatchAction`;
  - `BOT_STEP` and `NEXT_ROUND` → `advanceSession`;
  - `WATCH` → `beginWatch`;
  - `SKIP` → `skipToResult`.
- **Other helpers:** `validateConfig`, `playerSetupFor` (human id `"human"`, bots `bot1…`), `matchIdFor`, and `appendFeed` (adds new log events to the on-table feed).
- **Q:** *Where are the game rules in React?* Nowhere. The reducer only calls engine and bot functions.

### `src/state/GameContext.tsx`
- **`GameProvider`:** `useReducer(gameReducer)`, plus side effects:
  - `loadActiveGame` on launch;
  - debounced `saveActiveGame`;
  - when the match completes, `buildHistoryRecord` + `saveMatchRecord` (once, using a `savedIds` set), then `clearActiveGame`.
- **`useBotTurns(enabled)`:** while a bot should act, sets a timer for `BOT_DELAY_MS` and dispatches `BOT_STEP`.
- **Q:** *Why debounce the autosave?* To avoid writing to storage on every intermediate re-render.

### `src/services/*`
- **`storage.ts`:** `readJson` returns `{ ok, value }` or `{ ok: false, error }`. It never throws.
- **`historyStore.ts`:** `normalizeRecord` validates each saved record and fills in missing fields. `saveMatchRecord` skips a match id that's already saved and backs up corrupt data.
- **`activeGameStore.ts`:** `parseActiveGame` rejects anything that fails `validateMatchState` or is already complete.
- **Q:** *What if storage is damaged?* The app shows a warning, skips the bad entries, and never crashes.

---

## H. Game Table UI

### `app/game.tsx`
- **Logic:**
  1. `useBotTurns` runs the bots.
  2. `legal = getLegalActions(round, human.id)` on your turn, and `playableIds` comes from it.
  3. `onSelect`: the first tap selects a card and the second tap plays it. A card that isn't playable shows a hint.
  4. `playCard(cardId)`: if a Jack has several legal actions (one per suit), the `SuitPickerModal` opens; otherwise the action is dispatched.
  5. The Draw, Take N, Skip my turn and Pass buttons appear only if that action is in `legal`.
  6. When the status leaves `ROUND_IN_PROGRESS`, the screen waits `ROUND_END_PAUSE_MS` and then calls `router.replace('/round-results')`.
  7. The Android back button opens the "Leave the table?" dialog.
- **Selection is tied to the turn** (`turnKey`), so it clears automatically when the turn moves on.
- **Components:** `Hand` (with `handLayout`), `PlayerSeat`, `TableCenter`, `EventFeed`, `SuitPickerModal`, `ConfirmDialog`.
- **Q:** *How does the UI stop illegal moves?* Only cards and buttons that come from `getLegalActions` can be used, and the engine checks again anyway.

---

## I. Results and history screens

### `app/round-results.tsx`
- Shows the last `RoundRecord`. `ScoreRow` displays the cards left, `+points`, the total, a bar against 502, and "Eliminated" or "safe — won this round".
- **Buttons, depending on the status:**
  - **Start Round N** (`NEXT_ROUND`);
  - **Watch** (`WATCH`, then `NEXT_ROUND`) or **Skip to Result** (`SKIP`);
  - **See Final Results**.

### `app/final-results.tsx`
- Shows the champion or champions and `result.placements`, with "=" for shared places.
- **Buttons:**
  - **`playAgain`** calls `startMatch(game.config)`: a fresh match with a new seed and a fresh deck;
  - **`leave`** clears the game and goes Home or to New Game.

### `app/history/index.tsx`, `app/history/[id].tsx`
- **The list:** `useFocusEffect(refresh)` reloads history every time the screen opens. It has loading, empty, warning and clear (with confirmation) states.
- **The detail screen** reads one record. It is read-only and never writes to storage.
