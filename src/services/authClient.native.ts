import {
  getAuth,
  initializeAuth,
  GoogleAuthProvider,
  linkWithCredential,
  signInWithCredential,
} from "firebase/auth";
import * as FirebaseAuth from "firebase/auth";
import type { Persistence } from "firebase/auth";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { GoogleSignin } from "@react-native-google-signin/google-signin";
import { app } from "./firebaseConfig";
function setup() {
  if (!app) return null;
  try {
    return initializeAuth(app, {
      persistence: (
        FirebaseAuth as unknown as {
          getReactNativePersistence: (
            storage: typeof AsyncStorage,
          ) => Persistence;
        }
      ).getReactNativePersistence(AsyncStorage),
    });
  } catch {
    return getAuth(app);
  }
}
export const auth = setup();
export async function googleSignIn() {
  if (!auth) throw new Error("Firebase is not configured.");
  const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
  if (!webClientId)
    throw new Error("Set the Google OAuth web client ID and rebuild.");
  GoogleSignin.configure({
    webClientId,
    iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
  });
  await GoogleSignin.hasPlayServices();
  const result = await GoogleSignin.signIn();
  if (result.type !== "success") throw new Error("Google sign-in cancelled.");
  const token = result.data.idToken;
  if (!token) throw new Error("Google did not return an ID token.");
  const credential = GoogleAuthProvider.credential(token);
  return auth.currentUser?.isAnonymous
    ? linkWithCredential(auth.currentUser, credential)
    : signInWithCredential(auth, credential);
}
