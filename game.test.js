const test = require('node:test');
const assert = require('node:assert/strict');
const { SUITS, newGame, points, canPlay, play, drawOrSkip, nextRound, botMove } = require('./game');

const card = (rank, suit = 'Hearts') => ({ rank, suit });
// Small fixed hands make specific endings reproducible without waiting for a lucky deal.
function table(hands, scores = []) {
  const g = newGame(hands.map((_, i) => 'Seat ' + i));
  g.players.forEach((p, i) => { p.hand = hands[i]; p.score = scores[i] || 0; });
  g.pile = [card('9')];
  g.stock = [card('3','Clubs'), card('4','Spades'), card('5','Diamonds'), card('6','Clubs'), card('9','Spades')];
  return g;
}
test('all 52 cards score correctly', () => {
  for (const suit of SUITS) {
    const ranks = ['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
    const scores = [suit === 'Spades' ? 100 : 20,30,5,5,5,5,suit === 'Hearts' ? 100 : 5,30,5,10,30,10,10];
    ranks.forEach((r,i) => assert.equal(points(card(r,suit)), scores[i]));
  }
});
test('matching, illegal moves, optional draw and unchanged prior state', () => {
  const g = table([[card('4','Clubs'),card('9','Spades'),card('3')],[card('8')]]);
  assert.equal(play(g,0),g);
  assert.equal(play(g,999),g);
  assert.equal(play(g,1).turn,1);
  assert.equal(play(g,2).turn,1);
  const n = drawOrSkip(g);
  assert.equal(n.turn,1); assert.equal(n.players[0].hand.length,4);
  assert.equal(g.players[0].hand.length,3);
});
test('Jack chooses suit, and drawing leaves the demand in effect', () => {
  let g = table([[card('J','Clubs'),card('5')],[card('9'),card('3','Diamonds')]]);
  assert.equal(play(g,0,'Blue'),g);
  g = play(g,0,'Diamonds');
  assert.equal(canPlay(g,card('9')),false);
  assert.equal(canPlay(g,card('3','Diamonds')),true);
  assert.equal(canPlay(g,card('J')),true);
  assert.equal(canPlay(g,card('7')),true);
  assert.equal(drawOrSkip(g).demand,'Diamonds');
  assert.equal(play(g,1).demand,null);
});
test('2 penalties stack, block wild cards and consume the turn', () => {
  let g = table([[card('2'),card('7')],[card('2','Clubs'),card('4')]]);
  g = play(play(g,0),0);
  assert.equal(g.penalty.count,4); assert.equal(canPlay(g,card('7')),false);
  assert.equal(canPlay(g,card('J')),false); assert.equal(canPlay(g,card('A','Spades')),false);
  g = drawOrSkip(g); assert.equal(g.players[0].hand.length,5); assert.equal(g.penalty,null); assert.equal(g.turn,1);
});
test('other aces are ordinary until the spade ace starts a fixed five-card penalty', () => {
  let g = table([[card('A','Spades'),card('K')],[card('A','Diamonds'),card('Q')]]);
  g.pile = [card('9','Spades')];
  g = play(play(g,0),0);
  assert.equal(g.penalty.count,5);
  assert.equal(drawOrSkip(g).players[0].hand.length,6);
  assert.equal(play(table([[card('A'),card('K')],[card('3')]]),0).penalty,null);
});
test('an eight can pass or accept a skip, without drawing', () => {
  let g = table([[card('8'),card('7')],[card('8','Spades'),card('Q')]]);
  g = play(play(g,0),0);
  assert.equal(canPlay(g,card('7')),false);
  g = drawOrSkip(g);
  assert.equal(g.turn,1); assert.equal(g.players[0].hand.length,1); assert.equal(g.penalty,null);
});
test('final stacked 2 and final A of spades apply immediate penalty before scoring', () => {
  let g = table([[card('2'),card('Q')],[card('2','Clubs')]]);
  g = play(play(g,0),0);
  assert.equal(g.phase,'round'); assert.equal(g.players[0].hand.length,5);
  assert.equal(g.players[0].added,30); assert.equal(g.roundWinner,1);
  g = table([[card('A','Spades')],[card('8')]]);
  g.pile = [card('9','Spades')]; g = play(g,0);
  assert.equal(g.players[1].hand.length,6); assert.equal(g.players[1].added,55);
});
test('seven of hearts scores its own hand; protected winner starts next round', () => {
  const g = play(table([[card('7'),card('A','Spades')],[card('3')],[card('5')]],[480,0,0]),0);
  assert.equal(g.players[0].score,580); assert.equal(g.players[0].out,false);
  assert.equal(g.phase,'round'); assert.equal(nextRound(g).turn,0);
});
test('threshold equality, multiple eliminations, previous eliminations and replay', () => {
  const g = play(table([[card('9')],[card('3')],[card('4')],[card('5')]],[0,497,498,0]),0);
  assert.deepEqual(g.players.map(p=>p.out),[false,true,true,false]);
  const n = nextRound(g); assert.equal(n.players[1].hand.length,0);
  assert.equal(drawOrSkip(n).turn,3); assert.equal(n.round,2);
  assert.equal(newGame(['A','B']).players[0].score,0);
});
test('one survivor wins; when all cross, lowest total wins', () => {
  const g = play(table([[card('7'),card('A','Spades')],[card('3')]],[490,490]),0);
  assert.equal(g.champion,1); assert.equal(g.phase,'finished');
  assert.equal(nextRound(g),g); assert.equal(drawOrSkip(g),g);
  const all = play(table([[card('7'),card('A','Spades')],[card('3')]],[490,500]),0);
  assert.equal(all.champion,1);
});
test('recycling keeps the top discard, exhaustion safely ends the turn', () => {
  const g = table([[card('2')],[card('3')]]);
  g.stock = []; g.pile = [card('4','Spades'),card('9')];
  let n = drawOrSkip(g); assert.deepEqual(n.pile,[card('9')]); assert.equal(n.players[0].hand.length,2);
  n = drawOrSkip(n); assert.equal(n.players[1].hand.length,1); assert.equal(n.turn,0);
});
test('complete matches at every table size conserve all 52 distinct cards', () => {
  for (let count = 2; count <= 6; count++) {
    for (let trial = 0; trial < 20; trial++) {
      let g = newGame(Array.from({length:count},(_,i)=>'P' + i));
      for (let turn = 0; turn < 15000 && g.phase !== 'finished'; turn++) {
        const all = [...g.stock,...g.pile,...g.players.flatMap(p=>p.hand)];
        assert.equal(all.length,52); assert.equal(new Set(all.map(c=>c.rank+c.suit)).size,52);
        if (g.phase === 'round') {
          g = nextRound(g);
          assert.ok(g.players.every(p=>p.hand.length === (p.out ? 0 : 7)));
          const top = g.pile[0]; assert.ok(!['2','J','A'].includes(top.rank));
          assert.notDeepEqual(top,card('7'));
        } else { assert.equal(g.players[g.turn].out,false); g = botMove(g); }
      }
      assert.equal(g.phase,'finished');
      assert.equal(g.players.filter(p=>!p.out).length,1);
    }
  }
});

test('a finishing ordinary Ace that passes the five-card debt still delivers it', () => {
  const g = table([[card('A','Spades'),card('K')],[card('A','Diamonds')],[card('3')]]);
  g.pile = [card('9','Spades')];
  const n = play(play(g,0),0);
  assert.equal(n.phase,'round'); assert.equal(n.roundWinner,1);
  assert.equal(n.players[2].hand.length,6);
});
test('a locked table ends the round with the lowest hand instead of looping', () => {
  let g = table([[card('K','Clubs'),card('3','Clubs')],[card('Q','Clubs')]]);
  g.stock = []; g.pile = [card('9')];
  g = drawOrSkip(g); assert.equal(g.phase,'play');
  g = drawOrSkip(g);
  assert.equal(g.phase,'round'); assert.equal(g.blocked,true); assert.equal(g.roundWinner,1);
  assert.equal(g.players[0].added,15); assert.equal(g.players[1].added,10);
});
test('bots keep their Jack when an ordinary card works, and go out when they can', () => {
  let g = table([[card('J','Clubs'),card('4'),card('K','Spades')],[card('3'),card('5'),card('6')]]);
  g.turn = 0; g = botMove(g);
  assert.equal(g.pile.at(-1).rank,'4');
  g = table([[card('5')],[card('3'),card('6')]]);
  assert.equal(botMove(g).phase,'round');
});
test('bots hold the 7 of hearts while their hand is still expensive', () => {
  const g = table([[card('7'),card('4'),card('K','Spades'),card('Q','Clubs'),card('J','Diamonds'),card('2','Spades')],
    [card('3','Clubs'),card('5','Clubs'),card('6','Clubs')]]);
  const n = botMove(g);
  assert.equal(n.phase,'play'); assert.equal(n.pile.at(-1).rank,'4');
});
test('the table log records each move with its seat', () => {
  const g = play(table([[card('4'),card('K')],[card('3')]]),0);
  assert.equal(g.log.at(-1).seat,0); assert.match(g.log.at(-1).text,/played 4♥/);
});
test('random players (illegal taps, optional draws, odd suit calls) never break a match', () => {
  const pick = a => a[Math.floor(Math.random() * a.length)];
  for (let m = 0; m < 400; m++) {
    let g = newGame(Array.from({ length: 2 + (m % 5) }, (_, i) => 'P' + i));
    for (let step = 0; g.phase !== 'finished'; step++) {
      assert.ok(step < 200000, 'match did not finish');
      if (g.phase === 'round') { g = nextRound(g); continue; }
      assert.equal(g.players[g.turn].out, false);
      const hand = g.players[g.turn].hand;
      const roll = Math.random();
      let n;
      if (roll < 0.15) n = play(g, Math.floor(Math.random() * (hand.length + 2)) - 1, pick([...SUITS, 'Nope']));
      else if (roll < 0.3) n = drawOrSkip(g);
      else if (roll < 0.45) n = botMove(g);
      else {
        const legal = hand.map((c, i) => i).filter(i => canPlay(g, hand[i]));
        n = legal.length ? play(g, pick(legal), pick(SUITS)) : drawOrSkip(g);
      }
      const all = [...n.stock, ...n.pile, ...n.players.flatMap(p => p.hand)];
      assert.equal(new Set(all.map(c => c.rank + c.suit)).size, 52);
      assert.equal(all.length, 52);
      g = n;
    }
    assert.equal(g.players.filter(p => !p.out).length, 1);
  }
});
