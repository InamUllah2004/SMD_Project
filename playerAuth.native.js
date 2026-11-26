import AsyncStorage from '@react-native-async-storage/async-storage';
import { initializeAuth, getReactNativePersistence } from 'firebase/auth';

let auth;
export function getPlayerAuth(app) {
  // Keep the same anonymous account after the phone app restarts.
  auth ??= initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });
  return auth;
}

