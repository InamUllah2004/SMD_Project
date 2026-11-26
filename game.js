// All game rules live here. The screen and the computer both call the same functions.
const SUITS = ['Hearts', 'Diamonds', 'Clubs', 'Spades'];
const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const SYMBOLS = { Hearts: '♥', Diamonds: '♦', Clubs: '♣', Spades: '♠' };
const LIMIT = 502;
const LOG_SIZE = 30;
const isSeven = card => card.rank === '7' && card.suit === 'Hearts';
const isPowerAce = card => card.rank === 'A' && card.suit === 'Spades';
const isWild = card => card.rank === 'J' || isSeven(card);
const label = card => card.rank + SYMBOLS[card.suit];
// The human seat in solo play is called "You", which needs second-person verbs.
const says = (name, third, second) => name + ' ' + (name === 'You' ? second : third);

function points(card) {
  if (isSeven(card) || isPowerAce(card)) return 100;
  if (['2', '8', 'J'].includes(card.rank)) return 30;
  if (card.rank === 'A') return 20;
  if (['10', 'Q', 'K'].includes(card.rank)) return 10;
  return 5;
}
const handValue = hand => hand.reduce((sum, card) => sum + points(card), 0);

// Display order for a hand: grouped by suit, then by rank. Returns original indices.
function sortedIndices(hand) {
  return hand.map((card, i) => i).sort((a, b) =>
    SUITS.indexOf(hand[a].suit) - SUITS.indexOf(hand[b].suit)
    || RANKS.indexOf(hand[a].rank) - RANKS.indexOf(hand[b].rank));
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

// Each log entry remembers who acted so the screen can show a short history of the table.
function note(g, seat, text) {
  g.message = (seat === null ? '' : g.players[seat].name + ' ') + text;
  const log = g.log || [];
  g.log = [...log, { id: (log.at(-1)?.id || 0) + 1, seat, text: g.message }].slice(-LOG_SIZE);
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
  const g = { players: seats, round, turn, phase: 'play', pile: [top],
    stock: [...deck.slice(first + 1), ...deck.slice(0, first)], demand: null, penalty: null,
    roundWinner: null, champion: null, blocked: false, stall: 0, message: '', log: [] };
  note(g, null, label(top) + ' turned up. ' + says(seats[turn].name, 'leads.', 'lead.'));
  return g;
}

function newGame(names) {
  if (!Array.isArray(names) || names.length < 2 || names.length > 6) {
    throw new Error('Choose two to six players.');
  }
  return deal(names.map(name => ({ name, score: 0, out: false })), 1, 0);
}

function nextSeat(g, from = g.turn) {
  let seat = from;
  do { seat = (seat + 1) % g.players.length; } while (g.players[seat].out);
  return seat;
}

function canPlay(g, card) {
  if (g.phase !== 'play' || !card) return false;
  if (g.penalty) return card.rank === g.penalty.rank;
  if (isWild(card)) return true;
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
    player.added = handValue(player.hand);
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
  // Seats knocked out by this round's scoring, so results can tell them apart from earlier exits.
  g.eliminated = g.champion === null ? active.filter(i => g.players[i].out) : [];
  g.activeThisRound = active;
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
  n.stall = 0;
  n.demand = card.rank === 'J' ? suit : null;
  n.penalty = null;
  if (card.rank === '2') n.penalty = { rank: '2', count: (g.penalty?.count || 0) + 2 };
  if (isPowerAce(card) || g.penalty?.rank === 'A') n.penalty = { rank: 'A', count: 5 };
  if (card.rank === '8') n.penalty = { rank: '8', count: 0 };
  let text = 'played ' + label(card) + '.';
  if (n.demand) text += ' Calls ' + SYMBOLS[suit] + ' ' + suit + '.';
  if (isSeven(card)) text += ' The round ends.';
  else if (n.penalty?.rank === '8') text += ' ' + n.players[nextSeat(n)].name + ' must skip or play an 8.';
  else if (n.penalty && player.hand.length) {
    text += ' ' + says(n.players[nextSeat(n)].name, 'owes ', 'owe ') + n.penalty.count + '.';
  }
  note(n, n.turn, text);
  if (!player.hand.length || isSeven(card)) {
    // A finishing 2 or Ace still delivers its debt before anyone scores.
    if (!isSeven(card) && n.penalty && n.penalty.rank !== '8') {
      const next = nextSeat(n);
      const count = drawCards(n, next, n.penalty.count);
      note(n, next, 'drew ' + count + ' before scoring.');
    }
    if (!player.hand.length) note(n, n.turn, 'went out.');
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
  if (amount === 0) note(n, n.turn, 'skipped a turn.');
  else note(n, n.turn, drawn === amount ? 'drew ' + drawn + (drawn === 1 ? ' card.' : ' cards.')
    : 'drew ' + drawn + ' of ' + amount + '. The deck is empty.');
  // A called suit still applies if a player draws instead of covering the Jack.
  n.penalty = null;
  // Count consecutive turns where nobody could play or draw. A full lap of those means
  // the table is locked, so the lowest hand takes the round instead of looping forever.
  if (amount > 0) n.stall = drawn === 0 ? (g.stall || 0) + 1 : 0;
  const active = n.players.filter(p => !p.out).length;
  if (n.stall >= active) {
    const seats = n.players.map((p, i) => i).filter(i => !n.players[i].out);
    n.turn = seats.reduce((a, b) => handValue(n.players[b].hand) < handValue(n.players[a].hand) ? b : a);
    n.blocked = true;
    note(n, null, 'The table is blocked. ' + says(n.players[n.turn].name, 'holds the lowest hand and takes', 'hold the lowest hand and take') + ' the round.');
    return finishRound(n);
  }
  n.turn = nextSeat(n);
  return n;
}

function nextRound(g) {
  return g.phase === 'round' ? { ...deal(g.players, g.round + 1, g.roundWinner), log: g.log } : g;
}

// Bot strategy: shed expensive cards, keep wilds for emergencies, keep options open in
// the suits it holds, attack players who are about to go out, and only fire the 7♥ when
// ending the round now is cheap for itself.
function botMove(g) {
  if (g.phase !== 'play') return g;
  const me = g.turn;
  const hand = g.players[me].hand;
  const legal = hand.map((card, i) => i).filter(i => canPlay(g, hand[i]));
  if (!legal.length) return drawOrSkip(g);
  if (hand.length === 1) return play(g, legal[0], bestSuit(hand, legal[0]));

  const next = nextSeat(g);
  const nextCount = g.players[next].hand.length;
  const others = g.players.filter((p, i) => i !== me && !p.out).map(p => p.hand.length);
  const closest = Math.min(...others);
  const rest = i => hand.filter((c, j) => j !== i);

  // Under a penalty every legal card is the same rank: pass the debt on with the priciest one.
  if (g.penalty) {
    return play(g, legal.reduce((a, b) => points(hand[b]) > points(hand[a]) ? b : a));
  }

  const sevenAt = legal.find(i => isSeven(hand[i]));
  const plain = legal.filter(i => !isSeven(hand[i]));
  if (sevenAt !== undefined) {
    const left = handValue(rest(sevenAt));
    const othersAvg = others.reduce((a, b) => a + b, 0) / others.length;
    if (left <= 25 || (closest <= 2 && left <= 60) || (othersAvg >= 6 && left <= 40)
      || (!plain.length && left <= 80)) return play(g, sevenAt);
  }
  if (!plain.length) return drawOrSkip(g);

  const score = i => {
    const card = hand[i];
    const after = rest(i);
    let value = points(card);
    // Remaining cards that could follow this one keep future turns open.
    const suit = card.rank === 'J' ? bestSuit(hand, i) : card.suit;
    value += 4 * after.filter(c => c.suit === suit || c.rank === card.rank || isWild(c)).length;
    if (card.rank === 'J' && after.length >= 2) value -= 35;
    if (['2', '8'].includes(card.rank) || isPowerAce(card)) value += nextCount <= 2 ? 40 : 6;
    // A going-out move is always best.
    if (!after.length) value += 1000;
    return value;
  };
  const best = plain.reduce((a, b) => score(b) > score(a) ? b : a);
  return play(g, best, bestSuit(hand, best));
}

// Call the suit where the bot holds the most (and most valuable) non-wild cards.
function bestSuit(hand, playing) {
  const weight = suit => hand.filter((c, i) => i !== playing && !isWild(c) && c.suit === suit)
    .reduce((sum, c) => sum + 10 + points(c), 0);
  return SUITS.reduce((a, b) => weight(b) > weight(a) ? b : a);
}

module.exports = { SUITS, SYMBOLS, LIMIT, points, handValue, sortedIndices, isSeven, label,
  newGame, canPlay, play, drawOrSkip, nextRound, botMove };
