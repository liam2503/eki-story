import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
  type TextStyle,
} from "react-native";
import Constants from "expo-constants";
import { useApp } from "../state";
import { confirm, hardShadow, notice } from "../components/ui";
import { colors, neutral, spacing, typeStyle } from "../theme/original";
import { settingsColors, settingsLayout } from "../theme/settings";
import { hiddenScrollIndicators } from "../theme/scrollbars";
import * as account from "../services/account";

type ToggleKey = "dark" | "sound" | "decline";
function SettingToggle({
  id,
  checked,
  label,
  onPress,
}: {
  id: string;
  checked: boolean;
  label: string;
  onPress: () => void;
}) {
  const a = useApp(),
    r = settingsLayout(a.settings.lang),
    c = settingsColors(a.settings.dark);
  const position = useRef(
    new Animated.Value(checked ? r.knobTravel : 0),
  ).current;
  useEffect(() => {
    const animation = Animated.timing(position, {
      toValue: checked ? r.knobTravel : 0,
      duration: 200,
      useNativeDriver: Platform.OS !== "web",
    });
    animation.start();
    return () => animation.stop();
  }, [checked, position, r.knobTravel]);
  return (
    <Pressable
      testID={id}
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked }}
      aria-checked={checked}
      onPress={onPress}
      style={{
        width: r.toggleWidth,
        height: r.toggleHeight,
        borderRadius: 999,
        borderWidth: r.controlBorder,
        borderColor: c.controlBorder,
        backgroundColor: checked ? c.selected : c.unselected,
        flexShrink: 0,
        ...hardShadow(neutral.black, 2),
      }}
    >
      <Animated.View
        style={{
          position: "absolute",
          top: r.knobOffset,
          left: r.knobOffset,
          width: r.knobSize,
          height: r.knobSize,
          borderRadius: 999,
          backgroundColor: neutral.white,
          borderWidth: 2,
          borderColor: neutral.black,
          transform: [{ translateX: position }],
          ...hardShadow(neutral.black, 1),
        }}
      />
    </Pressable>
  );
}
export function SettingsScreen() {
  const a = useApp(),
    lang = a.settings.lang,
    r = settingsLayout(lang),
    c = settingsColors(a.settings.dark),
    s = (n: number) => spacing(n, lang);
  const { width } = useWindowDimensions();
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const text = (value: string, additional: TextStyle = {}) => (
    <Text
      style={{
        ...typeStyle(lang, "xs", { bold: true, tracking: "tighter" }),
        color: c.heading,
        includeFontPadding: false,
        ...additional,
      }}
    >
      {value}
    </Text>
  );
  const heading = (key: string) => (
    <Text
      style={{
        ...typeStyle(lang, "4xl", { bold: true, tracking: "tighter" }),
        color: c.heading,
        marginBottom: r.headingMargin,
        includeFontPadding: false,
      }}
    >
      {a.t(key)}
    </Text>
  );
  const controlRow = (label: string, child: React.ReactNode, id: string) => (
    <View
      testID={id}
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: s(2),
        backgroundColor: c.card,
        borderColor: c.cardBorder,
        borderWidth: r.rowBorder,
        borderRadius: r.rowRadius,
        paddingHorizontal: r.rowPaddingX,
        paddingVertical: r.rowPaddingY,
        ...hardShadow(neutral.black, r.rowShadow),
      }}
    >
      <View style={{ flex: 1, minWidth: 0 }}>{text(label)}</View>
      {child}
    </View>
  );
  const toggle = (key: ToggleKey, label: string, id: string) =>
    controlRow(
      label,
      <SettingToggle
        id={id}
        checked={a.settings[key]}
        label={label}
        onPress={() => {
          a.play(a.settings[key] ? "back" : "ok");
          void a
            .preference(key, !a.settings[key])
            .catch(() => notice(a.t("settings.saveFailed")));
        }}
      />,
      id + "-row",
    );
  const run = async (fn: () => Promise<unknown>, failure: string) => {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    try {
      await fn();
    } catch {
      notice(a.t(failure));
    } finally {
      pending.current = false;
      setBusy(false);
    }
  };
  const button = (
    id: string,
    label: string,
    bg: string,
    action: () => void,
    disabled = false,
    fg: string = neutral.black,
  ) => (
    <Pressable
      testID={id}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={action}
      style={({ pressed }) => ({
        backgroundColor: bg,
        borderWidth: 3,
        borderColor: neutral.black,
        borderRadius: r.controlRadius,
        paddingHorizontal: r.buttonPaddingX,
        paddingVertical: r.buttonPaddingY,
        alignItems: "center",
        opacity: disabled ? 0.65 : 1,
        ...(pressed
          ? { transform: [{ translateX: 2 }, { translateY: 2 }] }
          : hardShadow(neutral.black, r.buttonShadow)),
      })}
    >
      {text(label, { color: fg, textAlign: "center" })}
    </Pressable>
  );
  return (
    <ScrollView
      {...hiddenScrollIndicators}
      testID="settings-frame"
      style={{ flex: 1 }}
      contentContainerStyle={{
        paddingHorizontal: Math.min(
          r.framePadding,
          Math.max(s(3), (width - 300) / 2),
        ),
        paddingTop: r.frameTop,
        paddingBottom: r.privacyBottom,
      }}
    >
      {heading("settings.title")}
      <View style={{ gap: r.sectionGap }}>
        {controlRow(
          a.t("settings.language"),
          <View
            style={{
              flexDirection: "row",
              backgroundColor: c.unselected,
              borderWidth: r.controlBorder,
              borderColor: neutral.black,
              borderRadius: r.controlRadius,
              ...hardShadow(neutral.black, 2),
            }}
          >
            {(["en", "ja"] as const).map((l, i) => (
              <Pressable
                key={l}
                testID={"lang-" + l + "-btn"}
                accessibilityRole="button"
                accessibilityLabel={l.toUpperCase()}
                accessibilityState={{ selected: lang === l }}
                aria-selected={lang === l}
                onPress={() => {
                  if (lang === l) return;
                  a.play("ok");
                  void a
                    .preference("lang", l)
                    .catch(() => notice(a.t("settings.saveFailed")));
                }}
                style={{
                  backgroundColor: lang === l ? colors.green : "transparent",
                  borderRightWidth: i === 0 ? 3 : 0,
                  borderColor: neutral.black,
                  paddingHorizontal: r.langPaddingX,
                  paddingVertical: r.langPaddingY,
                  borderTopLeftRadius: i === 0 ? r.controlRadius - 3 : 0,
                  borderBottomLeftRadius: i === 0 ? r.controlRadius - 3 : 0,
                  borderTopRightRadius: i === 1 ? r.controlRadius - 3 : 0,
                  borderBottomRightRadius: i === 1 ? r.controlRadius - 3 : 0,
                }}
              >
                {text(l.toUpperCase(), {
                  color: lang === l ? neutral.black : c.unselectedText,
                  letterSpacing: 0,
                })}
              </Pressable>
            ))}
          </View>,
          "settings-language-row",
        )}
        {toggle("dark", a.t("settings.darkMode"), "dark-mode-toggle")}
        {toggle("sound", a.t("settings.sound"), "sound-toggle")}
        {button(
          "refresh-db-btn",
          a.t(a.refreshing ? "settings.refreshing" : "settings.refreshData"),
          colors.blue,
          () => {
            a.play("ok");
            void run(a.refresh, "settings.refreshFailed");
          },
          busy || a.refreshing,
        )}
        {button(
          "sign-out-btn",
          a.t(
            a.guest || !a.user ? "settings.loginOrSignUp" : "settings.signOut",
          ),
          colors.pink,
          () => {
            if (a.guest || !a.user) {
              a.play("ok");
              a.setAuthOpen(true);
              return;
            }
            a.play("back");
            confirm(
              a.t("settings.signOutMessage"),
              () => run(account.logout, "settings.actionFailedMessage"),
              {
                title: a.t("settings.signOutTitle"),
                confirmLabel: a.t("settings.signOut"),
              },
            );
          },
          busy,
        )}
        {!a.local &&
          !!a.user &&
          button(
            "delete-account-btn",
            a.t("settings.deleteAccount"),
            colors.red,
            () => {
              a.play("back");
              confirm(
                a.t("settings.deleteAccountMessage"),
                () => run(account.deleteAccount, "settings.deleteFailed"),
                {
                  title: a.t("settings.deleteAccountTitle"),
                  confirmLabel: a.t("settings.deleteAccount"),
                },
              );
            },
            busy,
            neutral.white,
          )}
        {!!a.syncError && text(a.syncError, { color: colors.red })}
      </View>
      <View style={{ marginTop: r.privacyTop }}>
        {heading("settings.privacyTitle")}
      </View>
      {toggle(
        "decline",
        a.t("settings.declineRequests"),
        "decline-requests-toggle",
      )}
      <View
        testID="settings-legal-footer"
        style={{
          marginTop: r.footerTop,
          borderTopWidth: 2,
          borderColor: c.footerBorder,
          paddingHorizontal: r.footerPadding,
          paddingTop: r.footerPadding,
          paddingBottom: r.footerBottom,
          gap: s(4),
        }}
      >
        {(["privacy", "terms", "credits"] as const).map((k) => (
          <View key={k} style={{ gap: s(1) }}>
            {text(a.t("settings." + k + "Heading"), {
              color: c.heading,
              fontSize: 10,
              lineHeight: 15,
              letterSpacing: 1,
            })}
            {text(a.t("settings." + k + "Body"), {
              color: c.footer,
              fontSize: 10,
              lineHeight: 16.25,
              letterSpacing: 0,
            })}
          </View>
        ))}
        <View style={{ marginTop: s(4), alignItems: "center" }}>
          {text("Eki Story v" + (Constants.expoConfig?.version || "1.0.6"), {
            fontSize: 12,
            lineHeight: 18,
            letterSpacing: 1,
            textAlign: "center",
          })}
        </View>
      </View>
    </ScrollView>
  );
}
