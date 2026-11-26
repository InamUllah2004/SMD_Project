# Pocket 502 rules

Pocket 502 follows SuitSaga Arena’s online 502 table. Choose **Against bots** for one human and up to five computer players, or **Pass & play** for two to six people on one device. Both modes use the same rule functions.

## A round

Deal seven cards to each active seat from a shuffled 52-card deck. Reveal the first eligible starter, placing skipped candidates beneath the stock. The starter cannot be any Ace, Jack, 2 or the 7♥. An opening 8 has no effect. Seat one leads the first round. The round winner opens the next deal. Turns advance in seating order, skipping eliminated seats.

On your turn, cover the discard by matching its suit or rank, play a legal wild, or draw one. You may choose to draw even with a legal play. Drawing ends the turn. Shaded cards are unavailable. Tap a Jack and choose a suit to commit the move.

| Card | What happens |
| --- | --- |
| Jack | Wild on an ordinary turn. Choose the suit that must be followed. A Jack or 7♥ can also cover it. |
| 7♥ | Wild on an ordinary turn. It ends the round immediately. Its owner still scores the remaining hand. |
| 2 | Pass a two-card debt to the next seat. Another 2 adds two to the debt, or the player draws the full debt and ends their turn. |
| A♠ | Pass a five-card debt. Any Ace can pass it onward. The number stays at five. Other Aces are ordinary during normal play. |
| 8 | The next player accepts a skip or plays an 8 to pass the skip onward. |
| Other cards | Match the active suit or the rank showing on the pile. |

A pending penalty takes priority over ordinary matching and wilds. A player facing a skip may hold a Jack and a 7♥ and still have to skip. After a Jack, a draw leaves the called suit in force until the Jack is covered.

When the stock empties, preserve the visible discard and reshuffle the rest of the pile. If every other card is already in a hand, draw as many as exist and end the turn. If a full lap of players can neither play nor draw, the table is blocked: the round ends and the player holding the lowest hand value wins it.

## Scoring

Going out or playing 7♥ ends the round. A finishing 2 collects the accumulated debt immediately from the next seat. A finishing A♠, or a finishing Ace that passes on the five-card debt, collects five immediately. Score after that draw.

| Cards in your hand | Points per card |
| --- | ---: |
| 7♥, A♠ | 100 |
| Any 2, 8 or Jack | 30 |
| Other Aces | 20 |
| 10, Queen, King | 10 |
| All remaining cards | 5 |

For example, going out with 7♥ while holding Q♣ and 3♦ adds **15** to your own score. Every other active seat adds its own hand value. Scores accumulate across rounds.

## Ending the match

1. If exactly one active player remains below 502 after scoring, that player wins.
2. If everyone reaches or passes 502 together, the lowest total wins.
3. Otherwise, eliminate seats at or over 502 except this round’s winner. A protected winner keeps their full score and is checked again after the next round.

**Edge-case decisions.** The reference gives both winner protection and end-of-match tie-breaks. This implementation checks the explicit match-ending conditions first. The site leaves equal lowest totals unspecified. In that case this app favors the round winner among tied seats, then seating order. If a rare six-seat deal leaves no eligible opener in the stock, the app redeals. A blocked table (nobody can play or draw for a full lap) ends the round in favour of the lowest hand, so a match can never stall. These choices make each state playable.

**Reference:** [SuitSaga 502 rules](https://502-game.vercel.app/rules) · [Online table and house-rule differences](https://502-game.vercel.app/house-rules)

