import React from "react";
import { View, Pressable, Platform, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, hardShadow } from "./ui";
import { EkiIcon, type EkiIconName } from "./EkiIcon";
import { useApp } from "../state";
import { selectorStyles, spacing, neutral } from "../theme/original";
import { indexLayout } from "../theme/indexLayout";
export type Tab = "map" | "feed" | "lines" | "profile" | "settings";
export function OriginalNav({
  tab,
  onTab,
}: {
  tab: Tab;
  onTab: (id: Tab) => void;
}) {
  const a = useApp(),
    { width } = useWindowDimensions(),
    insets = useSafeAreaInsets();
  const lang = a.settings.lang,
    s = (n: number) => spacing(n, lang),
    css = selectorStyles(a.settings.dark);
  const layout = indexLayout(
    lang,
    Platform.OS === "ios",
    insets.top,
    insets.bottom,
  );
  // The HTML has overlapping corner buttons intentionally. Keep central cluster centered.
  const labels = {
    settings: a.t("settings.title"),
    feed: a.t("feed.title", "Feed"),
    map: lang === "ja" ? "地図" : "Map",
    lines: lang === "ja" ? "路線" : "Lines",
    profile: a.t("profile.title"),
  };
  const button = (id: Tab, bg: string, rotation = 0, corner = false) => {
    const active = tab === id,
      central = id === "map",
      w = s(central || corner ? 16 : 14);
    return (
      <Pressable
        testID={"nav-" + id}
        accessibilityRole="tab"
        accessibilityLabel={labels[id]}
        accessibilityState={{ selected: active }}
        onPress={() => onTab(id)}
        style={({ pressed, hovered }: any) => {
          const highlight = !central && !corner && (active || hovered);
          return {
            width: w,
            height: w,
            alignItems: "center",
            justifyContent: "center",
            borderRadius:
              central || id === "profile" ? w / 2 : corner ? 20 : 16,
            borderWidth: central || corner ? 4 : 3,
            borderColor: central
              ? neutral.black
              : corner
                ? css.bottomNav.borderColor
                : highlight
                  ? neutral.black
                  : "transparent",
            backgroundColor: central
              ? colors.green
              : corner
                ? css.bottomNav.backgroundColor
                : highlight
                  ? bg
                  : "transparent",
            transform: [
              { rotate: rotation + "deg" },
              {
                translateY: pressed
                  ? corner
                    ? s(1)
                    : central
                      ? 0
                      : 2
                  : central
                    ? -s(3)
                    : hovered && corner
                      ? -s(2)
                      : 0,
              },
              { translateX: pressed && !central && !corner ? 2 : 0 },
            ],
            ...(!pressed && (central || corner || highlight)
              ? hardShadow(neutral.black, central || corner ? 6 : 4)
              : {}),
          };
        }}
      >
        <EkiIcon
          name={id as EkiIconName}
          color={
            central
              ? neutral.black
              : corner
                ? css.navCornerIcon
                : active
                  ? "white"
                  : bg
          }
          size={s(central ? 10 : 8)}
        />
      </Pressable>
    );
  };
  return (
    <View
      pointerEvents="box-none"
      style={{
        height: layout.navHeight + s(8),
        position: "absolute",
        bottom: 0,
        left: 0,
        right: 0,
        zIndex: 40,
      }}
    >
      <View
        testID="bottom-nav"
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          height: layout.navHeight,
          borderTopWidth: 5,
          ...css.bottomNav,
        }}
      />
      <View
        pointerEvents="box-none"
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          width: "90%",
          maxWidth: layout.navRowMax,
          height: layout.navHeight + s(8),
          alignSelf: "center",
          marginHorizontal: "auto",
          alignItems: "center",
        }}
      >
        <View style={{ position: "absolute", left: -s(1), top: 5, zIndex: 2 }}>
          {button("settings", colors.gray, -12, true)}
        </View>
        <View
          pointerEvents="box-none"
          style={{
            position: "absolute",
            top: s(8) + 5,
            height: layout.navRowHeight,
            flexDirection: "row",
            alignItems: "center",
            gap: s(5),
          }}
        >
          {button("feed", colors.pink)}
          {button("map", colors.green)}
          {button("lines", colors.blue)}
        </View>
        <View style={{ position: "absolute", right: -s(1), top: 5, zIndex: 2 }}>
          {button("profile", colors.green, 12, true)}
        </View>
      </View>
    </View>
  );
}
