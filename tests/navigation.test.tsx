import { fireEvent } from '@testing-library/react-native';
import { renderRouter, screen, testRouter } from 'expo-router/testing-library';

import RootLayout from '../app/_layout';
import FinalResultsScreen from '../app/final-results';
import GameScreen from '../app/game';
import HistoryScreen from '../app/history/index';
import HomeScreen from '../app/index';
import RoundResultsScreen from '../app/round-results';
import RulesScreen from '../app/rules';
import SettingsScreen from '../app/settings';
import SetupScreen from '../app/setup';
import SuitSelectScreen from '../app/suit-select';

/** Real screen components mounted under the real root layout. */
const routes = {
  _layout: RootLayout,
  index: HomeScreen,
  setup: SetupScreen,
  game: GameScreen,
  'suit-select': SuitSelectScreen,
  'round-results': RoundResultsScreen,
  'final-results': FinalResultsScreen,
  'history/index': HistoryScreen,
  rules: RulesScreen,
  settings: SettingsScreen,
};

const ALL_ROUTES: [string, string][] = [
  ['/', 'screen-home'],
  ['/setup', 'screen-setup'],
  ['/game', 'screen-game'],
  ['/suit-select', 'screen-suit-select'],
  ['/round-results', 'screen-round-results'],
  ['/final-results', 'screen-final-results'],
  ['/history', 'screen-history'],
  ['/rules', 'screen-rules'],
  ['/settings', 'screen-settings'],
];

describe('navigation smoke tests', () => {
  it.each(ALL_ROUTES)('opens %s without crashing', async (path, testID) => {
    await renderRouter(routes, { initialUrl: path });
    expect(screen).toHavePathname(path);
    expect(screen.getByTestId(testID)).toBeTruthy();
  });

  it('Home buttons navigate to Setup, History, Rules and Settings', async () => {
    await renderRouter(routes, { initialUrl: '/' });

    await fireEvent.press(screen.getByTestId('btn-play'));
    expect(screen).toHavePathname('/setup');
    await testRouter.back();

    await fireEvent.press(screen.getByTestId('btn-history'));
    expect(screen).toHavePathname('/history');
    await testRouter.back();

    await fireEvent.press(screen.getByTestId('btn-rules'));
    expect(screen).toHavePathname('/rules');
    await testRouter.back();

    await fireEvent.press(screen.getByTestId('btn-settings'));
    expect(screen).toHavePathname('/settings');
  });

  it('Setup → Game passes the opponent count', async () => {
    await renderRouter(routes, { initialUrl: '/setup' });
    await fireEvent.press(screen.getByTestId('btn-start'));
    expect(screen).toHavePathnameWithParams('/game?opponents=3');
    expect(screen.getAllByText(/^Bot \d$/)).toHaveLength(3);
  });

  it('Game → Suit Selection → back to Game', async () => {
    await renderRouter(routes, { initialUrl: '/game' });
    await fireEvent.press(screen.getByTestId('btn-preview-suit'));
    expect(screen).toHavePathname('/suit-select');
    await fireEvent.press(screen.getByTestId('suit-hearts'));
    expect(screen).toHavePathname('/game');
  });

  it('Game → Round Results → Final Results → Home', async () => {
    await renderRouter(routes, { initialUrl: '/' });
    await testRouter.push('/game');
    await fireEvent.press(screen.getByTestId('btn-preview-round'));
    expect(screen).toHavePathname('/round-results');
    await fireEvent.press(screen.getByTestId('btn-preview-final'));
    expect(screen).toHavePathname('/final-results');
    await fireEvent.press(screen.getByTestId('btn-home'));
    expect(screen).toHavePathname('/');
  });
});
