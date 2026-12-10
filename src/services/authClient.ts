import {
  getAuth,
  GoogleAuthProvider,
  linkWithPopup,
  signInWithPopup,
} from "firebase/auth";
import { app } from "./firebaseConfig";
export const auth = app ? getAuth(app) : null;
export async function googleSignIn() {
  if (!auth) throw new Error("Firebase is not configured.");
  const provider = new GoogleAuthProvider();
  return auth.currentUser?.isAnonymous
    ? linkWithPopup(auth.currentUser, provider)
    : signInWithPopup(auth, provider);
}
