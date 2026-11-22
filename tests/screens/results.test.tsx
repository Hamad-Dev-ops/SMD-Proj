import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';

import FinalResultsScreen from '../../app/final-results';
import GameScreen from '../../app/game';
import RoundResultsScreen from '../../app/round-results';
import type { GameAction } from '@/engine';
import { GameProvider, useGame } from '@/state/GameContext';
import { gameReducer, type GameStoreState } from '@/state/gameStore';

import { gameFrom, storeWith } from '../state/gameHelpers';

jest.mock('expo-router', () => ({
  router: { replace: jest.fn(), dismissTo: jest.fn(), push: jest.fn() },
}));

let ctx: ReturnType<typeof useGame> | null = null;
function Spy() {
  ctx = useGame();
  return null;
}
const match = () => ctx!.state.game!.session.match;
const act = (s: GameStoreState, playerId: string, cardId: string): GameStoreState => {
  // Prepare states through the real reducer; bots are driven via BOT_STEP.
  const action = { type: 'PLAY_CARD', playerId, cardId } as GameAction;
  return playerId === 'P0'
    ? gameReducer(s, { type: 'HUMAN_ACTION', action })
    : gameReducer(s, { type: 'BOT_STEP' });
};

async function show(ui: React.ReactElement, initialState: GameStoreState) {
  await render(
    <GameProvider persist={false} botDelayMs={0} initialState={initialState}>
      {ui}
      <Spy />
    </GameProvider>,
  );
}

beforeEach(() => {
  ctx = null;
  jest.clearAllMocks();
});

/** Human goes out; P1 (490 + 20) is eliminated; P2 (100 + 5) stays. */
const roundComplete = () =>
  act(
    storeWith(gameFrom({ hands: [['5S'], ['KH', 'QH'], ['3C']], discard: ['9S'] }, [0, 490, 100])),
    'P0',
    '5S',
  );

/** Bot P1 goes out; the human (495 + 30) is eliminated; P2 stays → D-21. */
const humanOut = () =>
  act(
    storeWith(
      gameFrom(
        { hands: [['KH', 'QH', 'JD'], ['5S'], ['3C', '4C']], discard: ['9S'], current: 1 },
        [495, 0, 50],
      ),
    ),
    'P1',
    '5S',
  );

describe('round results', () => {
  it('shows the winner, each player’s round points and totals, and who is out', async () => {
    await show(<RoundResultsScreen />, roundComplete());
    expect(screen.getByTestId('round-headline')).toHaveTextContent('You went out!');
    expect(screen.getByTestId('score-P1-points')).toHaveTextContent('+20');
    expect(screen.getByTestId('score-P1-total')).toHaveTextContent('510');
    expect(screen.getByTestId('score-P1-out')).toBeTruthy();
    expect(screen.getByTestId('score-P2-total')).toHaveTextContent('105');
    expect(screen.getByTestId('round-eliminated')).toHaveTextContent('Out: Ava');
    expect(screen.getByLabelText('King of Hearts')).toBeTruthy(); // P1's scored cards
  });

  it('Start next round uses the engine progression (round 3, active players only)', async () => {
    await show(<RoundResultsScreen />, roundComplete());
    await fireEvent.press(screen.getByTestId('btn-next-round'));
    expect(match().status).toBe('ROUND_IN_PROGRESS');
    expect(match().roundNumber).toBe(3);
    expect(match().round.players.map((p) => p.hand.length)).toEqual([7, 0, 7]);
    expect(router.replace).toHaveBeenCalledWith('/game');
  });

  it('marks a protected round winner over 502', async () => {
    const s = act(
      storeWith(
        gameFrom({ hands: [['7H', 'KS'], ['3C', '4C'], ['5D']], discard: ['9S'] }, [495, 10, 20]),
      ),
      'P0',
      '7H',
    );
    await show(<RoundResultsScreen />, s);
    expect(screen.getByTestId('score-P0-protected')).toBeTruthy();
    expect(screen.getByTestId('round-headline')).toHaveTextContent('You played the 7 of Hearts!');
  });
});

