import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';

import { EventFeed } from '@/components/game/EventFeed';
import { Hand } from '@/components/game/Hand';
import { PlayerSeat } from '@/components/game/PlayerSeat';
import { SuitPickerModal } from '@/components/game/SuitPickerModal';
import { TableCenter } from '@/components/game/TableCenter';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Screen } from '@/components/ui/Screen';
import { isHumanTurn } from '@/bots';
import {
  drawableCountOf,
  getLegalActions,
  type CardId,
  type GameAction,
  type Suit,
} from '@/engine';
import { nameLookup, pendingText } from '@/game/eventText';
import { useBotTurns, useGame } from '@/state/GameContext';
import { colors, radius, spacing } from '@/theme';

/** Pause so the last play of a round is visible before the results screen. */
const ROUND_END_PAUSE_MS = 1200;

export default function GameScreen() {
  const { state, dispatch, botDelayMs } = useGame();
  const game = state.game;
  const match = game?.session.match ?? null;
  const [selection, setSelection] = useState<{ turn: string; id: CardId } | null>(null);
  const [jackFor, setJackFor] = useState<CardId | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [hintState, setHintState] = useState<{ turn: string; text: string } | null>(null);

  useBotTurns(!!match && match.status === 'ROUND_IN_PROGRESS');

  // Round finished → results screen (after a short pause to see the last play).
  const status = match?.status;
  useEffect(() => {
    if (!status || status === 'ROUND_IN_PROGRESS') return;
    const t = setTimeout(
      () => router.replace('/round-results'),
      botDelayMs === 0 ? 0 : ROUND_END_PAUSE_MS,
    );
    return () => clearTimeout(t);
  }, [status, botDelayMs]);

  // Android back button → confirm leaving the table.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setLeaving(true);
      return true;
    });
    return () => sub.remove();
  }, []);

  // Selection and hints belong to one turn; they lapse automatically when it moves on.
  const turnKey = match ? `${match.roundNumber}:${match.round.actionCount}` : '';
  const selected = selection?.turn === turnKey ? selection.id : null;
  const hint = hintState?.turn === turnKey ? hintState.text : null;
  const setSelected = (id: CardId | null) => setSelection(id ? { turn: turnKey, id } : null);
  const setHint = (text: string | null) => setHintState(text ? { turn: turnKey, text } : null);

  // Auto-dismiss engine messages.
  useEffect(() => {
    if (!state.error) return;
    const t = setTimeout(() => dispatch({ type: 'DISMISS_ERROR' }), 2500);
    return () => clearTimeout(t);
  }, [state.error, dispatch]);

  const human = match?.players.find((p) => p.isHuman) ?? null;
  const myTurn = !!match && isHumanTurn(match);
  const legal: GameAction[] = useMemo(
    () => (match && human && myTurn ? getLegalActions(match.round, human.id) : []),
    [match, human, myTurn],
  );
  const playableIds = useMemo(
    () => new Set(legal.flatMap((a) => (a.type === 'PLAY_CARD' ? [a.cardId] : []))),
    [legal],
  );

  if (!game || !match || !human) {
    return (
      <Screen testID="screen-game">
        <View style={styles.empty}>
          <AppText variant="heading" center>
            No match in progress
          </AppText>
          <Button
            label="New Game"
            onPress={() => router.replace('/setup')}
            testID="btn-empty-new"
          />
        </View>
      </Screen>
    );
  }

  const round = match.round;
  const nameOf = nameLookup(match);
  const roundHuman = round.players.find((p) => p.id === human.id)!;
  const opponents = [...round.players.slice(human.seat + 1), ...round.players.slice(0, human.seat)];
  const topCard = round.discardPile[round.discardPile.length - 1] ?? null;
  const current = round.status === 'IN_PROGRESS' ? round.currentPlayerId : null;

  const find = (type: GameAction['type']) => legal.find((a) => a.type === type);
  const drawAction = find('DRAW_CARD');
  const acceptPenalty = find('ACCEPT_PENALTY');
  const acceptSkip = find('ACCEPT_SKIP');
  const passAction = find('PASS');
  const act = (action: GameAction) => dispatch({ type: 'HUMAN_ACTION', action });

  const playCard = (cardId: CardId) => {
    const options = legal.filter((a) => a.type === 'PLAY_CARD' && a.cardId === cardId);
    if (options.length === 0) return;
    // A non-final Jack appears once per suit: ask which suit (R-08).
    if (options.length > 1) setJackFor(cardId);
    else act(options[0]!);
  };

  const onSelect = (cardId: CardId) => {
    if (!playableIds.has(cardId)) {
      setHint(
        round.pending ? 'Answer the penalty first — or take it.' : "That card doesn't match.",
      );
      setSelected(null);
      return;
    }
    setHint(null);
    if (selected === cardId) playCard(cardId);
    else setSelected(cardId);
  };

  const chooseSuit = (suit: Suit) => {
    const action = legal.find(
      (a) => a.type === 'PLAY_CARD' && a.cardId === jackFor && a.chosenSuit === suit,
    );
    setJackFor(null);
    if (action) act(action);
  };

  const statusLine = human.eliminated
    ? "You're out — watching the computers finish."
    : myTurn
      ? round.pending
        ? 'Your move: answer or take the penalty.'
        : selected
          ? 'Tap the card again (or Play) to play it.'
          : 'Your turn — pick a card or draw.'
      : round.status === 'IN_PROGRESS'
        ? `${nameOf(current)} is playing…`
        : 'Round over!';

  return (
    <Screen background="felt" testID="screen-game">
      <View style={styles.seats}>
        {opponents.map((p) => {
          const mp = match.players.find((x) => x.id === p.id)!;
          const targeted = round.pending && round.pending.targetId === p.id;
          return (
            <PlayerSeat
              key={p.id}
              name={p.name}
              cardCount={p.hand.length}
              totalScore={mp.cumulativeScore}
              isTurn={current === p.id}
              eliminated={p.eliminated}
              badge={
                targeted
                  ? round.pending!.kind === 'SKIP'
                    ? 'Skipped?'
                    : `Must draw ${round.pending!.amount}`
                  : null
              }
              testID={`seat-${p.id}`}
            />
          );
        })}
      </View>

      <View style={styles.center}>
        <TableCenter
          topCard={topCard}
          drawCount={round.drawPile.length}
          activeSuit={round.activeSuit}
          pendingText={pendingText(round.pending, nameOf)}
          roundNumber={match.roundNumber}
        />
      </View>

      <EventFeed items={game.feed} nameOf={nameOf} />

      <View style={[styles.mine, myTurn && styles.mineTurn]}>
        <View style={styles.mineHeader}>
          <AppText variant="label" tone={myTurn ? 'gold' : 'primary'} testID="status-line">
            {statusLine}
          </AppText>
          <AppText variant="caption" tone="gold" testID="my-score">
            {human.cumulativeScore} pts
          </AppText>
        </View>
        {human.eliminated ? null : (
          <Hand
            cards={roundHuman.hand}
            playableIds={playableIds}
            selectedId={selected}
            interactive={myTurn}
            onSelect={onSelect}
          />
        )}
        {hint || state.error ? (
          <AppText variant="caption" tone="danger" center testID="hint">
            {state.error ?? hint}
          </AppText>
        ) : null}
        {myTurn ? (
          <View style={styles.actions}>
            {selected ? (
              <Button
                label="Play"
                onPress={() => playCard(selected)}
                style={styles.flex}
                testID="btn-play-card"
              />
            ) : null}
            {drawAction ? (
              <Button
                label="Draw"
                variant="secondary"
                onPress={() => act(drawAction)}
                style={styles.flex}
                testID="btn-draw"
              />
            ) : null}
            {acceptPenalty && round.pending && round.pending.kind !== 'SKIP' ? (
              <Button
                label={`Take ${Math.min(round.pending.amount, drawableCountOf(round))}`}
                variant="danger"
                onPress={() => act(acceptPenalty)}
                style={styles.flex}
                testID="btn-accept-penalty"
              />
            ) : null}
            {acceptSkip ? (
              <Button
                label="Skip my turn"
                variant="danger"
                onPress={() => act(acceptSkip)}
                style={styles.flex}
                testID="btn-accept-skip"
              />
            ) : null}
            {passAction ? (
              <Button
                label="Pass"
                variant="secondary"
                onPress={() => act(passAction)}
                style={styles.flex}
                testID="btn-pass"
              />
            ) : null}
          </View>
        ) : null}
        <Button
          label="Leave table"
          variant="ghost"
          onPress={() => setLeaving(true)}
          testID="btn-leave"
        />
      </View>

      <SuitPickerModal
        visible={jackFor !== null}
        onChoose={chooseSuit}
        onCancel={() => setJackFor(null)}
      />
      <ConfirmDialog
        visible={leaving}
        title="Leave the table?"
        message="Your match is saved. You can resume it from the home screen."
        confirmLabel="Leave"
        cancelLabel="Keep playing"
        onConfirm={() => {
          setLeaving(false);
          router.dismissTo('/');
        }}
        onCancel={() => setLeaving(false)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.lg },
  seats: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: spacing.sm },
  center: { flex: 1, justifyContent: 'center', minHeight: 200 },
  mine: {
    marginTop: spacing.sm,
    padding: spacing.sm,
    borderRadius: radius.lg,
    backgroundColor: colors.feltDark,
    borderWidth: 1,
    borderColor: colors.feltEdge,
    gap: spacing.xs,
  },
  mineTurn: { borderColor: colors.gold, borderWidth: 2 },
  mineHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.xs,
  },
  actions: { flexDirection: 'row', gap: spacing.sm },
  flex: { flex: 1 },
});
