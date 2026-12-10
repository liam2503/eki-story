import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  Image,
  Keyboard,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  useWindowDimensions,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import type { QueryDocumentSnapshot } from "firebase/firestore";
import { useApp } from "../state";
import { EkiIcon, type EkiIconName } from "../components/EkiIcon";
import { confirm, hardShadow } from "../components/ui";
import {
  colors,
  neutral,
  spacing,
  typeStyle,
  type TextSize,
  type Tracking,
} from "../theme/original";
import { profileColors, profileLayout } from "../theme/profile";
import { hiddenScrollIndicators } from "../theme/scrollbars";
import {
  mergeOwnPosts,
  profileCounts,
  profileFriendError,
} from "../data/profile";
import * as social from "../services/collections";
import type {
  FriendProfile,
  FriendRequest,
  Post,
} from "../services/collections";

function ProfileText({
  children,
  size = "base",
  fixedSize,
  color,
  bold = true,
  tracking = "normal",
  numberOfLines,
  style,
}: {
  children: React.ReactNode;
  size?: TextSize;
  fixedSize?: number;
  color?: string;
  bold?: boolean;
  tracking?: Tracking;
  numberOfLines?: number;
  style?: StyleProp<TextStyle>;
}) {
  const a = useApp(),
    c = profileColors(a.settings.dark),
    typography = typeStyle(a.settings.lang, size, { bold, tracking });
  return (
    <Text
      numberOfLines={numberOfLines}
      style={[
        { ...typography, color: color || c.text, includeFontPadding: false },
        fixedSize !== undefined
          ? {
              fontSize: fixedSize,
              lineHeight: fixedSize * 1.5,
              letterSpacing:
                (typography.letterSpacing * fixedSize) / typography.fontSize,
            }
          : undefined,
        style,
      ]}
    >
      {children}
    </Text>
  );
}
function ProfileCard({
  children,
  testID,
}: {
  children: React.ReactNode;
  testID: string;
}) {
  const a = useApp(),
    c = profileColors(a.settings.dark),
    r = profileLayout(a.settings.lang);
  return (
    <View
      testID={testID}
      style={{
        backgroundColor: c.card,
        borderWidth: r.cardBorder,
        borderColor: c.cardBorder,
        borderRadius: r.cardRadius,
        padding: r.cardPadding,
        gap: r.cardGap,
        ...hardShadow(c.cardShadow, c.shadowSize),
      }}
    >
      {children}
    </View>
  );
}
function ProfileButton({
  children,
  onPress,
  testID,
  label,
  style,
  shadow = 4,
  disabled = false,
}: {
  children: React.ReactNode;
  onPress: () => void;
  testID?: string;
  label?: string;
  style?: ViewStyle;
  shadow?: number;
  disabled?: boolean;
}) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        {
          alignItems: "center",
          justifyContent: "center",
          ...hardShadow(neutral.black, shadow),
        },
        style,
        pressed
          ? {
              transform: [{ translateY: shadow }, { translateX: shadow }],
              boxShadow: "none",
            }
          : null,
        disabled ? { opacity: 0.5 } : null,
      ]}
    >
      {children}
    </Pressable>
  );
}
function Avatar({
  large = false,
  friend = false,
}: {
  large?: boolean;
  friend?: boolean;
}) {
  const a = useApp(),
    r = profileLayout(a.settings.lang),
    c = profileColors(a.settings.dark),
    size = large ? r.avatarSize : r.rowAvatar;
  return (
    <View
      style={{
        width: size,
        height: size,
        borderWidth: large ? 4 : 2,
        borderColor: large
          ? c.innerBorder
          : friend
            ? c.imageBorder
            : neutral.black,
        borderRadius: 100,
        backgroundColor: friend ? colors.green : colors.blue,
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
        ...(large ? hardShadow(neutral.black, 4) : {}),
      }}
    >
      <EkiIcon
        name="profile-avatar"
        size={large ? r.avatarIcon : r.rowIcon}
        strokeWidth={3}
        color={large && a.settings.dark ? neutral.white : neutral.black}
      />
    </View>
  );
}
function IdentityCard() {
  const a = useApp(),
    r = profileLayout(a.settings.lang),
    c = profileColors(a.settings.dark),
    s = (n: number) => spacing(n, a.settings.lang);
  const counts = profileCounts(a.personal.visited, a.personal.stamps);
  return (
    <ProfileCard testID="profile-identity">
      <View style={{ flexDirection: "row", alignItems: "center", gap: s(4) }}>
        <Avatar large />
        <View style={{ flex: 1, minWidth: 0 }}>
          <ProfileText size="2xl" tracking="tighter" numberOfLines={1}>
            {a.guest ? a.t("profile.guest") : a.personal.username}
          </ProfileText>
        </View>
      </View>
      <View style={{ flexDirection: "row", gap: r.statGap, marginTop: s(2) }}>
        {(["stations", "stamps"] as const).map((kind, i) => (
          <View
            key={kind}
            testID={"profile-" + kind + "-count"}
            style={{
              flex: 1,
              minWidth: 0,
              backgroundColor: i ? colors.pink : c.row,
              borderWidth: r.statBorder,
              borderColor: c.innerBorder,
              borderRadius: r.statRadius,
              padding: r.statPadding,
              alignItems: "center",
              justifyContent: "center",
              ...hardShadow(neutral.black, 4),
            }}
          >
            <ProfileText size="2xl" tracking="tighter" color={c.text}>
              {counts[kind]}
            </ProfileText>
            <ProfileText
              fixedSize={9}
              tracking="widest"
              color={i ? c.text : c.secondary}
              style={{ textAlign: "center" }}
            >
              {a.t("profile." + kind)}
            </ProfileText>
          </View>
        ))}
      </View>
    </ProfileCard>
  );
}
type Status = { key: string; tone: "progress" | "success" | "error" };
function FriendsCard({
  active,
  openAuth,
}: {
  active: boolean;
  openAuth: () => void;
}) {
  const a = useApp(),
    r = profileLayout(a.settings.lang),
    c = profileColors(a.settings.dark),
    s = (n: number) => spacing(n, a.settings.lang);
  const [q, setQ] = useState(""),
    [focused, setFocused] = useState(false),
    [message, setMessage] = useState<Status | null>(null),
    [sending, setSending] = useState(false),
    [pending, setPending] = useState<Set<string>>(new Set()),
    [expanded, setExpanded] = useState(false),
    [profiles, setProfiles] = useState<FriendProfile[]>([]);
  const mounted = useRef(true),
    busy = useRef(new Set<string>()),
    sendBusy = useRef(false),
    timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const ids = useMemo(
    () => [...new Set([...a.personal.friends, ...a.outgoing.map((x) => x.to)])],
    [
      JSON.stringify(a.personal.friends),
      JSON.stringify(a.outgoing.map((x) => x.to)),
    ],
  );
  const idsKey = JSON.stringify(ids);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);
  useEffect(() => {
    let current = true;
    if (a.guest) {
      setProfiles([]);
      return;
    }
    if (!active) return;
    // The current user's snapshot owns relationship membership. Resolving usernames
    // is best-effort and must never reintroduce a removed friend or another account.
    if (ids.length)
      void social
        .fetchFriendProfiles(ids)
        .then((result) => {
          if (current) setProfiles(result);
        })
        .catch(() => {
          if (current) setProfiles([]);
        });
    else setProfiles([]);
    return () => {
      current = false;
    };
  }, [a.uid, a.guest, active, idsKey]);
  const show = (key: string, tone: Status["tone"], transient = false) => {
    if (!mounted.current) return;
    if (timer.current) clearTimeout(timer.current);
    setMessage({ key, tone });
    if (transient)
      timer.current = setTimeout(() => {
        if (mounted.current) setMessage(null);
      }, 3000);
  };
  const auth = () => {
    a.play("ok");
    Keyboard.dismiss();
    openAuth();
  };
  const send = async () => {
    if (a.guest) {
      auth();
      return;
    }
    const target = q.trim();
    if (!target || sendBusy.current) return;
    if (target === a.personal.username) {
      show("profile.errorCannotAddSelf", "error");
      return;
    }
    sendBusy.current = true;
    setSending(true);
    show("common.searching", "progress");
    try {
      await social.sendFriend(a.uid, a.personal.username, target);
      if (!mounted.current) return;
      a.play("visit");
      setQ("");
      Keyboard.dismiss();
      show("profile.requestSent", "success", true);
    } catch (e) {
      show(profileFriendError(e), "error");
    } finally {
      sendBusy.current = false;
      if (mounted.current) setSending(false);
    }
  };
  const run = async (
    key: string,
    fn: () => Promise<unknown>,
    onSuccess: () => void,
    onError: string,
  ) => {
    if (busy.current.has(key) || a.guest) return;
    busy.current.add(key);
    setPending((old) => new Set([...old, key]));
    try {
      await fn();
      if (mounted.current) onSuccess();
    } catch {
      show(onError, "error");
    } finally {
      busy.current.delete(key);
      if (mounted.current)
        setPending((old) => {
          const next = new Set(old);
          next.delete(key);
          return next;
        });
    }
  };
  const resolve = (req: FriendRequest, accept: boolean) =>
    run(
      req.id,
      () => social.resolveFriend(req, accept),
      () => {
        a.play(accept ? "social" : "back");
        setMessage(null);
      },
      accept ? "profile.errorAcceptFailed" : "profile.errorDeclineFailed",
    );
  const remove = (id: string) =>
    confirm(
      a.t("profile.removeFriendMessage"),
      () =>
        run(
          "friend-" + id,
          () => social.removeFriend(a.uid, id),
          () => a.play("back"),
          "profile.errorRequestFailed",
        ),
      {
        title: a.t("profile.removeFriendTitle"),
        confirmLabel: a.t("profile.removeFriend"),
      },
    );
  const names = new Map(profiles.map((f) => [f.id, f.username]));
  const friends = a.personal.friends
    .map((id) => ({ id, username: names.get(id) }))
    .filter((x) => x.username !== undefined);
  const heading = (key: string) => (
    <ProfileText size="sm" tracking="widest" color={c.secondary}>
      {a.t(key)}
    </ProfileText>
  );
  const empty = (key: string, padding: number) => (
    <ProfileText
      fixedSize={10}
      tracking="widest"
      color={c.muted}
      style={{ textAlign: "center", paddingVertical: padding }}
    >
      {a.t(key)}
    </ProfileText>
  );
  const action = (
    icon: EkiIconName,
    label: string,
    bg: string,
    fn: () => void,
    disabled = false,
  ) => (
    <ProfileButton
      label={label}
      onPress={fn}
      disabled={disabled}
      shadow={2}
      style={{
        width: r.actionSize,
        height: r.actionSize,
        borderWidth: 2,
        borderColor: neutral.black,
        borderRadius: s(2),
        backgroundColor: bg,
      }}
    >
      <EkiIcon
        name={icon}
        size={r.actionIcon}
        color={bg === colors.red ? neutral.white : neutral.black}
        strokeWidth={4}
      />
    </ProfileButton>
  );
  const row: ViewStyle = {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: c.row,
    borderWidth: 3,
    borderColor: c.innerBorder,
    borderRadius: r.rowRadius,
    padding: r.rowPadding,
    gap: r.rowGap,
    ...hardShadow(neutral.black, 4),
  };
  return (
    <ProfileCard testID="profile-friends-card">
      <ProfileText size="xl" tracking="tighter">
        {a.t("profile.friendsList")}
      </ProfileText>
      <View style={{ flexDirection: "row", gap: s(2), position: "relative" }}>
        <TextInput
          testID="friend-search-input"
          value={q}
          onChangeText={setQ}
          editable={!a.guest && !sending}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder={a.t("profile.searchPlaceholder")}
          placeholderTextColor={neutral.gray400}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="send"
          onSubmitEditing={() => void send()}
          style={{
            flex: 1,
            minWidth: 0,
            backgroundColor: focused ? c.inputFocus : c.row,
            borderWidth: 3,
            borderColor: c.innerBorder,
            borderRadius: s(3),
            paddingHorizontal: s(4),
            paddingVertical: s(3),
            ...typeStyle(a.settings.lang, "sm", { bold: true }),
            color: c.text,
            includeFontPadding: false,
          }}
        />
        <ProfileButton
          testID="send-friend-request-btn"
          onPress={() => void send()}
          disabled={sending}
          style={{
            backgroundColor: colors.green,
            borderWidth: 3,
            borderColor: c.innerBorder,
            borderRadius: s(3),
            paddingHorizontal: s(4),
            paddingVertical: s(3),
            flexShrink: 0,
          }}
        >
          <ProfileText size="sm" color={neutral.black}>
            {a.t("profile.addFriend")}
          </ProfileText>
        </ProfileButton>
        {a.guest && (
          <Pressable
            testID="friend-guest-overlay"
            accessibilityRole="button"
            accessibilityLabel={a.t("profile.signInForFriends")}
            onPress={auth}
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              zIndex: 10,
              borderRadius: s(3),
            }}
          />
        )}
      </View>
      {!!message && (
        <ProfileText
          size="xs"
          bold
          tracking="widest"
          color={
            message.tone === "success"
              ? colors.green
              : message.tone === "error"
                ? colors.red
                : c.secondary
          }
          style={{ marginBottom: 0 }}
        >
          {a.t(message.key)}
        </ProfileText>
      )}
      {!a.guest && (
        <View style={{ gap: s(3) }}>
          {heading("profile.yourFriends")}
          {friends.length
            ? friends.map((f) => (
                <Pressable
                  testID={"profile-friend-" + f.id}
                  key={f.id}
                  style={row}
                  onLongPress={() => remove(f.id)}
                  accessibilityActions={[
                    { name: "remove", label: a.t("profile.removeFriend") },
                  ]}
                  onAccessibilityAction={(e) => {
                    if (e.nativeEvent.actionName === "remove") remove(f.id);
                  }}
                >
                  <Avatar friend />
                  <ProfileText
                    size="sm"
                    tracking="tighter"
                    numberOfLines={1}
                    style={{ flex: 1, minWidth: 0 }}
                  >
                    {f.username || a.t("common.unknown")}
                  </ProfileText>
                </Pressable>
              ))
            : empty("profile.noFriends", s(2))}
        </View>
      )}
      <View
        style={{
          height: 4,
          backgroundColor: c.innerBorder,
          marginVertical: s(2),
        }}
      />
      <View style={{ gap: s(4) }}>
        {heading("profile.requests")}
        {!a.guest && a.requests.length > 0 ? (
          <View style={{ gap: r.rowGap }}>
            {a.requests.map((req) => (
              <View
                testID={"profile-request-" + req.id}
                key={req.id}
                style={row}
              >
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: r.rowGap,
                    flex: 1,
                    minWidth: 0,
                  }}
                >
                  <Avatar />
                  <ProfileText
                    size="sm"
                    tracking="tighter"
                    numberOfLines={1}
                    style={{ flex: 1, minWidth: 0 }}
                  >
                    {req.fromUsername || a.t("common.unknown")}
                  </ProfileText>
                </View>
                <View
                  style={{ flexDirection: "row", gap: s(2), flexShrink: 0 }}
                >
                  {action(
                    "check",
                    a.t("profile.acceptRequest"),
                    colors.green,
                    () => void resolve(req, true),
                    pending.has(req.id),
                  )}
                  {action(
                    "close",
                    a.t("profile.declineRequest"),
                    colors.red,
                    () => void resolve(req, false),
                    pending.has(req.id),
                  )}
                </View>
              </View>
            ))}
          </View>
        ) : (
          empty("profile.noRequests", s(4))
        )}
        {/* Preserve the earlier migration's outgoing request management, without changing the source layout when none are pending. */}
        {!a.guest && a.outgoing.length > 0 && (
          <View style={{ gap: s(3) }}>
            <Pressable
              testID="profile-sent-requests"
              accessibilityRole="button"
              accessibilityState={{ expanded }}
              onPress={() => {
                a.play("slide");
                setExpanded((v) => !v);
              }}
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <ProfileText size="xs" tracking="widest" color={c.secondary}>
                {a.t("profile.sentRequests")} ({a.outgoing.length})
              </ProfileText>
              <View
                style={{
                  transform: [{ rotate: expanded ? "180deg" : "0deg" }],
                }}
              >
                <EkiIcon name="chevron" size={s(4)} color={c.secondary} />
              </View>
            </Pressable>
            {expanded &&
              a.outgoing.map((req) => (
                <View key={req.id} style={row}>
                  <Avatar />
                  <ProfileText
                    size="sm"
                    numberOfLines={1}
                    style={{ flex: 1, minWidth: 0 }}
                  >
                    {names.get(req.to) || a.t("common.unknown")}
                  </ProfileText>
                  {action(
                    "close",
                    a.t("feed.cancelRequest"),
                    colors.red,
                    () =>
                      void run(
                        req.id,
                        () => social.cancelFriend(a.uid, req.to),
                        () => a.play("back"),
                        "profile.errorRequestFailed",
                      ),
                    pending.has(req.id),
                  )}
                </View>
              ))}
          </View>
        )}
      </View>
    </ProfileCard>
  );
}

