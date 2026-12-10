import { hiddenScrollIndicators } from "../theme/scrollbars";
import React, { useState, type ReactNode } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  Platform,
  Alert,
  type TextInputProps,
  type ViewStyle,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useApp } from "../state";
import {
  colors,
  hardShadow,
  palette,
  neutral,
  font,
  typeStyle,
  selectorStyles,
  type TextSize,
  type Tracking,
  type StyleArea,
} from "../theme/original";
import { useStyleArea } from "../theme/scope";
import { EkiIcon } from "./EkiIcon";
import { spacing } from "../theme/original";
import { requestDialog, type DialogRequest } from "./dialogBus";
export { colors, hardShadow };
export function usePalette(area?: StyleArea) {
  const { settings } = useApp();
  const scoped = useStyleArea();
  return palette(settings.dark, area || scoped);
}
export const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" },
  space: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  card: { borderWidth: 3, borderRadius: 20, padding: 14, gap: 10 },
  button: {
    borderWidth: 3,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 14,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 44,
  },
  input: {
    borderWidth: 3,
    borderRadius: 12,
    padding: 11,
    fontSize: 16,
    minHeight: 46,
  },
  heading: { fontSize: 28, fontFamily: font.bold, letterSpacing: -1 },
  subheading: { fontSize: 19, fontFamily: font.bold },
  body: { fontSize: 15, fontFamily: font.normal },
  scroll: { padding: 16, gap: 14, paddingBottom: 28 },
});
export function Txt({
  children,
  size,
  utility,
  tracking,
  leading,
  italic = false,
  bold = false,
  muted = false,
  color,
}: {
  children: ReactNode;
  size?: number;
  utility?: TextSize;
  tracking?: Tracking;
  leading?: "none" | "tight" | "normal";
  italic?: boolean;
  bold?: boolean;
  muted?: boolean;
  color?: string;
}) {
  const p = usePalette(),
    { settings } = useApp();
  const typography = typeStyle(settings.lang, utility || "base", {
    bold,
    italic,
    tracking,
    leading,
  });
  return (
    <Text
      style={{
        color: color || (muted ? p.muted : p.text),
        ...typography,
        ...(size !== undefined
          ? {
              fontSize: size,
              lineHeight: size * 1.5,
              letterSpacing:
                (typography.letterSpacing * size) / typography.fontSize,
            }
          : {}),
        fontWeight: "normal",
        includeFontPadding: false,
      }}
    >
      {children}
    </Text>
  );
}
export function Card({
  children,
  style,
  bg,
}: {
  children: ReactNode;
  style?: ViewStyle;
  bg?: string;
}) {
  const p = usePalette();
  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: bg || p.card,
          borderColor: p.border,
          ...hardShadow(p.shadow, p.cardShadow),
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}
export function Btn({
  children,
  onPress,
  bg,
  disabled = false,
  small = false,
  textUtility,
  style,
  label,
}: {
  children: ReactNode;
  onPress: () => void | Promise<unknown>;
  bg?: string;
  disabled?: boolean;
  small?: boolean;
  textUtility?: TextSize;
  style?: ViewStyle;
  label?: string;
}) {
  const p = usePalette(),
    [busy, setBusy] = useState(false);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled || busy}
      onPress={() => {
        setBusy(true);
        Promise.resolve()
          .then(onPress)
          .catch((e) => notice(e?.message || String(e)))
          .finally(() => setBusy(false));
      }}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: bg || p.card,
          borderColor: p.border,
          opacity: disabled || busy ? 0.5 : 1,
          ...hardShadow(p.shadow, 4),
          paddingVertical: small ? 6 : 10,
        },
        style,
        pressed && {
          transform: [{ translateX: 2 }, { translateY: 2 }],
          boxShadow: "none",
        },
      ]}
    >
      {busy ? (
        <ActivityIndicator color={p.text} />
      ) : React.isValidElement(children) ? (
        children
      ) : (
        <Txt
          color={bg ? neutral.black : undefined}
          bold
          utility={textUtility || (small ? "xs" : "base")}
        >
          {children}
        </Txt>
      )}
    </Pressable>
  );
}
export function Field(props: TextInputProps) {
  const p = usePalette(),
    { settings } = useApp();
  return (
    <TextInput
      placeholderTextColor={p.placeholder}
      {...props}
      style={[
        styles.input,
        {
          backgroundColor: p.input,
          color: p.text,
          borderColor: p.border,
          ...typeStyle(settings.lang, "sm", { bold: true }),
          includeFontPadding: false,
        },
        props.style,
      ]}
    />
  );
}
export function Head({
  title,
  right,
  back,
}: {
  title: string;
  right?: ReactNode;
  back?: () => void;
}) {
  const p = usePalette(),
    { settings } = useApp(),
    area = useStyleArea();
  const camera = area === "stamp" || area === "model";
  const closeStyle = selectorStyles(settings.dark).cameraClose;
  const s = (n: number) => spacing(n, settings.lang);
  if (camera && back)
    return (
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingHorizontal: s(6),
          paddingTop: s(6),
          paddingBottom: s(6),
          borderBottomWidth: 5,
          borderColor: p.border,
          backgroundColor: p.card,
        }}
      >
        <Text
          style={{
            ...typeStyle(settings.lang, "3xl", {
              bold: true,
              tracking: "tighter",
            }),
            color: p.text,
            flex: 1,
          }}
        >
          {title}
        </Text>
        <Btn
          onPress={back}
          label="Close"
          small
          style={{
            width: s(12),
            height: s(12),
            minHeight: 0,
            borderRadius: 100,
            borderWidth: 4,
            padding: 0,
            backgroundColor: closeStyle.backgroundColor,
            borderColor: closeStyle.borderColor,
            ...hardShadow(neutral.black, 4),
          }}
        >
          <EkiIcon
            name="close"
            size={s(6)}
            strokeWidth={4}
            color={closeStyle.icon}
          />
        </Btn>
        {right}
      </View>
    );
  return (
    <View
      style={[
        styles.space,
        {
          padding: 20,
          borderBottomWidth: 4,
          borderColor: p.border,
          backgroundColor: p.card,
        },
      ]}
    >
      {back && (
        <Btn
          onPress={back}
          small
          style={{
            width: 45,
            height: 45,
            borderRadius: 24,
            padding: 0,
            ...(camera
              ? {
                  backgroundColor: closeStyle.backgroundColor,
                  borderColor: closeStyle.borderColor,
                }
              : {}),
          }}
        >
          ←
        </Btn>
      )}
      <Text
        style={[
          typeStyle(settings.lang, "3xl", { bold: true, tracking: "tighter" }),
          { color: p.text, flex: 1 },
        ]}
      >
        {title}
      </Text>
      {right}
    </View>
  );
}
export function Page({ children, bg }: { children: ReactNode; bg?: string }) {
  const p = usePalette();
  return (
    <View style={{ flex: 1, backgroundColor: bg || p.bg }}>{children}</View>
  );
}
export function Content({ children }: { children: ReactNode }) {
  const area = useStyleArea();
  const panel =
    area === "settings" ||
    area === "profile" ||
    area === "feed" ||
    area === "list";
  return (
    <ScrollView
      {...hiddenScrollIndicators}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[
        styles.scroll,
        {
          width: "100%",
          maxWidth: 520,
          alignSelf: "center",
          ...(panel ? { paddingHorizontal: 0 } : {}),
        },
      ]}
    >
      {children}
    </ScrollView>
  );
}
export function Sheet({
  visible,
  onClose,
  title,
  children,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  const p = usePalette();
  return (
    <Modal
      visible={visible}
      onRequestClose={onClose}
      animationType="slide"
      presentationStyle="fullScreen"
    >
      <SafeAreaView style={{ flex: 1, backgroundColor: p.bg }}>
        <Head title={title} back={onClose} />
        {children}
      </SafeAreaView>
    </Modal>
  );
}
export function notice(message: string) {
  if (requestDialog({ message })) return;
  if (Platform.OS === "web" && typeof window !== "undefined")
    window.alert(message);
  else Alert.alert("Eki Story", message);
}
export function confirm(
  message: string,
  action: () => void | Promise<unknown>,
  options: Pick<DialogRequest, "title" | "confirmLabel" | "icon"> = {},
) {
  if (requestDialog({ message, confirm: action, ...options })) return;
  const run = () => {
    Promise.resolve()
      .then(action)
      .catch((e) => notice(e.message));
  };
  if (Platform.OS === "web" && typeof window !== "undefined") {
    if (window.confirm(message)) run();
  } else
    Alert.alert("Eki Story", message, [
      { text: "Cancel", style: "cancel" },
      { text: "Confirm", style: "destructive", onPress: run },
    ]);
}
export function Progress({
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
        height: 13,
        backgroundColor: p.input,
        borderWidth: 2,
        borderColor: p.border,
        borderRadius: 5,
        overflow: "hidden",
      }}
    >
      <View
        style={{
          width:
            `${total ? Math.min(100, (count / total) * 100) : 0}%` as `${number}%`,
          height: "100%",
          backgroundColor: color,
        }}
      />
    </View>
  );
}
