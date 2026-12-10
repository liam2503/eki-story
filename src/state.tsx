import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  useCallback,
  useRef,
  type ReactNode,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  where,
  type DocumentData,
} from "firebase/firestore";
import { onAuthStateChanged, type User } from "firebase/auth";
import { createAudioPlayer } from "expo-audio";
import { auth } from "./services/authClient";
import { configured, db } from "./services/firebaseConfig";
import { bundled, indexCatalog, type Catalog } from "./data/catalog";
import { translations } from "./data/translations";
import { refreshCatalog } from "./services/catalogRemote";
import { readCatalog, writeCatalog } from "./services/cache";
import * as store from "./services/collections";
import type {
  FriendRequest,
  Model,
  Settings,
  Stamp,
} from "./services/collections";
const defaults: Settings = {
  dark: false,
  sound: true,
  decline: false,
  lang: "en",
};
type Personal = {
  visited: string[];
  stamps: Record<string, Stamp>;
  models: Record<string, Model>;
  friends: string[];
  username: string;
};
const empty = (): Personal => ({
  visited: [],
  stamps: {},
  models: {},
  friends: [],
  username: "Guest",
});
const sounds = {
  ok: require("../assets/ok.m4a"),
  back: require("../assets/return.m4a"),
  visit: require("../assets/confirm1.m4a"),
  page: require("../assets/page.m4a"),
  slide: require("../assets/slide.m4a"),
  camera: require("../assets/camera.m4a"),
  confirm: require("../assets/confirm3.m4a"),
  social: require("../assets/confirm2.m4a"),
};
export type Sound = keyof typeof sounds;
function useAppState() {
  const [catalog, setCatalog] = useState<Catalog>(bundled),
    [settings, setSettings] = useState<Settings>(defaults),
    [ready, setReady] = useState(false),
    [accountReady, setAccountReady] = useState(!configured),
    [user, setUser] = useState<User | null>(null),
    [personal, setPersonal] = useState<Personal>(empty),
    [requests, setRequests] = useState<FriendRequest[]>([]),
    [outgoing, setOutgoing] = useState<FriendRequest[]>([]),
    [syncError, setSyncError] = useState(""),
    [refreshing, setRefreshing] = useState(false),
    [localReady, setLocalReady] = useState(false),
    [profileUid, setProfileUid] = useState(""),
    [authOpen, setAuthOpen] = useState(false);
  const uid = user?.uid || "",
    profileReady = !!uid && profileUid === uid,
    local = !configured,
    guest = local || !!user?.isAnonymous,
    players = useRef<
      Partial<Record<Sound, ReturnType<typeof createAudioPlayer>>>
    >({}),
    pending = useRef(new Set<string>());
  const idx = useMemo(() => indexCatalog(catalog), [catalog]),
    visited = useMemo(() => new Set(personal.visited), [personal.visited]);
  useEffect(() => {
    let active = true;
    AsyncStorage.getItem("eki-expo-settings")
      .then((s) => {
        if (active && s) {
          const p = JSON.parse(s);
          setSettings({ ...defaults, ...p });
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setReady(true);
      });
    if (local)
      AsyncStorage.getItem("eki-expo-demo")
        .then((s) => {
          if (active && s) setPersonal({ ...empty(), ...JSON.parse(s) });
        })
        .catch(() => {})
        .finally(() => {
          if (active) setLocalReady(true);
        });
    return () => {
      active = false;
      Object.values(players.current).forEach((p) => p?.remove());
    };
  }, [local]);
  useEffect(() => {
    if (ready)
      AsyncStorage.setItem("eki-expo-settings", JSON.stringify(settings)).catch(
        () => {},
      );
  }, [ready, settings]);
  useEffect(() => {
    if (local && localReady)
      AsyncStorage.setItem("eki-expo-demo", JSON.stringify(personal)).catch(
        (e) => setSyncError(String(e)),
      );
  }, [local, localReady, personal]);
  useEffect(() => {
    if (!auth) return;
    return onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAccountReady(true);
    });
  }, []);
  useEffect(() => {
    if (!db || !uid) {
      if (!local) setPersonal(empty());
      setProfileUid("");
      setRequests([]);
      setOutgoing([]);
      return;
    }
    setPersonal(empty());
    setProfileUid("");
    setSyncError("");
    const fail = (e: Error) => setSyncError(e.message);
    const u = onSnapshot(
      doc(db, "users", uid),
      (d) => {
        const p = d.data() || {};
        setPersonal((s) => ({
          ...s,
          username: p.username || "Guest",
          visited: (p.visited_stations || []).map(String),
          friends: (p.friends || []).map(String),
        }));
        if (p.settings)
          setSettings((s) => ({
            ...s,
            dark: p.settings["eki-dark-mode"] ?? s.dark,
            sound: p.settings["eki-sound"] ?? s.sound,
            decline: p.settings["eki-decline-requests"] ?? s.decline,
            lang:
              p.settings.language === "en" || p.settings.language === "ja"
                ? p.settings.language
                : s.lang,
          }));
        setProfileUid(uid);
      },
      fail,
    );
    const subscribe = (kind: "stamps" | "models") =>
      onSnapshot(
        collection(db!, "users", uid, kind),
        (snap) => {
          const values: Record<string, any> = {};
          for (const d of snap.docs) values[d.id] = d.data();
          setPersonal((s) => ({ ...s, [kind]: values }));
        },
        fail,
      );
    const stamps = subscribe("stamps"),
      models = subscribe("models");
    const friends = guest
      ? () => {}
      : onSnapshot(
          query(
            collection(db, "friend_requests"),
            where("to", "==", uid),
            where("status", "==", "pending"),
          ),
          (s) =>
            setRequests(
              s.docs.map((d) => ({ id: d.id, ...d.data() }) as FriendRequest),
            ),
          fail,
        );
    const sent = guest
      ? () => {}
      : onSnapshot(
          query(
            collection(db, "friend_requests"),
            where("from", "==", uid),
            where("status", "==", "pending"),
          ),
          (s) =>
            setOutgoing(
              s.docs.map((d) => ({ id: d.id, ...d.data() }) as FriendRequest),
            ),
          fail,
        );
    return () => {
      u();
      stamps();
      models();
      friends();
      sent();
    };
  }, [uid, guest, local]);
  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const next = configured ? await refreshCatalog() : bundled;
      setCatalog(next);
      await writeCatalog(next);
      setSyncError("");
    } finally {
      setRefreshing(false);
    }
  }, []);
  useEffect(() => {
    let active = true;
    void readCatalog().then((c) => {
      if (active && c) setCatalog(c);
    });
    return () => {
      active = false;
    };
  }, []);
  const initialRefresh = useRef(false);
  useEffect(() => {
    if (!uid || initialRefresh.current) return;
    initialRefresh.current = true;
    void readCatalog()
      .then((c) => {
        if (!c) return refresh();
      })
      .catch((e) => setSyncError(e.message));
  }, [uid, refresh]);
  const play = useCallback(
    (s: Sound) => {
      if (!settings.sound) return;
      try {
        let p = players.current[s];
        if (!p) p = players.current[s] = createAudioPlayer(sounds[s]);
        void p.seekTo(0);
        p.play();
      } catch {
        /* audio is optional */
      }
    },
    [settings.sound],
  );
  async function mutate<T>(
    key: string,
    op: () => Promise<T>,
  ): Promise<T | undefined> {
    if (pending.current.has(key)) return;
    pending.current.add(key);
    try {
      return await op();
    } finally {
      pending.current.delete(key);
    }
  }
  const toggle = async (id: string) => {
    const has = visited.has(id);
    await mutate("visit:" + id, async () => {
      if (local)
        setPersonal((p) => ({
          ...p,
          visited: has ? p.visited.filter((x) => x !== id) : [...p.visited, id],
        }));
      else {
        if (!uid) {
          setAuthOpen(true);
          return;
        }
        await store.setVisited(uid, id, !has);
      }
      play(has ? "back" : "visit");
    });
  };
  const stamp = async (id: string, v: Stamp | null) => {
    if (local)
      setPersonal((p) => {
        const stamps = { ...p.stamps };
        if (v) stamps[id] = v;
        else delete stamps[id];
        return { ...p, stamps };
      });
    else {
      if (!uid) throw new Error("Sign in first.");
      await store.setStamp(uid, id, v);
    }
  };
  const model = async (id: string, v: Model | null) => {
    if (local)
      setPersonal((p) => {
        const models = { ...p.models };
        if (v) models[id] = v;
        else delete models[id];
        return { ...p, models };
      });
    else {
      if (!uid) throw new Error("Sign in first.");
      await store.setModel(uid, id, v);
    }
  };
  const preference = async <K extends keyof Settings>(
    key: K,
    value: Settings[K],
  ) => {
    setSettings((s) => ({ ...s, [key]: value }));
    const keys = {
      dark: "eki-dark-mode",
      sound: "eki-sound",
      decline: "eki-decline-requests",
      lang: "language",
    };
    if (uid && !guest) await store.saveSetting(uid, keys[key], value);
  };
  const t = (key: string, fallback?: string) => {
    const v = key
      .split(".")
      .reduce<any>((v, k) => v?.[k], translations[settings.lang]);
    return typeof v === "string" ? v : fallback || key;
  };
  return {
    catalog,
    idx,
    settings,
    preference,
    t,
    ready: ready && accountReady && (!local || localReady),
    profileReady,
    local,
    user,
    uid,
    guest,
    personal,
    visited,
    requests,
    outgoing,
    syncError,
    refresh,
    refreshing,
    play,
    toggle,
    stamp,
    model,
    authOpen,
    setAuthOpen,
  };
}
type State = ReturnType<typeof useAppState>;
const Context = createContext<State | null>(null);
export function Provider({ children }: { children: ReactNode }) {
  const state = useAppState();
  return <Context.Provider value={state}>{children}</Context.Provider>;
}
export const useApp = () => {
  const c = useContext(Context);
  if (!c) throw new Error("Missing provider");
  return c;
};
