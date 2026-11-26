// All game rules live here. The screen and the computer both call the same functions.
const SUITS = ['Hearts', 'Diamonds', 'Clubs', 'Spades'];
const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const LIMIT = 502;
const isSeven = card => card.rank === '7' && card.suit === 'Hearts';
const isPowerAce = card => card.rank === 'A' && card.suit === 'Spades';

function points(card) {
  if (isSeven(card) || isPowerAce(card)) return 100;
  if (['2', '8', 'J'].includes(card.rank)) return 30;
  if (card.rank === 'A') return 20;
  if (['10', 'Q', 'K'].includes(card.rank)) return 10;
  return 5;
}

function shuffle(cards) {
  // Fisher-Yates: swap each position with a random position up to it.
  const shuffled = [...cards];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

function deal(players, round, turn) {
  const deck = shuffle(SUITS.flatMap(suit => RANKS.map(rank => ({ rank, suit }))));
  const seats = players.map(player => ({
    ...player, hand: player.out ? [] : deck.splice(0, 7), added: 0,
  }));
  // An opening eight is allowed, but its skip only fires when someone plays it.
  const first = deck.findIndex(card => !['2', 'J', 'A'].includes(card.rank) && !isSeven(card));
  if (first < 0) return deal(players, round, turn); // Rare six-seat deal with no legal opener.
  const top = deck[first];
  return { players: seats, round, turn, phase: 'play', pile: [top],
    stock: [...deck.slice(first + 1), ...deck.slice(0, first)], demand: null, penalty: null,
    roundWinner: null, champion: null, message: 'Opening turn: ' + seats[turn].name + '.' };
}

function newGame(names) {
  if (!Array.isArray(names) || names.length < 2 || names.length > 6) {
    throw new Error('Choose two to six players.');
  }
  return deal(names.map(name => ({ name, score: 0, out: false })), 1, 0);
}

function nextSeat(g) {
  let seat = g.turn;
  do { seat = (seat + 1) % g.players.length; } while (g.players[seat].out);
  return seat;
}

function canPlay(g, card) {
  if (g.phase !== 'play' || !card) return false;
  if (g.penalty) return card.rank === g.penalty.rank;
  if (card.rank === 'J' || isSeven(card)) return true;
  if (g.demand) return card.suit === g.demand;
  const top = g.pile[g.pile.length - 1];
  return card.rank === top.rank || card.suit === top.suit;
}

// Copy only the changing arrays/objects. Card objects themselves never change.
function copyGame(g) {
  return { ...g, pile: [...g.pile], stock: [...g.stock],
    players: g.players.map(p => ({ ...p, hand: [...p.hand] })) };
}

function drawCards(g, seat, amount) {
  let drawn = 0;
  while (drawn < amount) {
    if (!g.stock.length) {
      if (g.pile.length === 1) break; // Every spare card is already in a hand.
      const top = g.pile.pop();
      g.stock = shuffle(g.pile);
      g.pile = [top];
    }
    g.players[seat].hand.push(g.stock.shift());
    drawn++;
  }
  return drawn;
}

function finishRound(g) {
  g.roundWinner = g.turn;
  const active = g.players.map((player, i) => i).filter(i => !g.players[i].out);
  for (const i of active) {
    const player = g.players[i];
    player.added = player.hand.reduce((sum, card) => sum + points(card), 0);
    player.score += player.added;
  }
  const below = active.filter(i => g.players[i].score < LIMIT);
  if (below.length === 1) g.champion = below[0];
  if (below.length === 0) {
    const lowest = Math.min(...active.map(i => g.players[i].score));
    const tied = active.filter(i => g.players[i].score === lowest);
    g.champion = tied.includes(g.turn) ? g.turn : tied[0];
  }
  for (const i of active) {
    const p = g.players[i];
    p.out = g.champion !== null ? i !== g.champion : p.score >= LIMIT && i !== g.turn;
  }
  g.phase = g.champion === null ? 'round' : 'finished';
  g.penalty = null;
  g.demand = null;
  return g;
}

function play(g, index, suit) {
  const card = g.players[g.turn].hand[index];
  if (!canPlay(g, card) || (card.rank === 'J' && !SUITS.includes(suit))) return g;
  const n = copyGame(g);
  const player = n.players[n.turn];
  player.hand.splice(index, 1);
  n.pile.push(card);
  n.demand = card.rank === 'J' ? suit : null;
  n.penalty = null;
  if (card.rank === '2') n.penalty = { rank: '2', count: (g.penalty?.count || 0) + 2 };
  if (isPowerAce(card) || g.penalty?.rank === 'A') n.penalty = { rank: 'A', count: 5 };
  if (card.rank === '8') n.penalty = { rank: '8', count: 0 };
  n.message = player.name + ' played ' + card.rank + ' of ' + card.suit + '.';
  if (n.demand) n.message += ' Called ' + suit + '.';
  if (!player.hand.length || isSeven(card)) {
    if (card.rank === '2' || isPowerAce(card)) {
      const next = nextSeat(n);
      const count = drawCards(n, next, n.penalty.count);
      n.message += ' ' + n.players[next].name + ' drew ' + count + ' before scoring.';
    }
    return finishRound(n);
  }
  n.turn = nextSeat(n);
  return n;
}

function drawOrSkip(g) {
  if (g.phase !== 'play') return g;
  const n = copyGame(g);
  const amount = g.penalty ? g.penalty.count : 1;
  const drawn = drawCards(n, n.turn, amount);
  const name = n.players[n.turn].name;
  n.message = amount === 0 ? name + ' skipped a turn.' : name + ' drew ' + drawn + '.';
  // A called suit still applies if a player draws instead of covering the Jack.
  n.penalty = null;
  n.turn = nextSeat(n);
  return n;
}

function nextRound(g) {
  return g.phase === 'round' ? deal(g.players, g.round + 1, g.roundWinner) : g;
}

function botMove(g) {
  if (g.phase !== 'play') return g;
  const hand = g.players[g.turn].hand;
  const legal = hand.filter(card => canPlay(g, card));
  if (!legal.length) return drawOrSkip(g);
  // Shed the most expensive legal card; for a Jack call the most common remaining suit.
  const best = legal.reduce((a, b) => points(a) >= points(b) ? a : b);
  const count = suit => hand.filter(card => card !== best && card.suit === suit).length;
  const suit = SUITS.reduce((a, b) => count(a) >= count(b) ? a : b);
  return play(g, hand.indexOf(best), suit);
}

module.exports = { SUITS, points, newGame, canPlay, play, drawOrSkip, nextRound, botMove };

