import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StatusBar, Text, TextInput, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Appear, Button, Card, Segmented, colors, s, serif } from './components';
import { LIMIT, newGame } from './game';
import Table from './Table';
import { cloudEnabled, localResults, saveResult, syncHistory, uploadResult } from './history';

const SETUP_KEY = 'pocket502/setup';
const defaultNames = Array.from({ length: 6 }, (_, i) => 'Player ' + (i + 1));

export default function App() {
  return <SafeAreaProvider><SafeAreaView style={s.safe}><StatusBar barStyle="light-content" backgroundColor={colors.bg} />
    <Recover><PocketGame /></Recover></SafeAreaView></SafeAreaProvider>;
}

// Last line of defence: an unexpected render error shows a way back instead of a blank screen.
class Recover extends React.Component {
  state = { failed: false, attempt: 0 };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (!this.state.failed) return <React.Fragment key={this.state.attempt}>{this.props.children}</React.Fragment>;
    return <View style={[s.page, { justifyContent: 'center', gap: 14 }]}>
      <Text style={s.display}>Something went wrong</Text>
      <Text style={s.muted}>The current match could not continue. Finished matches in History are safe.</Text>
      <Button label="Back to menu" onPress={() => this.setState(st => ({ failed: false, attempt: st.attempt + 1 }))} />
    </View>;
  }
}

function PocketGame() {
  const [screen, setScreen] = useState('home');
  const [mode, setMode] = useState('solo');
  const [count, setCount] = useState(3);
  const [names, setNames] = useState(defaultNames);
  const [game, setGame] = useState(null);
  const [matchId, setMatchId] = useState('');
  const [notice, setNotice] = useState('');

  // Remember the last table setup between launches. Failure here is harmless.
  useEffect(() => {
    AsyncStorage.getItem(SETUP_KEY).then(raw => {
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (['solo', 'local'].includes(saved.mode)) setMode(saved.mode);
      if (saved.count >= 2 && saved.count <= 6) setCount(saved.count);
      if (Array.isArray(saved.names)) setNames(defaultNames.map((n, i) => saved.names[i] || n));
    }).catch(() => {});
  }, []);

  function start() {
    const list = Array.from({ length: count }, (_, i) => mode === 'local'
      ? (names[i].trim().slice(0, 14) || defaultNames[i]) : i === 0 ? 'You' : 'Bot ' + i);
    AsyncStorage.setItem(SETUP_KEY, JSON.stringify({ mode, count, names })).catch(() => {});
    setNotice('');
    setMatchId(Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 9));
    setGame(newGame(list));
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
        if (current) setNotice('Saved to history');
        await uploadResult(record);
        if (current && cloudEnabled) setNotice('Saved to history and Firebase');
      } catch {
        if (current) setNotice('Could not save. Open History to retry the sync.');
      }
    }
    save();
    return () => { current = false; };
  }, [game, matchId]);

  if (screen === 'history') return <History onBack={() => setScreen('home')} />;
  if (screen === 'rules') return <Rules onBack={() => setScreen('home')} />;
  if (screen === 'table') return <Table key={matchId} game={game} setGame={setGame} mode={mode}
    restart={start} home={() => { setGame(null); setScreen('home'); }} notice={notice} />;

  return <ScrollView contentContainerStyle={[s.page, { gap: 26 }]} keyboardShouldPersistTaps="handled">
    <Appear style={{ alignItems: 'center', paddingTop: 28, gap: 4 }}>
      <Text style={[s.caps, { color: colors.brass, letterSpacing: 6 }]}>Pocket</Text>
      <Text style={{ fontFamily: serif, fontSize: 104, lineHeight: 112, color: colors.ivory, letterSpacing: -3 }}>502</Text>
      <View style={{ flexDirection: 'row', height: 150, alignItems: 'flex-end', marginTop: 6 }}>
        {[['K', 'Clubs'], ['7', 'Hearts'], ['A', 'Spades'], ['J', 'Diamonds']].map(([rank, suit], i) =>
          <View key={suit} style={{ marginLeft: i ? -34 : 0, transform: [{ rotate: (i - 1.5) * 9 + 'deg' }, { translateY: Math.abs(i - 1.5) * 9 }] }}>
            <Card card={{ rank, suit }} size="lg" /></View>)}
      </View>
    </Appear>

    <Appear delay={120} style={{ gap: 22 }}>
      <View style={s.section}>
        <Text style={s.caps}>Opponents</Text>
        <Segmented value={mode} onChange={setMode} options={[['solo', 'Computer'], ['local', 'Pass & play']]} />
      </View>
      <View style={s.section}>
        <Text style={s.caps}>Players</Text>
        <Segmented value={count} onChange={setCount} options={[2, 3, 4, 5, 6].map(n => [n, String(n)])} />
      </View>
      {mode === 'local' && <View style={s.section}>
        <Text style={s.caps}>Names</Text>
        {Array.from({ length: count }, (_, i) => <TextInput key={i} value={names[i]} maxLength={14} placeholder={defaultNames[i]}
          placeholderTextColor={colors.faint} accessibilityLabel={'Name for seat ' + (i + 1)} selectTextOnFocus
          onChangeText={text => setNames(list => list.map((n, j) => j === i ? text : n))} style={input} />)}
      </View>}
    </Appear>

    <Appear delay={220} style={{ gap: 6 }}>
      <Button label="Deal" onPress={start} />
      <View style={[s.row, { justifyContent: 'center', gap: 0, flexWrap: 'nowrap' }]}>
        <Button variant="ghost" style={{ flex: 1 }} label="Rules" onPress={() => setScreen('rules')} />
        <View style={{ width: 1, height: 16, backgroundColor: colors.lineStrong }} />
        <Button variant="ghost" style={{ flex: 1 }} label="History" onPress={() => setScreen('history')} />
      </View>
    </Appear>
  </ScrollView>;
}

