import { hiddenScrollIndicators } from "../theme/scrollbars";
import React, { useMemo, useState } from "react";
import { View, Pressable, ScrollView, TextInput, Text } from "react-native";
import { useApp } from "../state";
import { name, matches, type Station } from "../data/catalog";
import { Txt, colors, hardShadow, usePalette } from "./ui";
import { EkiIcon } from "./EkiIcon";
import { typeStyle, selectorStyles, spacing, neutral } from "../theme/original";
import { useStyleArea } from "../theme/scope";
export function PanelTitle({ children }: { children: React.ReactNode }) {
  const p = usePalette(),
    { settings } = useApp(),
    area = useStyleArea();
  return (
    <Text
      style={{
        ...typeStyle(settings.lang, "4xl", { bold: true, tracking: "tighter" }),
        textAlign: "left",
        color: p.heading,
        marginTop: 0,
        marginBottom: spacing(area === "profile" ? 6 : 4, settings.lang),
        includeFontPadding: false,
        alignSelf: "center",
        width: "100%",
      }}
    >
      {children}
    </Text>
  );
}
export function SearchField({
  value,
  onChangeText,
  placeholder,
  compact = false,
}: {
  value: string;
  onChangeText: (s: string) => void;
  placeholder: string;
  compact?: boolean;
}) {
  const p = usePalette(),
    { settings } = useApp();
  const css = selectorStyles(settings.dark);
  const search = compact ? css.stationSearch : css.listSearch;
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: search.backgroundColor,
        borderWidth: 3,
        borderColor: search.borderColor,
        borderRadius: 13,
        paddingHorizontal: 12,
        height: compact ? 40 : 48,
        gap: 9,
        ...(!compact ? hardShadow(p.shadow, 4) : {}),
      }}
    >
      <EkiIcon name="search" size={compact ? 17 : 21} color={neutral.black} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={search.placeholder}
        style={{
          flex: 1,
          minWidth: 0,
          ...typeStyle(settings.lang, "xs", { bold: true }),
          color: search.color,
          includeFontPadding: false,
          paddingVertical: 8,
        }}
        autoCorrect={false}
      />
      {!!value && (
        <Pressable onPress={() => onChangeText("")}>
          <EkiIcon name="close" size={19} color={p.text} />
        </Pressable>
      )}
    </View>
  );
}
export function SearchResults({
  q,
  onLine,
  onStation,
}: {
  q: string;
  onLine: (id: string) => void;
  onStation: (id: string) => void;
}) {
  const a = useApp(),
    p = usePalette(),
    area = useStyleArea(),
    [expanded, setExpanded] = useState("");
  const results = useMemo(() => {
    const groups = new Map<string, Station[]>();
    if (!q.trim()) return { lines: [], groups: [] };
    for (const s of a.catalog.stations) {
      if (!matches(q, s.nameEn, s.nameJa)) continue;
      const key = s.groupId || s.id;
      if (!groups.has(key)) {
        if (groups.size >= 15) continue;
        groups.set(key, []);
      }
      groups.get(key)!.push(s);
    }
    return {
      lines: a.catalog.lines
        .filter((l) => matches(q, l.nameEn, l.nameJa))
        .slice(0, 5),
      groups: [...groups.entries()],
    };
  }, [a.catalog, q]);
  if (!q.trim()) return null;
  const dot = (id: string) => (
    <View
      style={{
        width: 15,
        height: 15,
        borderRadius: 8,
        borderWidth: 2,
        borderColor: a.idx.lines.get(id)?.color || p.border,
        backgroundColor: "white",
      }}
    />
  );
  const dropdown =
    area === "list"
      ? selectorStyles(a.settings.dark).listDropdown
      : selectorStyles(a.settings.dark).searchResults;
  const row = {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 9,
    padding: 10,
    borderBottomWidth: 1,
    borderColor: p.input,
  };
  return (
    <ScrollView
      {...hiddenScrollIndicators}
      keyboardShouldPersistTaps="always"
      nestedScrollEnabled
      style={{
        maxHeight: 290,
        backgroundColor: dropdown.backgroundColor,
        borderWidth: 2,
        borderColor: dropdown.borderColor,
        borderRadius: 10,
        ...hardShadow(p.border, 4),
      }}
    >
      {results.lines.map((l) => (
        <Pressable key={l.id} style={row} onPress={() => onLine(l.id)}>
          {dot(l.id)}
          <Txt bold>{name(l, a.settings.lang)}</Txt>
        </Pressable>
      ))}
      {results.groups.map(([id, stations]) => (
        <View key={id}>
          <Pressable
            style={row}
            onPress={() =>
              stations.length === 1
                ? onStation(stations[0].id)
                : setExpanded(expanded === id ? "" : id)
            }
          >
            <View style={{ flex: 1 }}>
              <Txt bold>{name(stations[0], a.settings.lang)}</Txt>
            </View>
            <Txt size={12}>
              {stations.length > 1
                ? stations.length + " lines " + (expanded === id ? "▴" : "▾")
                : ""}
            </Txt>
          </Pressable>
          {expanded === id &&
            stations.map((s) => (
              <Pressable
                key={s.id}
                style={{ ...row, paddingLeft: 24 }}
                onPress={() => onStation(s.id)}
              >
                {dot(s.lineId)}
                <Txt>
                  {a.idx.lines.has(s.lineId)
                    ? name(a.idx.lines.get(s.lineId)!, a.settings.lang)
                    : s.lineId}
                </Txt>
              </Pressable>
            ))}
        </View>
      ))}
      {!results.lines.length && !results.groups.length && (
        <View style={{ padding: 12 }}>
          <Txt>{a.t("common.noResults")}</Txt>
        </View>
      )}
    </ScrollView>
  );
}
export function Segments({
  count,
  total,
  color = colors.green,
}: {
  count: number;
  total: number;
  color?: string;
}) {
  const p = usePalette();
  return (
    <View
      accessibilityLabel={count + " of " + total}
      style={{
        height: 8,
        flexDirection: "row",
        gap: Math.min(total, 100) > 45 ? 1 : 3,
      }}
    >
      {Array.from({ length: Math.min(100, Math.max(1, total)) }, (_, i) => (
        <View
          key={i}
          style={{
            flex: 1,
            backgroundColor:
              i < Math.ceil((count * Math.min(100, total)) / Math.max(total, 1))
                ? color
                : p.input,
            borderRadius: 3,
          }}
        />
      ))}
    </View>
  );
}
export function Fraction({
  count,
  total,
  color,
}: {
  count: number;
  total: number;
  color: string;
}) {
  const p = usePalette();
  return (
    <View
      style={{
        backgroundColor: p.card,
        borderWidth: 3,
        borderColor: p.border,
        borderRadius: 28,
        width: 56,
        height: 56,
        alignItems: "center",
        justifyContent: "center",
        flexDirection: "row",
        ...hardShadow(color, 3),
      }}
    >
      <Txt bold size={20}>
        {count}
      </Txt>
      <Txt muted size={13}>
        /
      </Txt>
      <Txt muted bold size={11}>
        {total}
      </Txt>
    </View>
  );
}
