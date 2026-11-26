# Pocket 502

An Expo / React Native card game for 2–6 seats. Play against bots or pass one phone around a table. Read [RULES.md](RULES.md) for scoring and special cards, and [VIVA.md](VIVA.md) to walk through the code.

## Run on your Android phone

1. Extract the entire project ZIP. Open the **Pocket502** folder in VS Code. In its terminal run `dir package.json` to confirm you are in the project root.
2. Use Node **22.17 or a newer compatible LTS**. Install the locked project dependencies once with the first command below. Internet is required on a fresh machine.
3. Start Metro with the second command. Keep this terminal open.

```powershell
npm.cmd ci
npm.cmd start
```

4. Open **Expo Go for SDK 57** on Android. Your phone and computer should be on the same Wi-Fi. Scan the terminal QR code from Expo Go.
5. Tap **Deal**. Tap a raised, brass-edged card to play it, or tap the draw pile (or **Draw**). Card counts and scores for every seat are shown at the top; **Scores** opens the full standings. **Rules** on the main menu explains every power card.

Expo provides a matching build for [Android phones](https://expo.dev/go?device=true&platform=android&sdkVersion=57) and [Android emulators](https://expo.dev/go?device=false&platform=android&sdkVersion=57). The selected SDK, React Native version and animation package appear in [package.json](package.json).

### Your Medium Phone emulator on Windows

Start the AVD in Android Studio’s Device Manager and wait for its home screen. Run `adb devices` in a second terminal. When the emulator shows **device**, press **a** in the Expo terminal. If Expo Go reports a version mismatch, install the SDK 57 emulator build from the link above and press **a** again.

### Browser preview and troubleshooting

- Press **w** in Metro, or run `npm.cmd run web` from the project folder.
- If Metro seems to show an older copy, stop it with Ctrl+C and run `npx.cmd expo start --clear`.
- If your phone cannot reach Metro on Wi-Fi, use the Android emulator or run `npx.cmd expo start --tunnel` on a network with internet. Expo may ask to install its tunneling helper.
- Play works without Firebase. A match in progress resets if you close/reload the app. Finished results stay on the same installation.

## Verify the game

```powershell
npm.cmd test
npx.cmd expo export --platform android --platform web
```

The first command checks rule transitions and plays 100 complete bot matches. The second builds production bundles. For a demo, also play on the actual phone or emulator you intend to bring.

## Optional Firebase score history

The history screen works on the device immediately. To demonstrate the **cloud bonus**, connect your own Firebase project.

1. In the Firebase Console create/select a project, register a **Web app**, and copy its client configuration. The Firebase JS SDK also uses this config in Expo.
2. Enable **Authentication → Sign-in method → Anonymous**. Create a Cloud Firestore database. In its **Rules** tab, apply the contents of `firestore.rules` to a project dedicated to this app. Each anonymous user can read and write their own matches.
3. Copy `.env.example` to `.env.local`. Fill in the Web app’s API key, project ID and app ID. These are public client settings. Access control is enforced by Firestore rules.
4. Restart Metro with `npx.cmd expo start --clear`. Play a match to completion. Open **Score history → Sync with Firebase**. The screen reports success after reading from the server.
5. In Firestore, verify **players → anonymous user ID → matches → match ID**. The document contains the final scores, winner, timestamp and number of rounds. Sync retries local results under the same match IDs, so it does not duplicate games.

The anonymous identity persists on the installation. Clearing app data or uninstalling creates a new identity. Use the same installation for your viva. Leave the bonus field unclaimed until you have verified the cloud write and read in your own project.

## Submission

The `demo` folder contains actual screenshots and a gameplay recording from this project's Expo web build at a 412 × 892 mobile viewport. Open `gameplay.webm` in Edge or Chrome. The video shows a round played through the pass-and-play controls. The numbered PNGs come from a complete 11-round match against two bots: the table, the scoreboard, a round result, the final result and its saved history entry.

The source is ready for a GitHub repository whenever you choose to publish it. Use your actual device to capture any required native screenshots or recording. Bring the running app and your printed rubric, and fill the self-assessment using what you have personally demonstrated.

