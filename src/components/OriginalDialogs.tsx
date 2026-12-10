import React, { useState, useEffect, useRef } from "react";
import {
  Animated,
  Easing,
  Modal,
  Platform,
  Pressable,
  Text,
  View,
} from "react-native";
import { useApp } from "../state";
import { subscribeDialogs, type DialogRequest } from "./dialogBus";
import { EkiIcon } from "./EkiIcon";
import {
  colors,
  hardShadow,
  neutral,
  spacing,
  typeStyle,
} from "../theme/original";
import { notice } from "./ui";
export function OriginalDialogs() {
  const a = useApp(),
    lang = a.settings.lang,
    s = (n: number) => spacing(n, lang),
    [dialog, setDialog] = useState<DialogRequest | null>(null),
    progress = useRef(new Animated.Value(0)).current;
  useEffect(
    () =>
      subscribeDialogs((d) => {
        progress.setValue(0);
        setDialog(d);
        Animated.timing(progress, {
          toValue: 1,
          duration: 300,
          easing: Easing.out(Easing.ease),
          useNativeDriver: Platform.OS !== "web",
        }).start();
      }),
    [progress],
  );
  const close = (run = false) => {
    const current = dialog;
    Animated.timing(progress, {
      toValue: 0,
      duration: 300,
      useNativeDriver: Platform.OS !== "web",
    }).start(({ finished }) => {
      if (!finished) return;
      setDialog(null);
      if (run && current?.confirm)
        Promise.resolve()
          .then(current.confirm)
          .catch((e) => notice(e.message));
    });
  };
  const button = (
    label: string,
    bg: string,
    onPress: () => void,
    white = false,
  ) => (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({
        flex: 1,
        borderWidth: 4,
        borderColor: neutral.black,
        borderRadius: s(3),
        paddingVertical: s(3),
        alignItems: "center",
        backgroundColor: bg,
        ...(!pressed
          ? hardShadow(neutral.black, 4)
          : { transform: [{ translateX: 4 }, { translateY: 4 }] }),
      })}
    >
      <Text
        style={{
          ...typeStyle(lang, "lg", { bold: true, tracking: "tighter" }),
          color: white ? neutral.white : neutral.black,
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
  return (
    <Modal
      transparent
      visible={!!dialog}
      onRequestClose={() => close()}
      statusBarTranslucent
      navigationBarTranslucent
      animationType="none"
    >
      <Animated.View
        style={{
          flex: 1,
          backgroundColor: "#000c",
          justifyContent: "center",
          alignItems: "center",
          padding: s(6),
          opacity: progress,
          ...(Platform.OS === "web"
            ? ({ backdropFilter: "blur(4px)" } as any)
            : {}),
        }}
      >
        <Animated.View
          testID="generic-dialog"
          accessibilityViewIsModal
          style={{
            width: "100%",
            maxWidth: s(96),
            borderWidth: 5,
            borderColor: neutral.black,
            borderRadius: 32,
            backgroundColor: neutral.white,
            padding: s(8),
            alignItems: "center",
            gap: s(6),
            ...hardShadow(neutral.black, 12),
            transform: [
              {
                scale: progress.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.95, 1],
                }),
              },
            ],
          }}
        >
          {!!dialog?.confirm && (
            <View
              style={{
                width: s(16),
                height: s(16),
                borderWidth: 4,
                borderColor: neutral.black,
                borderRadius: 100,
                backgroundColor: colors.red,
                alignItems: "center",
                justifyContent: "center",
                marginBottom: s(2),
                ...hardShadow(neutral.black, 4),
              }}
            >
              <EkiIcon
                name={dialog.icon || "warning"}
                size={s(8)}
                color={neutral.white}
              />
            </View>
          )}
          <Text
            style={{
              ...typeStyle(lang, "3xl", {
                bold: true,
                tracking: "tighter",
                leading: "tight",
              }),
              textAlign: "center",
              color: neutral.black,
            }}
          >
            {dialog?.title ||
              a.t(dialog?.confirm ? "common.confirm" : "common.notice")}
          </Text>
          <Text
            style={{
              ...typeStyle(lang, "sm", {
                bold: true,
                tracking: "tighter",
                leading: "tight",
              }),
              textAlign: "center",
              color: neutral.gray500,
            }}
          >
            {dialog?.message}
          </Text>
          <View
            style={{
              width: "100%",
              flexDirection: "row",
              gap: s(4),
              marginTop: s(2),
            }}
          >
            {dialog?.confirm ? (
              <>
                {button(a.t("common.cancel"), neutral.gray200, () => close())}
                {button(
                  dialog.confirmLabel || a.t("common.confirm"),
                  colors.red,
                  () => close(true),
                  true,
                )}
              </>
            ) : (
              button(a.t("common.okay"), colors.green, () => close())
            )}
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}
