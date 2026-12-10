import React, {
  useMemo,
  useState,
  useCallback,
  useEffect,
  useRef,
} from "react";
import { View, Pressable, Platform, Text } from "react-native";
import * as Location from "expo-location";
import { useApp } from "../state";
import { name } from "../data/catalog";
import { Txt, colors, notice, usePalette } from "../components/ui";
import { EkiIcon } from "../components/EkiIcon";
import { Segments } from "../components/OriginalUI";
import { confirm, hardShadow } from "../components/ui";
import RailMap from "../components/RailMap";
import { selectorStyles, spacing, typeStyle, neutral } from "../theme/original";
import { indexLayout, zoomForWidth } from "../theme/indexLayout";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MapSearch } from "../components/MapSearch";
import type { Region, Track, Point } from "../components/railMapTypes";
export const tokyo: Region = {
  latitude: 35.6325,
  longitude: 139.6525,
  latitudeDelta: 0.025,
  longitudeDelta: 0.025,
};
export function MapScreen({
  region,
  setRegion,
  filter,
  setFilter,
  onStation,
  onLine,
  openBook,
  locateRequest,
  focusStation,
  active,
}: {
  region: Region;
  setRegion: (r: Region) => void;
  filter: string;
  setFilter: (s: string) => void;
  onStation: (id: string) => void;
  onLine: (id: string) => void;
  openBook: () => void;
  locateRequest: number;
  focusStation: { id: string; nonce: number };
  active: boolean;
}) {
  const a = useApp(),
    p = usePalette("map"),
    [query, setQuery] = useState(""),
    [selected, setSelected] = useState(""),
    [selectedLine, setSelectedLine] = useState(""),
    [lineAnchor, setLineAnchor] = useState<Point | null>(null),
    [popupSize, setPopupSize] = useState({ width: 200, height: 130 }),
    [searchVisible, setSearchVisible] = useState(true),
    [size, setSize] = useState({ width: 400, height: 700 }),
    [location, setLocation] = useState<Point | null>(null);
  const insets = useSafeAreaInsets(),
    lang = a.settings.lang,
    s = (n: number) => spacing(n, lang),
    layout = indexLayout(
      lang,
      Platform.OS === "ios",
      insets.top,
      insets.bottom,
    );
  const zoom = zoomForWidth(size.width, region.longitudeDelta);
  const regionRef = useRef(region);
  regionRef.current = region;
  const watch = useRef<Location.LocationSubscription | null>(null),
    following = useRef(false);
  useEffect(
    () => () => {
      watch.current?.remove();
    },
    [],
  );
  const displayPoints = useMemo(() => {
    const groups = new Map<string, typeof a.catalog.stations>();
    for (const s of a.catalog.stations) {
      const k = s.latitude + " " + s.longitude;
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k)!.push(s);
    }
    const r = new Map<string, Point>();
    for (const g of groups.values()) {
      g.sort((a, b) => a.lineId.localeCompare(b.lineId));
      g.forEach((s, i) => {
        const angle = (i / g.length) * Math.PI * 2,
          radius = g.length > 1 ? 0.00015 : 0;
        r.set(s.id, {
          latitude: s.latitude + Math.cos(angle) * radius,
          longitude:
            s.longitude +
            (Math.sin(angle) * radius) / Math.cos((s.latitude * Math.PI) / 180),
        });
      });
    }
    return r;
  }, [a.catalog]);
  const select = useCallback((id: string) => {
      setSelected(id);
      setSelectedLine("");
      setQuery("");
    }, []),
    line = a.idx.lines.get(filter),
    station = a.idx.stations.get(selected),
    stationLine = station ? a.idx.lines.get(station.lineId) : undefined;
  const allTracks = useMemo(() => {
    const groups = new Map<
      string,
      {
        id: string;
        from: Point;
        to: Point;
        fromId: string;
        toId: string;
        reversed: boolean;
      }[]
    >();
    for (const j of a.catalog.joins) {
      const from = displayPoints.get(j.fromId),
        to = displayPoints.get(j.toId);
      if (!from || !to) continue;
      const key = (p: Point) =>
          p.latitude.toFixed(4) + "_" + p.longitude.toFixed(4),
        aKey = key(from),
        bKey = key(to),
        reversed = aKey > bKey,
        k = reversed ? bKey + "-" + aKey : aKey + "-" + bKey;
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k)!.push({
        id: j.lineId,
        from,
        to,
        fromId: j.fromId,
        toId: j.toId,
        reversed,
      });
    }
    const out: Track[] = [];
    for (const group of groups.values()) {
      group.sort((a, b) => a.id.localeCompare(b.id));
      group.forEach((t, i) => {
        const cos = Math.cos((t.from.latitude * Math.PI) / 180),
          angle =
            Math.atan2(
              t.to.latitude - t.from.latitude,
              (t.to.longitude - t.from.longitude) * cos,
            ) +
            Math.PI / 2,
          off = (i - (group.length - 1) / 2) * 0.00018 * (t.reversed ? -1 : 1);
        const offset = (p: Point) => ({
          latitude: p.latitude + Math.sin(angle) * off,
          longitude: p.longitude + (Math.cos(angle) * off) / cos,
        });
        out.push({
          id: t.id,
          color: a.idx.lines.get(t.id)?.color || "#000000",
          visited: false,
          points: [offset(t.from), offset(t.to)],
        });
      });
    }
    return out;
  }, [a.catalog.joins, a.idx, displayPoints]);
  const { stations, tracks } = useMemo(() => {
    const inBounds = (s: Point) =>
      Math.abs(s.latitude - region.latitude) < region.latitudeDelta * 0.75 &&
      Math.abs(s.longitude - region.longitude) < region.longitudeDelta * 0.75;
    const source = filter ? a.idx.byLine.get(filter) || [] : a.catalog.stations;
    const marked = source.filter(inBounds);
    const points =
      zoom >= 12
        ? marked
            .slice(0, 350)
            .map((s) => ({ ...s, ...displayPoints.get(s.id) }))
        : [];
    const tracks = allTracks
      .filter(
        (t) =>
          t.points.some(inBounds) ||
          (Math.min(...t.points.map((p) => p.latitude)) <=
            region.latitude + region.latitudeDelta * 0.75 &&
            Math.max(...t.points.map((p) => p.latitude)) >=
              region.latitude - region.latitudeDelta * 0.75 &&
            Math.min(...t.points.map((p) => p.longitude)) <=
              region.longitude + region.longitudeDelta * 0.75 &&
            Math.max(...t.points.map((p) => p.longitude)) >=
              region.longitude - region.longitudeDelta * 0.75),
      )
      .slice(0, 1200);
    return { stations: points, tracks };
  }, [
    region,
    filter,
    a.idx,
    a.catalog,
    a.visited,
    displayPoints,
    zoom,
    allTracks,
  ]);
  const locate = async () => {
    const result = await Location.requestForegroundPermissionsAsync();
    if (!result.granted) throw new Error("Location permission is required.");
    const r = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    const coord = {
      latitude: r.coords.latitude,
      longitude: r.coords.longitude,
    };
    following.current = true;
    setLocation(coord);
    setRegion({ ...coord, latitudeDelta: 0.025, longitudeDelta: 0.025 });
    watch.current?.remove();
    watch.current = await Location.watchPositionAsync(
      { accuracy: Location.Accuracy.Balanced, distanceInterval: 20 },
      (pos) => {
        const point = {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        };
        setLocation(point);
        if (following.current) setRegion({ ...regionRef.current, ...point });
      },
    );
  };
  useEffect(() => {
    if (locateRequest) void locate().catch((e) => notice(e.message));
  }, [locateRequest]);
  useEffect(() => {
    if (focusStation.nonce) {
      select(focusStation.id);
    }
  }, [focusStation.nonce]);
  const showLine = (id: string) => {
    following.current = false;
    const l = a.idx.lines.get(id);
    if (!l) return;
    setQuery("");
    setSelected("");
    setSelectedLine("");
    setFilter(id);
    const lineStations = a.idx.byLine.get(id) || [];
    const mid = lineStations[Math.floor(lineStations.length / 2)] || l;
    setRegion({
      ...region,
      latitude: mid.latitude,
      longitude: mid.longitude,
    });
  };
  const showStation = (id: string) => {
    following.current = false;
    const s = a.idx.stations.get(id);
    if (!s) return;
    setQuery("");
    setSelected("");
    setSelectedLine("");
    setFilter(s.lineId);
    setRegion({ ...region, latitude: s.latitude, longitude: s.longitude });
  };
  useEffect(() => {
    if (!active) {
      setSelected("");
      setSelectedLine("");
      setSearchVisible(false);
    }
  }, [active]);
  const popupLine = selectedLine ? a.idx.lines.get(selectedLine) : undefined;
  const popupStations = popupLine ? a.idx.byLine.get(popupLine.id) || [] : [];
  const count = popupStations.filter((st) => a.visited.has(st.id)).length;
  const anchor = station
    ? displayPoints.get(station.id) || station
    : popupLine
      ? lineAnchor || tracks.find((t) => t.id === popupLine.id)?.points[0]
      : undefined;
  const mercator = (lat: number) =>
    Math.log(
      Math.tan(
        Math.PI / 4 + (Math.max(-85, Math.min(85, lat)) * Math.PI) / 360,
      ),
    );
  const top = anchor
    ? ((mercator(region.latitude + region.latitudeDelta / 2) -
        mercator(anchor.latitude)) /
        (mercator(region.latitude + region.latitudeDelta / 2) -
          mercator(region.latitude - region.latitudeDelta / 2))) *
        size.height -
      popupSize.height -
      14
    : size.height / 2 - popupSize.height - 14;
  const left = anchor
    ? ((anchor.longitude - region.longitude) / region.longitudeDelta) *
        size.width +
      size.width / 2 -
      popupSize.width / 2
    : (size.width - popupSize.width) / 2;
  const tooltipColor = stationLine?.color || popupLine?.color || neutral.black;
  const tooltipBorder = popupLine ? tooltipColor : p.border;
  const hide = () => {
    setSelected("");
    setSelectedLine("");
  };
  const visit = async () => {
    if (station) {
      await a.toggle(station.id);
      hide();
    }
  };
  return (
    <View
      style={{ flex: 1 }}
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        setSize((old) =>
          old.width === width && old.height === height
            ? old
            : { width, height },
        );
      }}
    >
      <RailMap
        region={region}
        onRegion={setRegion}
        onUserDrag={() => {
          following.current = false;
        }}
        stations={stations}
        tracks={tracks}
        visited={a.visited}
        onStation={(id) => {
          a.play("ok");
          select(id);
          setSearchVisible(false);
        }}
        onLine={(id, point) => {
          setSelected("");
          setSelectedLine(id);
          setLineAnchor(point || null);
          setSearchVisible(false);
          a.play("ok");
        }}
        stationColors={Object.fromEntries(
          a.catalog.lines.map((l) => [l.id, l.color]),
        )}
        onMapPress={() => {
          setSelected("");
          setSelectedLine("");
          setSearchVisible(false);
        }}
        dark={a.settings.dark}
        zoom={zoom}
        location={location}
      />
      <View
        testID="top-bar"
        style={{
          position: "absolute",
          top: layout.topBarTop,
          width: "92%",
          maxWidth: layout.topBarMax,
          alignSelf: "center",
          zIndex: 20,
          flexDirection: "row",
          gap: s(3),
          alignItems: "center",
          paddingHorizontal: s(5),
          paddingVertical: s(4),
          borderRadius: 24,
          borderWidth: 4,
          ...selectorStyles(a.settings.dark).topBar,
        }}
      >
        <View style={{ flexShrink: 0 }}>
          <Txt bold utility="sm" leading="none" tracking="tighter">
            Eki Story
          </Txt>
          <Txt
            bold
            color={selectorStyles(a.settings.dark).versionText.color}
            size={10}
          >
            v1.0.5
          </Txt>
        </View>
        <MapSearch
          q={query}
          change={(v) => {
            setQuery(v);
            hide();
            setSearchVisible(true);
            if (!v.trim()) setFilter("");
          }}
          onLine={showLine}
          onStation={showStation}
          visible={active && searchVisible}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Stamp book"
          testID="stamp-book-btn"
          onPress={openBook}
          style={({ pressed }) => ({
            width: s(11),
            height: s(11),
            flexShrink: 0,
            alignItems: "center",
            justifyContent: "center",
            borderWidth: 3,
            borderColor: neutral.black,
            borderRadius: s(3),
            backgroundColor: colors.pink,
            ...(!pressed
              ? hardShadow(neutral.black, 4)
              : { transform: [{ translateX: 2 }, { translateY: 2 }] }),
          })}
        >
          <EkiIcon name="book" size={s(6)} color={neutral.black} />
        </Pressable>
      </View>
      {line && (
        <View
          testID="active-filter-pill"
          style={{
            position: "absolute",
            top: layout.filterTop,
            alignSelf: "center",
            zIndex: 20,
            flexDirection: "row",
            alignItems: "center",
            gap: s(2),
            backgroundColor: neutral.white,
            borderWidth: 3,
            borderColor: neutral.black,
            borderRadius: 100,
            paddingHorizontal: s(4),
            paddingVertical: s(2),
            ...hardShadow(neutral.black, 4),
          }}
        >
          <View
            style={{
              width: s(3),
              height: s(3),
              borderRadius: 100,
              borderWidth: 2,
              borderColor: neutral.black,
              backgroundColor: line.color,
            }}
          />
          <Txt bold utility="xs" tracking="tighter" color={neutral.black}>
            {name(line, lang)}
          </Txt>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Clear line filter"
            onPress={() => {
              a.play("back");
              setFilter("");
              hide();
            }}
            style={{
              marginLeft: s(2),
              width: s(6),
              height: s(6),
              borderWidth: 2,
              borderColor: neutral.black,
              borderRadius: 100,
              backgroundColor: neutral.gray100,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <EkiIcon name="close" size={s(4)} color={neutral.black} />
          </Pressable>
        </View>
      )}
      {active && (station || popupLine) && (
        <View
          testID="map-tooltip"
          onLayout={(e) => {
            const { width, height } = e.nativeEvent.layout;
            setPopupSize((old) =>
              old.width === width && old.height === height
                ? old
                : { width, height },
            );
          }}
          style={{
            position: "absolute",
            top,
            left,
            minWidth: 200,
            maxWidth: Math.max(200, size.width - 20),
            zIndex: 30,
            alignItems: "center",
          }}
        >
          <View
            style={{
              backgroundColor: p.card,
              borderColor: tooltipBorder,
              borderWidth: 4,
              padding: s(5),
              borderRadius: 24,
              alignItems: "center",
              minWidth: 200,
              ...hardShadow(tooltipColor, 10),
            }}
          >
            {station && (
              <View
                style={{
                  backgroundColor: tooltipColor,
                  borderRadius: 100,
                  borderWidth: 2,
                  borderColor: neutral.black,
                  paddingHorizontal: s(3),
                  paddingVertical: s(1),
                  marginBottom: s(2),
                }}
              >
                <Txt bold size={9} color={neutral.white} tracking="widest">
                  {stationLine ? name(stationLine, lang) : ""}
                </Txt>
              </View>
            )}
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: s(3),
                marginBottom: s(3),
              }}
            >
              <Text
                style={{
                  ...typeStyle(lang, "xl", {
                    bold: true,
                    tracking: "tight",
                    leading: "tight",
                  }),
                  color: p.text,
                  textAlign: "center",
                  flexShrink: 1,
                }}
              >
                {name((station || popupLine)!, lang)}
              </Text>
              {popupLine && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Open line details"
                  onPress={() => {
                    hide();
                    onLine(popupLine.id);
                  }}
                  style={{
                    width: s(14),
                    height: s(14),
                    borderRadius: 100,
                    borderWidth: 3,
                    borderColor: p.border,
                    backgroundColor: p.card,
                    alignItems: "center",
                    justifyContent: "center",
                    ...hardShadow(neutral.black, 3),
                  }}
                >
                  <View
                    style={{ flexDirection: "row", alignItems: "baseline" }}
                  >
                    <Txt bold italic utility="xl">
                      {count}
                    </Txt>
                    <Txt italic bold muted utility="base">
                      /
                    </Txt>
                    <Txt italic bold muted utility="xs">
                      {popupStations.length}
                    </Txt>
                  </View>
                </Pressable>
              )}
            </View>
            {popupLine && (
              <View style={{ width: "100%", marginBottom: s(3) }}>
                <Segments count={count} total={popupStations.length} />
              </View>
            )}
            {station && (
              <View
                style={{
                  flexDirection: "row",
                  gap: s(2),
                  alignItems: "center",
                  transform: [{ scale: 0.9 }],
                }}
              >
                <Pressable
                  accessibilityRole="button"
                  disabled={a.visited.has(station.id)}
                  onPress={() => void visit().catch((e) => notice(e.message))}
                  style={({ pressed }) => ({
                    backgroundColor: a.visited.has(station.id)
                      ? colors.green
                      : colors.blue,
                    borderWidth: 3,
                    borderColor: neutral.black,
                    paddingHorizontal: s(6),
                    paddingVertical: s(2),
                    borderRadius: s(4),
                    ...(!pressed ? hardShadow(neutral.black, 4) : {}),
                  })}
                >
                  <Txt color={neutral.black} bold utility="xs">
                    {a.visited.has(station.id)
                      ? a.t("map.visited")
                      : a.t("map.markAsVisited")}
                  </Txt>
                </Pressable>
                {a.visited.has(station.id) && (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Unmark station"
                    onPress={() =>
                      confirm(a.t("alerts.unmarkMsg"), visit, {
                        title: a.t("alerts.unmarkTitle"),
                        confirmLabel: lang === "ja" ? "解除" : "Unmark",
                      })
                    }
                    style={{
                      width: s(9),
                      height: s(9),
                      borderRadius: 100,
                      borderWidth: 3,
                      borderColor: neutral.black,
                      backgroundColor: colors.red,
                      alignItems: "center",
                      justifyContent: "center",
                      ...hardShadow(neutral.black, 4),
                    }}
                  >
                    <EkiIcon
                      name="close"
                      strokeWidth={4}
                      size={s(4)}
                      color={neutral.white}
                    />
                  </Pressable>
                )}
              </View>
            )}
            <View
              pointerEvents="none"
              style={{
                position: "absolute",
                bottom: -s(2.5),
                width: s(6),
                height: s(6),
                backgroundColor: p.card,
                borderRightWidth: 4,
                borderBottomWidth: 4,
                borderColor: tooltipBorder,
                transform: [{ rotate: "45deg" }],
              }}
            />
          </View>
        </View>
      )}
    </View>
  );
}
