import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';

import GameScreen from '../../app/game';
import { GameProvider, useGame } from '@/state/GameContext';
import type { ActiveGame } from '@/state/gameStore';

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

async function renderTable(game: ActiveGame) {
  await render(
    <GameProvider persist={false} botDelayMs={0} initialState={storeWith(game)}>
      <GameScreen />
      <Spy />
    </GameProvider>,
  );
}
const handCards = () => screen.queryAllByTestId(/^hand-card-/);

beforeEach(() => {
  ctx = null;
  jest.clearAllMocks();
});

describe('game table', () => {
  it('shows the real game state: hand, opponents, piles, round and turn', async () => {
    await renderTable(
      gameFrom({
        hands: [
          ['9S', '4S', 'KD'],
          ['5H', '6H'],
          ['3C', '4C', '5C', '6C'],
        ],
        discard: ['5S'],
      }),
    );
    expect(handCards()).toHaveLength(3);
    expect(screen.getByTestId('seat-P1-count')).toHaveTextContent('2');
    expect(screen.getByTestId('seat-P2-count')).toHaveTextContent('4');
    expect(screen.getByLabelText('Five of Spades')).toBeTruthy(); // top discard
    expect(screen.getByTestId('round-label')).toHaveTextContent('Round 1');
    expect(screen.getByTestId('status-line')).toHaveTextContent(/Your turn/);
    expect(screen.getByLabelText('King of Diamonds, not playable')).toBeTruthy();
    expect(screen.getByLabelText('Nine of Spades, playable')).toBeTruthy();
  });

  it('select + tap again plays a legal card; the bot then takes its turn automatically', async () => {
    await renderTable(
      gameFrom({
        hands: [
          ['9S', '4S', 'KD'],
          ['5H', '6S'],
        ],
        discard: ['5S'],
      }),
    );
    await fireEvent.press(screen.getByTestId('hand-card-9S'));
    expect(screen.getByTestId('btn-play-card')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('hand-card-9S'));
    await waitFor(() => expect(match().round.actionCount).toBeGreaterThanOrEqual(2)); // human + bot
    expect(handCards()).toHaveLength(2);
    expect(screen.queryByTestId('hand-card-9S')).toBeNull();
  });

  it('an unplayable card is not submitted and shows a hint', async () => {
    await renderTable(
      gameFrom({
        hands: [
          ['9S', 'KD'],
          ['5H', '6H'],
        ],
        discard: ['5S'],
      }),
    );
    await fireEvent.press(screen.getByTestId('hand-card-KD'));
    expect(screen.getByTestId('hint')).toHaveTextContent("That card doesn't match.");
    expect(match().round.actionCount).toBe(0);
  });

  it('Draw takes a card from the pile', async () => {
    await renderTable(
      gameFrom({
        hands: [
          ['3D', '4D'],
          ['5H', '6H'],
        ],
        discard: ['9S'],
      }),
    );
    await fireEvent.press(screen.getByTestId('btn-draw'));
    await waitFor(() => expect(match().round.players[0]!.hand.length).toBe(3));
  });

  it('a Jack opens the suit picker; the chosen suit becomes active', async () => {
    await renderTable(
      gameFrom({
        hands: [
          ['JS', '4D', '3D'],
          ['5C', '6C', '7C'],
        ],
        discard: ['9H'],
      }),
    );
    await fireEvent.press(screen.getByTestId('hand-card-JS'));
    await fireEvent.press(screen.getByTestId('btn-play-card'));
    expect(screen.getByTestId('suit-picker')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('suit-diamonds'));
    await waitFor(() =>
      expect(match().round.log.some((e) => e.type === 'SUIT_SELECTED')).toBe(true),
    );
    expect(match().round.log.find((e) => e.type === 'SUIT_SELECTED')).toMatchObject({
      suit: 'diamonds',
    });
  });

  it('cancelling the suit picker keeps the Jack in hand', async () => {
    await renderTable(
      gameFrom({
        hands: [
          ['JS', '4D'],
          ['5C', '6C'],
        ],
        discard: ['9H'],
      }),
    );
    await fireEvent.press(screen.getByTestId('hand-card-JS'));
    await fireEvent.press(screen.getByTestId('hand-card-JS'));
    await fireEvent.press(screen.getByTestId('suit-cancel'));
    expect(screen.getByTestId('hand-card-JS')).toBeTruthy();
    expect(match().round.actionCount).toBe(0);
  });

  it('a pending penalty shows a banner and a Take button that draws it', async () => {
    await renderTable(
      gameFrom({
        hands: [
          ['3H', '4H'],
          ['5C', '6C'],
        ],
        discard: ['2S'],
        pending: { kind: 'TWO_STACK', amount: 4, targetId: 'P0' },
      }),
    );
    expect(screen.getByTestId('pending-banner')).toHaveTextContent('You: play a 2 or draw 4');
    expect(screen.queryByTestId('btn-draw')).toBeNull();
    await fireEvent.press(screen.getByTestId('btn-accept-penalty'));
    await waitFor(() => expect(match().round.players[0]!.hand.length).toBe(6));
  });

  it('a pending skip offers “Skip my turn”', async () => {
    await renderTable(
      gameFrom({
        hands: [
          ['3H', '4H'],
          ['5C', '6C'],
        ],
        discard: ['8S'],
        pending: { kind: 'SKIP', targetId: 'P0' },
      }),
    );
    await fireEvent.press(screen.getByTestId('btn-accept-skip'));
    await waitFor(() =>
      expect(match().round.log.some((e) => e.type === 'PLAYER_SKIPPED')).toBe(true),
    );
  });

  it('the 7♥ ends the round and moves on to the round results', async () => {
    await renderTable(
      gameFrom({
        hands: [
          ['7H', 'KS'],
          ['5C', '6C'],
        ],
        discard: ['9S'],
      }),
    );
    await fireEvent.press(screen.getByTestId('hand-card-7H'));
    await fireEvent.press(screen.getByTestId('hand-card-7H'));
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/round-results'));
    expect(match().status).toBe('ROUND_COMPLETE');
  });

  it('leaving asks for confirmation and keeps the match', async () => {
    await renderTable(
      gameFrom({
        hands: [
          ['3H', '4H'],
          ['5C', '6C'],
        ],
        discard: ['9S'],
      }),
    );
    await fireEvent.press(screen.getByTestId('btn-leave'));
    expect(screen.getByTestId('confirm-dialog')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('confirm-ok'));
    expect(router.dismissTo).toHaveBeenCalledWith('/');
    expect(ctx!.state.game).not.toBeNull();
  });

  it('shows an empty state when there is no match', async () => {
    await render(
      <GameProvider persist={false}>
        <GameScreen />
      </GameProvider>,
    );
    expect(screen.getByText('No match in progress')).toBeTruthy();
  });
});

describe('small-screen layout (Phase 8 fix)', () => {
  it('the table scrolls when it does not fit, and still fills tall screens', async () => {
    await renderTable(
      gameFrom({
        hands: [['3H', '4H'], ['5C'], ['6C'], ['7C'], ['9C'], ['10C']],
        discard: ['9S'],
      }),
    );
    const scroll = screen.getByTestId('screen-game-scroll');
    expect(scroll.props.contentContainerStyle).toMatchObject({ flexGrow: 1 });
    // The bottom controls are inside the scrollable content, so they stay reachable.
    expect(screen.getByTestId('btn-leave')).toBeTruthy();
    expect(screen.getAllByTestId(/^seat-P\d$/)).toHaveLength(5);
  });
});
