import {
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  linkWithCredential,
  signInWithEmailAndPassword,
  signInAnonymously,
  sendPasswordResetEmail,
  signOut,
  deleteUser,
} from "firebase/auth";
import {
  collection,
  getDocs,
  limit,
  query,
  setDoc,
  where,
} from "firebase/firestore";
import { auth, googleSignIn } from "./authClient";
import { requireDb } from "./firebaseConfig";
import { findUser, userRef } from "./collections";
function requireAuth() {
  if (!auth) throw new Error("Firebase is not configured.");
  return auth;
}
async function emailOf(identifier: string) {
  if (identifier.includes("@")) return identifier;
  const r = await findUser(identifier);
  const email = r?.data().email;
  if (!email) throw new Error("Account not found.");
  return String(email);
}
export async function login(id: string, password: string) {
  return signInWithEmailAndPassword(requireAuth(), await emailOf(id), password);
}
export async function signup(
  username: string,
  email: string,
  password: string,
) {
  const a = requireAuth();
  if (username.length < 2 || username.length > 32)
    throw new Error("Username must have 2–32 characters.");
  if (await findUser(username)) throw new Error("Username is already taken.");
  const result = a.currentUser?.isAnonymous
    ? await linkWithCredential(
        a.currentUser,
        EmailAuthProvider.credential(email, password),
      )
    : await createUserWithEmailAndPassword(a, email, password);
  await setDoc(userRef(result.user.uid), { username, email }, { merge: true });
  return result;
}
export async function guest() {
  return signInAnonymously(requireAuth());
}
export async function continueGoogle() {
  const result = await googleSignIn();
  return result;
}
export async function setUsername(
  uid: string,
  email: string | null,
  username: string,
) {
  if (username.length < 2 || username.length > 32)
    throw new Error("Username must have 2–32 characters.");
  const exists = await findUser(username);
  if (exists && exists.id !== uid) throw new Error("Username already taken.");
  await setDoc(userRef(uid), { username, email: email || "" }, { merge: true });
}
export async function resetPassword(id: string) {
  await sendPasswordResetEmail(requireAuth(), await emailOf(id));
}
export async function logout() {
  await signOut(requireAuth());
}
export async function deleteAccount() {
  const u = requireAuth().currentUser;
  if (!u) throw new Error("Not signed in");
  await deleteUser(u);
}