describe('human eliminated: Watch or Skip to Result (D-21)', () => {
  it('offers both choices', async () => {
    await show(<RoundResultsScreen />, humanOut());
    expect(match().status).toBe('AWAITING_HUMAN_DECISION');
    expect(screen.getByTestId('btn-watch')).toBeTruthy();
    expect(screen.getByTestId('btn-skip')).toBeTruthy();
    expect(screen.queryByTestId('btn-next-round')).toBeNull();
  });

  it('Skip to Result runs the rest of the match with the automated runner', async () => {
    await show(<RoundResultsScreen />, humanOut());
    await fireEvent.press(screen.getByTestId('btn-skip'));
    expect(match().status).toBe('MATCH_COMPLETE');
    expect(match().humanEliminationChoice).toBe('SKIP_TO_RESULT');
    expect(router.replace).toHaveBeenCalledWith('/final-results');
  });

  it('Watch starts the next round and the bots play it out visibly on the table', async () => {
    await show(<RoundResultsScreen />, humanOut());
    await fireEvent.press(screen.getByTestId('btn-watch'));
    expect(match().humanEliminationChoice).toBe('WATCH');
    expect(match().status).toBe('ROUND_IN_PROGRESS');
    expect(router.replace).toHaveBeenCalledWith('/game');
  });

  it('on the table in Watch mode, the bots keep playing without the human', async () => {
    let s = gameReducer(humanOut(), { type: 'WATCH' });
    s = gameReducer(s, { type: 'NEXT_ROUND' });
    await show(<GameScreen />, s);
    expect(screen.getByTestId('status-line')).toHaveTextContent(/You're out/);
    expect(screen.queryByTestId('hand')).toBeNull();
    await waitFor(() => expect(match().round.actionCount).toBeGreaterThan(3));
  });

  it('Watch and Skip reach identical final standings', () => {
    const skip = gameReducer(humanOut(), { type: 'SKIP' });
    let watch = gameReducer(humanOut(), { type: 'WATCH' });
    for (let i = 0; i < 50_000 && watch.game!.session.match.status !== 'MATCH_COMPLETE'; i++) {
      const st = watch.game!.session.match.status;
      watch = gameReducer(watch, { type: st === 'ROUND_COMPLETE' ? 'NEXT_ROUND' : 'BOT_STEP' });
    }
    const a = skip.game!.session.match;
    const b = watch.game!.session.match;
    expect(a.status).toBe('MATCH_COMPLETE');
    expect(b.status).toBe('MATCH_COMPLETE');
    if (a.status === 'MATCH_COMPLETE' && b.status === 'MATCH_COMPLETE') {
      expect(b.result).toEqual(a.result);
      expect(b.rounds).toEqual(a.rounds);
      expect(b.players).toEqual(a.players);
    }
  });
});

describe('final results and replay', () => {
  const finished = () => gameReducer(humanOut(), { type: 'SKIP' });

  it('shows the champion and the D-25 placements with scores', async () => {
    await show(<FinalResultsScreen />, finished());
    const m = match();
    if (m.status !== 'MATCH_COMPLETE') throw new Error();
    const champ = m.players.find((p) => p.id === m.result.winnerIds[0])!;
    expect(screen.getByTestId('champion')).toHaveTextContent(champ.name);
    for (const pl of m.result.placements)
      expect(screen.getByTestId(`place-${pl.playerId}`)).toBeTruthy();
    expect(screen.getByTestId('place-P0')).toHaveTextContent(/Out in round 2/);
    expect(screen.getByTestId('human-result')).toHaveTextContent(/You finished/);
  });

  it('Play Again starts a brand-new match with the same players (fresh deck, zero scores)', async () => {
    const before = finished();
    await show(<FinalResultsScreen />, before);
    await fireEvent.press(screen.getByTestId('btn-play-again'));
    const m = match();
    expect(ctx!.state.game!.id).not.toBe(before.game!.id);
    expect(m.status).toBe('ROUND_IN_PROGRESS');
    expect(m.roundNumber).toBe(1);
    expect(m.players.every((p) => p.cumulativeScore === 0 && !p.eliminated)).toBe(true);
    expect(m.round.pending).toBeNull();
    expect(router.replace).toHaveBeenCalledWith('/game');
  });

  it('Home clears the finished match', async () => {
    await show(<FinalResultsScreen />, finished());
    await fireEvent.press(screen.getByTestId('btn-home'));
    expect(ctx!.state.game).toBeNull();
    expect(router.dismissTo).toHaveBeenCalledWith('/');
  });
});