const input = { minHeight: 48, borderWidth: 1, borderColor: colors.lineStrong, borderRadius: 12, paddingHorizontal: 14,
  fontSize: 16, color: colors.ivory, backgroundColor: colors.surface, fontFamily: serif };

function Header({ title, onBack }) {
  return <View style={{ gap: 10, paddingTop: 4 }}>
    <Pressable accessibilityRole="button" onPress={onBack} hitSlop={12} style={{ alignSelf: 'flex-start' }}>
      <Text style={[s.caps, { color: colors.brass }]}>‹  Back</Text>
    </Pressable>
    <Text style={s.display}>{title}</Text>
  </View>;
}

const powers = [
  [{ rank: 'J', suit: 'Clubs' }, 'Jack', 'Wild. Name the suit the next player must follow. Only a Jack or 7♥ can cover it.'],
  [{ rank: '7', suit: 'Hearts' }, 'Seven of hearts', 'Wild. Ends the round at once. You still score the cards left in your hand.'],
  [{ rank: '2', suit: 'Diamonds' }, 'Two', 'Next player draws two, or adds a 2 and passes a larger debt along.'],
  [{ rank: 'A', suit: 'Spades' }, 'Ace of spades', 'Next player draws five, or passes the debt on with any Ace.'],
  [{ rank: '8', suit: 'Clubs' }, 'Eight', 'Next player misses a turn, or plays an 8 to pass the skip along.'],
];
const scoring = [['7♥ and A♠', 100], ['2, 8 and Jacks', 30], ['Other Aces', 20], ['10, Queen, King', 10], ['All other cards', 5]];

