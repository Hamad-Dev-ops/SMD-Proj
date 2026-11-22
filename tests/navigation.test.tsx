import { fireEvent } from '@testing-library/react-native';
import { renderRouter, screen, testRouter } from 'expo-router/testing-library';

import RootLayout from '../app/_layout';
import FinalResultsScreen from '../app/final-results';
import GameScreen from '../app/game';
import HistoryScreen from '../app/history/index';
import HomeScreen from '../app/index';
import RoundResultsScreen from '../app/round-results';
import RulesScreen from '../app/rules';
import SetupScreen from '../app/setup';

/** Real screen components mounted under the real root layout (with its GameProvider). */
export const routes = {
  _layout: RootLayout,
  index: HomeScreen,
  setup: SetupScreen,
  game: GameScreen,
  'round-results': RoundResultsScreen,
  'final-results': FinalResultsScreen,
  'history/index': HistoryScreen,
  rules: RulesScreen,
};

const STATIC_ROUTES: [string, string][] = [
  ['/', 'screen-home'],
  ['/setup', 'screen-setup'],
  ['/history', 'screen-history'],
  ['/rules', 'screen-rules'],
];

describe('navigation smoke tests', () => {
  it.each(STATIC_ROUTES)('opens %s without crashing', async (path, testID) => {
    await renderRouter(routes, { initialUrl: path });
    expect(screen).toHavePathname(path);
    expect(await screen.findByTestId(testID)).toBeTruthy();
  });

  it('Home buttons navigate to New Game, Match History and How to Play', async () => {
    await renderRouter(routes, { initialUrl: '/' });
    await screen.findByTestId('screen-home');

    await fireEvent.press(await screen.findByTestId('btn-play'));
    expect(screen).toHavePathname('/setup');
    await testRouter.back();

    await fireEvent.press(screen.getByTestId('btn-history'));
    expect(screen).toHavePathname('/history');
    await testRouter.back();

    await fireEvent.press(screen.getByTestId('btn-rules'));
    expect(screen).toHavePathname('/rules');
  });

  it('Setup → Deal the Cards opens the game table', async () => {
    await renderRouter(routes, { initialUrl: '/setup' });
    await fireEvent.press(await screen.findByTestId('btn-start'));
    expect(screen).toHavePathname('/game');
  });
});
