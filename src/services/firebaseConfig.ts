import { getApp, getApps, initializeApp } from "firebase/app";
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from "firebase/firestore";
import { Platform } from "react-native";
import { getStorage } from "firebase/storage";
const config = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID,
};
export const configured = !!(
  config.apiKey &&
  config.projectId &&
  config.appId &&
  config.authDomain
);
export const app = configured
  ? getApps().length
    ? getApp()
    : initializeApp(config)
  : null;
function setupDb() {
  if (!app) return null;
  try {
    if (Platform.OS === "web")
      return initializeFirestore(
        app,
        {
          localCache: persistentLocalCache({
            tabManager: persistentMultipleTabManager(),
          }),
        },
        "eki-data",
      );
    return getFirestore(app, "eki-data");
  } catch {
    return getFirestore(app, "eki-data");
  }
}
export const db = setupDb();
export const storage = app ? getStorage(app) : null;
export function requireDb() {
  if (!db) throw new Error("Configure Firebase to use this feature.");
  return db;
}
