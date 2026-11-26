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

