import { hiddenScrollIndicators } from "../theme/scrollbars";
import React, { useMemo, useState, useEffect } from "react";
import {
  View,
  Pressable,
  TextInput,
  ScrollView,
  Text,
  Platform,
} from "react-native";
import { useApp } from "../state";
import { matches, name, type Station } from "../data/catalog";
import { EkiIcon } from "./EkiIcon";
import {
  hardShadow,
  neutral,
  selectorStyles,
  spacing,
  typeStyle,
} from "../theme/original";
import { Txt } from "./ui";
export function MapSearch({
  q,
  change,
  onLine,
  onStation,
  visible,
}: {
  q: string;
  change: (q: string) => void;
  onLine: (id: string) => void;
  onStation: (id: string) => void;
  visible: boolean;
}) {
  const a = useApp(),
    lang = a.settings.lang,
    s = (n: number) => spacing(n, lang),
    css = selectorStyles(a.settings.dark),
    [expanded, setExpanded] = useState<Set<string>>(new Set()),
    [focused, setFocused] = useState(false);
  useEffect(() => setExpanded(new Set()), [q]);
  const result = useMemo(() => {
    if (!q.trim()) return { lines: [], groups: [] as [string, Station[]][] };
    const groups = new Map<string, Station[]>();
    for (const st of a.catalog.stations) {
      if (!matches(q, st.nameEn, st.nameJa)) continue;
      const key = st.groupId || st.id;
      if (!groups.has(key)) {
        if (groups.size >= 15) continue;
        groups.set(key, []);
      }
      groups.get(key)!.push(st);
    }
    return {
      lines: a.catalog.lines
        .filter((l) => matches(q, l.nameEn, l.nameJa))
        .slice(0, 5),
      groups: [...groups.entries()],
    };
  }, [q, a.catalog]);
  const lineName = (id: string) => {
    const l = a.idx.lines.get(id);
    return l ? name(l, lang) : id;
  };
  const lineColor = (id: string) => a.idx.lines.get(id)?.color || neutral.black;
  const dot = (id: string, filled = false) => (
    <View
      key={id}
      style={{
        width: s(filled ? 3 : 4),
        height: s(filled ? 3 : 4),
        borderRadius: 100,
        borderWidth: filled ? 2 : 3,
        borderColor: filled ? neutral.black : lineColor(id),
        backgroundColor: filled ? lineColor(id) : neutral.white,
      }}
    />
  );
  const row = {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: s(3),
    paddingHorizontal: s(5),
    paddingVertical: s(3),
  };
  const separator = { borderBottomWidth: 2, borderColor: neutral.black };
  const text = (value: string) => (
    <Text
      style={{
        ...typeStyle(lang, "xs", { bold: true }),
        color: css.topBarText.color,
        flexShrink: 1,
      }}
    >
      {value}
    </Text>
  );
  const choose = (fn: (id: string) => void, id: string) => {
    a.play("ok");
    fn(id);
  };
  return (
    <View
      style={{ flex: 1, minWidth: 0, zIndex: 2 }}
      testID="map-search-wrapper"
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          borderWidth: 3,
          borderColor: css.stationSearch.borderColor,
          backgroundColor:
            focused && !a.settings.dark
              ? neutral.white
              : css.stationSearch.backgroundColor,
          borderRadius: s(3),
          paddingLeft: s(3),
          paddingRight: s(3),
          gap: s(2),
        }}
      >
        <EkiIcon
          name="search"
          size={s(4)}
          strokeWidth={4}
          color={neutral.black}
        />
        <TextInput
          testID="station-search"
          value={q}
          onChangeText={change}
          placeholder={a.t("common.search")}
          placeholderTextColor={css.stationSearch.placeholder}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          autoCorrect={false}
          autoCapitalize="none"
          style={{
            flex: 1,
            minWidth: 0,
            paddingVertical: s(2),
            ...typeStyle(lang, "xs", { bold: true }),
            color: css.stationSearch.color,
            includeFontPadding: false,
            ...(Platform.OS === "web" ? ({ outlineStyle: "none" } as any) : {}),
          }}
        />
      </View>
      {visible && !!q.trim() && (
        <View
          testID="map-search-results"
          style={{
            position: "absolute",
            top: "100%",
            left: 0,
            right: 0,
            marginTop: s(2),
            backgroundColor: css.searchResults.backgroundColor,
            borderColor: css.searchResults.borderColor,
            borderWidth: 4,
            borderRadius: 20,
            ...hardShadow(neutral.black, 6),
            zIndex: 50,
          }}
        >
          <ScrollView
            {...hiddenScrollIndicators}
            keyboardShouldPersistTaps="always"
            nestedScrollEnabled
            style={{ maxHeight: s(72), borderRadius: 16 }}
          >
            {result.lines.map((l, i) => (
              <Pressable
                key={l.id}
                onPress={() => choose(onLine, l.id)}
                style={({ hovered }: any) => [
                  row,
                  (i < result.lines.length - 1 || result.groups.length > 0) &&
                    separator,
                  hovered && !a.settings.dark && { backgroundColor: "#f9fafb" },
                ]}
              >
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
                {text(name(l, lang))}
              </Pressable>
            ))}
            {result.groups.map(([id, stations], i) => (
              <View
                key={id}
                style={i < result.groups.length - 1 ? separator : undefined}
              >
                <Pressable
                  onPress={() => {
                    if (stations.length === 1)
                      choose(onStation, stations[0].id);
                    else {
                      a.play("slide");
                      setExpanded((old) => {
                        const next = new Set(old);
                        next.has(id) ? next.delete(id) : next.add(id);
                        return next;
                      });
                    }
                  }}
                  style={row}
                >
                  {stations.length === 1 ? (
                    dot(stations[0].lineId)
                  ) : (
                    <View
                      style={{
                        flexDirection: "row",
                        gap: s(1),
                        flexWrap: "wrap",
                        maxWidth: s(17),
                      }}
                    >
                      {stations.slice(0, 4).map((st, j) => (
                        <View key={st.id + "-" + j}>
                          {dot(st.lineId, true)}
                        </View>
                      ))}
                    </View>
                  )}
                  {text(name(stations[0], lang))}
                  <View style={{ marginLeft: "auto", flexShrink: 1 }}>
                    {stations.length > 1 ? (
                      <View
                        style={{
                          transform: [
                            { rotate: expanded.has(id) ? "180deg" : "0deg" },
                          ],
                        }}
                      >
                        <EkiIcon name="chevron" size={s(4)} />
                      </View>
                    ) : (
                      <Txt bold size={10} color={neutral.gray400}>
                        {lineName(stations[0].lineId)}
                      </Txt>
                    )}
                  </View>
                </Pressable>
                {expanded.has(id) && (
                  <View style={{ borderTopWidth: 2, borderColor: "#0003" }}>
                    {stations.map((st) => (
                      <Pressable
                        key={st.id}
                        style={{ ...row, gap: s(2), paddingVertical: s(2) }}
                        onPress={() => choose(onStation, st.id)}
                      >
                        {dot(st.lineId, true)}
                        <Txt bold size={10} color={css.topBarText.color}>
                          {lineName(st.lineId)}
                        </Txt>
                      </Pressable>
                    ))}
                  </View>
                )}
              </View>
            ))}
            {!result.lines.length && !result.groups.length && (
              <View style={{ paddingHorizontal: s(5), paddingVertical: s(4) }}>
                <Txt bold utility="xs" color={neutral.gray400}>
                  {a.t("common.noResults")}
                </Txt>
              </View>
            )}
          </ScrollView>
        </View>
      )}
    </View>
  );
}
