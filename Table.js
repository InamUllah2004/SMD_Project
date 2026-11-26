import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeInUp, LinearTransition } from 'react-native-reanimated';
import { Appear, Button, Card, CardBack, Monogram, ScoreBar, Tag, TableCard, colors, s, serif, suitInk,
  symbols } from './components';
import { LIMIT, SUITS, botMove, canPlay, drawOrSkip, handValue, isSeven, nextRound, play,
  sortedIndices } from './game';

const BOT_DELAY = 900;

function Seats({ game, you }) {
  const many = game.players.length > 4;
  return <View style={[s.row, { gap: 8 }]}>
    {game.players.map((p, i) => {
      const active = game.phase === 'play' && i === game.turn;
      return <View key={i} style={[seat.tile, many && { flexBasis: '31%' }, active && seat.active, p.out && { opacity: 0.35 }]}>
        <Text numberOfLines={1} style={[seat.name, active && { color: colors.brass }]}>{i === you ? 'You' : p.name}</Text>
        <View style={s.spread}>
          <Text style={seat.meta}>{p.out ? 'Out' : p.hand.length + (p.hand.length === 1 ? ' card' : ' cards')}</Text>
          <Text style={[seat.meta, { color: colors.ivory, fontWeight: '600' }]}>{p.score}</Text>
        </View>
      </View>;
    })}
  </View>;
}

function Standings({ game, results }) {
  const order = game.players.map((p, i) => i).sort((a, b) =>
    (game.players[a].out - game.players[b].out) || game.players[a].score - game.players[b].score);
  return <View>
    {order.map((i, place) => {
      const p = game.players[i];
      const playedRound = results && (game.activeThisRound || []).includes(i);
      let tag = null;
      if (game.phase === 'finished' && i === game.champion) tag = <Tag label="Champion" />;
      else if (results && i === game.roundWinner) tag = <Tag label={p.score >= LIMIT ? 'Won round · protected' : 'Won round'} />;
      else if ((game.eliminated || []).includes(i)) tag = <Tag label="Eliminated" tone="danger" />;
      else if (p.out && game.phase !== 'finished') tag = <Tag label="Out" tone="muted" />;
      return <View key={i} style={[s.divider, { paddingVertical: 14, gap: 10 }, place === order.length - 1 && { borderBottomWidth: 0 }]}>
        <View style={s.spread}>
          <View style={[s.row, { flexShrink: 1, flexWrap: 'nowrap', gap: 12 }]}>
            <Text style={[s.num, { color: colors.faint, width: 16, fontSize: 15 }]}>{place + 1}</Text>
            <View style={{ flexShrink: 1, gap: 3 }}>
              <Text numberOfLines={1} style={s.name}>{p.name}</Text>
              {tag}
            </View>
          </View>
          <View style={[s.row, { flexWrap: 'nowrap', gap: 14 }]}>
            {playedRound && <Text style={[s.muted, { fontVariant: ['tabular-nums'] }]}>+{p.added}</Text>}
            {!results && !p.out && <Text style={s.muted}>{p.hand.length} held</Text>}
            <Text style={[s.num, { fontSize: 22, minWidth: 44, textAlign: 'right' }, p.out && { color: colors.muted }]}>{p.score}</Text>
          </View>
        </View>
        {playedRound && p.hand.length > 0 && <View style={[s.row, { gap: 4, paddingLeft: 28 }]}>
          {sortedIndices(p.hand).map(h => <Card key={h} card={p.hand[h]} size="sm" />)}</View>}
        <View style={{ paddingLeft: 28 }}><ScoreBar score={p.score} limit={LIMIT} /></View>
      </View>;
    })}
  </View>;
}

function TableLog({ game }) {
  const entries = game.log.slice(-3).reverse();
  return <View style={{ gap: 4, minHeight: 66 }}>
    {entries.map((e, k) => <Animated.View key={e.id} entering={FadeIn.duration(300)}>
      <Text numberOfLines={2} style={[k === 0 ? s.body : s.muted, k > 0 && { opacity: 1 - k * 0.3, fontSize: 13 }]}>{e.text}</Text>
    </Animated.View>)}
  </View>;
}

