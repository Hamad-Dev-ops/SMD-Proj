/**
 * End-to-end acceptance run through the REAL app: root layout, provider,
 * router, screens, engine, bots and AsyncStorage (in-memory mock).
 *
 * Home → New Game (2 players) → play a whole match by tapping only what the
 * UI offers (playable cards, suit picker, Draw / Take / Skip / Pass) → round
 * results → next rounds → (Skip to Result if eliminated) → final results →
 * Home → Match History → app "restart" → history still there.
 */
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';

import RootLayout from '../../app/_layout';
import FinalResultsScreen from '../../app/final-results';
import GameScreen from '../../app/game';
import HistoryDetailScreen from '../../app/history/[id]';
import HistoryScreen from '../../app/history/index';
import HomeScreen from '../../app/index';
import RoundResultsScreen from '../../app/round-results';
import RulesScreen from '../../app/rules';
import SetupScreen from '../../app/setup';

jest.mock('@/state/config', () => ({ BOT_DELAY_MS: 0, ROUND_END_PAUSE_MS: 0 }));

const routes = {
  _layout: RootLayout,
  index: HomeScreen,
  setup: SetupScreen,
  game: GameScreen,
  'round-results': RoundResultsScreen,
  'final-results': FinalResultsScreen,
  'history/index': HistoryScreen,
  'history/[id]': HistoryDetailScreen,
  rules: RulesScreen,
};

// renderRouter installs Jest fake timers, so pending timers (bot pacing,
// autosave) are advanced explicitly rather than awaited in real time.
const flush = () =>
  act(async () => {
    jest.advanceTimersByTime(50);
  });

/** One human move using only controls the table currently offers. */
async function humanMove(): Promise<boolean> {
  const playable = screen.queryAllByLabelText(/, playable$/);
  if (playable.length > 0) {
    await fireEvent.press(playable[0]!);
    await fireEvent.press(playable[0]!); // select, then tap again to play
    if (screen.queryByTestId('suit-picker'))
      await fireEvent.press(screen.getByTestId('suit-hearts'));
    return true;
  }
  for (const id of ['btn-draw', 'btn-accept-penalty', 'btn-accept-skip', 'btn-pass']) {
    const b = screen.queryByTestId(id);
    if (b) {
      await fireEvent.press(b);
      return true;
    }
  }
  return false; // not our turn (bots are moving)
}

describe('acceptance: a complete match through the real app', () => {
  it('plays from Home to Match History and survives a restart', async () => {
    await renderRouter(routes, { initialUrl: '/' });
    await fireEvent.press(await screen.findByTestId('btn-play'));
    await fireEvent.changeText(await screen.findByTestId('input-human-name'), 'Sam');
    await fireEvent.press(screen.getByTestId('btn-players-dec'));
    await fireEvent.press(screen.getByTestId('btn-players-dec')); // 2 players
    expect(screen.getByTestId('player-count')).toHaveTextContent('2');
    await fireEvent.press(screen.getByTestId('btn-start'));
    expect(await screen.findByTestId('screen-game')).toBeTruthy();
    expect(screen.queryAllByTestId(/^hand-card-/)).toHaveLength(7); // initial deal

    let rounds = 0;
    let humanMoves = 0;
    for (let guard = 0; guard < 6000; guard++) {
      await flush();
      if (screen.queryByTestId('screen-final-results')) break;
      if (screen.queryByTestId('screen-round-results')) {
        rounds++;
        expect(screen.getByTestId('round-headline')).toBeTruthy();
        const next = screen.queryByTestId('btn-next-round');
        const skip = screen.queryByTestId('btn-skip');
        const final = screen.queryByTestId('btn-final');
        if (next) await fireEvent.press(next);
        else if (skip) await fireEvent.press(skip);
        else if (final) await fireEvent.press(final);
        continue;
      }
      if (screen.queryByTestId('screen-game') && (await humanMove())) humanMoves++;
    }

    expect(await screen.findByTestId('screen-final-results')).toBeTruthy();
    expect(rounds).toBeGreaterThan(0);
    expect(humanMoves).toBeGreaterThan(0);
    const champion = screen.getByTestId('champion').props.children as string;
    expect(screen.getByTestId('place-human')).toBeTruthy();
    expect(screen.getByTestId('place-bot1')).toBeTruthy();

    // Saved to history; visible from Home → Match History.
    await waitFor(() => expect(screen.getByText('Saved to Match History.')).toBeTruthy());
    await fireEvent.press(screen.getByTestId('btn-home'));
    await fireEvent.press(await screen.findByTestId('btn-history'));
    const items = await screen.findAllByTestId(/^history-item-/);
    expect(items).toHaveLength(1);

    // Open the saved match.
    await fireEvent.press(items[0]!);
    expect(await screen.findByTestId('detail-winner')).toHaveTextContent(
      new RegExp(champion === 'You!' ? 'Sam' : champion),
    );

    // "Restart" the app: a fresh router + provider reads the same storage.
    screen.unmount();
    await renderRouter(routes, { initialUrl: '/history' });
    expect(await screen.findAllByTestId(/^history-item-/)).toHaveLength(1);
  }, 120_000);
});