function MyPosts({
  active,
  reloadKey,
  onPost,
}: {
  active: boolean;
  reloadKey: number;
  onPost: (id: string) => void;
}) {
  const a = useApp(),
    r = profileLayout(a.settings.lang),
    c = profileColors(a.settings.dark),
    s = (n: number) => spacing(n, a.settings.lang);
  const [posts, setPosts] = useState<Post[]>([]),
    [more, setMore] = useState(false),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(false);
  const cursor = useRef<QueryDocumentSnapshot | undefined>(undefined),
    generation = useRef(0),
    busy = useRef(false);
  const load = useCallback(
    async (reset: boolean) => {
      if (!a.uid || a.guest || !active || (!reset && busy.current)) return;
      const gen = ++generation.current;
      busy.current = true;
      setLoading(true);
      setError(false);
      if (reset) {
        cursor.current = undefined;
        setMore(false);
      }
      try {
        const result = await social.fetchPosts(
          "mine",
          a.uid,
          [],
          reset ? undefined : cursor.current,
        );
        if (gen !== generation.current) return;
        cursor.current = result.cursor;
        setMore(result.more);
        setPosts((previous) =>
          mergeOwnPosts(reset ? [] : previous, result.posts, a.uid),
        );
      } catch {
        if (gen === generation.current) setError(true);
      } finally {
        if (gen === generation.current) {
          busy.current = false;
          setLoading(false);
        }
      }
    },
    [a.uid, a.guest, active],
  );
  useEffect(() => {
    if (active) void load(true);
    return () => {
      generation.current++;
      busy.current = false;
    };
  }, [load, reloadKey, active]);
  return (
    <ProfileCard testID="profile-posts-section">
      <ProfileText size="xl" tracking="tighter">
        {a.t("feed.myPosts")}
      </ProfileText>
      <View testID="profile-posts-list" style={{ gap: s(6) }}>
        {posts.map((p) => (
          <Pressable
            key={p.id}
            testID={"profile-post-" + p.id}
            accessibilityRole="button"
            onPress={() => onPost(p.id)}
            style={{
              backgroundColor: c.row,
              borderWidth: r.postBorder,
              borderColor: c.innerBorder,
              borderRadius: r.postRadius,
              padding: r.postPadding,
              gap: s(2),
            }}
          >
            {!!p.imageUrl && (
              <View
                style={{
                  width: "100%",
                  aspectRatio: 1,
                  borderWidth: 2,
                  borderColor: c.imageBorder,
                  backgroundColor: c.image,
                  borderRadius: s(3),
                  marginBottom: s(1),
                  overflow: "hidden",
                }}
              >
                <Image
                  source={{ uri: p.imageUrl }}
                  resizeMode="cover"
                  style={{ width: "100%", height: "100%" }}
                />
              </View>
            )}
            <ProfileText
              size="sm"
              color={c.caption}
              style={{
                lineHeight: typeStyle(a.settings.lang, "sm", {
                  bold: true,
                  leading: "tight",
                }).lineHeight,
              }}
            >
              {p.caption}
            </ProfileText>
            <ProfileText
              fixedSize={9}
              tracking="widest"
              color={neutral.gray400}
            >
              {p.timestamp
                ? new Date(p.timestamp).toLocaleString(
                    a.settings.lang === "ja" ? "ja-JP" : "en-US",
                  )
                : ""}
            </ProfileText>
          </Pressable>
        ))}
        {!posts.length && !loading && !error && (
          <ProfileText
            size="xs"
            tracking="widest"
            color={c.muted}
            style={{ textAlign: "center", marginTop: s(4) }}
          >
            {a.t("feed.noPosts")}
          </ProfileText>
        )}
      </View>
      {loading && <ActivityIndicator color={c.text} />}
      {error && (
        <ProfileText
          size="xs"
          color={colors.red}
          style={{ textAlign: "center" }}
        >
          {a.t("profile.postsError")}
        </ProfileText>
      )}
      {(more || error) && !loading && (
        <View style={{ alignItems: "center", marginTop: s(2) }}>
          <ProfileButton
            testID="profile-posts-load-more"
            onPress={() => void load(error && !cursor.current)}
            shadow={3}
            style={{
              backgroundColor: c.row,
              borderWidth: 3,
              borderColor: c.innerBorder,
              borderRadius: s(3),
              paddingHorizontal: s(6),
              paddingVertical: s(2.5),
            }}
          >
            <ProfileText size="sm" tracking="tighter">
              {a.t(error ? "feed.retry" : "feed.loadMore")}
            </ProfileText>
          </ProfileButton>
        </View>
      )}
    </ProfileCard>
  );
}
export function ProfileScreen({
  active,
  openAuth,
  onPost,
  reloadKey = 0,
}: {
  active: boolean;
  openAuth: () => void;
  onPost: (id: string) => void;
  reloadKey?: number;
}) {
  const a = useApp(),
    r = profileLayout(a.settings.lang),
    c = profileColors(a.settings.dark),
    win = useWindowDimensions();
  const pad = Math.min(
    r.framePadding,
    Math.max(spacing(3, a.settings.lang), (win.width - 300) / 2),
  );
  return (
    <ScrollView
      {...hiddenScrollIndicators}
      testID="profile-frame"
      keyboardShouldPersistTaps="handled"
      style={{ flex: 1 }}
      contentContainerStyle={{
        paddingHorizontal: pad,
        paddingTop: r.frameTop,
        paddingBottom: r.frameBottom,
        gap: r.sectionGap,
      }}
    >
      <ProfileText size="4xl" tracking="tighter" color={c.heading}>
        {a.t("profile.title")}
      </ProfileText>
      <IdentityCard />
      <FriendsCard
        key={(a.uid || "guest") + String(a.guest)}
        active={active}
        openAuth={openAuth}
      />
      {!a.guest && !!a.uid && (
        <MyPosts
          key={a.uid}
          active={active}
          reloadKey={reloadKey}
          onPost={onPost}
        />
      )}
    </ScrollView>
  );
}
