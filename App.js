import React, { useEffect, useState } from 'react';
import { ScrollView, StatusBar, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Button, Card, s } from './components';
import { newGame } from './game';
import Table from './Table';
import { cloudEnabled, localResults, saveResult, syncHistory, uploadResult } from './history';

export default function App() {
  return <SafeAreaProvider><SafeAreaView style={s.safe}><StatusBar barStyle="dark-content" />
    <PocketGame /></SafeAreaView></SafeAreaProvider>;
}

function PocketGame() {
  const [screen, setScreen] = useState('home');
  const [mode, setMode] = useState('solo');
  const [count, setCount] = useState(2);
  const [game, setGame] = useState(null);
  const [matchId, setMatchId] = useState('');
  const [notice, setNotice] = useState('');

  function start() {
    const names = Array.from({ length: count }, (_, i) => mode === 'local' ? 'Player ' + (i + 1)
      : i === 0 ? 'You' : 'Bot ' + i);
    setNotice('');
    setMatchId(Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 9));
    setGame(newGame(names));
    setScreen('table');
  }

  useEffect(() => {
    if (game?.phase !== 'finished') return;
    const record = { id: matchId, time: Date.now(), rounds: game.round,
      winner: game.players[game.champion].name,
      players: game.players.map(p => ({ name: p.name, score: p.score })) };
    let current = true;
    async function save() {
      try {
        await saveResult(record);
        if (current) setNotice('Result saved on this device.');
        await uploadResult(record);
        if (current && cloudEnabled) setNotice('Result saved to Firebase.');
      } catch {
        if (current) setNotice('Saving did not finish. Open history to check or retry cloud sync.');
      }
    }
    save();
    return () => { current = false; };
  }, [game, matchId]);

  if (screen === 'history') return <History onBack={() => setScreen('home')} />;
  if (screen === 'table') return <Table key={matchId} game={game} setGame={setGame} mode={mode}
    restart={start} home={() => { setGame(null); setScreen('home'); }} notice={notice} />;

  return <ScrollView contentContainerStyle={s.page}>
    <View style={s.felt}>
      <Text style={[s.label, s.gold]}>POCKET TABLE</Text>
      <Text style={[s.title, s.light, { fontSize: 64 }]}>Pocket 502</Text>
      <View style={s.row}>{['Clubs', 'Hearts', 'Spades'].map((suit, i) =>
        <View key={suit} style={{ transform: [{ rotate: (i - 1) * 7 + 'deg' }] }}>
          <Card card={{ rank: ['J','7','A'][i], suit }} /></View>)}</View>
      <Text style={[s.body, s.light]}>Clear your hand. Keep your score low.</Text>
    </View>
    <Text style={s.heading}>Set your table</Text>
    <View style={s.panel}><Text style={s.label}>PLAY MODE</Text>
      <View style={s.row}>{[['solo','Against bots'],['local','Pass & play']].map(([value,label]) =>
        <Button key={value} label={label} secondary selected={mode === value} onPress={() => setMode(value)} />)}</View>
      <Text style={s.label}>TOTAL PLAYERS</Text>
      <View style={s.row}>{[2,3,4,5,6].map(n =>
        <Button key={n} label={String(n)} secondary selected={count === n} onPress={() => setCount(n)} />)}</View>
      <Text style={s.body}>{mode === 'solo' ? 'You and ' + (count - 1) + ' computer opponent' + (count === 2 ? '.' : 's.')
        : count + ' people sharing one device.'}</Text>
    </View>
    <Button label="Deal the cards" onPress={start} />
    <Button label="Score history" secondary onPress={() => setScreen('history')} />
  </ScrollView>;
}

function History({ onBack }) {
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState('Loading results…');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let current = true;
    localResults().then(rows => { if (current) { setItems(rows); setStatus('Saved on this device'); } })
      .catch(() => { if (current) setStatus('Could not read saved results.'); });
    return () => { current = false; };
  }, []);

  async function sync() {
    setBusy(true);
    setStatus('Syncing with Firebase…');
    let timer;
    try {
      // Cloud writes can wait for connectivity; keep the history screen usable offline.
      const timeout = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('Offline')), 12000); });
      setItems(await Promise.race([syncHistory(), timeout]));
      setStatus('Synced with Firebase');
    } catch { setStatus('Could not sync. Check internet and Firebase settings, then retry.'); }
    finally { clearTimeout(timer); setBusy(false); }
  }

  return <ScrollView contentContainerStyle={s.page}>
    <View style={s.spread}><Text style={s.heading}>Score history</Text><Button label="Back" secondary onPress={onBack} /></View>
    <Text style={s.body}>{status}</Text>
    {cloudEnabled && <Button label="Sync with Firebase" disabled={busy} onPress={sync} />}
    {!items.length && <Text style={s.body}>Finish a match to see its result here.</Text>}
    {items.map(item => <View style={s.panel} key={item.id}>
      <Text style={s.label}>{new Date(item.time).toLocaleString()}</Text>
      <Text style={s.heading}>{item.winner} won</Text><Text style={s.body}>{item.rounds} rounds</Text>
      {item.players.map(p => <Text style={s.body} key={p.name}>{p.name} · {p.score} points</Text>)}
    </View>)}
  </ScrollView>;
}

