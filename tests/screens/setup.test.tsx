import { fireEvent, render, screen } from '@testing-library/react-native';

import SetupScreen from '../../app/setup';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

describe('Setup screen (FR-02 opponent limits)', () => {
  it('starts with 3 opponents and clamps between 1 and 5', async () => {
    await render(<SetupScreen />);
    const count = () => screen.getByTestId('opponent-count');
    expect(count()).toHaveTextContent('3');

    for (let i = 0; i < 5; i++) await fireEvent.press(screen.getByTestId('btn-opponents-inc'));
    expect(count()).toHaveTextContent('5');
    expect(screen.getByTestId('btn-opponents-inc')).toBeDisabled();

    for (let i = 0; i < 6; i++) await fireEvent.press(screen.getByTestId('btn-opponents-dec'));
    expect(count()).toHaveTextContent('1');
    expect(screen.getByTestId('btn-opponents-dec')).toBeDisabled();
    expect(screen.getByText('2 players total')).toBeTruthy();
  });
});
