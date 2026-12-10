import { hiddenScrollIndicators } from "../theme/scrollbars";
import React, { useState, useEffect } from "react";
import {
  Image,
  ImageBackground,
  Pressable,
  ScrollView,
  useWindowDimensions,
  View,
  Text,
  TextInput,
} from "react-native";
import { useApp } from "../state";
import { colors } from "../components/ui";
import { hardShadow } from "../components/ui";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { EkiIcon } from "../components/EkiIcon";
import Svg, { Path } from "react-native-svg";
import { neutral, spacing, typeStyle } from "../theme/original";
import * as account from "../services/account";
export function AuthScreen({
  close,
  required = false,
}: {
  close: () => void;
  required?: boolean;
}) {
  const window = useWindowDimensions();
  const a = useApp(),
    [signUp, setSignUp] = useState(false),
    [username, setUsername] = useState(""),
    [identifier, setIdentifier] = useState(""),
    [password, setPassword] = useState(""),
    [message, setMessage] = useState(""),
    needsName =
      !!a.user &&
      !a.user.isAnonymous &&
      a.profileReady &&
      a.personal.username === "Guest";
  const submit = async () => {
    if (needsName) {
      await account.setUsername(a.uid, a.user!.email, username.trim());
      return;
    }
    if (signUp)
      await account.signup(username.trim(), identifier.trim(), password);
    else await account.login(identifier.trim(), password);
    close();
  };
  useEffect(() => {
    if (
      a.user &&
      !a.user.isAnonymous &&
      a.profileReady &&
      a.personal.username !== "Guest"
    )
      close();
  }, [a.user?.uid, a.profileReady, a.personal.username]);
  const insets = useSafeAreaInsets(),
    lang = a.settings.lang,
    s = (n: number) => spacing(n, lang);
  const [busy, setBusy] = useState(false);
  const perform = async (fn: () => unknown | Promise<unknown>) => {
    if (busy) return;
    setMessage("");
    setBusy(true);
    try {
      await fn();
    } catch (e: any) {
      setMessage(e?.message || String(e));
    } finally {
      setBusy(false);
    }
  };
  const copy = (
    children: React.ReactNode,
    utility: "xs" | "sm" | "xl" | "4xl" = "sm",
    color: string = neutral.black,
  ) => (
    <Text
      style={{
        ...typeStyle(lang, utility, { bold: true, tracking: "tighter" }),
        color,
        textAlign: "center",
      }}
    >
      {children}
    </Text>
  );
  const field = (
    value: string,
    change: (v: string) => void,
    placeholder: string,
    secure = false,
  ) => (
    <TextInput
      value={value}
      onChangeText={change}
      placeholder={placeholder}
      secureTextEntry={secure}
      placeholderTextColor={neutral.gray400}
      autoCapitalize="none"
      autoCorrect={false}
      style={{
        width: "100%",
        backgroundColor: neutral.gray100,
        borderWidth: 4,
        borderColor: neutral.black,
        borderRadius: s(3),
        paddingHorizontal: s(4),
        paddingVertical: s(3),
        ...typeStyle(lang, "sm", { bold: true }),
        color: neutral.black,
        includeFontPadding: false,
      }}
    />
  );
  const button = (
    label: string,
    bg: string,
    onPress: () => unknown | Promise<unknown>,
    large = false,
    icon?: React.ReactNode,
  ) => (
    <Pressable
      accessibilityRole="button"
      disabled={busy}
      onPress={() => void perform(onPress)}
      style={({ pressed }) => ({
        width: "100%",
        backgroundColor: bg,
        borderWidth: 4,
        borderColor: neutral.black,
        borderRadius: s(3),
        paddingVertical: s(large ? 4 : 3),
        alignItems: "center",
        justifyContent: "center",
        flexDirection: "row",
        gap: s(2),
        ...(!pressed
          ? hardShadow(neutral.black, large ? 6 : 4)
          : { transform: [{ translateX: 2 }, { translateY: 2 }] }),
        opacity: busy ? 0.65 : 1,
      })}
    >
      {icon}
      {copy(label, large ? "xl" : "sm")}
    </Pressable>
  );
  return (
    <ImageBackground
      source={
        window.width > window.height
          ? require("../../assets/graphics/splash-h.png")
          : require("../../assets/graphics/splash.png")
      }
      resizeMode="cover"
      style={{ flex: 1, backgroundColor: colors.blue }}
    >
      <ScrollView
        {...hiddenScrollIndicators}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          flexGrow: 1,
          alignItems: "center",
          justifyContent: "center",
          paddingTop: insets.top + s(20),
          paddingBottom: insets.bottom + s(8),
        }}
      >
        <View
          testID="auth-card"
          style={{
            width: "90%",
            maxWidth: s(96),
            backgroundColor: neutral.white,
            borderWidth: 5,
            borderColor: neutral.black,
            borderRadius: 32,
            padding: s(8),
            alignItems: "center",
            gap: s(4),
            ...hardShadow(neutral.black, 12),
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: s(4),
              marginBottom: s(2),
            }}
          >
            <Image
              source={require("../../assets/graphics/icon.png")}
              style={{
                width: s(12),
                height: s(12),
                borderWidth: 3,
                borderColor: neutral.black,
                borderRadius: s(3),
                ...hardShadow(neutral.black, 4),
              }}
            />
            {copy("Eki Story", "4xl")}
          </View>
          {!!message && copy(message, "xs", colors.red)}
          {a.local ? (
            <>
              {copy("Firebase is not configured.")}
              {copy(
                "Fill in the public Firebase configuration in .env, then restart. You can explore in local demo mode.",
                "xs",
                neutral.gray500,
              )}
              {button("Continue demo", colors.green, close, true)}
            </>
          ) : (
            <>
              <View style={{ gap: s(4), width: "100%" }}>
                {(signUp || needsName) &&
                  field(username, setUsername, a.t("auth.username"))}
                {!needsName && (
                  <>
                    {field(
                      identifier,
                      setIdentifier,
                      signUp ? "Email" : a.t("auth.identifier"),
                    )}
                    <View style={{ gap: s(1) }}>
                      {field(password, setPassword, a.t("auth.password"), true)}
                      {!signUp && (
                        <Pressable
                          accessibilityRole="button"
                          onPress={() =>
                            void perform(async () => {
                              await account.resetPassword(identifier.trim());
                              setMessage("Password reset email requested.");
                            })
                          }
                          style={{ alignSelf: "flex-end", marginTop: s(1) }}
                        >
                          <Text
                            style={{
                              fontFamily: "Quantico_700Bold",
                              fontSize: 10,
                              letterSpacing: 1,
                              color: neutral.gray500,
                            }}
                          >
                            {a.t("auth.forgotPassword")}
                          </Text>
                        </Pressable>
                      )}
                    </View>
                  </>
                )}
                <View style={{ marginTop: s(2) }}>
                  {button(
                    needsName
                      ? "Save username"
                      : signUp
                        ? lang === "ja"
                          ? "登録"
                          : "Sign Up"
                        : a.t("auth.login"),
                    colors.green,
                    submit,
                    true,
                  )}
                </View>
              </View>
              {!needsName && (
                <>
                  <View
                    style={{
                      width: "100%",
                      flexDirection: "row",
                      alignItems: "center",
                      gap: s(4),
                      marginVertical: s(2),
                    }}
                  >
                    <View
                      style={{
                        height: 4,
                        flex: 1,
                        backgroundColor: neutral.black,
                      }}
                    />
                    {copy("OR", "xs")}
                    <View
                      style={{
                        height: 4,
                        flex: 1,
                        backgroundColor: neutral.black,
                      }}
                    />
                  </View>
                  {button(
                    a.t("auth.continueGoogle"),
                    neutral.white,
                    async () => {
                      await account.continueGoogle();
                      close();
                    },
                    false,
                    <Svg width={s(5)} height={s(5)} viewBox="0 0 24 24">
                      <Path
                        fill="#4285F4"
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.03 2.53-2.2 3.31v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.09z"
                      />
                      <Path
                        fill="#34A853"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.87 0-5.3-1.94-6.17-4.54H2.15v2.85C3.96 20.53 7.69 23 12 23z"
                      />
                      <Path
                        fill="#FBBC05"
                        d="M5.83 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.15C1.42 8.54 1 10.22 1 12s.42 3.46 1.15 4.94l3.68-2.85z"
                      />
                      <Path
                        fill="#EA4335"
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.69 1 3.96 3.47 2.15 7.06l3.68 2.85C6.7 7.32 9.13 5.38 12 5.38z"
                      />
                    </Svg>,
                  )}
                  {button(a.t("auth.playGuest"), colors.pink, async () => {
                    if (!a.user) await account.guest();
                    close();
                  })}
                  <Pressable
                    onPress={() => {
                      setSignUp(!signUp);
                      setMessage("");
                    }}
                    style={{ marginTop: s(4) }}
                  >
                    {copy(
                      signUp
                        ? lang === "ja"
                          ? "アカウントをお持ちですか？ ログイン"
                          : "Already have an account? Log In"
                        : a.t("auth.needAccount"),
                      "xs",
                      neutral.gray500,
                    )}
                  </Pressable>
                </>
              )}
            </>
          )}
        </View>
      </ScrollView>
      <View
        style={{
          position: "absolute",
          top: insets.top + s(8),
          alignSelf: "center",
          flexDirection: "row",
          overflow: "hidden",
          borderWidth: 4,
          borderColor: neutral.black,
          borderRadius: s(3),
          backgroundColor: neutral.white,
          ...hardShadow(neutral.black, 4),
        }}
      >
        {(["en", "ja"] as const).map((l, i) => (
          <Pressable
            key={l}
            onPress={() => void a.preference("lang", l)}
            style={{
              backgroundColor: lang === l ? colors.green : neutral.white,
              paddingHorizontal: s(4),
              paddingVertical: s(2),
              borderRightWidth: i === 0 ? 4 : 0,
              borderColor: neutral.black,
            }}
          >
            {copy(l.toUpperCase(), "xs")}
          </Pressable>
        ))}
      </View>
      {!required && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close account"
          onPress={close}
          style={{
            position: "absolute",
            top: insets.top + s(4),
            left: s(8),
            width: s(12),
            height: s(12),
            borderWidth: 4,
            borderRadius: 100,
            borderColor: neutral.black,
            backgroundColor: neutral.white,
            alignItems: "center",
            justifyContent: "center",
            ...hardShadow(neutral.black, 4),
          }}
        >
          <EkiIcon name="close" size={s(6)} strokeWidth={4} />
        </Pressable>
      )}
    </ImageBackground>
  );
}
