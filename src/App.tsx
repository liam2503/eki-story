import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Easing,
  useWindowDimensions,
  BackHandler,
  Image,
  Pressable,
  View,
  Text,
  StyleSheet,
  Platform,
} from "react-native";
import {
  SafeAreaProvider,
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import {
  useFonts,
  Quantico_400Regular,
  Quantico_400Regular_Italic,
  Quantico_700Bold,
  Quantico_700Bold_Italic,
} from "@expo-google-fonts/quantico";
import { OriginalNav, type Tab } from "./components/OriginalNav";
import { Provider, useApp } from "./state";
import { MapScreen, tokyo } from "./screens/MapScreen";
import {
  LinesScreen,
  LineDetail,
  StationDetail,
} from "./screens/RailwayScreens";
import {
  StampBook,
  StampEditor,
  ModelEditor,
} from "./screens/CollectionsScreens";
import { FeedScreen, ComposeScreen, PostDetail } from "./screens/SocialScreens";
import { ProfileScreen } from "./screens/ProfileScreen";
import { AuthScreen } from "./screens/AccountScreens";
import { SettingsScreen } from "./screens/SettingsScreen";
import { Btn, Card, Sheet, Txt, colors, usePalette } from "./components/ui";
import type { Region } from "./components/railMapTypes";
import type { Station } from "./data/catalog";
import { StyleScope } from "./theme/scope";
import { panelTint, timing, type StyleArea, neutral } from "./theme/original";
import { indexLayout } from "./theme/indexLayout";
import { spacing, typeStyle } from "./theme/original";
import { OriginalDialogs } from "./components/OriginalDialogs";
import { syncDocumentTheme } from "./theme/document";

type Route =
  | { type: "line"; id: string; focusId?: string; tab?: "stations" | "models" }
  | { type: "stamp"; id: string; editing?: boolean }
  | { type: "station" | "post"; id: string }
  | { type: "model"; line: string; id?: string }
  | { type: "book" | "mine" }
  | { type: "compose"; image?: string; tag?: string; station?: string };
function Shell() {
  const a = useApp(),
    p = usePalette(),
    [tab, setTab] = useState<Tab>("map"),
    [feedRevision, setFeedRevision] = useState(0),
    [stack, setStack] = useState<Route[]>([]),
    [region, setRegion] = useState<Region>(tokyo),
    [filter, setFilter] = useState(""),
    [locateRequest, setLocateRequest] = useState(0),
    [focusStation, setFocusStation] = useState({ id: "", nonce: 0 });
  useEffect(() => {
    syncDocumentTheme(a.settings.lang, a.settings.dark);
  }, [a.settings.lang, a.settings.dark]);
  const [opened, setOpened] = useState<Set<Tab>>(new Set());
  const onTab = (id: Tab) => {
    if (id === "map") {
      a.play("ok");
      if (tab === "map") setLocateRequest((n) => n + 1);
      else {
        a.play("back");
        setTab("map");
      }
      return;
    }
    const next = tab === id ? "map" : id;
    setOpened((old) => new Set([...old, id]));
    a.play(next === "map" ? "back" : "slide");
    setTab(next);
  };
  const route = stack.at(-1),
    push = (r: Route) => {
      a.play("ok");
      setStack((s) => [...s, r]);
    },
    back = () => {
      a.play("back");
      setStack((s) => s.slice(0, -1));
    };
  useEffect(() => {
    if (Platform.OS === "web") return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (a.authOpen) {
        a.setAuthOpen(false);
        return true;
      }
      if (stack.length) {
        back();
        return true;
      }
      if (tab !== "map") {
        setTab("map");
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [stack, tab, a.authOpen]);
  const station = (id: string) => push({ type: "station", id }),
    line = (id: string, focusId?: string) =>
      push({ type: "line", id, focusId }),
    book = () => push({ type: "book" }),
    post = (id: string) => push({ type: "post", id }),
    compose = () => push({ type: "compose" });
  const showLine = (id: string, centerOnMidpoint = false) => {
    const l = a.idx.lines.get(id);
    if (l) {
      const stations = a.idx.byLine.get(id) || [];
      const mid = centerOnMidpoint
        ? stations[Math.floor(stations.length / 2)]
        : undefined;
      setRegion({
        latitude: mid?.latitude ?? l.latitude,
        longitude: mid?.longitude ?? l.longitude,
        latitudeDelta: 360 / 2 ** (l.zoom || 11),
        longitudeDelta: 360 / 2 ** (l.zoom || 11),
      });
      setFilter(id);
      setStack([]);
      setTab("map");
    }
  };
  const showStation = (s: Station) => {
    setRegion({
      latitude: s.latitude,
      longitude: s.longitude,
      latitudeDelta: 0.025,
      longitudeDelta: 0.025,
    });
    setFilter(s.lineId);
    setFocusStation((v) => ({ id: s.id, nonce: v.nonce + 1 }));
    setStack([]);
    setTab("map");
  };
  const refreshFeed = () => setFeedRevision((n) => n + 1);
  const showFeedStation = (id: string) => {
    const found = a.idx.stations.get(id);
    if (found) {
      setRegion((r) => ({
        ...r,
        latitude: found.latitude,
        longitude: found.longitude,
      }));
      setFilter(found.lineId);
      setStack([]);
      setTab("map");
    }
  };
  const share = (image: string, tag: string, station: string) =>
    setStack((s) => [...s, { type: "compose", image, tag, station }]);
  if (!a.ready) return <LoadingScreen />;
  const required = !a.local && !a.user,
    needsName =
      !!a.user &&
      !a.user.isAnonymous &&
      a.profileReady &&
      a.personal.username === "Guest";
  return (
    <View style={{ flex: 1, backgroundColor: p.bg }}>
      <StatusBar style={a.settings.dark ? "light" : "dark"} />
      {required || needsName ? (
        <AuthScreen required close={() => a.setAuthOpen(false)} />
      ) : (
        <>
          <View style={{ flex: 1 }}>
            <MapScreen
              region={region}
              setRegion={setRegion}
              filter={filter}
              setFilter={setFilter}
              onStation={station}
              onLine={(id) => {
                setOpened((old) => new Set([...old, "lines"]));
                setTab("lines");
                line(id);
              }}
              openBook={book}
              locateRequest={locateRequest}
              focusStation={focusStation}
              active={tab === "map" && !route}
            />
            {opened.has("lines") && (
              <SlidingPanel
                active={tab === "lines"}
                direction={1}
                color={colors.blue}
                area="list"
              >
                <LinesScreen
                  onLine={line}
                  onStation={(id) => {
                    const station = a.idx.stations.get(id);
                    if (station) line(station.lineId, id);
                  }}
                />
              </SlidingPanel>
            )}
            {opened.has("feed") && (
              <SlidingPanel
                active={tab === "feed"}
                direction={-1}
                color={colors.pink}
                area="feed"
              >
                <FeedScreen
                  onPost={post}
                  onCompose={compose}
                  reloadKey={feedRevision}
                  onStation={showFeedStation}
                />
              </SlidingPanel>
            )}
            {opened.has("profile") && (
              <SlidingPanel
                active={tab === "profile"}
                direction={1}
                color={colors.green}
                area="profile"
              >
                <ProfileScreen
                  active={tab === "profile"}
                  reloadKey={feedRevision}
                  onPost={post}
                  openAuth={() => a.setAuthOpen(true)}
                />
              </SlidingPanel>
            )}
            {opened.has("settings") && (
              <SlidingPanel
                active={tab === "settings"}
                direction={-1}
                color={colors.gray}
                area="settings"
              >
                <SettingsScreen />
              </SlidingPanel>
            )}
            {route && (
              <RouteOverlay
                key={route.type + ("id" in route ? route.id : "")}
                horizontal={
                  route.type === "line" ||
                  route.type === "post" ||
                  route.type === "station" ||
                  route.type === "mine"
                }
                duration={route.type === "line" ? 300 : 500}
                fullBleed={route.type === "book"}
              >
                <StyleScope
                  area={
                    route.type === "line"
                      ? "lineDetail"
                      : route.type === "stamp"
                        ? "stamp"
                        : route.type === "model"
                          ? "model"
                          : route.type === "mine"
                            ? "feed"
                            : "root"
                  }
                >
                  {route.type === "line" ? (
                    <LineDetail
                      key={route.id}
                      id={route.id}
                      focusId={route.focusId}
                      initialTab={route.tab}
                      onTabChange={(tab) =>
                        setStack((old) =>
                          old.map((r, i) =>
                            i === old.length - 1 && r.type === "line"
                              ? { ...r, tab }
                              : r,
                          ),
                        )
                      }
                      back={back}
                      onStation={(id) => {
                        const s = a.idx.stations.get(id);
                        if (s) showStation(s);
                      }}
                      onStamp={(id, editing) => {
                        setStack((old) =>
                          old.map((r, i) =>
                            i === old.length - 1 && r.type === "line"
                              ? { ...r, focusId: id }
                              : r,
                          ),
                        );
                        push({ type: "stamp", id, editing });
                      }}
                      onModel={(line, id) => push({ type: "model", line, id })}
                      onMap={(id) => showLine(id, true)}
                    />
                  ) : route.type === "station" ? (
                    <StationDetail
                      key={route.id}
                      id={route.id}
                      back={back}
                      onEdit={() =>
                        push({ type: "stamp", id: route.id, editing: true })
                      }
                      onLine={line}
                      onMap={showStation}
                    />
                  ) : route.type === "stamp" ? (
                    <StampEditor
                      key={route.id}
                      id={route.id}
                      editing={route.editing}
                      back={back}
                      onShare={share}
                    />
                  ) : route.type === "model" ? (
                    <ModelEditor
                      key={route.id || route.line}
                      lineId={route.line}
                      id={route.id}
                      back={back}
                      onShare={share}
                    />
                  ) : route.type === "book" ? (
                    <StampBook back={back} />
                  ) : route.type === "post" ? (
                    <PostDetail
                      key={route.id}
                      id={route.id}
                      back={back}
                      onStation={showFeedStation}
                      onChanged={refreshFeed}
                    />
                  ) : route.type === "compose" ? (
                    <ComposeScreen
                      back={back}
                      image={route.image}
                      tag={route.tag}
                      stationId={route.station}
                      onPublished={refreshFeed}
                    />
                  ) : (
                    <FeedScreen
                      mine
                      back={back}
                      onPost={post}
                      onCompose={compose}
                      reloadKey={feedRevision}
                      onStation={showFeedStation}
                    />
                  )}
                </StyleScope>
              </RouteOverlay>
            )}
            <OriginalNav tab={tab} onTab={onTab} />
          </View>
          {a.authOpen && (
            <RouteOverlay duration={500} fullBleed>
              <AuthScreen close={() => a.setAuthOpen(false)} />
            </RouteOverlay>
          )}
        </>
      )}
      <OriginalDialogs />
    </View>
  );
}
function SlidingPanel({
  children,
  active,
  direction,
  color,
  area,
}: {
  children: React.ReactNode;
  active: boolean;
  direction: number;
  color: string;
  area: StyleArea;
}) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions(),
    a = useApp(),
    position = useRef(new Animated.Value(direction * width)).current;
  const [visible, setVisible] = useState(active);
  const layout = indexLayout(
    a.settings.lang,
    Platform.OS === "ios",
    insets.top,
    insets.bottom,
  );
  useEffect(() => {
    if (active) setVisible(true);
    const animation = Animated.timing(position, {
      toValue: active ? 0 : direction * width,
      duration: timing.panel,
      easing: Easing.bezier(0.42, 0, 0.58, 1),
      useNativeDriver: Platform.OS !== "web",
    });
    animation.start(({ finished }) => {
      if (finished && !active) setVisible(false);
    });
    return () => animation.stop();
  }, [active, width, direction]);
  return (
    <Animated.View
      testID={"panel-" + area}
      pointerEvents={active ? "auto" : "none"}
      style={{
        position: "absolute",
        top: 0,
        bottom: 0,
        left: 0,
        right: 0,
        zIndex: 30,
        display: visible ? "flex" : "none",
        transform: [{ translateX: position }],
        backgroundColor: panelTint(color, a.settings.dark),
        [direction === 1 ? "borderLeftWidth" : "borderRightWidth"]: 8,
        borderColor: neutral.black,
        paddingTop: layout.panelTop,
        paddingHorizontal: layout.panelPadding,
        paddingBottom: layout.panelBottom,
        ...(Platform.OS === "web"
          ? ({ backdropFilter: "blur(12px)" } as any)
          : {}),
      }}
    >
      <View
        style={{
          flex: 1,
          width: "100%",
          maxWidth: layout.frameMax,
          alignSelf: "center",
        }}
      >
        <StyleScope area={area}>{children}</StyleScope>
      </View>
    </Animated.View>
  );
}
function LoadingScreen() {
  const a = useApp(),
    s = (n: number) => spacing(n, a.settings.lang);
  return (
    <View
      testID="app-loading-overlay"
      style={{
        flex: 1,
        backgroundColor: colors.blue,
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: s(6),
      }}
    >
      <View
        style={{
          backgroundColor: neutral.white,
          borderWidth: 5,
          borderColor: neutral.black,
          borderRadius: 32,
          padding: s(8),
          alignItems: "center",
          gap: s(6),
          boxShadow: "12px 12px 0px #000",
        }}
      >
        <ActivityIndicator color={neutral.black} size={s(16)} />
        <Text
          style={{
            ...typeStyle(a.settings.lang, "3xl", {
              bold: true,
              tracking: "tighter",
            }),
            color: neutral.black,
          }}
        >
          {a.t("common.loading")}
        </Text>
        <Text
          style={{
            ...typeStyle(a.settings.lang, "sm", {
              bold: true,
              tracking: "widest",
            }),
            color: neutral.gray500,
          }}
        >
          {a.t("map.fetchingData")}
        </Text>
      </View>
    </View>
  );
}
function RouteOverlay({
  children,
  horizontal = false,
  duration,
  fullBleed = false,
}: {
  children: React.ReactNode;
  horizontal?: boolean;
  duration: number;
  fullBleed?: boolean;
}) {
  const p = usePalette();
  const { width, height } = useWindowDimensions(),
    v = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    const anim = Animated.timing(v, {
      toValue: 0,
      duration,
      easing: Easing.bezier(0.42, 0, 0.58, 1),
      useNativeDriver: Platform.OS !== "web",
    });
    anim.start();
    return () => anim.stop();
  }, [duration, v]);
  return (
    <Animated.View
      style={{
        ...StyleSheet.absoluteFillObject,
        zIndex: 50,
        transform: horizontal
          ? [{ translateX: Animated.multiply(v, width) }]
          : [{ translateY: Animated.multiply(v, height) }],
      }}
    >
      {fullBleed ? (
        children
      ) : (
        <SafeAreaView style={{ flex: 1, backgroundColor: p.card }}>
          {children}
        </SafeAreaView>
      )}
    </Animated.View>
  );
}
export default function App() {
  const [fontsLoaded] = useFonts({
    Quantico_400Regular,
    Quantico_400Regular_Italic,
    Quantico_700Bold,
    Quantico_700Bold_Italic,
  });
  if (!fontsLoaded) return null;
  return (
    <SafeAreaProvider>
      <Provider>
        <Shell />
      </Provider>
    </SafeAreaProvider>
  );
}