export default function Table({ game, setGame, mode, restart, home, notice }) {
  const { width } = useWindowDimensions();
  const [revealed, setRevealed] = useState(false);
  const [pending, setPending] = useState(null); // { type: 'jack' | 'seven', index }
  const [menu, setMenu] = useState(false);
  const [scores, setScores] = useState(false);
  const solo = mode === 'solo';
  const current = game.players[game.turn];
  const bot = solo && game.turn !== 0;
  const youOut = solo && game.players[0].out;
  const viewer = solo ? 0 : game.turn;
  const me = game.players[viewer];
  const myTurn = !bot && game.phase === 'play';
  const hidden = !solo && !revealed && game.phase === 'play';
  const top = game.pile[game.pile.length - 1];

  useEffect(() => {
    if (!bot || game.phase !== 'play' || menu) return;
    const timer = setTimeout(() => setGame(g => g === game ? botMove(g) : g), BOT_DELAY);
    return () => clearTimeout(timer);
  }, [bot, game, menu, setGame]);

  function commit(next) {
    if (next === game) return;
    // Reject rapid second taps from a previous turn.
    setGame(g => g === game ? next : g);
    setRevealed(false);
    setPending(null);
  }
  function select(index) {
    const card = me.hand[index];
    if (!myTurn || hidden || !canPlay(game, card)) return;
    if (card.rank === 'J') setPending({ type: 'jack', index });
    else if (isSeven(card) && me.hand.length > 1) setPending({ type: 'seven', index });
    else commit(play(game, index));
  }
  function skipAhead() {
    // Only bots remain in this round, so run their turns at once. A blocked table ends on its own.
    setGame(g => { let n = g; for (let i = 0; i < 5000 && n.phase === 'play'; i++) n = botMove(n); return n; });
  }

  if (menu) return <ScrollView contentContainerStyle={[s.page, { justifyContent: 'center' }]}>
    <Appear style={{ gap: 14 }}>
      <Text style={[s.caps, { textAlign: 'center' }]}>Round {game.round}</Text>
      <Text style={[s.display, { textAlign: 'center', marginBottom: 18 }]}>Paused</Text>
      <Button label="Resume" onPress={() => setMenu(false)} />
      <Button variant="secondary" label="Restart match" onPress={restart} />
      <Button variant="secondary" label="Leave table" onPress={home} />
      <Text style={[s.muted, { textAlign: 'center', marginTop: 6 }]}>Restarting or leaving discards this match.</Text>
    </Appear>
  </ScrollView>;

  if (game.phase !== 'play') {
    const finished = game.phase === 'finished';
    const winnerSeat = finished ? game.champion : game.roundWinner;
    const winnerName = solo && winnerSeat === 0 ? 'You' : game.players[winnerSeat].name;
    // Say how the round ended: the final card, or a 7♥ played early.
    const last = game.pile[game.pile.length - 1];
    const by = game.players[game.roundWinner].name;
    const ending = isSeven(last) && game.players[game.roundWinner].hand.length
      ? by + ' played 7♥ to end the round.' : by + ' went out with ' + last.rank + symbols[last.suit] + '.';
    const verdict = finished ? (winnerName === 'You' ? 'win the match' : 'wins the match')
      : (winnerName === 'You' ? 'take the round' : 'takes the round');
    return <ScrollView contentContainerStyle={s.page}>
      <Appear style={{ alignItems: 'center', gap: 6, paddingTop: 24, paddingBottom: 6 }}>
        <Text style={[s.caps, { color: colors.brass }]}>{finished ? 'Final · ' + game.round + ' rounds' : 'Round ' + game.round}</Text>
        <Text style={[s.display, { fontSize: 44, lineHeight: 50, textAlign: 'center' }]}>{winnerName}</Text>
        <Text style={[s.title, { fontSize: 20, color: colors.muted, fontStyle: 'italic' }]}>{verdict}</Text>
        <Text style={[s.muted, { textAlign: 'center', marginTop: 10, maxWidth: 340 }]}>{game.blocked
          ? 'The table locked up. Lowest hand takes the round.' : ending}</Text>
      </Appear>
      <Appear delay={150} style={[s.surface, { paddingVertical: 4 }]}><Standings game={game} results /></Appear>
      {!!notice && <Text style={[s.muted, { textAlign: 'center', fontSize: 13 }]}>{notice}</Text>}
      <Appear delay={250} style={{ gap: 10 }}>
        <Button label={finished ? 'New match' : 'Deal round ' + (game.round + 1)}
          onPress={finished ? restart : () => commit(nextRound(game))} />
        <Button variant="ghost" label={finished ? 'Main menu' : 'Leave table'} onPress={finished ? home : () => setMenu(true)} />
      </Appear>
    </ScrollView>;
  }

  const penalty = game.penalty;
  let status;
  if (penalty?.rank === '8') status = 'Skip, or answer with an 8';
  else if (penalty) status = 'Draw ' + penalty.count + ', or answer with ' + (penalty.rank === 'A' ? 'an Ace' : 'a 2');
  else if (game.demand) status = 'Called suit';
  else status = 'Follow ' + symbols[top.suit] + ' or ' + top.rank;
  const playable = me.hand.map(c => canPlay(game, c));
  const stuck = myTurn && !playable.some(Boolean);
  const drawLabel = penalty?.rank === '8' ? 'Skip turn' : penalty ? 'Draw ' + penalty.count : 'Draw';
  const handOrder = sortedIndices(me.hand);
  // Fan the hand: overlap just enough that up to nine cards share a row, then balance the rows.
  const cardScale = width < 360 ? 0.88 : 1;
  const room = Math.min(width, 640) - 48;
  const cardWidth = 58 * cardScale;
  const perRow = Math.max(1, Math.ceil(handOrder.length / Math.ceil(handOrder.length / 9)));
  const overlap = perRow > 1 ? Math.max(-cardWidth * 0.55, Math.min(6, (room - perRow * cardWidth) / (perRow - 1))) : 0;
  const rows = [];
  for (let k = 0; k < handOrder.length; k += perRow) rows.push(handOrder.slice(k, k + perRow));
  const lastSeen = game.log.map(e => e.seat).lastIndexOf(game.turn);
  const since = game.log.slice(lastSeen + 1).slice(-4);

  return <ScrollView contentContainerStyle={s.page}>
    <View style={s.spread}>
      <View>
        <Text style={s.caps}>Round {game.round}</Text>
        <Text style={[s.title, { fontSize: 22 }]}>{bot ? current.name + ' to play' : solo ? 'Your move' : current.name + ' to play'}</Text>
      </View>
      <View style={[s.row, { gap: 6 }]}>
        <Button small variant="secondary" label={scores ? 'Table' : 'Scores'} onPress={() => setScores(!scores)} />
        <Button small variant="secondary" label="Menu" onPress={() => setMenu(true)} />
      </View>
    </View>

    {scores ? <Appear style={[s.surface, { paddingVertical: 4 }]}><Standings game={game} /></Appear>
      : <Seats game={game} you={solo ? 0 : -1} />}

    <View style={s.felt}>
      <View style={[s.row, { justifyContent: 'center', gap: 34, flexWrap: 'nowrap', paddingTop: 6 }]}>
        <View style={{ alignItems: 'center', gap: 8 }}>
          <CardBack size="lg" count={game.stock.length}
            onPress={myTurn && !hidden && !pending ? () => commit(drawOrSkip(game)) : undefined} />
          <Text style={[s.caps, { fontSize: 10, color: 'rgba(237,230,214,0.5)' }]}>{game.stock.length} left</Text>
        </View>
        <View style={{ alignItems: 'center', gap: 8 }}>
          <View>
            {game.pile.length > 1 && <View style={{ position: 'absolute', transform: [{ rotate: '-7deg' }], opacity: 0.5 }}>
              <Card card={game.pile[game.pile.length - 2]} size="lg" /></View>}
            <TableCard key={top.rank + top.suit + game.pile.length} card={top} />
          </View>
          <Text style={[s.caps, { fontSize: 10, color: 'rgba(237,230,214,0.5)' }]}>Discard</Text>
        </View>
      </View>
      <View style={[s.row, { justifyContent: 'center', gap: 8, minHeight: 26 }]}>
        <Text style={[s.body, { color: penalty ? colors.brass : 'rgba(237,230,214,0.8)', fontSize: 14 }]}>{status}</Text>
        {game.demand && !penalty && <View style={styles.called}>
          <Text style={{ color: suitInk(game.demand), fontSize: 15, lineHeight: 18 }}>{symbols[game.demand]}</Text>
          <Text style={{ color: colors.black, fontSize: 13, fontWeight: '600' }}>{game.demand}</Text>
        </View>}
      </View>
    </View>

    {!hidden && <TableLog game={game} />}

    {youOut && <Appear style={[s.surface, { gap: 10 }]}>
      <Text style={s.name}>You are out of this match</Text>
      <Text style={s.muted}>The bots play on. Watch, or skip to the end of the round.</Text>
      <Button variant="secondary" label="Skip to result" onPress={skipAhead} />
    </Appear>}

    {hidden ? <Appear key={'cover' + game.log.at(-1).id} style={[s.surface, { alignItems: 'center', gap: 14, paddingVertical: 28 }]}>
      <Monogram name={current.name} size={52} active />
      <Text style={s.caps}>Pass the device to</Text>
      <Text style={s.display}>{current.name}</Text>
      {since.length > 0 && <View style={{ alignSelf: 'stretch', gap: 6, paddingVertical: 4 }}>
        <View style={s.rule} />
        <Text style={[s.caps, { fontSize: 10, marginTop: 6 }]}>Since your last turn</Text>
        {since.map(e => <Text key={e.id} style={[s.muted, { fontSize: 13 }]}>{e.text}</Text>)}
      </View>}
      <Button style={{ alignSelf: 'stretch' }} label="Reveal hand" onPress={() => setRevealed(true)} />
    </Appear> : !youOut && <View style={{ gap: 14 }}>
      <View style={s.spread}>
        <Text style={s.caps}>{solo ? 'Your hand' : current.name + '’s hand'}</Text>
        <Text style={[s.caps, { color: colors.faint }]}>{me.hand.length} cards · {handValue(me.hand)} pts</Text>
      </View>

      {pending?.type === 'jack' ? <Appear style={[s.surface, { gap: 14 }]}>
        <Text style={s.title}>Name a suit</Text>
        <View style={[s.row, { flexWrap: 'nowrap', gap: 8 }]}>{SUITS.map(suit => {
          const held = me.hand.filter((c, i) => i !== pending.index && c.suit === suit && c.rank !== 'J').length;
          return <Pressable key={suit} accessibilityRole="button" accessibilityLabel={'Call ' + suit}
            onPress={() => commit(play(game, pending.index, suit))}
            style={({ pressed }) => [styles.suit, pressed && { borderColor: colors.brass }]}>
            <Text style={{ fontSize: 30, lineHeight: 36, color: suitInk(suit) }}>{symbols[suit]}</Text>
            <Text style={[s.caps, { fontSize: 9, letterSpacing: 1.2, color: '#6B655C' }]}>{held} held</Text>
          </Pressable>;
        })}</View>
        <Button variant="ghost" label="Cancel" onPress={() => setPending(null)} />
      </Appear> : pending?.type === 'seven' ? <Appear style={[s.surface, { gap: 12 }]}>
        <Text style={s.title}>End the round?</Text>
        <Text style={s.muted}>Everyone scores what they hold. You would keep {me.hand.length - 1}
          {me.hand.length === 2 ? ' card' : ' cards'} worth {handValue(me.hand.filter((c, i) => i !== pending.index))} points.</Text>
        <Button label="Play 7♥" onPress={() => commit(play(game, pending.index))} />
        <Button variant="ghost" label="Cancel" onPress={() => setPending(null)} />
      </Appear> : <>
        <View style={{ gap: 12, paddingTop: 10 }}>
          {rows.map((row, r) => <View key={r} style={{ flexDirection: 'row', justifyContent: 'center' }}>
            {row.map((i, k) => <Animated.View key={me.hand[i].rank + me.hand[i].suit} style={{ marginLeft: k ? overlap : 0 }}
              entering={FadeInUp.duration(240)} layout={LinearTransition.duration(220)}>
              <Card card={me.hand[i]} scale={cardScale} playable={myTurn && playable[i]}
                disabled={!myTurn || !playable[i]} onPress={() => select(i)} />
            </Animated.View>)}
          </View>)}
        </View>
        {myTurn ? <Button variant={stuck ? 'primary' : 'secondary'} label={drawLabel} onPress={() => commit(drawOrSkip(game))} />
          : <Text style={[s.muted, { textAlign: 'center', minHeight: 52, paddingTop: 14 }]}>Waiting for {current.name}</Text>}
      </>}
    </View>}
  </ScrollView>;
}

const seat = {
  tile: { flexGrow: 1, flexBasis: 0, minWidth: 92, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 12, gap: 4,
    borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface },
  active: { borderColor: colors.brass },
  name: { fontFamily: serif, fontSize: 15, color: colors.ivory },
  meta: { fontSize: 12, color: colors.muted, fontVariant: ['tabular-nums'] },
};
const styles = {
  called: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: colors.face, borderRadius: 6,
    paddingHorizontal: 9, paddingVertical: 3 },
  suit: { flex: 1, alignItems: 'center', gap: 2, paddingVertical: 12, borderRadius: 10, backgroundColor: colors.face,
    borderWidth: 1.5, borderColor: 'transparent' },
};
