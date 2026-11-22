import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import SetupScreen from '../../app/setup';
import { GameProvider, useGame } from '@/state/GameContext';

jest.mock('expo-router', () => ({ router: { replace: jest.fn(), push: jest.fn() } }));

let captured: ReturnType<typeof useGame> | null = null;
function Spy() {
  captured = useGame();
  return null;
}

const renderSetup = () =>
  render(
    <GameProvider persist={false}>
      <SetupScreen />
      <Spy />
    </GameProvider>,
  );

describe('Setup screen', () => {
  beforeEach(() => {
    captured = null;
    (router.replace as jest.Mock).mockClear();
  });

  it('counts the human in the total and clamps it between 2 and 6', async () => {
    await renderSetup();
    const count = () => screen.getByTestId('player-count');
    expect(count()).toHaveTextContent('4');
    expect(screen.getAllByTestId(/^input-opponent-/)).toHaveLength(3);

    for (let i = 0; i < 5; i++) await fireEvent.press(screen.getByTestId('btn-players-inc'));
    expect(count()).toHaveTextContent('6');
    expect(screen.getByTestId('btn-players-inc')).toBeDisabled();
    expect(screen.getAllByTestId(/^input-opponent-/)).toHaveLength(5);

    for (let i = 0; i < 6; i++) await fireEvent.press(screen.getByTestId('btn-players-dec'));
    expect(count()).toHaveTextContent('2');
    expect(screen.getByTestId('btn-players-dec')).toBeDisabled();
    expect(screen.getAllByTestId(/^input-opponent-/)).toHaveLength(1);
  });

  it('validates names before starting', async () => {
    await renderSetup();
    await fireEvent.changeText(screen.getByTestId('input-human-name'), '   ');
    expect(screen.getByTestId('setup-error')).toHaveTextContent('Every player needs a name.');
    expect(screen.getByTestId('btn-start')).toBeDisabled();

    await fireEvent.changeText(screen.getByTestId('input-human-name'), 'Ava');
    expect(screen.getByTestId('setup-error')).toHaveTextContent(/different name/);

    await fireEvent.changeText(screen.getByTestId('input-human-name'), 'Sam');
    expect(screen.queryByTestId('setup-error')).toBeNull();
    expect(screen.getByTestId('btn-start')).not.toBeDisabled();
  });

  it('starts a real engine match with the chosen players and opens the table', async () => {
    await renderSetup();
    await fireEvent.changeText(screen.getByTestId('input-human-name'), 'Sam');
    await fireEvent.press(screen.getByTestId('btn-players-dec')); // 3 players
    await fireEvent.changeText(screen.getByTestId('input-opponent-1'), 'Robo');
    await fireEvent.press(screen.getByTestId('btn-start'));

    expect(router.replace).toHaveBeenCalledWith('/game');
    const match = captured!.state.game!.session.match;
    expect(match.status).toBe('ROUND_IN_PROGRESS');
    expect(match.players.map((p) => p.name)).toEqual(['Sam', 'Robo', 'Rafi']);
    expect(match.round.players.map((p) => p.hand.length)).toEqual([7, 7, 7]);
    expect(match.round.currentPlayerId).toBe('human'); // D-15
  });

  it('Phase 8 fix: buttons respond on the first tap while the keyboard is open', async () => {
    await renderSetup();
    expect(screen.getByTestId('screen-setup-scroll').props.keyboardShouldPersistTaps).toBe(
      'handled',
    );
  });
});
