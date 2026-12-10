import { hiddenScrollIndicators } from "../theme/scrollbars";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  FlatList,
  BackHandler,
  Image,
  Pressable,
  View,
  Text,
  TextInput,
  ScrollView,
  Keyboard,
  useWindowDimensions,
  Platform,
  type ViewStyle,
  type TextStyle,
  type StyleProp,
  type PressableStateCallbackType,
  type LayoutChangeEvent,
} from "react-native";
import { useApp } from "../state";
import {
  name,
  progress,
  orderedStations,
  type Station,
  type Line,
} from "../data/catalog";
import { logos } from "../data/logos";
import {
  Btn,
  Card,
  Content,
  Head,
  Page,
  Txt,
  colors,
  usePalette,
  confirm,
  hardShadow,
} from "../components/ui";
import { PanelTitle } from "../components/OriginalUI";
import { EkiIcon } from "../components/EkiIcon";
import { spacing, typeStyle, neutral, type TextSize } from "../theme/original";
import { railwayColors, railwayLayout } from "../theme/railwayCollections";
import {
  collectedLines,
  companiesForPrefecture,
  railwaySearch,
  type CollectionTab,
} from "../data/railwayCollections";

function RailText({
  children,
  size = "base",
  color,
  tracking = "tight",
  numberOfLines,
  style,
}: {
  children: React.ReactNode;
  size?: TextSize;
  color?: string;
  tracking?: "tight" | "tighter" | "normal";
  numberOfLines?: number;
  style?: StyleProp<TextStyle>;
}) {
  const a = useApp(),
    c = railwayColors(a.settings.dark);
  return (
    <Text
      numberOfLines={numberOfLines}
      style={[
        {
          ...typeStyle(a.settings.lang, size, { bold: true, tracking }),
          color: color || c.text,
          includeFontPadding: false,
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}
function RailButton({
  children,
  onPress,
  style,
  label,
  testID,
  shadow = 4,
  shadowColor = neutral.black,
  hoverShift = false,
}: {
  children: React.ReactNode;
  onPress: () => void;
  style?: ViewStyle;
  label?: string;
  testID?: string;
  shadow?: number;
  shadowColor?: string;
  hoverShift?: boolean;
}) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={(state) => [
        style,
        state.pressed ||
        (hoverShift &&
          (state as PressableStateCallbackType & { hovered?: boolean }).hovered)
          ? {
              transform: [{ translateX: 2 }, { translateY: 2 }],
              boxShadow: "none",
            }
          : hardShadow(shadowColor, shadow),
      ]}
    >
      {children}
    </Pressable>
  );
}
function LineCard({ line, onPress }: { line: Line; onPress: () => void }) {
  const a = useApp(),
    lang = a.settings.lang,
    r = railwayLayout(lang),
    c = railwayColors(a.settings.dark),
    s = (n: number) => spacing(n, lang);
  const stations = a.idx.byLine.get(line.id) || [],
    total = line.total || stations.length,
    count = progress(stations, a.visited, a.personal.stamps);
  // Keep one segment per station; adapt gap for very large lines so segments remain visible.
  return (
    <RailButton
      testID={"line-card-" + line.id}
      onPress={onPress}
      hoverShift
      shadow={c.cardShadow}
      shadowColor={c.border}
      style={{
        backgroundColor: c.card,
        borderWidth: r.cardBorder,
        borderColor: c.border,
        borderRadius: r.cardRadius,
        padding: r.cardPadding,
        gap: r.cardGap,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: s(3) }}>
        <RailText
          size="lg"
          style={{
            flex: 1,
            ...typeStyle(lang, "lg", {
              bold: true,
              tracking: "tight",
              leading: "tight",
            }),
          }}
        >
          {name(line, lang)}
        </RailText>
        <View
          style={{
            width: r.fractionSize,
            height: r.fractionSize,
            borderWidth: 3,
            borderColor: c.border,
            borderRadius: 100,
            backgroundColor: c.card,
            alignItems: "center",
            justifyContent: "center",
            ...hardShadow(line.color, 3),
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "baseline",
              marginTop: s(0.5),
            }}
          >
            <RailText
              size="xl"
              style={{
                ...typeStyle(lang, "xl", {
                  bold: true,
                  italic: true,
                  leading: "none",
                }),
              }}
            >
              {count}
            </RailText>
            <RailText
              size="sm"
              style={{
                opacity: 0.4,
                marginHorizontal: s(0.5),
                ...typeStyle(lang, "sm", {
                  bold: true,
                  italic: true,
                  leading: "none",
                }),
              }}
            >
              /
            </RailText>
            <RailText
              size="xs"
              style={{
                opacity: 0.6,
                ...typeStyle(lang, "xs", {
                  bold: true,
                  italic: true,
                  leading: "none",
                }),
              }}
            >
              {total}
            </RailText>
          </View>
        </View>
      </View>
      <View
        accessibilityLabel={count + " of " + total}
        style={{
          flexDirection: "row",
          height: r.segmentHeight,
          gap:
            total <= 45
              ? r.segmentGap
              : Math.min(r.segmentGap, Math.max(0.5, 100 / Math.max(total, 1))),
          marginTop: s(1),
        }}
      >
        {Array.from({ length: total }, (_, i) => (
          <View
            key={i}
            style={{
              flex: 1,
              borderRadius: s(0.5),
              backgroundColor: i < count ? colors.green : c.segment,
            }}
          />
        ))}
      </View>
    </RailButton>
  );
}
export function LinesScreen({
  onLine,
  onStation,
}: {
  onLine: (id: string) => void;
  onStation: (id: string) => void;
}) {
  const a = useApp(),
    lang = a.settings.lang,
    c = railwayColors(a.settings.dark),
    r = railwayLayout(lang),
    s = (n: number) => spacing(n, lang),
    win = useWindowDimensions();
  const [pref, setPref] = useState(""),
    [company, setCompany] = useState(""),
    [q, setQ] = useState(""),
    [menu, setMenu] = useState<"pref" | "company" | "search" | "">(""),
    [focused, setFocused] = useState(false),
    [expanded, setExpanded] = useState<Set<string>>(new Set()),
    [anchors, setAnchors] = useState({ search: 0, filter: 0 }),
    [frameWidth, setFrameWidth] = useState(0);
  const scroll = useRef(0),
    list = useRef<FlatList<Line>>(null);
  const data = useMemo(
    () =>
      collectedLines(
        a.catalog,
        a.idx,
        a.visited,
        a.personal.stamps,
        a.personal.models,
        pref,
        company,
      ),
    [
      a.catalog,
      a.idx,
      a.visited,
      a.personal.stamps,
      a.personal.models,
      pref,
      company,
    ],
  );
  const companies = useMemo(
    () => companiesForPrefecture(a.catalog, a.idx, pref),
    [a.catalog, a.idx, pref],
  );
  const results = useMemo(() => railwaySearch(a.catalog, q), [a.catalog, q]);
  const close = () => {
    setMenu("");
    Keyboard.dismiss();
  };
  const select = (id: string, isStation = false) => {
    setQ("");
    close();
    setExpanded(new Set());
    isStation ? onStation(id) : onLine(id);
  };
  const anchor = (key: "search" | "filter") => (e: LayoutChangeEvent) => {
    const { y, height } = e.nativeEvent.layout;
    setAnchors((old) => ({ ...old, [key]: y + height }));
  };
  const selector = (kind: "pref" | "company", label: string, bg: string) => (
    <RailButton
      testID={"list-" + kind + "-selector"}
      label={label}
      onPress={() => {
        Keyboard.dismiss();
        a.play("slide");
        setMenu(menu === kind ? "" : kind);
      }}
      style={{
        flex: 1,
        minWidth: 0,
        height: r.selectorHeight,
        borderWidth: 4,
        borderColor: neutral.black,
        borderRadius: s(3),
        backgroundColor: bg,
        paddingLeft: s(4),
        paddingRight: s(8),
        justifyContent: "center",
      }}
    >
      <RailText
        color={neutral.black}
        numberOfLines={1}
        style={{ fontSize: 10, lineHeight: 14 }}
      >
        {label}
      </RailText>
    </RailButton>
  );
  const header = (
    <View
      style={{
        paddingTop: r.frameTop,
        gap: r.frameGap,
        paddingHorizontal: 2,
      }}
    >
      <View>
        <PanelTitle>{a.t("list.title")}</PanelTitle>
      </View>
      <View
        onLayout={anchor("search")}
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: s(3),
          paddingLeft: s(4),
          paddingRight: s(4),
          borderWidth: 4,
          borderColor: c.border,
          borderRadius: s(4),
          backgroundColor: c.card,
          ...(focused ? hardShadow(neutral.black, 6) : {}),
        }}
      >
        <EkiIcon
          name="search"
          size={s(4)}
          strokeWidth={4}
          color={neutral.black}
        />
        <TextInput
          testID="list-search-input"
          value={q}
          placeholder={a.t("list.searchPlaceholder")}
          placeholderTextColor={neutral.gray400}
          onFocus={() => {
            setFocused(true);
            if (q.trim()) setMenu("search");
          }}
          onBlur={() => setFocused(false)}
          onChangeText={(v) => {
            setQ(v);
            setExpanded(new Set());
            setMenu(v.trim() ? "search" : "");
          }}
          autoCorrect={false}
          style={{
            flex: 1,
            minWidth: 0,
            paddingVertical: s(3),
            ...typeStyle(lang, "xs", { bold: true }),
            color: c.text,
            includeFontPadding: false,
          }}
        />
      </View>
      <View
        onLayout={anchor("filter")}
        style={{ flexDirection: "row", gap: r.selectorGap }}
      >
        {selector(
          "pref",
          pref
            ? name(
                a.catalog.prefectures.find((x) => x.id === pref) || {
                  nameEn: pref,
                  nameJa: pref,
                },
                lang,
              )
            : a.t("list.allPrefectures"),
          colors.green,
        )}
        {selector(
          "company",
          company
            ? name(
                companies.find((x) => x.id === company) || {
                  nameEn: company,
                  nameJa: company,
                },
                lang,
              )
            : a.t("list.allCompanies"),
          colors.pink,
        )}
      </View>
    </View>
  );
  const row = (
    key: string,
    children: React.ReactNode,
    onPress: () => void,
    sub = false,
    last = false,
  ) => (
    <Pressable
      key={key}
      accessibilityRole="button"
      onPress={onPress}
      style={(state) => ({
        flexDirection: "row",
        alignItems: "center",
        gap: s(sub ? 2 : 4),
        paddingHorizontal: s(6),
        paddingVertical: s(sub ? 3 : 4),
        borderBottomWidth: last || sub ? 0 : 2,
        borderColor: c.border,
        backgroundColor: (
          state as PressableStateCallbackType & { hovered?: boolean }
        ).hovered
          ? c.dropdownHover
          : c.card,
      })}
    >
      {children}
    </Pressable>
  );
  const dot = (lineId: string, small = false) => (
    <View
      style={{
        width: s(small ? 3 : 4),
        height: s(small ? 3 : 4),
        borderRadius: 100,
        borderWidth: small ? 2 : 3,
        borderColor: small
          ? neutral.black
          : a.idx.lines.get(lineId)?.color || neutral.black,
        backgroundColor: small
          ? a.idx.lines.get(lineId)?.color || neutral.black
          : neutral.white,
      }}
    />
  );
  const items = menu === "pref" ? a.catalog.prefectures : companies;
  const menuWidth =
    menu === "search"
      ? Math.max(0, frameWidth - 4)
      : Math.min(
          win.width * 0.9,
          s(128),
          Math.max(0, frameWidth + 2 * r.framePadding),
        );
  return (
    <Page bg="transparent">
      <View
        testID="railway-list"
        style={{
          flex: 1,
          paddingHorizontal: Math.min(
            r.framePadding,
            win.width < 380 ? s(3) : r.framePadding,
          ),
        }}
        onLayout={(e) =>
          setFrameWidth(
            e.nativeEvent.layout.width -
              2 *
                Math.min(
                  r.framePadding,
                  win.width < 380 ? s(3) : r.framePadding,
                ),
          )
        }
      >
        <FlatList
          {...hiddenScrollIndicators}
          ref={list}
          data={data}
          keyExtractor={(l) => l.id}
          ListHeaderComponent={header}
          initialNumToRender={20}
          maxToRenderPerBatch={20}
          keyboardShouldPersistTaps="handled"
          scrollEventThrottle={16}
          onScroll={(e) => {
            scroll.current = e.nativeEvent.contentOffset.y;
          }}
          onScrollBeginDrag={close}
          contentContainerStyle={{
            paddingHorizontal: 2,
            paddingBottom: s(24),
            gap: r.frameGap,
          }}
          renderItem={({ item }) => (
            <LineCard line={item} onPress={() => select(item.id)} />
          )}
        />
        {!!menu && menuWidth > 0 && (
          <>
            <Pressable
              accessibilityLabel={a.t("common.cancel")}
              onPress={close}
              style={{
                position: "absolute",
                top: Math.max(
                  0,
                  anchors[menu === "search" ? "search" : "filter"] -
                    scroll.current,
                ),
                left: 0,
                right: 0,
                bottom: 0,
                zIndex: 5,
              }}
            />
            <View
              testID={
                menu === "search"
                  ? "list-search-dropdown"
                  : "list-" + menu + "-dropdown"
              }
              style={{
                position: "absolute",
                top:
                  Math.max(
                    0,
                    anchors[menu === "search" ? "search" : "filter"] -
                      scroll.current,
                  ) + s(2),
                width: menuWidth,
                alignSelf: "center",
                zIndex: 10,
                backgroundColor: c.card,
                borderWidth: 4,
                borderColor: c.border,
                borderRadius: 20,
                ...hardShadow(neutral.black, 6),
              }}
            >
              <ScrollView
                {...hiddenScrollIndicators}
                nestedScrollEnabled
                keyboardShouldPersistTaps="always"
                style={{
                  maxHeight: Math.max(
                    s(24),
                    Math.min(
                      menu === "search" ? s(72) : win.height * 0.6,
                      win.height -
                        anchors[menu === "search" ? "search" : "filter"] +
                        scroll.current -
                        s(24),
                    ),
                  ),
                  borderRadius: 16,
                }}
              >
                {menu === "search" ? (
                  <>
                    {results.lines.map((l) =>
                      row(
                        "l" + l.id,
                        <>
                          <View
                            style={{
                              width: s(10),
                              height: s(3),
                              borderWidth: 2,
                              borderColor: neutral.black,
                              borderRadius: 100,
                              backgroundColor: l.color,
                            }}
                          />
                          <RailText size="sm" style={{ flex: 1 }}>
                            {name(l, lang)}
                          </RailText>
                        </>,
                        () => select(l.id),
                      ),
                    )}
                    {results.groups.map(([id, stations], i) => {
                      const last = i === results.groups.length - 1,
                        single = stations.length === 1;
                      return (
                        <View key={id}>
                          {row(
                            "s" + id,
                            <>
                              {single ? (
                                dot(stations[0].lineId)
                              ) : (
                                <View
                                  style={{ flexDirection: "row", gap: s(1) }}
                                >
                                  {stations.slice(0, 4).map((st) => (
                                    <View key={st.id}>
                                      {dot(st.lineId, true)}
                                    </View>
                                  ))}
                                </View>
                              )}
                              <RailText size="sm" style={{ flex: 1 }}>
                                {name(stations[0], lang)}
                              </RailText>
                              {single ? (
                                <RailText
                                  color={c.muted}
                                  style={{
                                    fontSize: 10,
                                    maxWidth: "42%",
                                    textAlign: "right",
                                  }}
                                >
                                  {name(
                                    a.idx.lines.get(stations[0].lineId) || {
                                      nameEn: "",
                                      nameJa: "",
                                    },
                                    lang,
                                  )}
                                </RailText>
                              ) : (
                                <View
                                  style={{
                                    transform: [
                                      {
                                        rotate: expanded.has(id)
                                          ? "180deg"
                                          : "0deg",
                                      },
                                    ],
                                  }}
                                >
                                  <EkiIcon
                                    name="chevron"
                                    size={s(4)}
                                    color={c.text}
                                  />
                                </View>
                              )}
                            </>,
                            () => {
                              if (single) select(stations[0].id, true);
                              else {
                                a.play("slide");
                                setExpanded((old) => {
                                  const next = new Set(old);
                                  next.has(id) ? next.delete(id) : next.add(id);
                                  return next;
                                });
                              }
                            },
                            false,
                            last && !expanded.has(id),
                          )}
                          {!single && expanded.has(id) && (
                            <View
                              style={{
                                borderBottomWidth: last ? 0 : 2,
                                borderColor: c.border,
                              }}
                            >
                              {stations.map((st) =>
                                row(
                                  st.id,
                                  <>
                                    {dot(st.lineId, true)}
                                    <RailText size="xs" style={{ flex: 1 }}>
                                      {name(
                                        a.idx.lines.get(st.lineId) || {
                                          nameEn: st.lineId,
                                          nameJa: st.lineId,
                                        },
                                        lang,
                                      )}
                                    </RailText>
                                  </>,
                                  () => select(st.id, true),
                                  true,
                                ),
                              )}
                            </View>
                          )}
                        </View>
                      );
                    })}
                    {!results.lines.length && !results.groups.length && (
                      <View style={{ padding: s(4) }}>
                        <RailText size="sm" color={neutral.gray400}>
                          {a.t("common.noResults")}
                        </RailText>
                      </View>
                    )}
                  </>
                ) : (
                  [
                    {
                      id: "",
                      nameEn: a.t(
                        menu === "pref"
                          ? "list.allPrefectures"
                          : "list.allCompanies",
                      ),
                      nameJa: a.t(
                        menu === "pref"
                          ? "list.allPrefectures"
                          : "list.allCompanies",
                      ),
                    },
                    ...items,
                  ].map((item, i) =>
                    row(
                      item.id,
                      <>
                        {menu === "company" && (
                          <View style={{ width: s(10), height: s(10) }}>
                            {item.id &&
                            (logos[item.id] ||
                              ("logoUrl" in item && item.logoUrl)) ? (
                              <Image
                                source={
                                  logos[item.id] || {
                                    uri: String(
                                      "logoUrl" in item ? item.logoUrl : "",
                                    ),
                                  }
                                }
                                style={{ width: "100%", height: "100%" }}
                                resizeMode="contain"
                              />
                            ) : null}
                          </View>
                        )}
                        <RailText style={{ flex: 1 }}>
                          {name(item, lang)}
                        </RailText>
                      </>,
                      () => {
                        a.play("ok");
                        if (menu === "pref") {
                          setPref(item.id);
                          setCompany("");
                        } else setCompany(item.id);
                        close();
                        list.current?.scrollToOffset({
                          offset: 0,
                          animated: false,
                        });
                      },
                      false,
                      i === items.length,
                    ),
                  )
                )}
              </ScrollView>
            </View>
          </>
        )}
      </View>
    </Page>
  );
}

