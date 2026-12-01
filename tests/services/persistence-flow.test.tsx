import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, render, screen, waitFor } from '@testing-library/react-native';

import {
  ACTIVE_GAME_KEY,
  loadActiveGame,
  parseActiveGame,
  saveActiveGame,
} from '@/services/activeGameStore';
import { HISTORY_KEY, loadHistory } from '@/services/historyStore';
import { GameProvider, useGame } from '@/state/GameContext';
import { gameReducer } from '@/state/gameStore';

import { gameFrom, storeWith } from '../state/gameHelpers';

let ctx: ReturnType<typeof useGame> | null = null;
function Spy() {
  ctx = useGame();
  return null;
}

const finishedState = () => {
  let s = storeWith(
    gameFrom(
      { hands: [['KH', 'QH', 'JD'], ['5S'], ['3C', '4C']], discard: ['9S'], current: 1 },
      [495, 0, 50],
    ),
  );
  s = gameReducer(s, { type: 'BOT_STEP' });
  return gameReducer(s, { type: 'SKIP' });
};

beforeEach(async () => {
  ctx = null;
  await AsyncStorage.clear();
});

describe('active game save / resume', () => {
  it('round-trips a valid in-progress game and rejects invalid or finished ones', async () => {
    const game = gameFrom({ hands: [['3D'], ['5H']], discard: ['9S'] });
    await saveActiveGame(game);
    expect(await loadActiveGame()).toEqual(game);
    expect(parseActiveGame({ id: 'x' })).toBeNull();
    expect(parseActiveGame(JSON.parse(JSON.stringify(finishedState().game)))).toBeNull();
    const tampered = JSON.parse(JSON.stringify(game));
    tampered.session.match.players[0].cumulativeScore = 999; // fails engine validation
    expect(parseActiveGame(tampered)).toBeNull();
    await AsyncStorage.setItem(ACTIVE_GAME_KEY, '{oops');
    expect(await loadActiveGame()).toBeNull();
  });

  it('after an app restart the provider restores the saved match (resume)', async () => {
    const game = gameFrom({
      hands: [
        ['3D', '4D'],
        ['5H', '6H'],
      ],
      discard: ['9S'],
    });
    await saveActiveGame(game);
    await render(
      <GameProvider>
        <Spy />
      </GameProvider>,
    );
    await waitFor(() => expect(ctx!.hydrated).toBe(true));
    expect(ctx!.state.game).toEqual(game);
  });

  it('the provider auto-saves the active match', async () => {
    const game = gameFrom({
      hands: [
        ['3D', '4D'],
        ['5H', '6H'],
      ],
      discard: ['9S'],
    });
    await render(
      <GameProvider initialState={storeWith(game)}>
        <Spy />
      </GameProvider>,
    );
    await waitFor(async () => expect(await AsyncStorage.getItem(ACTIVE_GAME_KEY)).not.toBeNull());
  });
});

describe('finished matches are saved to history exactly once', () => {
  it('saves on completion, clears the active save, and never duplicates', async () => {
    const s = finishedState();
    await AsyncStorage.setItem(ACTIVE_GAME_KEY, JSON.stringify(s.game));
    const view = await render(
      <GameProvider initialState={s}>
        <Spy />
      </GameProvider>,
    );
    await waitFor(async () => expect((await loadHistory()).records).toHaveLength(1));
    await waitFor(async () => expect(await AsyncStorage.getItem(ACTIVE_GAME_KEY)).toBeNull());

    // Re-render, remount: still exactly one record for this match id.
    await view.rerender(
      <GameProvider initialState={s}>
        <Spy />
      </GameProvider>,
    );
    await view.unmount();
    await render(
      <GameProvider initialState={s}>
        <Spy />
      </GameProvider>,
    );
    await waitFor(() => expect(ctx!.hydrated).toBe(true));
    await new Promise((r) => setTimeout(r, 50));
    const raw = JSON.parse((await AsyncStorage.getItem(HISTORY_KEY))!);
    expect(raw).toHaveLength(1);
    expect(raw[0].id).toBe(s.game!.id);
  });

  it('a failed history save does not invalidate the finished match', async () => {
    const s = finishedState();
    (AsyncStorage.setItem as jest.Mock).mockImplementationOnce(() =>
      Promise.reject(new Error('full')),
    );
    await render(
      <GameProvider initialState={s}>
        <Spy />
      </GameProvider>,
    );
    await waitFor(() => expect(ctx!.historyError).toMatch(/could not be saved/));
    expect(ctx!.state.game!.session.match.status).toBe('MATCH_COMPLETE');
    expect(screen).toBeTruthy();
  });

  it('a history-save failure is not shown for the next match (audit fix)', async () => {
    const s = finishedState();
    (AsyncStorage.setItem as jest.Mock).mockImplementationOnce(() =>
      Promise.reject(new Error('full')),
    );
    await render(
      <GameProvider initialState={s}>
        <Spy />
      </GameProvider>,
    );
    await waitFor(() => expect(ctx!.historyError).toMatch(/could not be saved/));
    await act(async () => {
      ctx!.startMatch({ humanName: 'Sam', opponentNames: ['Ava'] }); // Play Again
    });
    expect(ctx!.state.game!.id).not.toBe(s.game!.id);
    expect(ctx!.historyError).toBeNull();
  });
});
