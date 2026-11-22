import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';

import HistoryDetailScreen from '../../app/history/[id]';
import HistoryScreen from '../../app/history/index';
import { HISTORY_KEY, saveMatchRecord, type MatchHistoryRecord } from '@/services/historyStore';

let mockId = 'b';
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn() },
  useFocusEffect: (cb: () => void | (() => void)) => require('react').useEffect(cb, [cb]),
  useLocalSearchParams: () => ({ id: mockId }),
}));

const record = (id: string, completedAt: string, winner: string): MatchHistoryRecord => ({
  version: 1,
  id,
  startedAt: completedAt,
  completedAt,
  playerCount: 3,
  players: [
    {
      id: 'bot1',
      name: winner,
      isHuman: false,
      finalScore: 140,
      placement: 1,
      eliminatedInRound: null,
    },
    {
      id: 'human',
      name: 'Sam',
      isHuman: true,
      finalScore: 510,
      placement: 2,
      eliminatedInRound: 5,
    },
    {
      id: 'bot2',
      name: 'Noor',
      isHuman: false,
      finalScore: 530,
      placement: 3,
      eliminatedInRound: 3,
    },
  ],
  winnerNames: [winner],
  roundsPlayed: 5,
  humanPlacement: 2,
  rounds: [{ roundNumber: 1, winnerName: winner, reason: 'SEVEN_OF_HEARTS', eliminatedNames: [] }],
});

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.clearAllMocks();
});

describe('Match History screen', () => {
  it('shows an empty state with a working New Game button', async () => {
    await render(<HistoryScreen />);
    expect(await screen.findByTestId('history-empty')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('btn-empty-play'));
    expect(router.push).toHaveBeenCalledWith('/setup');
  });

  it('lists saved matches newest first and opens one', async () => {
    await saveMatchRecord(record('a', '2026-11-20T10:00:00.000Z', 'Ava'));
    await saveMatchRecord(record('b', '2026-11-22T10:00:00.000Z', 'Rafi'));
    await render(<HistoryScreen />);
    const items = await screen.findAllByTestId(/^history-item-/);
    expect(items.map((i) => i.props.testID)).toEqual(['history-item-b', 'history-item-a']);
    expect(screen.getByText('🏆 Rafi')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('history-item-b'));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/history/[id]', params: { id: 'b' } });
  });

  it('shows a warning (not a crash) when saved data is damaged', async () => {
    await AsyncStorage.setItem(HISTORY_KEY, 'garbage');
    await render(<HistoryScreen />);
    expect(await screen.findByTestId('history-warning')).toHaveTextContent(/damaged/);
    expect(screen.getByTestId('history-empty')).toBeTruthy();
  });

  it('shows a warning when storage is unavailable', async () => {
    (AsyncStorage.getItem as jest.Mock).mockImplementationOnce(() =>
      Promise.reject(new Error('io')),
    );
    await render(<HistoryScreen />);
    expect(await screen.findByTestId('history-warning')).toHaveTextContent(/unavailable/);
  });

  it('Clear history asks for confirmation and empties the list', async () => {
    await saveMatchRecord(record('a', '2026-11-20T10:00:00.000Z', 'Ava'));
    await render(<HistoryScreen />);
    await fireEvent.press(await screen.findByTestId('btn-clear'));
    await fireEvent.press(screen.getByTestId('confirm-ok'));
    expect(await screen.findByTestId('history-empty')).toBeTruthy();
  });
});

describe('Match details screen', () => {
  it('shows standings, scores, placements and rounds — without modifying storage', async () => {
    await saveMatchRecord(record('b', '2026-11-22T10:00:00.000Z', 'Rafi'));
    const before = await AsyncStorage.getItem(HISTORY_KEY);
    mockId = 'b';
    await render(<HistoryDetailScreen />);
    expect(await screen.findByTestId('detail-winner')).toHaveTextContent(/Rafi/);
    expect(screen.getByTestId('detail-player-human')).toHaveTextContent(/2nd/);
    expect(screen.getByTestId('detail-player-human')).toHaveTextContent(/510 pts/);
    expect(screen.getByTestId('detail-player-bot2')).toHaveTextContent(/Out in round 3/);
    expect(screen.getByText(/Round 1: Rafi played the 7 of Hearts/)).toBeTruthy();
    expect(await AsyncStorage.getItem(HISTORY_KEY)).toBe(before);
  });

  it('handles an unknown id', async () => {
    mockId = 'missing';
    await render(<HistoryDetailScreen />);
    expect(await screen.findByText('Match not found')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('btn-detail-back'));
    await waitFor(() => expect(router.back).toHaveBeenCalled());
  });
});