export function LineDetail({
  id,
  back,
  onStation,
  onStamp,
  onModel,
  onMap,
  focusId,
  initialTab = "stations",
  onTabChange,
}: {
  id: string;
  back: () => void;
  onStation: (id: string) => void;
  onStamp: (id: string, editing?: boolean) => void;
  onModel: (line: string, id?: string) => void;
  onMap: (id: string) => void;
  focusId?: string;
  initialTab?: CollectionTab;
  onTabChange?: (tab: CollectionTab) => void;
}) {
  const a = useApp(),
    lang = a.settings.lang,
    c = railwayColors(a.settings.dark),
    r = railwayLayout(lang),
    s = (n: number) => spacing(n, lang);
  const l = a.idx.lines.get(id),
    stations = useMemo(() => orderedStations(id, a.idx), [id, a.idx]);
  const [tab, setTab] = useState<CollectionTab>(initialTab),
    [highlight, setHighlight] = useState(focusId || ""),
    [preview, setPreview] = useState<{
      kind: "stamp" | "model";
      id: string;
    } | null>(null);
  const scroll = useRef<ScrollView>(null),
    viewport = useRef(0),
    target = useRef<{ y: number; height: number } | null>(null),
    didScroll = useRef(false),
    timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const focus = () => {
    if (
      didScroll.current ||
      !focusId ||
      !target.current ||
      !viewport.current ||
      tab !== "stations"
    )
      return;
    didScroll.current = true;
    const { y, height } = target.current;
    scroll.current?.scrollTo({
      y: Math.max(0, y + height / 2 - viewport.current / 2),
      animated: true,
    });
    setHighlight(focusId);
    timer.current = setTimeout(() => setHighlight(""), 1350);
  };
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  useEffect(() => {
    if (!preview || Platform.OS === "web") return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      a.play("back");
      setPreview(null);
      return true;
    });
    return () => sub.remove();
  }, [preview]);
  const models = Object.entries(a.personal.models).filter(
    ([, m]) => String(m.line_id) === id,
  );
  if (!l)
    return (
      <Page>
        <Head title={a.t("common.noResults")} back={back} />
      </Page>
    );
  const total = l.total || stations.length,
    n = progress(stations, a.visited, a.personal.stamps);
  const stationPreview =
      preview?.kind === "stamp" ? a.personal.stamps[preview.id] : undefined,
    modelPreview =
      preview?.kind === "model" ? a.personal.models[preview.id] : undefined;
  return (
    <Page bg={c.detailBg}>
      <View testID="line-detail" style={{ flex: 1 }}>
        <View
          style={{
            paddingHorizontal: s(6),
            paddingVertical: s(6),
            borderBottomWidth: 4,
            borderColor: c.detailBorder,
            backgroundColor: c.card,
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              marginBottom: s(4),
            }}
          >
            <RailButton
              label={a.t("common.cancel")}
              onPress={back}
              shadowColor={c.detailBorder}
              style={{
                width: s(12),
                height: s(12),
                borderRadius: 100,
                borderWidth: 3,
                borderColor: c.detailBorder,
                backgroundColor: c.card,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <EkiIcon name="back" size={s(6)} strokeWidth={4} color={c.text} />
            </RailButton>
            <Pressable
              testID="detail-line-name"
              accessibilityRole="button"
              onPress={() => {
                a.play("slide");
                onMap(id);
              }}
              style={{ flex: 1, minWidth: 0, marginLeft: s(4) }}
            >
              <RailText size="2xl" tracking="tighter" numberOfLines={1}>
                {name(l, lang)}
              </RailText>
            </Pressable>
            <RailText
              size="2xl"
              style={{
                marginLeft: s(2),
                ...typeStyle(lang, "2xl", { bold: true, italic: true }),
              }}
            >
              {n}/{total}
            </RailText>
          </View>
          <View
            style={{
              height: s(4),
              borderWidth: 3,
              borderColor: c.detailBorder,
              borderRadius: 100,
              backgroundColor: a.settings.dark ? c.card : neutral.gray100,
              overflow: "hidden",
            }}
          >
            <View
              testID="detail-progress-bar"
              style={{
                height: "100%",
                width: `${total ? Math.min(100, (n / total) * 100) : 0}%`,
                backgroundColor: l.color || neutral.black,
              }}
            />
          </View>
        </View>
        <View
          style={{
            flexDirection: "row",
            borderBottomWidth: 4,
            borderColor: c.detailBorder,
          }}
        >
          {(["stations", "models"] as const).map((t) => (
            <Pressable
              key={t}
              testID={"tab-" + t}
              accessibilityRole="tab"
              accessibilityState={{ selected: tab === t }}
              onPress={() => {
                a.play("slide");
                setTab(t);
                onTabChange?.(t);
              }}
              style={{
                flex: 1,
                alignItems: "center",
                paddingVertical: s(4),
                borderRightWidth: t === "stations" ? 4 : 0,
                borderColor: c.detailBorder,
                backgroundColor:
                  t === tab
                    ? colors.green
                    : a.settings.dark
                      ? c.card
                      : neutral.gray100,
              }}
            >
              <RailText size="xs" color={t === tab ? neutral.black : c.muted}>
                {a.t(t === "stations" ? "profile.stations" : "camera.newModel")}
              </RailText>
            </Pressable>
          ))}
        </View>
        {tab === "stations" ? (
          <ScrollView
            {...hiddenScrollIndicators}
            ref={scroll}
            testID="detail-stations-list"
            onLayout={(e) => {
              viewport.current = e.nativeEvent.layout.height;
              focus();
            }}
            contentContainerStyle={{
              padding: r.detailPadding,
              paddingBottom: s(10),
            }}
          >
            {stations.map((st, i) => {
              const stamp = a.personal.stamps[st.id],
                visited = a.visited.has(st.id) || !!stamp,
                first = i === 0,
                last = i === stations.length - 1,
                center = r.stationDotTop + r.stationDot / 2;
              return (
                <View
                  key={st.id}
                  onLayout={(e) => {
                    if (st.id === focusId) {
                      target.current = e.nativeEvent.layout;
                      focus();
                    }
                  }}
                  style={{
                    flexDirection: "row",
                    gap: r.stationGap,
                    marginLeft: s(1),
                    paddingBottom: last ? 0 : r.stationRowGap,
                  }}
                >
                  <View
                    style={{
                      width: r.stationDot,
                      alignItems: "center",
                      position: "relative",
                    }}
                  >
                    {(!first || !last) && (
                      <View
                        pointerEvents="none"
                        style={{
                          position: "absolute",
                          width: r.trackWidth,
                          top: first ? center : 0,
                          bottom: last ? undefined : -r.stationRowGap,
                          height: last ? center : undefined,
                          backgroundColor: l.color || neutral.gray600,
                          borderTopLeftRadius: first ? r.trackWidth : 0,
                          borderTopRightRadius: first ? r.trackWidth : 0,
                          borderBottomLeftRadius: last ? r.trackWidth : 0,
                          borderBottomRightRadius: last ? r.trackWidth : 0,
                        }}
                      />
                    )}
                    <View
                      testID={"station-dot-" + st.id}
                      accessibilityLabel={
                        visited ? a.t("map.visited") : a.t("map.markAsVisited")
                      }
                      style={{
                        width: r.stationDot,
                        height: r.stationDot,
                        marginTop: r.stationDotTop,
                        borderWidth: 4,
                        borderColor: c.detailBorder,
                        borderRadius: 100,
                        backgroundColor: visited ? colors.green : neutral.white,
                        ...hardShadow(neutral.black, 3),
                      }}
                    />
                  </View>
                  <View style={{ flex: 1, minWidth: 0, gap: s(2) }}>
                    <Pressable
                      testID={"station-name-" + st.id}
                      accessibilityRole="button"
                      onPress={() => {
                        a.play("slide");
                        onStation(st.id);
                      }}
                      style={{ paddingTop: s(2) }}
                    >
                      <RailText
                        size="xl"
                        color={highlight === st.id ? "#ff4081" : c.text}
                      >
                        {name(st, lang)}
                      </RailText>
                    </Pressable>
                    <RailButton
                      testID={"add-stamp-" + st.id}
                      onPress={() => onStamp(st.id, false)}
                      style={{
                        alignSelf: "flex-start",
                        marginTop: s(1),
                        backgroundColor: c.card,
                        borderWidth: 3,
                        borderColor: c.detailBorder,
                        borderRadius: s(3),
                        paddingHorizontal: s(4),
                        paddingVertical: s(2),
                      }}
                    >
                      <RailText style={{ fontSize: 10, lineHeight: 15 }}>
                        + {a.t("camera.newStamp")}
                      </RailText>
                    </RailButton>
                    {!!stamp && (
                      <Pressable
                        testID={"stamp-preview-" + st.id}
                        accessibilityRole="button"
                        onPress={() => {
                          a.play("slide");
                          setPreview({ kind: "stamp", id: st.id });
                        }}
                        style={{
                          alignSelf: "flex-start",
                          marginTop: s(4),
                          marginBottom: s(2),
                        }}
                      >
                        <Image
                          source={{ uri: stamp.image }}
                          style={{
                            width: r.stampSize,
                            height: r.stampSize,
                            borderWidth: 4,
                            borderColor: c.detailBorder,
                            borderRadius: 20,
                            backgroundColor: c.card,
                            transform: [{ rotate: "-2deg" }],
                            ...hardShadow(neutral.black, 4),
                          }}
                          resizeMode="cover"
                        />
                      </Pressable>
                    )}
                  </View>
                </View>
              );
            })}
          </ScrollView>
        ) : (
          <ScrollView
            {...hiddenScrollIndicators}
            testID="detail-models-list"
            contentContainerStyle={{
              padding: r.detailPadding,
              gap: r.modelGap,
            }}
          >
            <RailButton
              testID="add-model-btn"
              onPress={() => onModel(id)}
              shadow={6}
              style={{
                backgroundColor: c.card,
                borderWidth: 4,
                borderColor: c.detailBorder,
                borderRadius: 20,
                paddingHorizontal: s(6),
                paddingVertical: s(4),
                alignItems: "center",
                marginBottom: s(4),
              }}
            >
              <RailText size="lg">+ {a.t("camera.newModel")}</RailText>
            </RailButton>
            {Array.from({ length: Math.ceil(models.length / 2) }, (_, row) => (
              <View key={row} style={{ flexDirection: "row", gap: r.modelGap }}>
                {models.slice(row * 2, row * 2 + 2).map(([mid, m]) => (
                  <Pressable
                    key={mid}
                    testID={"model-preview-" + mid}
                    accessibilityRole="button"
                    onPress={() => {
                      a.play("slide");
                      setPreview({ kind: "model", id: mid });
                    }}
                    style={{
                      flex: 1,
                      minWidth: 0,
                      alignItems: "center",
                      gap: s(2),
                    }}
                  >
                    <Image
                      source={{ uri: m.image }}
                      resizeMode="cover"
                      style={{
                        width: "100%",
                        aspectRatio: 1,
                        borderWidth: 4,
                        borderColor: c.detailBorder,
                        borderRadius: 20,
                        backgroundColor: c.card,
                        ...hardShadow(neutral.black, 4),
                      }}
                    />
                    <RailText
                      numberOfLines={1}
                      style={{
                        fontSize: 10,
                        lineHeight: 15,
                        textAlign: "center",
                        width: "100%",
                        paddingHorizontal: s(1),
                      }}
                    >
                      {m.name || a.t("common.unknown")}
                    </RailText>
                  </Pressable>
                ))}
                {models.length % 2 === 1 &&
                  row === Math.floor(models.length / 2) && (
                    <View style={{ flex: 1 }} />
                  )}
              </View>
            ))}
          </ScrollView>
        )}
        {!!preview && (stationPreview || modelPreview) && (
          <CollectionPreview
            image={(stationPreview || modelPreview)!.image}
            timestamp={(stationPreview || modelPreview)!.timestamp}
            title={
              modelPreview
                ? modelPreview.name || a.t("common.unknown")
                : undefined
            }
            kind={preview.kind}
            back={() => {
              a.play("back");
              setPreview(null);
            }}
            edit={() => {
              setPreview(null);
              preview.kind === "stamp"
                ? onStamp(preview.id, true)
                : onModel(id, preview.id);
            }}
            remove={async () => {
              if (preview.kind === "stamp") await a.stamp(preview.id, null);
              else await a.model(preview.id, null);
              a.play("back");
              setPreview(null);
            }}
          />
        )}
      </View>
    </Page>
  );
}
function CollectionPreview({
  image,
  timestamp,
  title,
  kind,
  back,
  edit,
  remove,
}: {
  image: string;
  timestamp: number;
  title?: string;
  kind: "stamp" | "model";
  back: () => void;
  edit: () => void;
  remove: () => Promise<void>;
}) {
  const a = useApp(),
    lang = a.settings.lang,
    s = (n: number) => spacing(n, lang),
    win = useWindowDimensions(),
    r = railwayLayout(lang);
  const [aspect, setAspect] = useState(1);
  useEffect(() => {
    let active = true;
    Image.getSize(
      image,
      (w, h) => {
        if (active && w > 0 && h > 0) setAspect(w / h);
      },
      () => {},
    );
    return () => {
      active = false;
    };
  }, [image]);
  const imageWidth = Math.min(
    win.width - s(12),
    r.previewMax,
    Math.max(1, win.height * 0.6 * aspect),
    Math.max(1, (win.height - s(title ? 49 : 39)) * aspect),
  );
  const deleteKey = kind === "stamp" ? "deleteStamp" : "deleteModel";
  return (
    <View
      testID={"collection-" + kind + "-preview"}
      accessibilityViewIsModal
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 100,
        backgroundColor: "rgba(0,0,0,.8)",
        padding: s(6),
        justifyContent: "center",
        alignItems: "center",
        ...(Platform.OS === "web"
          ? ({ backdropFilter: "blur(4px)" } as any)
          : {}),
      }}
    >
      <RailButton
        label={a.t("common.cancel")}
        onPress={back}
        style={{
          position: "absolute",
          top: s(8),
          right: s(6),
          width: s(12),
          height: s(12),
          borderRadius: 100,
          borderWidth: 3,
          borderColor: neutral.black,
          backgroundColor: neutral.white,
          alignItems: "center",
          justifyContent: "center",
          zIndex: 2,
        }}
      >
        <EkiIcon
          name="close"
          size={s(6)}
          strokeWidth={4}
          color={neutral.black}
        />
      </RailButton>
      <View
        style={{
          width: "100%",
          maxWidth: r.previewMax,
          alignItems: "center",
          gap: s(6),
          marginTop: s(8),
        }}
      >
        <Image
          source={{ uri: image }}
          resizeMode="contain"
          style={{
            width: imageWidth,
            height: imageWidth / aspect,
            borderWidth: 5,
            borderColor: neutral.black,
            borderRadius: 24,
            backgroundColor: neutral.white,
            ...hardShadow(neutral.black, 8),
          }}
        />
        {!!title && (
          <RailText
            size="2xl"
            tracking="tighter"
            color={neutral.white}
            style={{ textAlign: "center", marginTop: s(2) }}
          >
            {title}
          </RailText>
        )}
        {!!timestamp && (
          <RailText
            size="sm"
            color={neutral.white}
            style={{ letterSpacing: s(0.35), textAlign: "center" }}
          >
            {a.t(kind === "stamp" ? "book.dateStamped" : "camera.dateAdded")}{" "}
            {new Date(timestamp).toLocaleDateString(
              lang === "ja" ? "ja-JP" : "en-US",
            )}
          </RailText>
        )}
        <View style={{ flexDirection: "row", gap: s(4), width: "100%" }}>
          <RailButton
            onPress={edit}
            shadow={6}
            style={{
              flex: 1,
              backgroundColor: colors.blue,
              borderWidth: 4,
              borderColor: neutral.black,
              borderRadius: s(3),
              paddingVertical: s(3),
              alignItems: "center",
            }}
          >
            <RailText size="xl" color={neutral.black} tracking="tighter">
              {a.t("common.edit")}
            </RailText>
          </RailButton>
          <RailButton
            onPress={() =>
              confirm(a.t("alerts." + deleteKey + "Msg"), remove, {
                title: a.t("alerts." + deleteKey + "Title"),
                confirmLabel: a.t("common.delete"),
                icon: "trash",
              })
            }
            shadow={6}
            style={{
              flex: 1,
              backgroundColor: colors.red,
              borderWidth: 4,
              borderColor: neutral.black,
              borderRadius: s(3),
              paddingVertical: s(3),
              alignItems: "center",
            }}
          >
            <RailText size="xl" color={neutral.white} tracking="tighter">
              {a.t("common.delete")}
            </RailText>
          </RailButton>
        </View>
      </View>
    </View>
  );
}
export function StationDetail({
  id,
  back,
  onEdit,
  onLine,
  onMap,
}: {
  id: string;
  back: () => void;
  onEdit: () => void;
  onLine: (id: string) => void;
  onMap: (s: Station) => void;
}) {
  const a = useApp(),
    s = a.idx.stations.get(id),
    stamp = a.personal.stamps[id];
  if (!s)
    return (
      <Page>
        <Head title="Station not found" back={back} />
      </Page>
    );
  const line = a.idx.lines.get(s.lineId);
  if (stamp)
    return (
      <View style={{ flex: 1 }}>
        <CollectionPreview
          image={stamp.image}
          timestamp={stamp.timestamp}
          kind="stamp"
          back={back}
          edit={onEdit}
          remove={async () => {
            await a.stamp(id, null);
            back();
          }}
        />
      </View>
    );

  return (
    <Page>
      <Head title={name(s, a.settings.lang)} back={back} />
      <Content>
        <Card>
          <Txt size={22} bold>
            {name(s, a.settings.lang)}
          </Txt>
          <Txt muted>
            {s.nameEn} / {s.nameJa}
          </Txt>
          <Txt>{s.address}</Txt>
          {line && (
            <Btn onPress={() => onLine(line.id)}>
              {name(line, a.settings.lang)}
            </Btn>
          )}
          <Btn bg={colors.blue} onPress={() => onMap(s)}>
            Show on map
          </Btn>
          <Btn
            bg={a.visited.has(id) ? colors.green : undefined}
            onPress={() => a.toggle(id)}
          >
            {a.visited.has(id) ? a.t("map.visited") : a.t("map.markAsVisited")}
          </Btn>
        </Card>
        <Card>
          <Txt size={18} bold>
            {a.t("profile.stamps")}
          </Txt>
          <Btn bg={colors.pink} onPress={onEdit}>
            {a.t("camera.newStamp")}
          </Btn>
        </Card>
        <Card>
          <Txt bold>Other lines at this station</Txt>
          {a.catalog.stations
            .filter(
              (x) => x.groupId && x.groupId === s.groupId && x.id !== s.id,
            )
            .map((x) => (
              <Btn key={x.id} onPress={() => onLine(x.lineId)}>
                {a.idx.lines.has(x.lineId)
                  ? name(a.idx.lines.get(x.lineId)!, a.settings.lang)
                  : x.nameEn}
              </Btn>
            ))}
        </Card>
      </Content>
    </Page>
  );
}
