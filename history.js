import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApps, initializeApp } from 'firebase/app';
import { signInAnonymously } from 'firebase/auth';
import { collection, doc, getDocsFromServer, getFirestore, setDoc } from 'firebase/firestore';
import { getPlayerAuth } from './playerAuth';

const prefix = 'pocket502/match/';
const config = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};
export const cloudEnabled = Object.values(config).every(Boolean);

// One key per finished match. Re-saving the same id is safe, even on a retry.
export async function saveResult(record) {
  await AsyncStorage.setItem(prefix + record.id, JSON.stringify(record));
}
export async function localResults() {
  const keys = (await AsyncStorage.getAllKeys()).filter(key => key.startsWith(prefix));
  const rows = await AsyncStorage.multiGet(keys);
  return rows.filter(([, value]) => value).map(([, value]) => JSON.parse(value))
    .sort((a, b) => b.time - a.time);
}

let login;
async function matches() {
  const app = getApps()[0] || initializeApp(config);
  const auth = getPlayerAuth(app);
  await auth.authStateReady();
  if (!auth.currentUser) {
    // Concurrent saves share one anonymous sign-in.
    login ??= signInAnonymously(auth).finally(() => { login = null; });
    await login;
  }
  return collection(getFirestore(app), 'players', auth.currentUser.uid, 'matches');
}
export async function uploadResult(record) {
  if (cloudEnabled) await setDoc(doc(await matches(), record.id), record);
}
export async function syncHistory() {
  const remote = await matches();
  for (const record of await localResults()) await setDoc(doc(remote, record.id), record);
  const snapshot = await getDocsFromServer(remote);
  for (const entry of snapshot.docs) await saveResult(entry.data());
  return localResults();
}

