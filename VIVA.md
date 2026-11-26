# Explain Pocket 502

## Trace one turn

Suppose the discard is 9♥, your hand includes 2♥, and the next player has 2♣.

1. In `Table.js`, your hand is a list of Card buttons. The screen asks `canPlay` which ones are available.
2. Tapping 2♥ calls `play(game, index)`. It verifies the move, copies the game state, removes the card from your hand and places it on the pile.
3. The new state has a pending penalty with rank 2 and count 2. The screen re-renders for the next seat. A bot calls the exact same rule function as a human.
4. Playing 2♣ changes the debt to 4. Accepting the debt calls `drawOrSkip`. It moves cards from the stock to the player's hand, clears the debt, and advances the turn.
5. When someone finishes, `finishRound` counts hands, updates cumulative scores, and decides whether to show a round result or a match winner. Only completed matches enter score history.

## File map

| File | What to explain |
| --- | --- |
| index.js | Registers the React component with Expo. |
| App.js | Controls the menu, match setup (including pass-and-play names, remembered between launches), the Rules screen, saved results and the history screen. |
| Table.js | Renders the seat strip, draw pile and discard, table log, fanned hand, Jack suit picker, 7♥ confirmation, pass-and-play handoff and round/match results. A cancellable timer runs one bot turn at a time; an eliminated human can skip ahead to the round result. |
| components.js | Contains the reusable button, playing card, animated discard and visual styles. The layout wraps on narrow phones. |
| game.js | Owns dealing, legal plays, penalties, recycling, blocked-table detection, scoring, elimination, the table log and bot decisions. It works without React. |
| history.js | Saves each result locally. When configured, it signs in anonymously and reads/writes match documents in Firestore. |
| playerAuth.native.js | Keeps the anonymous Firebase login across native launches with AsyncStorage. |
| playerAuth.js | Provides browser authentication for the Expo web preview. Metro picks the native file on phones. |
| game.test.js | Uses fixed example hands to check rare situations. Simulations also verify card conservation and that complete matches end. |
| package.json | Lists commands and dependencies. Show react-native-reanimated and its worklets dependency here in the demo. |
| package-lock.json | Records exact dependency versions and integrity hashes. npm ci uses it to reproduce the install. |
| app.json | Defines the displayed app name, Android package ID and Expo settings. |
| firestore.rules | Restricts each user’s cloud records to their authenticated identity. |
| .env.example / .gitignore | The first lists the three Firebase settings. The second excludes local settings, dependencies and generated builds from Git. |
| README.md / RULES.md / VIVA.md | Running instructions, rules and the source walkthrough you are reading. |
| demo/ | Captures of the running web build, including a complete round. These files are submission evidence and are not imported by the app. |

## Questions to practise aloud

**Why do you copy game state?** React uses the new object to render the next turn. Keeping the previous state intact also lets the screen reject a second tap on an old turn.

**Why keep a separate penalty field?** The top card alone cannot say whether a player still owes four cards after two stacked 2s, or whether that debt has already been paid.

**What happens if the human is eliminated in a solo game?** Their seat stops receiving turns. The bots continue; the human can watch or tap Skip to result, which runs the bot turns instantly.

**How do the bots decide?** `botMove` scores each legal card: it sheds expensive cards, keeps Jacks unless it is nearly out, prefers cards that leave follow-up plays in its hand, attacks a nearly-empty next player with 2s, 8s and A♠, and only plays 7♥ when its remaining hand is cheap. In simulation it wins about a third of four-player matches against three copies of the original greedy bot.

**Can a match get stuck?** No. If a full lap of players can neither play nor draw, `drawOrSkip` ends the round and the lowest hand takes it.

**How does the animation work?** TableCard wraps the discard in a Reanimated view. Changing the card key mounts the new discard and runs its short entering animation. The animation does not decide turn order.

**How are duplicate history entries avoided?** Each match gets one ID. Local storage and Firestore use that same ID as the key, including on retries.

**What should you show in class?** Deal, make a legal move, point out an unavailable card, accept or counter a penalty, open the scoreboard, and show a round ending. Explain restart and a completed match in history. For the bonus, show an actual match document in your Firebase project.

