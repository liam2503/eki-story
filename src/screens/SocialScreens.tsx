import { hiddenScrollIndicators } from "../theme/scrollbars";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  FlatList,
  Image,
  Pressable,
  View,
  ActivityIndicator,
  ScrollView,
  Text,
  TextInput,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  useWindowDimensions,
  type ViewStyle,
  type TextStyle,
} from "react-native";
import {
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  type QueryDocumentSnapshot,
} from "firebase/firestore";
import { CameraView, useCameraPermissions } from "expo-camera";
import { useApp } from "../state";
import { name } from "../data/catalog";
import {
  POST_TAGS,
  postTagKey,
  postTagValue,
  groupFeedStations,
  postTime,
  canViewPost,
  visibleFeedPosts,
} from "../data/feed";
import { Page, colors, confirm, notice, hardShadow } from "../components/ui";
import { EkiIcon, type EkiIconName } from "../components/EkiIcon";
import * as social from "../services/collections";
import type { Post, Comment } from "../services/collections";
import { db } from "../services/firebaseConfig";
import { choosePhoto, normalizePhoto } from "../services/pictures";
import { feedLayout, feedColors } from "../theme/feed";
import { spacing, typeStyle, neutral, type TextSize } from "../theme/original";

type Task = () => void | Promise<unknown>;
function FeedButton({
  children,
  onPress,
  style,
  label,
  selected,
  disabled = false,
  shadow = 4,
  onError,
  testID,
}: {
  children: React.ReactNode;
  onPress: Task;
  style?: ViewStyle;
  label?: string;
  selected?: boolean;
  disabled?: boolean;
  shadow?: number;
  onError?: (message: string) => void;
  testID?: string;
}) {
  const inFlight = useRef(false),
    [busy, setBusy] = useState(false);
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected, disabled: disabled || busy }}
      disabled={disabled || busy}
      onPress={async () => {
        if (inFlight.current) return;
        inFlight.current = true;
        setBusy(true);
        try {
          await onPress();
        } catch (e: any) {
          (onError || notice)(e?.message || String(e));
        } finally {
          inFlight.current = false;
          setBusy(false);
        }
      }}
      style={({ pressed }) => [
        {
          alignItems: "center",
          justifyContent: "center",
          ...hardShadow(neutral.black, shadow),
        },
        style,
        pressed
          ? {
              transform: [{ translateX: shadow }, { translateY: shadow }],
              boxShadow: "none",
            }
          : undefined,
        disabled || busy ? { opacity: 0.5 } : undefined,
      ]}
    >
      {children}
    </Pressable>
  );
}
function FeedText({
  children,
  utility = "sm",
  size,
  color,
  tracking = "tighter",
  snug = false,
  style,
}: {
  children: React.ReactNode;
  utility?: TextSize;
  size?: number;
  color: string;
  tracking?: "normal" | "tighter" | "widest";
  snug?: boolean;
  style?: TextStyle;
}) {
  const { settings } = useApp(),
    t = typeStyle(settings.lang, utility, { bold: true, tracking });
  return (
    <Text
      style={[
        t,
        size !== undefined
          ? {
              fontSize: size,
              lineHeight: size * 1.5,
              letterSpacing:
                size *
                (tracking === "widest"
                  ? 0.1
                  : tracking === "tighter"
                    ? -0.05
                    : 0),
            }
          : null,
        snug ? { lineHeight: t.fontSize * 1.375 } : null,
        { color, includeFontPadding: false },
        style,
      ]}
    >
      {children}
    </Text>
  );
}
function formatTime(value: number) {
  return value ? new Date(value).toLocaleString() : "";
}
function tagLabel(
  value: string,
  t: (key: string, fallback?: string) => string,
) {
  const key = postTagKey(value);
  return key ? t("post.tags." + key, value) : value;
}
export function PostCard({
  post,
  onOpen,
  onStation,
  onUpdate,
  onDelete,
  detail = false,
}: {
  post: Post;
  onOpen?: () => void;
  onStation: (id: string) => void;
  onUpdate?: (post: Post) => void;
  onDelete?: (id: string) => void;
  detail?: boolean;
}) {
  const a = useApp(),
    lang = a.settings.lang,
    s = (n: number) => spacing(n, lang),
    c = feedColors(a.settings.dark, detail),
    l = feedLayout(lang, detail);
  const liked = !!a.uid && post.yeahs.includes(a.uid),
    own = !!a.uid && post.userId === a.uid,
    requested = a.outgoing.some((r) => r.to === post.userId),
    station = post.stationId ? a.idx.stations.get(post.stationId) : undefined,
    stationLabel = station ? name(station, lang) : post.stationName;
  const react = async () => {
    if (a.guest) {
      a.setAuthOpen(true);
      return;
    }
    await social.reactPost(post.id, a.uid, liked);
    a.play(liked ? "back" : "social");
    onUpdate?.({
      ...post,
      yeahs: liked
        ? post.yeahs.filter((id) => id !== a.uid)
        : [...new Set([...post.yeahs, a.uid])],
    });
  };
  const friend = async () => {
    if (a.guest) {
      a.setAuthOpen(true);
      return;
    }
    if (requested) await social.cancelFriend(a.uid, post.userId);
    else await social.sendFriendTo(a.uid, a.personal.username, post.userId);
    a.play(requested ? "back" : "social");
  };
  const remove = () =>
    confirm(
      a.t("feed.deletePostMessage"),
      async () => {
        await social.deletePost(post.id);
        a.play("back");
        onDelete?.(post.id);
      },
      {
        title: a.t("feed.deletePostTitle"),
        confirmLabel: a.t("common.delete"),
      },
    );
  const mini = (
    icon: EkiIconName,
    bg: string,
    label: string,
    fn: Task,
    border: string = c.border,
  ) => (
    <FeedButton
      label={label}
      onPress={fn}
      shadow={2}
      style={{
        width: l.smallActionSize,
        height: l.smallActionSize,
        borderRadius: 100,
        borderWidth: 3,
        borderColor: border,
        backgroundColor: bg,
        flexShrink: 0,
      }}
    >
      <EkiIcon name={icon} size={s(detail ? 3.5 : 4)} color={neutral.white} />
    </FeedButton>
  );
  const badge = (text: string, bg: string, fn?: Task) => {
    const style: ViewStyle = {
      borderWidth: 3,
      borderColor: c.border,
      borderRadius: s(2),
      backgroundColor: bg,
      paddingHorizontal: s(2),
      paddingVertical: s(1),
      maxWidth: "100%",
    };
    return fn ? (
      <Pressable accessibilityRole="button" onPress={fn} style={style}>
        <FeedText size={9} color={neutral.black}>
          {text}
        </FeedText>
      </Pressable>
    ) : (
      <View style={style}>
        <FeedText size={9} color={neutral.black}>
          {text}
        </FeedText>
      </View>
    );
  };
  const action = (
    icon: EkiIconName,
    text: string,
    count: number,
    fn: Task,
    active = false,
    disabled = false,
  ) => (
    <FeedButton
      testID={icon + "-" + post.id}
      label={text + " " + count}
      selected={icon === "yeah" ? active : undefined}
      onPress={fn}
      disabled={disabled}
      shadow={3}
      style={{
        flex: 1,
        flexDirection: "row",
        gap: s(1.5),
        backgroundColor: active ? colors.pink : c.inactive,
        borderWidth: 3,
        borderColor: c.border,
        borderRadius: s(2),
        paddingVertical: s(1.5),
        minWidth: 0,
      }}
    >
      <EkiIcon
        name={icon}
        color={active ? neutral.black : c.text}
        size={s(4)}
      />
      <FeedText utility="xs" color={active ? neutral.black : c.text}>
        {text} {count}
      </FeedText>
    </FeedButton>
  );
  return (
    <View
      testID={"feed-card-" + post.id}
      style={{
        width: "100%",
        maxWidth: l.cardMaxWidth,
        alignSelf: "center",
        padding: l.cardPadding,
        borderWidth: l.cardBorder,
        borderColor: c.cardBorder,
        borderRadius: l.cardRadius,
        backgroundColor: c.card,
        ...hardShadow(neutral.black, l.cardShadow),
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: s(2),
          marginBottom: s(3),
        }}
      >
        <View style={{ flex: 1, minWidth: 0 }}>
          <FeedText utility={detail ? "base" : "xl"} color={c.text}>
            {post.username}
          </FeedText>
          <FeedText size={8} tracking="widest" color={c.muted}>
            {formatTime(post.timestamp)}
          </FeedText>
        </View>
        <View style={{ flexDirection: "row", gap: l.tagGap }}>
          {!own &&
            !a.guest &&
            !!post.userId &&
            !a.personal.friends.includes(post.userId) &&
            mini(
              requested ? "friend-cancel" : "friend-add",
              requested
                ? a.settings.dark
                  ? neutral.slate600
                  : neutral.gray400
                : colors.blue,
              a.t(requested ? "feed.cancelRequest" : "feed.addFriend"),
              friend,
              requested && a.settings.dark ? neutral.slate500 : c.border,
            )}
          {own && mini("close", colors.red, a.t("common.delete"), remove)}
        </View>
      </View>
      {!!post.imageUrl && (
        <Pressable
          accessibilityRole={onOpen ? "button" : undefined}
          accessibilityLabel={onOpen ? a.t("post.post") : undefined}
          disabled={!onOpen}
          onPress={onOpen}
          style={{
            width: "100%",
            aspectRatio: 1,
            borderWidth: 3,
            borderColor: c.border,
            borderRadius: s(3),
            backgroundColor: a.settings.dark
              ? neutral.slate700
              : neutral.gray200,
            overflow: "hidden",
            marginBottom: s(3),
          }}
        >
          <Image
            source={{ uri: post.imageUrl }}
            resizeMode="cover"
            style={{ width: "100%", height: "100%" }}
          />
        </Pressable>
      )}
      {!!post.caption && (
        <Pressable disabled={!onOpen} onPress={onOpen}>
          <FeedText
            utility={detail ? "xs" : "sm"}
            tracking="normal"
            snug
            color={c.caption}
          >
            {post.caption}
          </FeedText>
        </Pressable>
      )}
      {!!(post.tag || stationLabel) && (
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            gap: l.tagGap,
            marginTop: s(3),
          }}
        >
          {!!post.tag && badge(tagLabel(post.tag, a.t), colors.pink)}
          {!!stationLabel &&
            badge(
              stationLabel,
              colors.blue,
              post.stationId ? () => onStation(post.stationId) : undefined,
            )}
        </View>
      )}
      <View
        style={{
          flexDirection: "row",
          gap: l.actionGap,
          marginTop: l.actionMargin,
        }}
      >
        {action("yeah", a.t("feed.yeah"), post.yeahs.length, react, liked)}
        {action(
          "talk",
          a.t("post.talk"),
          post.commentsCount,
          onOpen || (() => {}),
          false,
          !onOpen,
        )}
      </View>
    </View>
  );
}
export function FeedScreen({
  onPost,
  onCompose,
  onStation,
  mine = false,
  back,
  reloadKey = 0,
}: {
  onPost: (id: string) => void;
  onCompose: () => void;
  onStation: (id: string) => void;
  mine?: boolean;
  back?: () => void;
  reloadKey?: number;
}) {
  const a = useApp(),
    lang = a.settings.lang,
    s = (n: number) => spacing(n, lang),
    c = feedColors(a.settings.dark),
    l = feedLayout(lang);
  const { width } = useWindowDimensions();
  // The original fragment has independent px-6/pt-8 inside the shell. Keep that
  // spacing at desktop widths, but reduce horizontal padding on small phones.
  const inset = Math.min(s(6), Math.max(0, (width - 340) / 2));
  const filter = mine ? "mine" : "friends";
  const canLoad = !!a.uid && !a.guest && a.profileReady;
  const [posts, setPosts] = useState<Post[]>([]),
    [more, setMore] = useState(false),
    [loading, setLoading] = useState(false),
    [error, setError] = useState("");
  const cursor = useRef<QueryDocumentSnapshot | undefined>(undefined),
    version = useRef(0),
    loadingRef = useRef(false);
  const list = useRef<FlatList<Post>>(null);
  const load = useCallback(
    async (reset = false) => {
      if (!db || !canLoad) return;
      if (loadingRef.current && !reset) return;
      const token = ++version.current;
      loadingRef.current = true;
      setLoading(true);
      setError("");
      if (reset) {
        cursor.current = undefined;
        setMore(false);
      }
      try {
        const result = await social.fetchPosts(
          filter,
          a.uid,
          a.personal.friends,
          reset ? undefined : cursor.current,
        );
        if (token !== version.current) return;
        cursor.current = result.cursor;
        setMore(result.more);
        setPosts((old) =>
          reset
            ? result.posts
            : [
                ...old,
                ...result.posts.filter((x) => !old.some((p) => p.id === x.id)),
              ],
        );
      } catch (e: any) {
        if (token === version.current) setError(e.message);
      } finally {
        if (token === version.current) {
          loadingRef.current = false;
          setLoading(false);
        }
      }
    },
    [filter, a.uid, canLoad, JSON.stringify(a.personal.friends)],
  );
  useEffect(() => {
    setPosts([]);
    cursor.current = undefined;
    setMore(false);
    void load(true);
    return () => {
      version.current++;
      loadingRef.current = false;
    };
  }, [load, reloadKey]);
  const visiblePosts = canLoad
    ? visibleFeedPosts(posts, filter, a.uid, a.personal.friends)
    : [];
  const header = (
    <View
      testID="feed-header"
      style={{
        flexDirection: "row",
        flexWrap: "wrap",
        alignItems: "center",
        justifyContent: "space-between",
        gap: s(2),
        marginTop: mine ? 0 : s(2),
        marginBottom: l.headerMargin,
      }}
    >
      {!mine && (
        <FeedText
          utility="4xl"
          color={a.settings.dark ? colors.pink : neutral.black}
        >
          {a.t("feed.title")}
        </FeedText>
      )}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: l.headerGap,
          marginLeft: "auto",
        }}
      >
        <FeedButton
          testID="new-post-btn"
          onPress={() => {
            a.play("ok");
            a.guest ? a.setAuthOpen(true) : onCompose();
          }}
          style={{
            backgroundColor: colors.green,
            borderWidth: 4,
            borderColor: neutral.black,
            borderRadius: s(3),
            paddingHorizontal: s(5),
            paddingVertical: s(2),
          }}
        >
          <FeedText utility="sm" color={neutral.black}>
            {a.t("feed.addPost")}
          </FeedText>
        </FeedButton>
      </View>
    </View>
  );
  const empty = (
    <View style={{ alignItems: "center", marginTop: s(10), gap: s(3) }}>
      {(canLoad && loading) || (!a.guest && !!a.uid && !a.profileReady) ? (
        <ActivityIndicator color={c.text} />
      ) : (
        <FeedText
          tracking="widest"
          color={neutral.gray400}
          style={{ textAlign: "center" }}
        >
          {a.guest || !a.uid
            ? a.t("feed.friendsOnlyGuest")
            : error || a.t(mine ? "feed.noPosts" : "feed.friendsOnlyEmpty")}
        </FeedText>
      )}
      {a.local && (
        <FeedText
          utility="xs"
          color={a.settings.dark ? neutral.slate400 : neutral.gray600}
          style={{ textAlign: "center" }}
        >
          {a.t("feed.offline")}
        </FeedText>
      )}
      {!a.local && !!error && (
        <FeedButton
          onPress={() => load(true)}
          style={{
            borderWidth: 4,
            borderColor: c.border,
            backgroundColor: c.filterSelected,
            borderRadius: s(3),
            padding: s(3),
          }}
        >
          <FeedText color={c.text}>{a.t("feed.retry")}</FeedText>
        </FeedButton>
      )}
    </View>
  );
  return (
    <Page bg={mine ? c.surface : "transparent"}>
      {mine && (
        <FeedRouteHeader
          title={a.t("feed.myPosts")}
          back={back || (() => {})}
          detail
        />
      )}
      <FlatList
        {...hiddenScrollIndicators}
        ref={list}
        data={visiblePosts}
        keyExtractor={(p) => p.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingHorizontal: mine ? s(6) : inset,
          paddingTop: mine ? s(6) : s(8),
          paddingBottom: s(32),
          width: "100%",
          maxWidth: s(112),
          alignSelf: "center",
        }}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        renderItem={({ item }) => (
          <PostCard
            post={item}
            onOpen={() => onPost(item.id)}
            onStation={onStation}
            onUpdate={(p) =>
              setPosts((old) => old.map((x) => (x.id === p.id ? p : x)))
            }
            onDelete={(id) => setPosts((old) => old.filter((x) => x.id !== id))}
          />
        )}
        ItemSeparatorComponent={() => <View style={{ height: l.itemGap }} />}
        ListFooterComponent={
          canLoad && (more || !!(visiblePosts.length && error)) ? (
            <View
              style={{
                alignItems: "center",
                marginTop: s(6),
                marginBottom: s(4),
                gap: s(3),
              }}
            >
              {!!error && <FeedText color={colors.red}>{error}</FeedText>}
              {more && (
                <FeedButton
                  disabled={loading}
                  onPress={() => load(false)}
                  style={{
                    backgroundColor: c.filterSelected,
                    borderWidth: 4,
                    borderColor: c.border,
                    borderRadius: s(3),
                    paddingHorizontal: s(8),
                    paddingVertical: s(3),
                  }}
                >
                  <FeedText color={c.text}>{a.t("feed.loadMore")}</FeedText>
                </FeedButton>
              )}
            </View>
          ) : null
        }
      />
    </Page>
  );
}
function FeedRouteHeader({
  title,
  back,
  detail = false,
}: {
  title: string;
  back: () => void;
  detail?: boolean;
}) {
  const a = useApp(),
    s = (n: number) => spacing(n, a.settings.lang),
    c = feedColors(a.settings.dark, true);
  const icon = (
    <FeedButton
      onPress={back}
      label={a.t("common.cancel")}
      style={{
        width: s(12),
        height: s(12),
        borderWidth: 4,
        borderRadius: 100,
        borderColor: c.border,
        backgroundColor: c.field,
      }}
    >
      <EkiIcon
        name={detail ? "back" : "close"}
        size={s(6)}
        strokeWidth={4}
        color={c.text}
      />
    </FeedButton>
  );
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingHorizontal: s(6),
        paddingVertical: s(6),
        borderBottomWidth: 5,
        borderColor: c.border,
        backgroundColor: c.surface,
      }}
    >
      {detail && icon}
      <FeedText
        utility={detail ? "2xl" : "3xl"}
        color={a.settings.dark ? colors.pink : neutral.black}
      >
        {title}
      </FeedText>
      {detail ? <View style={{ width: s(12) }} /> : icon}
    </View>
  );
}
export function ComposeScreen({
  back,
  image: initialImage = "",
  tag: initialTag = "",
  stationId: initialStation = "",
  onPublished,
}: {
  back: () => void;
  image?: string;
  tag?: string;
  stationId?: string;
  onPublished?: () => void;
}) {
  const a = useApp(),
    lang = a.settings.lang,
    s = (n: number) => spacing(n, lang),
    c = feedColors(a.settings.dark, true);
  const [image, setImage] = useState(initialImage),
    [caption, setCaption] = useState(""),
    [tag, setTag] = useState(postTagValue(initialTag)),
    [stationId, setStation] = useState(initialStation),
    [q, setQ] = useState(() => {
      const st = a.idx.stations.get(initialStation);
      return st ? name(st, lang) : "";
    }),
    [menu, setMenu] = useState<"tag" | "station" | "">(""),
    [focus, setFocus] = useState<"caption" | "station" | "">(""),
    [error, setError] = useState("");
  const [permission, requestPermission] = useCameraPermissions(),
    [ready, setReady] = useState(false),
    [cameraFailed, setCameraFailed] = useState(false);
  const cam = useRef<CameraView>(null),
    station = a.idx.stations.get(stationId),
    mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  useEffect(() => {
    if (
      !image &&
      !permission?.granted &&
      permission?.canAskAgain &&
      !cameraFailed
    )
      void requestPermission().catch(() => setCameraFailed(true));
  }, [image, permission?.granted, permission?.canAskAgain, cameraFailed]);
  // Update the selected station label when the language changes, but never
  // silently retain its ID when the user edits the search text.
  useEffect(() => {
    if (station) setQ(name(station, lang));
  }, [lang, stationId]);
  const groups = useMemo(
    () => groupFeedStations(a.catalog.stations, q),
    [a.catalog.stations, q],
  );
  const pick = async (camera: boolean) => {
    setError("");
    setMenu("");
    let pic: string | null = null;
    if (camera && ready && cam.current && !cameraFailed) {
      const photo = await cam.current.takePictureAsync({ quality: 0.8 });
      if (photo)
        pic = await normalizePhoto(photo.uri, photo.width, photo.height, 1000);
    } else pic = await choosePhoto(camera, 1000);
    if (pic && mounted.current) {
      setImage(pic);
      setReady(false);
      a.play("camera");
    }
  };
  const publish = async () => {
    setError("");
    setMenu("");
    Keyboard.dismiss();
    if (a.guest) {
      a.setAuthOpen(true);
      return;
    }
    if (!caption.trim() && !image) return;
    try {
      await social.makePost(
        a.uid,
        a.personal.username,
        {
          caption: caption.trim(),
          tag,
          stationId,
          stationName: station ? name(station, lang) : "",
        },
        image,
      );
      a.play("confirm");
      onPublished?.();
      back();
    } catch {
      if (mounted.current) setError(a.t("post.submitError"));
    }
  };
  const label = (text: string) => (
    <FeedText utility="xs" tracking="widest" color={c.label}>
      {text}
    </FeedText>
  );
  const field: ViewStyle = {
    width: "100%",
    borderWidth: 4,
    borderColor: c.border,
    borderRadius: s(4),
    padding: s(4),
    backgroundColor: c.field,
  };
  const input = (which: "caption" | "station"): TextStyle => ({
    ...typeStyle(lang, "sm", { bold: true }),
    includeFontPadding: false,
    color: c.text,
    backgroundColor:
      focus === which
        ? a.settings.dark
          ? neutral.slate700
          : neutral.white
        : c.field,
  });
  const dropdown: ViewStyle = {
    position: "absolute",
    left: 0,
    right: 0,
    borderWidth: 4,
    borderRadius: 20,
    borderColor: c.border,
    backgroundColor: c.filterSelected,
    ...hardShadow(neutral.black, 6),
    zIndex: 50,
  };
  const choice = (
    text: string,
    index: number,
    total: number,
    fn: () => void,
    children?: React.ReactNode,
  ) => (
    <Pressable
      key={index}
      onPress={fn}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: s(3),
        paddingHorizontal: s(5),
        paddingVertical: s(3),
        borderBottomWidth: index === total - 1 ? 0 : 2,
        borderColor: c.border,
      }}
    >
      {children}
      <FeedText utility="xs" tracking="normal" color={c.text}>
        {text}
      </FeedText>
    </Pressable>
  );
  const photoButton = (text: string, bg: string, fn: Task) => (
    <FeedButton
      onPress={fn}
      onError={setError}
      shadow={6}
      style={{
        flex: 1,
        backgroundColor: bg,
        borderWidth: 5,
        borderColor: neutral.black,
        borderRadius: s(4),
        paddingVertical: s(4),
      }}
    >
      <FeedText utility="xl" color={neutral.black}>
        {text}
      </FeedText>
    </FeedButton>
  );
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={{ flex: 1, backgroundColor: c.surface }}
    >
      <FeedRouteHeader title={a.t("post.newPost")} back={back} />
      <ScrollView
        {...hiddenScrollIndicators}
        keyboardShouldPersistTaps="handled"
        onScrollBeginDrag={() => setMenu("")}
        contentContainerStyle={{
          width: "100%",
          maxWidth: s(112),
          alignSelf: "center",
          padding: s(6),
          paddingBottom: s(8),
          gap: s(6),
        }}
      >
        <View
          testID="feed-photo-preview"
          style={{
            width: "100%",
            aspectRatio: 1,
            borderWidth: 5,
            borderColor: c.border,
            borderRadius: 32,
            backgroundColor: c.field,
            ...hardShadow(neutral.black, 8),
          }}
        >
          <View
            style={{
              flex: 1,
              borderRadius: 27,
              overflow: "hidden",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {image ? (
              <Image
                source={{ uri: image }}
                resizeMode="cover"
                style={{ width: "100%", height: "100%" }}
              />
            ) : permission?.granted && !cameraFailed ? (
              <CameraView
                ref={cam}
                facing="back"
                style={{ width: "100%", height: "100%" }}
                onCameraReady={() => setReady(true)}
                onMountError={() => {
                  setCameraFailed(true);
                  setReady(false);
                }}
              />
            ) : (
              <View style={{ alignItems: "center", gap: s(4) }}>
                <EkiIcon
                  name="camera"
                  size={s(16)}
                  color={a.settings.dark ? neutral.slate600 : neutral.gray300}
                />
                <FeedText
                  utility="base"
                  color={a.settings.dark ? neutral.gray500 : neutral.gray400}
                >
                  {a.t("common.loading")}
                </FeedText>
              </View>
            )}
          </View>
        </View>
        {!image ? (
          <View style={{ flexDirection: "row", gap: s(4) }}>
            {photoButton(a.t("common.capture"), colors.green, () => pick(true))}
            {photoButton(a.t("common.upload"), colors.blue, () => pick(false))}
          </View>
        ) : (
          <FeedButton
            onPress={() => {
              a.play("back");
              setImage("");
              setReady(false);
              setCameraFailed(false);
              setMenu("");
            }}
            style={{
              width: "100%",
              backgroundColor: c.filter,
              borderWidth: 4,
              borderColor: c.border,
              borderRadius: s(3),
              paddingVertical: s(3),
            }}
          >
            <FeedText color={c.text}>{a.t("post.retakePhoto")}</FeedText>
          </FeedButton>
        )}
        <View style={{ gap: s(2) }}>
          {label(a.t("post.caption"))}
          <TextInput
            testID="post-caption-input"
            accessibilityLabel={a.t("post.caption")}
            value={caption}
            onChangeText={setCaption}
            placeholder={a.t("post.writeSomething")}
            placeholderTextColor={neutral.gray400}
            multiline
            numberOfLines={3}
            onFocus={() => {
              setFocus("caption");
              setMenu("");
            }}
            onBlur={() => setFocus("")}
            style={[
              field,
              input("caption"),
              { minHeight: s(8) + 3 * s(5) + 8, textAlignVertical: "top" },
            ]}
          />
        </View>
        <View style={{ gap: s(2), zIndex: menu === "tag" ? 60 : 1 }}>
          {label(a.t("post.tagOptional"))}
          <View style={{ position: "relative" }}>
            <Pressable
              testID="post-tag-trigger"
              accessibilityRole="button"
              accessibilityState={{ expanded: menu === "tag" }}
              onPress={() => {
                Keyboard.dismiss();
                setMenu(menu === "tag" ? "" : "tag");
              }}
              style={{
                ...field,
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <FeedText color={c.text}>{tagLabel(tag, a.t)}</FeedText>
              <View
                style={{
                  transform: [{ rotate: menu === "tag" ? "180deg" : "0deg" }],
                }}
              >
                <EkiIcon name="chevron" size={s(5)} color={c.text} />
              </View>
            </Pressable>
            {menu === "tag" && (
              <View
                testID="post-tag-options"
                style={{ ...dropdown, top: "100%", marginTop: s(2) }}
              >
                {POST_TAGS.map((item, i) => (
                  <Pressable
                    key={item.key}
                    accessibilityRole="button"
                    onPress={() => {
                      a.play("ok");
                      setTag(item.value);
                      setMenu("");
                    }}
                    style={{
                      paddingHorizontal: s(5),
                      paddingVertical: s(4),
                      borderBottomWidth: i === POST_TAGS.length - 1 ? 0 : 2,
                      borderColor: c.border,
                    }}
                  >
                    <FeedText color={c.text}>
                      {a.t("post.tags." + item.key)}
                    </FeedText>
                  </Pressable>
                ))}
              </View>
            )}
          </View>
        </View>
        <View style={{ gap: s(2), zIndex: menu === "station" ? 60 : 0 }}>
          {label(a.t("post.stationOptional"))}
          <View style={{ position: "relative" }}>
            {menu === "station" && !!q.trim() && !stationId && (
              <View
                testID="post-station-search-results"
                style={{ ...dropdown, bottom: "100%", marginBottom: s(2) }}
              >
                <ScrollView
                  {...hiddenScrollIndicators}
                  nestedScrollEnabled
                  keyboardShouldPersistTaps="handled"
                  style={{ maxHeight: s(48) }}
                >
                  {!groups.length ? (
                    <View
                      style={{ paddingHorizontal: s(5), paddingVertical: s(4) }}
                    >
                      <FeedText utility="xs" color={neutral.gray400}>
                        {a.t("common.noResults")}
                      </FeedText>
                    </View>
                  ) : (
                    groups.map((group, i) =>
                      choice(
                        name(group.station, lang),
                        i,
                        groups.length,
                        () => {
                          setStation(group.station.id);
                          setQ(name(group.station, lang));
                          setMenu("");
                          Keyboard.dismiss();
                        },
                        <View style={{ flexDirection: "row", gap: s(1) }}>
                          {group.members.slice(0, 4).map((st, j) => (
                            <View
                              key={st.id + "-" + j}
                              style={{
                                width: s(3),
                                height: s(3),
                                borderWidth: 2,
                                borderRadius: 100,
                                borderColor: neutral.black,
                                backgroundColor:
                                  a.idx.lines.get(st.lineId)?.color ||
                                  neutral.black,
                              }}
                            />
                          ))}
                        </View>,
                      ),
                    )
                  )}
                </ScrollView>
              </View>
            )}
            <TextInput
              testID="post-station-search-input"
              accessibilityLabel={a.t("post.stationOptional")}
              value={q}
              placeholder={a.t("post.searchStation")}
              placeholderTextColor={neutral.gray400}
              autoCorrect={false}
              onFocus={() => {
                setFocus("station");
                setMenu("station");
              }}
              onBlur={() => setFocus("")}
              onChangeText={(v) => {
                setQ(v);
                setStation("");
                setMenu("station");
              }}
              style={[field, input("station")]}
            />
          </View>
        </View>
        {!!error && (
          <FeedText
            utility="xs"
            tracking="normal"
            color={colors.red}
            style={{ textAlign: "center" }}
          >
            {error}
          </FeedText>
        )}
        <FeedButton
          testID="submit-post-btn"
          onPress={publish}
          shadow={6}
          style={{
            width: "100%",
            marginTop: s(4),
            backgroundColor: colors.pink,
            borderWidth: 5,
            borderColor: neutral.black,
            borderRadius: s(4),
            paddingVertical: s(4),
          }}
        >
          <FeedText utility="2xl" color={neutral.black}>
            {a.t("post.postIt")}
          </FeedText>
        </FeedButton>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export function PostDetail({
  id,
  back,
  onStation,
  onChanged,
}: {
  id: string;
  back: () => void;
  onStation: (id: string) => void;
  onChanged?: () => void;
}) {
  const a = useApp(),
    [post, setPost] = useState<Post | null>(null),
    [comments, setComments] = useState<Comment[]>([]),
    [error, setError] = useState("");
  const backRef = useRef(back),
    changedRef = useRef(onChanged),
    closed = useRef(false);
  backRef.current = back;
  changedRef.current = onChanged;
  const closeDeleted = () => {
    if (closed.current) return;
    closed.current = true;
    changedRef.current?.();
    backRef.current();
  };
  const allowed =
    !!post &&
    !a.guest &&
    a.profileReady &&
    canViewPost(post.userId, a.uid, a.personal.friends);
  const ready = !!a.uid && !a.guest && a.profileReady;
  useEffect(() => {
    setPost(null);
    setError("");
    if (!db || !ready) return;
    let disposed = false;
    const stop = onSnapshot(
      social.postRef(id),
      (s) => {
        if (disposed) return;
        if (s.exists()) setPost(social.toPost(s));
        else if (!s.metadata.fromCache) {
          setPost(null);
          closeDeleted();
        }
      },
      (e) => {
        if (!disposed) setError(e.message);
      },
    );
    return () => {
      disposed = true;
      stop();
    };
  }, [id, a.uid, ready]);
  useEffect(() => {
    setComments([]);
    if (!db || !allowed) return;
    let disposed = false;
    const stop = onSnapshot(
      query(
        collection(social.postRef(id), "comments"),
        orderBy("timestamp", "asc"),
      ),
      (s) => {
        if (!disposed)
          setComments(
            s.docs.map((x) => {
              const d = x.data();
              return {
                id: x.id,
                userId: String(d.userId || ""),
                username: String(d.username || "Guest"),
                text: String(d.text || ""),
                timestamp: postTime(d.timestamp),
              };
            }),
          );
      },
      (e) => {
        if (!disposed) setError(e.message);
      },
    );
    return () => {
      disposed = true;
      stop();
    };
  }, [id, a.uid, allowed]);
  const send = async (text: string) => {
    if (a.guest) {
      a.setAuthOpen(true);
      return false;
    }
    if (!allowed) return false;
    await social.addComment(id, a.uid, a.personal.username, text);
    a.play("ok");
    onChanged?.();
    return true;
  };
  const remove = async (cid: string) => {
    if (!allowed) return;
    await social.deleteComment(id, cid);
    a.play("back");
    onChanged?.();
  };
  return (
    <PostDetailView
      post={allowed ? post : null}
      comments={allowed ? comments : []}
      back={back}
      onStation={onStation}
      onSend={send}
      onRemoveComment={remove}
      error={!ready || (post && !allowed) ? a.t("feed.postUnavailable") : error}
      onUpdate={(p) => {
        setPost(p);
        onChanged?.();
      }}
      onDelete={closeDeleted}
    />
  );
}
export function PostDetailView({
  post,
  comments,
  back,
  onStation,
  onSend,
  onRemoveComment,
  error = "",
  onUpdate,
  onDelete,
}: {
  post: Post | null;
  comments: Comment[];
  back: () => void;
  onStation: (id: string) => void;
  onSend: (text: string) => Promise<boolean>;
  onRemoveComment: (id: string) => Promise<void>;
  error?: string;
  onUpdate?: (p: Post) => void;
  onDelete?: (id: string) => void;
}) {
  const a = useApp(),
    lang = a.settings.lang,
    s = (n: number) => spacing(n, lang),
    c = feedColors(a.settings.dark, true),
    [text, setText] = useState(""),
    [focused, setFocused] = useState(false),
    [sendError, setSendError] = useState(""),
    [sending, setSending] = useState(false);
  const list = useRef<ScrollView>(null),
    autoScroll = useRef(false),
    sendingRef = useRef(false),
    count = useRef(-1);
  useEffect(() => {
    if (comments.length > count.current && comments.length > 0) {
      autoScroll.current = true;
      const timer = setTimeout(
        () => list.current?.scrollToEnd({ animated: false }),
        80,
      );
      count.current = comments.length;
      return () => clearTimeout(timer);
    }
    count.current = comments.length;
  }, [comments.length]);
  const send = async () => {
    const value = text.trim();
    if (!value || sendingRef.current) return;
    sendingRef.current = true;
    setSending(true);
    setSendError("");
    try {
      if (await onSend(value)) {
        setText("");
        autoScroll.current = true;
      }
    } catch (e: any) {
      setSendError(e.message || String(e));
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  };
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={{ flex: 1, backgroundColor: c.surface }}
    >
      <FeedRouteHeader title={a.t("post.post")} back={back} detail />
      <ScrollView
        {...hiddenScrollIndicators}
        ref={list}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => {
          if (autoScroll.current) {
            autoScroll.current = false;
            list.current?.scrollToEnd({ animated: false });
          }
        }}
        contentContainerStyle={{ paddingBottom: s(4) }}
      >
        <View
          style={{ padding: s(6), borderBottomWidth: 4, borderColor: c.border }}
        >
          {post ? (
            <PostCard
              post={post}
              detail
              onStation={onStation}
              onUpdate={onUpdate}
              onDelete={onDelete}
            />
          ) : error ? (
            <FeedText color={colors.red}>{error}</FeedText>
          ) : (
            <ActivityIndicator color={c.text} />
          )}
        </View>
        <View style={{ padding: s(6) }}>
          <View style={{ marginBottom: s(6) }}>
            <FeedText utility="xl" color={c.text}>
              {a.t("post.talk")}
            </FeedText>
          </View>
          <View style={{ gap: s(4) }}>
            {comments.map((comment) => (
              <View
                key={comment.id}
                style={{
                  borderWidth: 3,
                  borderColor: c.border,
                  backgroundColor: c.field,
                  padding: s(4),
                  borderRadius: s(4),
                  gap: s(1),
                }}
              >
                <View
                  style={{
                    flexDirection: "row",
                    flexWrap: "wrap",
                    alignItems: "center",
                    gap: s(2),
                    paddingRight: comment.userId === a.uid ? s(5) : 0,
                  }}
                >
                  <FeedText utility="sm" color={c.text} tracking="normal">
                    {comment.username}
                  </FeedText>
                  <FeedText size={9} tracking="widest" color={neutral.gray400}>
                    {formatTime(comment.timestamp)}
                  </FeedText>
                </View>
                <FeedText
                  utility="sm"
                  tracking="normal"
                  color={c.caption}
                  style={{ marginTop: s(1) }}
                >
                  {comment.text}
                </FeedText>
                {!!a.uid && comment.userId === a.uid && (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={a.t("feed.deleteCommentTitle")}
                    onPress={() =>
                      confirm(
                        a.t("feed.deleteCommentMessage"),
                        () => onRemoveComment(comment.id),
                        {
                          title: a.t("feed.deleteCommentTitle"),
                          confirmLabel: a.t("common.delete"),
                        },
                      )
                    }
                    style={{ position: "absolute", top: s(3), right: s(3) }}
                  >
                    <EkiIcon name="close" size={s(4)} color={neutral.gray400} />
                  </Pressable>
                )}
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
      <View
        testID="comment-composer"
        style={{
          borderTopWidth: 5,
          borderColor: c.border,
          padding: s(4),
          backgroundColor: c.surface,
          gap: s(2),
        }}
      >
        {!!sendError && (
          <FeedText utility="xs" color={colors.red}>
            {sendError}
          </FeedText>
        )}
        <View style={{ flexDirection: "row", alignItems: "center", gap: s(3) }}>
          <TextInput
            testID="comment-text-input"
            accessibilityLabel={a.t("post.saySomething")}
            value={text}
            onChangeText={setText}
            placeholder={a.t("post.saySomething")}
            placeholderTextColor={neutral.gray400}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onSubmitEditing={() => void send()}
            returnKeyType="send"
            style={{
              flex: 1,
              minWidth: 0,
              ...typeStyle(lang, "sm", { bold: true }),
              includeFontPadding: false,
              color: c.text,
              backgroundColor: focused
                ? a.settings.dark
                  ? neutral.slate700
                  : neutral.white
                : c.field,
              borderWidth: 4,
              borderColor: c.border,
              borderRadius: s(3),
              paddingHorizontal: s(4),
              paddingVertical: s(3),
            }}
          />
          <FeedButton
            testID="submit-comment-btn"
            onPress={send}
            disabled={sending || !post}
            style={{
              backgroundColor: colors.blue,
              borderWidth: 4,
              borderColor: neutral.black,
              borderRadius: s(3),
              paddingHorizontal: s(6),
              paddingVertical: s(3),
            }}
          >
            <FeedText color={neutral.black}>{a.t("post.send")}</FeedText>
          </FeedButton>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
