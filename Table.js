import React, { useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Button, Card, TableCard, s, symbols } from './components';
import { SUITS, botMove, canPlay, drawOrSkip, nextRound, play } from './game';

function Scoreboard({ game }) {
  return <View style={s.panel}><Text style={s.heading}>Scoreboard</Text>
    {game.players.map((p, i) => <View key={p.name} style={[s.spread, s.scoreLine]}>
      <Text style={s.body}>{p.name}{p.out ? ' · Out' : ''}</Text>
      <Text style={s.body}>{game.phase === 'play' ? p.hand.length + ' cards' : '+' + p.added}  ·  {p.score} pts</Text>
    </View>)}
  </View>;
}

export default function Table({ game, setGame, mode, restart, home, notice }) {
  const [revealed, setRevealed] = useState(false);
  const [jack, setJack] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [scores, setScores] = useState(false);
  const player = game.players[game.turn];
  const top = game.pile[game.pile.length - 1];
  const bot = mode === 'solo' && game.turn !== 0;
  const hidden = mode === 'local' && !revealed;

  useEffect(() => {
    if (!bot || game.phase !== 'play' || confirm) return;
    const timer = setTimeout(() => setGame(current => current === game ? botMove(current) : current), 850);
    return () => clearTimeout(timer);
  }, [bot, game, confirm, setGame]);

  function commit(next) {
    if (next === game) return;
    // Reject rapid second taps from a previous turn.
    setGame(current => current === game ? next : current);
    setRevealed(false);
    setJack(null);
  }
  function select(index) {
    if (bot || hidden || !canPlay(game, player.hand[index])) return;
    if (player.hand[index].rank === 'J') setJack(index);
    else commit(play(game, index));
  }
  if (confirm) return <ScrollView contentContainerStyle={s.page}>
    <Text style={s.title}>{confirm === 'restart' ? 'Restart match?' : 'Leave table?'}</Text>
    <Text style={s.body}>This unfinished match will be discarded.</Text>
    <Button label="Keep playing" onPress={() => setConfirm(null)} />
    <Button secondary label={confirm === 'restart' ? 'Restart match' : 'Leave table'} onPress={confirm === 'restart' ? restart : home} />
  </ScrollView>;

  if (game.phase !== 'play') {
    const finished = game.phase === 'finished';
    return <ScrollView contentContainerStyle={s.page}>
      <View style={s.felt}><Text style={[s.label,s.gold]}>{finished ? 'MATCH COMPLETE' : 'ROUND ' + game.round + ' COMPLETE'}</Text>
        <Text style={[s.title,s.light]}>{game.players[finished ? game.champion : game.roundWinner].name} won</Text>
        {finished && <Text style={[s.body,s.light]}>Final round winner: {game.players[game.roundWinner].name}</Text>}
        <Text style={[s.body,s.light]}>{game.message}</Text></View>
      <Scoreboard game={game} />
      {!!notice && <Text style={s.body}>{notice}</Text>}
      <Button label={finished ? 'Play again' : 'Deal next round'} onPress={finished ? restart : () => commit(nextRound(game))} />
      <Button secondary label="Back to menu" onPress={finished ? home : () => setConfirm('home')} />
    </ScrollView>;
  }

  const penalty = game.penalty;
  let rule = game.demand ? 'Called suit: ' + game.demand : 'Match ' + top.suit + ' or ' + top.rank;
  if (penalty) rule = penalty.rank === '8' ? 'Play an 8 or skip this turn.'
    : 'Play ' + (penalty.rank === 'A' ? 'an Ace' : 'a 2') + ' or draw ' + penalty.count + '.';
  const drawLabel = penalty?.rank === '8' ? 'Accept skip' : 'Draw ' + (penalty?.count || 1);
  return <ScrollView contentContainerStyle={s.page}>
    <View style={s.spread}><Text style={s.heading}>Pocket 502</Text><Text style={s.label}>ROUND {game.round}</Text></View>
    <View style={s.felt}>
      <View style={s.spread}><View style={{ flexShrink: 1, gap: 5 }}>
        <Text style={[s.label,s.gold]}>ON THE TABLE</Text><Text style={[s.heading,s.light]}>{top.rank} of {top.suit}</Text>
        <Text style={[s.body,s.light]}>{game.stock.length} in draw pile</Text></View>
        <TableCard key={top.rank + top.suit} card={top} /></View>
      <Text style={[s.body,s.light]}>{rule}</Text>
    </View>
    <Text accessibilityLiveRegion="polite" style={s.body}>{game.message}</Text>
    {hidden ? <View style={s.panel}><Text style={s.heading}>Pass to {player.name}</Text>
      <Button label="Reveal my hand" onPress={() => setRevealed(true)} /></View> :
      <View style={s.panel}>
        <Text style={s.heading}>{bot ? player.name + ' is playing…' : player.name === 'You' ? 'Your turn' : player.name + '’s turn'}</Text>
        {bot ? <Text style={s.body}>{player.hand.length} cards in hand.</Text> : jack !== null ? <>
          <Text style={s.body}>Choose the suit for your Jack.</Text>
          <View style={s.row}>{SUITS.map(suit => <Button key={suit} label={symbols[suit] + ' ' + suit}
            secondary onPress={() => commit(play(game, jack, suit))} />)}</View>
          <Button secondary label="Cancel" onPress={() => setJack(null)} />
        </> : <>
          <Text style={s.label}>YOUR HAND · {player.hand.length} CARDS</Text>
          <View style={s.row}>{player.hand.map((card, i) => <Card key={card.rank + card.suit}
            card={card} disabled={!canPlay(game, card)} onPress={() => select(i)} />)}</View>
          <Button label={drawLabel} onPress={() => commit(drawOrSkip(game))} />
        </>}
      </View>}
    <View style={s.row}><Button secondary label={scores ? 'Hide scores' : 'Scores'} onPress={() => setScores(!scores)} />
      <Button secondary label="Restart" onPress={() => setConfirm('restart')} />
      <Button secondary label="Menu" onPress={() => setConfirm('home')} /></View>
    {scores && <Scoreboard game={game} />}
  </ScrollView>;
}