function Rules({ onBack }) {
  return <ScrollView contentContainerStyle={[s.page, { gap: 30 }]}>
    <Header title="Rules" onBack={onBack} />
    <Appear style={s.section}>
      <Text style={s.caps}>Play</Text>
      <Text style={s.body}>Match the top card by suit or rank, or play a wild. If you cannot, or would rather not, draw one card. That ends your turn.</Text>
      <Text style={s.body}>A pending penalty must be answered with the same kind of card, or accepted.</Text>
    </Appear>
    <Appear delay={80} style={s.section}>
      <Text style={s.caps}>Power cards</Text>
      {powers.map(([card, title, text]) => <View key={title} style={[s.row, { flexWrap: 'nowrap', alignItems: 'flex-start', gap: 16, paddingVertical: 4 }]}>
        <Card card={card} />
        <View style={{ flex: 1, gap: 3, paddingTop: 2 }}><Text style={s.name}>{title}</Text><Text style={s.muted}>{text}</Text></View>
      </View>)}
    </Appear>
    <Appear delay={160} style={s.section}>
      <Text style={s.caps}>Scoring</Text>
      <Text style={s.body}>When a hand is emptied, or 7♥ is played, every player adds the value of the cards they hold.</Text>
      <View>{scoring.map(([what, pts], i) => <View key={what} style={[s.spread, s.divider, { paddingVertical: 12 },
        i === scoring.length - 1 && { borderBottomWidth: 0 }]}>
        <Text style={s.body}>{what}</Text><Text style={[s.num, { fontSize: 17 }]}>{pts}</Text></View>)}</View>
    </Appear>
    <Appear delay={240} style={s.section}>
      <Text style={s.caps}>Winning</Text>
      <Text style={s.body}>Reach {LIMIT} and you are out, unless you won that round, which keeps you in for one more deal.
        The last player under {LIMIT} wins. If everyone crosses together, the lowest total wins.</Text>
    </Appear>
  </ScrollView>;
}

function History({ onBack }) {
  const [items, setItems] = useState(null);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let current = true;
    // Skip any malformed record rather than letting one bad entry break the screen.
    localResults().then(rows => { if (current) setItems(rows.filter(r => r && r.id && Array.isArray(r.players))); })
      .catch(() => { if (current) { setItems([]); setStatus('Could not read saved results.'); } });
    return () => { current = false; };
  }, []);

  async function sync() {
    setBusy(true);
    setStatus('Syncing…');
    let timer;
    try {
      // Cloud writes can wait for connectivity; keep the history screen usable offline.
      const timeout = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('Offline')), 12000); });
      const rows = await Promise.race([syncHistory(), timeout]);
      setItems(rows.filter(r => r && r.id && Array.isArray(r.players)));
      setStatus('Synced with Firebase');
    } catch { setStatus('Sync failed. Check your connection and Firebase settings.'); }
    finally { clearTimeout(timer); setBusy(false); }
  }

  const list = items || [];
  const soloGames = list.filter(item => item.players.some(p => p.name === 'You'));
  const wins = soloGames.filter(item => item.winner === 'You').length;
  return <ScrollView contentContainerStyle={[s.page, { gap: 24 }]}>
    <Header title="History" onBack={onBack} />
    {soloGames.length > 0 && <Appear style={[s.row, { flexWrap: 'nowrap', gap: 0 }]}>
      {[['Played', list.length], ['Won', wins], ['Win rate', Math.round(wins / soloGames.length * 100) + '%']].map(([k, v], i) =>
        <View key={k} style={{ flex: 1, gap: 4, paddingLeft: i ? 16 : 0, borderLeftWidth: i ? 1 : 0, borderColor: colors.line }}>
          <Text style={[s.num, { fontSize: 30 }]}>{v}</Text><Text style={s.caps}>{k}</Text></View>)}
    </Appear>}
    {cloudEnabled && <View style={{ gap: 8 }}>
      <Button variant="secondary" label="Sync with Firebase" disabled={busy} onPress={sync} />
      {!!status && <Text style={[s.muted, { textAlign: 'center', fontSize: 13 }]}>{status}</Text>}
    </View>}
    {items && !list.length && <Text style={[s.muted, { paddingTop: 20 }]}>No matches yet. Finished matches are recorded here.</Text>}
    {list.length > 0 && <View>
      {list.map((item, k) => <Appear key={item.id} delay={Math.min(k, 8) * 40}
        style={[s.divider, { paddingVertical: 16, gap: 8 }, k === 0 && { borderTopWidth: 1, borderColor: colors.lineStrong }]}>
        <View style={s.spread}>
          <Text style={s.name}>{item.winner} won</Text>
          <Text style={s.caps}>{new Date(item.time).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} · {item.rounds} rd</Text>
        </View>
        <Text style={s.muted}>{[...item.players].sort((a, b) => a.score - b.score).map(p => p.name + ' ' + p.score).join('   ·   ')}</Text>
      </Appear>)}
    </View>}
  </ScrollView>;
}
