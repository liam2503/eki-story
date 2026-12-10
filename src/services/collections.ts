import {
  addDoc,
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDocs,
  getDoc,
  increment,
  limit,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type QueryDocumentSnapshot,
  startAfter,
} from "firebase/firestore";
import {
  FEED_PAGE_SIZE,
  normalizePost,
  pageFeed,
  feedAuthorIds,
  postTime,
} from "../data/feed";
import { requireDb, storage } from "./firebaseConfig";
import { getDownloadURL, ref, uploadString } from "firebase/storage";
export type Stamp = { image: string; original?: string; timestamp: number };
export type Model = {
  line_id: string;
  image: string;
  name: string;
  timestamp: number;
};
export type Settings = {
  dark: boolean;
  sound: boolean;
  decline: boolean;
  lang: "en" | "ja";
};
export type Post = {
  id: string;
  userId: string;
  username: string;
  imageUrl: string;
  caption: string;
  tag: string;
  stationId: string;
  stationName: string;
  timestamp: number;
  yeahs: string[];
  commentsCount: number;
};
export type Comment = {
  id: string;
  userId: string;
  username: string;
  text: string;
  timestamp: number;
};
export type FriendRequest = {
  id: string;
  from: string;
  fromUsername: string;
  to: string;
  status: string;
};
export const userRef = (uid: string) => doc(requireDb(), "users", uid);
export async function setVisited(uid: string, id: string, visited: boolean) {
  await setDoc(
    userRef(uid),
    { visited_stations: visited ? arrayUnion(id) : arrayRemove(id) },
    { merge: true },
  );
}
export async function setStamp(uid: string, id: string, value: Stamp | null) {
  const r = doc(userRef(uid), "stamps", id);
  if (value) {
    if (JSON.stringify(value).length > 950000)
      throw new Error("Stamp is too large. Choose a smaller image.");
    await setDoc(r, value);
  } else await deleteDoc(r);
}
export async function setModel(uid: string, id: string, value: Model | null) {
  const r = doc(userRef(uid), "models", id);
  if (value) {
    if (JSON.stringify(value).length > 950000)
      throw new Error("Model photo is too large.");
    await setDoc(r, value);
  } else await deleteDoc(r);
}
export async function saveSetting(
  uid: string,
  key: string,
  value: boolean | "en" | "ja",
) {
  await setDoc(userRef(uid), { settings: { [key]: value } }, { merge: true });
}
export async function findUser(username: string) {
  const r = await getDocs(
    query(
      collection(requireDb(), "users"),
      where("username", "==", username),
      limit(1),
    ),
  );
  return r.docs[0];
}
export type FriendProfile = { id: string; username: string };
export async function fetchFriendProfiles(
  ids: readonly string[],
): Promise<FriendProfile[]> {
  const results = await Promise.allSettled(
    [...new Set(ids)].map(async (id) => {
      const snapshot = await getDoc(userRef(id));
      if (!snapshot.exists()) return null;
      return { id, username: String(snapshot.data()?.username || "") };
    }),
  );
  return results.flatMap((result) =>
    result.status === "fulfilled" && result.value ? [result.value] : [],
  );
}
export async function sendFriend(
  uid: string,
  username: string,
  target: string,
) {
  const other = await findUser(target);
  if (!other) throw new Error("User not found.");
  return sendFriendTo(uid, username, other.id);
}
export async function sendFriendTo(
  uid: string,
  username: string,
  targetId: string,
) {
  if (!uid || !targetId || uid === targetId)
    throw new Error("You cannot add yourself.");
  const other = await getDoc(userRef(targetId));
  if (!other.exists()) throw new Error("User not found.");
  if (other.id === uid) throw new Error("You cannot add yourself.");
  if (other.data()?.settings?.["eki-decline-requests"])
    throw new Error("This user is not accepting requests.");
  if ((other.data()?.friends || []).includes(uid))
    throw new Error("Already friends.");
  const requests = collection(requireDb(), "friend_requests");
  const old = await getDocs(
    query(
      requests,
      where("from", "==", uid),
      where("to", "==", other.id),
      limit(1),
    ),
  );
  if (!old.empty) throw new Error("Request already sent.");
  await addDoc(requests, {
    from: uid,
    fromUsername: username,
    to: other.id,
    status: "pending",
    timestamp: new Date(),
  });
}
export async function resolveFriend(r: FriendRequest, accept: boolean) {
  const db = requireDb(),
    b = writeBatch(db);
  if (accept) {
    b.update(userRef(r.from), { friends: arrayUnion(r.to) });
    b.update(userRef(r.to), { friends: arrayUnion(r.from) });
  }
  b.delete(doc(db, "friend_requests", r.id));
  await b.commit();
}
export async function removeFriend(uid: string, other: string) {
  const b = writeBatch(requireDb());
  b.update(userRef(uid), { friends: arrayRemove(other) });
  b.update(userRef(other), { friends: arrayRemove(uid) });
  await b.commit();
}
export async function makePost(
  uid: string,
  username: string,
  fields: Pick<Post, "caption" | "tag" | "stationId" | "stationName">,
  image: string,
) {
  let imageUrl = "";
  if (image) {
    if (!storage) throw new Error("Storage is not configured.");
    const r = ref(storage, "posts/" + uid + "_" + Date.now() + ".jpg");
    await uploadString(r, image, "data_url");
    imageUrl = await getDownloadURL(r);
  }
  await addDoc(collection(requireDb(), "posts"), {
    ...fields,
    userId: uid,
    username,
    imageUrl,
    timestamp: Date.now(),
    yeahs: [],
    commentsCount: 0,
  });
}
export const postRef = (id: string) => doc(requireDb(), "posts", id);
export async function reactPost(id: string, uid: string, liked: boolean) {
  await updateDoc(postRef(id), {
    yeahs: liked ? arrayRemove(uid) : arrayUnion(uid),
  });
}
export async function deletePost(id: string) {
  await deleteDoc(postRef(id));
}
export async function addComment(
  id: string,
  uid: string,
  username: string,
  text: string,
) {
  const b = writeBatch(requireDb());
  b.set(doc(collection(postRef(id), "comments")), {
    userId: uid,
    username,
    text,
    timestamp: Date.now(),
  });
  b.update(postRef(id), { commentsCount: increment(1) });
  await b.commit();
}
export async function deleteComment(postId: string, id: string) {
  const b = writeBatch(requireDb());
  b.delete(doc(postRef(postId), "comments", id));
  b.update(postRef(postId), { commentsCount: increment(-1) });
  await b.commit();
}
export function toPost(d: { id: string; data: () => any }): Post {
  return normalizePost(d);
}
export async function fetchPosts(
  filter: "mine" | "friends",
  uid: string,
  friends: string[],
  cursor?: QueryDocumentSnapshot,
) {
  const ids = feedAuthorIds(filter, uid, friends);
  if (!ids.length) return { posts: [], cursor: undefined, more: false };
  const posts = collection(requireDb(), "posts");
  if (filter === "mine") {
    const s = await getDocs(
      query(
        posts,
        where("userId", "==", uid),
        orderBy("timestamp", "desc"),
        ...(cursor ? [startAfter(cursor)] : []),
        limit(FEED_PAGE_SIZE + 1),
      ),
    );
    const docs = s.docs.slice(0, FEED_PAGE_SIZE);
    return {
      posts: docs.map(toPost),
      cursor: docs.at(-1),
      more: s.size > FEED_PAGE_SIZE,
    };
  }
  const docs: QueryDocumentSnapshot[] = [];
  for (let i = 0; i < ids.length; i += 30) {
    const s = await getDocs(
      query(
        posts,
        where("userId", "in", ids.slice(i, i + 30)),
        orderBy("timestamp", "desc"),
        ...(cursor ? [startAfter(cursor)] : []),
        limit(FEED_PAGE_SIZE + 1),
      ),
    );
    docs.push(...s.docs);
  }
  const page = pageFeed(
    docs,
    (d) => postTime(d.data().timestamp),
    (d) => d.id,
  );
  return {
    posts: page.items.map(toPost),
    cursor: page.items.at(-1),
    more: page.more,
  };
}

export async function cancelFriend(uid: string, to: string) {
  const db = requireDb(),
    s = await getDocs(
      query(
        collection(db, "friend_requests"),
        where("from", "==", uid),
        where("to", "==", to),
      ),
    );
  const b = writeBatch(db);
  s.docs.forEach((r) => b.delete(r.ref));
  await b.commit();
}
