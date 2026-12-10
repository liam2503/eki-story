import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Image,
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  KeyboardAvoidingView,
  Keyboard,
  Platform,
  useWindowDimensions,
} from "react-native";
import Svg, { Polygon, Circle, Path } from "react-native-svg";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useApp } from "../state";
import { name } from "../data/catalog";
import { filterStampBookEntries } from "../data/stampBook";
import { hiddenScrollIndicators } from "../theme/scrollbars";
import {
  Btn,
  Card,
  Content,
  Field,
  Head,
  Page,
  Txt,
  colors,
  styles,
  notice,
  confirm,
  usePalette,
  hardShadow,
} from "../components/ui";
import { EkiIcon } from "../components/EkiIcon";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { spacing, typeStyle, neutral } from "../theme/original";
import { selectorStyles } from "../theme/original";
import { CameraView, useCameraPermissions } from "expo-camera";
import Slider from "@react-native-community/slider";
import { choosePhoto, normalizePhoto } from "../services/pictures";
import {
  decode,
  encode,
  warp,
  refine,
  type Point,
  type Raw,
  type Stroke,
} from "../services/stampProcessor";
const dateString = (n = Date.now()) => {
  const d = new Date(n);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
};
function parseDate(s: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s))
    throw new Error("Enter a date as YYYY-MM-DD.");
  const d = new Date(s + "T12:00:00");
  if (!Number.isFinite(d.getTime()) || dateString(d.getTime()) !== s)
    throw new Error("Invalid date.");
  return d.getTime();
}
const initialCorners = () => [
  { x: 0.08, y: 0.08 },
  { x: 0.92, y: 0.08 },
  { x: 0.92, y: 0.92 },
  { x: 0.08, y: 0.92 },
];
const clamp = (v: number) => Math.max(0, Math.min(1, v));
function CameraGlyph({
  color = "#111",
  size = 36,
}: {
  color?: string;
  size?: number;
}) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={3}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <Path d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
      <Circle cx="12" cy="13" r="3" />
    </Svg>
  );
}
function PhotoPanel({
  image,
  setImage,
  caption,
  color,
  children,
  maxSize = 1000,
}: {
  image: string;
  setImage: (v: string) => void;
  caption?: string;
  color?: string;
  children?: React.ReactNode;
  maxSize?: number;
}) {
  const a = useApp(),
    p = usePalette(),
    css = selectorStyles(a.settings.dark),
    [permission, requestPermission] = useCameraPermissions(),
    cam = useRef<CameraView>(null),
    [ready, setReady] = useState(false),
    [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!image && !permission?.granted && permission?.canAskAgain)
      void requestPermission().catch(() => setFailed(true));
  }, [image, permission?.granted, permission?.canAskAgain]);
  const sp = (n: number) => spacing(n, a.settings.lang);
  const pick = async (camera: boolean) => {
    let v: string | null = null;
    if (camera && ready && cam.current && !failed && !image) {
      const pic = await cam.current.takePictureAsync({ quality: 0.85 });
      if (pic)
        v = await normalizePhoto(pic.uri, pic.width, pic.height, maxSize);
    } else v = await choosePhoto(camera, maxSize);
    if (v) {
      a.play("camera");
      setImage(v);
    }
  };
  return (
    <View
      style={{
        width: "100%",
        maxWidth: sp(96),
        alignSelf: "center",
        gap: sp(6),
        paddingVertical: 0,
      }}
    >
      {caption && (
        <View
          style={{
            alignSelf: "center",
            paddingVertical: sp(2),
            paddingHorizontal: sp(6),
            borderWidth: 4,
            borderColor: p.border,
            borderRadius: 40,
            backgroundColor: color || colors.green,
            ...hardShadow("#111", 6),
          }}
        >
          <Txt color="#111" bold utility="xl" tracking="tighter">
            {caption}
          </Txt>
        </View>
      )}
      <View
        style={{
          width: "100%",
          aspectRatio: 1,
          borderWidth: 5,
          borderColor: css.cameraCanvas.borderColor,
          borderRadius: 40,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: css.cameraCanvas.backgroundColor,
          ...hardShadow("#111", 8),
        }}
      >
        {image ? (
          <Image
            source={{ uri: image }}
            resizeMode={maxSize === 800 ? "cover" : "contain"}
            style={{ width: "100%", height: "100%", borderRadius: 34 }}
          />
        ) : permission?.granted && !failed ? (
          <View
            style={{
              position: "absolute",
              top: 0,
              bottom: 0,
              left: 0,
              right: 0,
              borderRadius: 34,
              overflow: "hidden",
            }}
          >
            <CameraView
              ref={cam}
              facing="back"
              style={{ flex: 1 }}
              onCameraReady={() => setReady(true)}
              onMountError={() => {
                setFailed(true);
                setReady(false);
              }}
            />
          </View>
        ) : (
          <View style={{ alignItems: "center", gap: 12 }}>
            <CameraGlyph color="#b6bec7" size={sp(16)} />
            <Txt color={css.cameraPlaceholder.color} bold>
              {a.t("camera.loadingCamera")}
            </Txt>
          </View>
        )}
      </View>
      {children}
      {!image && (
        <View style={{ flexDirection: "row", gap: sp(4) }}>
          <Btn
            bg={colors.green}
            style={{
              flex: 1,
              borderWidth: 5,
              paddingVertical: sp(4),
              borderRadius: sp(4),
              ...hardShadow("#111", 6),
            }}
            onPress={() => pick(true)}
          >
            <View style={{ alignItems: "center", gap: 5 }}>
              <CameraGlyph />
              <Txt bold color="#111" size={19}>
                {a.t("common.capture")}
              </Txt>
            </View>
          </Btn>
          <Btn
            bg={colors.blue}
            style={{
              flex: 1,
              borderWidth: 5,
              paddingVertical: sp(4),
              borderRadius: sp(4),
              ...hardShadow("#111", 6),
            }}
            onPress={() => pick(false)}
          >
            <View style={{ alignItems: "center", gap: 5 }}>
              <Svg
                width={sp(8)}
                height={sp(8)}
                viewBox="0 0 24 24"
                stroke="#111"
                strokeWidth={3}
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <Path d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
              </Svg>
              <Txt bold color="#111" size={19}>
                {a.t("common.upload")}
              </Txt>
            </View>
          </Btn>
        </View>
      )}
    </View>
  );
}
function PictureButtons({ setImage }: { setImage: (v: string) => void }) {
  const a = useApp();
  return (
    <View style={styles.row}>
      {[true, false].map((camera) => (
        <Btn
          key={String(camera)}
          bg={camera ? colors.green : colors.blue}
          onPress={async () => {
            const v = await choosePhoto(camera, 1000);
            if (v) setImage(v);
          }}
        >
          {a.t(camera ? "common.capture" : "common.upload")}
        </Btn>
      ))}
    </View>
  );
}
export function StampEditor({
  id,
  editing = false,
  back,
  onShare,
}: {
  id: string;
  editing?: boolean;
  back: () => void;
  onShare: (image: string, tag: string, station: string) => void;
}) {
  const a = useApp(),
    p = usePalette(),
    saved = editing ? a.personal.stamps[id] : undefined,
    s = a.idx.stations.get(id),
    window = useWindowDimensions(),
    [image, setImage] = useState(saved?.original || saved?.image || ""),
    [initialRaw] = useState<Raw | null>(() => {
      if (!saved) return null;
      try {
        return decode(saved.original || saved.image);
      } catch {
        return null;
      }
    }),
    [stage, setStage] = useState<"photo" | "crop" | "refine">(
      initialRaw ? "refine" : "photo",
    ),
    [corners, setCorners] = useState(initialCorners),
    [raw, setRaw] = useState<Raw | null>(initialRaw),
    [warped, setWarped] = useState(
      initialRaw ? saved?.original || saved?.image || "" : "",
    ),
    [preview, setPreview] = useState(""),
    [ink, setInk] = useState("#FF5252"),
    [contrast, setContrast] = useState(1),
    [flipped, setFlipped] = useState(false),
    [inverted, setInverted] = useState(false),
    [erase, setErase] = useState(false),
    [size, setSize] = useState(0.025),
    [strokes, setStrokes] = useState<Stroke[]>([]),
    [date, setDate] = useState(dateString(saved?.timestamp)),
    [dims, setDims] = useState({ width: 300, height: 300 }),
    [workspace, setWorkspace] = useState({
      width: window.width,
      height: window.height * 0.5,
    });
  const active = useRef(-1),
    stroke = useRef<Point[] | null>(null),
    start = useRef<Point | null>(null);
  useEffect(() => {
    if (!image) return;
    try {
      const d = decode(image);
      const max = Math.min(workspace.width, window.width),
        height = Math.min((max * d.height) / d.width, workspace.height);
      setDims({ height, width: (height * d.width) / d.height });
    } catch (e: any) {
      notice(e.message);
    }
  }, [image, window.width, workspace.width, workspace.height]);
  const display = useMemo(() => {
    if (!raw) return "";
    try {
      return encode(
        refine(raw, { color: ink, contrast, inverted, flipped, strokes }),
      );
    } catch {
      return "";
    }
  }, [raw, ink, contrast, inverted, flipped, strokes]);
  const point = (x: number, y: number, w: number, h: number) => ({
    x: clamp(x / w),
    y: clamp(y / h),
  });
  const load = (v: string) => {
    setImage(v);
    setCorners(initialCorners());
    setRaw(null);
    setStage("crop");
    setStrokes([]);
  };
  const next = () => {
    const raw = warp(decode(image), corners);
    const base = encode(raw);
    setRaw(raw);
    setWarped(base);
    setStage("refine");
    setStrokes([]);
  };
  const save = async () => {
    if (!display) throw new Error("No stamp to save.");
    await a.stamp(id, {
      image: display,
      original: warped,
      timestamp: parseDate(date),
    });
    a.play("confirm");
    back();
    if (!a.guest)
      confirm(
        a.t("post.shareToFeedMsg"),
        () => onShare(display, "New Stamp Collected", id),
        { title: a.t("post.shareToFeedTitle") },
      );
  };
  const refineDims = raw
    ? {
        width: Math.min(
          workspace.width,
          (workspace.height * raw.width) / raw.height,
        ),
        height:
          (Math.min(
            workspace.width,
            (workspace.height * raw.width) / raw.height,
          ) *
            raw.height) /
          raw.width,
      }
    : dims;
  const sp = (n: number) => spacing(n, a.settings.lang);
  const tool = (
    label: string,
    icon: "close" | "check" | "undo" | "flip" | "invert",
    fn: () => void | Promise<unknown>,
    bg: string,
    round = false,
  ) => (
    <Btn
      label={label}
      small
      bg={bg}
      onPress={fn}
      style={{
        width: sp(round ? 12 : 14),
        height: sp(round ? 12 : 14),
        minHeight: 0,
        padding: 0,
        borderWidth: round ? 3 : 4,
        borderRadius: round ? 100 : sp(3),
        borderColor: neutral.black,
        ...hardShadow(neutral.black, 4),
      }}
    >
      <EkiIcon
        name={icon}
        size={sp(6)}
        strokeWidth={round ? 4 : 3}
        color={bg === colors.green ? neutral.black : neutral.white}
      />
    </Btn>
  );
  const whiteText = (label: string) => (
    <Txt color={neutral.white} bold utility="sm" tracking="tighter">
      {label}
    </Txt>
  );
  if (stage === "photo")
    return (
      <Page bg={p.bg}>
        <Head title={a.t("camera.newStamp")} back={back} />
        <Content>
          <PhotoPanel
            image={image}
            setImage={load}
            caption={s ? name(s, a.settings.lang) : undefined}
            color={s ? a.idx.lines.get(s.lineId)?.color : undefined}
          />
          {!!image && (
            <Btn bg={colors.green} onPress={() => load(image)}>
              {a.t("camera.cropStamp")}
            </Btn>
          )}
        </Content>
      </Page>
    );
  return (
    <Page bg="#1a1a1a">
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          padding: sp(6),
          borderBottomWidth: 4,
          borderColor: neutral.black,
        }}
      >
        {tool(
          a.t("common.cancel"),
          "close",
          () => {
            if (stage === "refine" && editing) back();
            else if (stage === "refine") setStage("crop");
            else {
              setStage("photo");
              setImage("");
            }
          },
          "#1f2937",
          true,
        )}
        <Txt color={neutral.white} bold utility="2xl" tracking="tighter">
          {a.t(stage === "crop" ? "camera.cropStamp" : "camera.adjustStamp")}
        </Txt>
        {tool(
          a.t("common.confirm"),
          "check",
          stage === "crop" ? next : save,
          colors.green,
          true,
        )}
      </View>
      <View
        style={{
          flex: 1,
          minHeight: 0,
          alignItems: "center",
          justifyContent: "center",
          overflow: "hidden",
          backgroundColor: "#2a2a2a",
        }}
        onLayout={(e) => {
          const { width, height } = e.nativeEvent.layout;
          if (width > 0 && height > 0)
            setWorkspace((old) =>
              old.width === width && old.height === height
                ? old
                : { width, height },
            );
        }}
      >
        {stage === "crop" ? (
          <View
            style={{
              width: dims.width,
              height: dims.height,
              alignSelf: "center",
              backgroundColor: "white",
            }}
            onStartShouldSetResponder={() => true}
            onMoveShouldSetResponder={() => true}
            onResponderGrant={(e) => {
              const v = point(
                e.nativeEvent.locationX,
                e.nativeEvent.locationY,
                dims.width,
                dims.height,
              );
              active.current = corners.reduce(
                (best, c, i) =>
                  Math.hypot(c.x - v.x, c.y - v.y) <
                  Math.hypot(corners[best].x - v.x, corners[best].y - v.y)
                    ? i
                    : best,
                0,
              );
              start.current = v;
            }}
            onResponderMove={(e) => {
              const v = point(
                e.nativeEvent.locationX,
                e.nativeEvent.locationY,
                dims.width,
                dims.height,
              );
              setCorners((c) =>
                c.map((p, i) => (i === active.current ? v : p)),
              );
            }}
            onResponderRelease={() => (active.current = -1)}
          >
            <View
              pointerEvents="none"
              style={{
                position: "absolute",
                width: "100%",
                height: "100%",
              }}
            >
              <Image
                source={{ uri: image }}
                style={{ width: "100%", height: "100%" }}
              />
            </View>
            <Svg pointerEvents="none" width={dims.width} height={dims.height}>
              <Polygon
                points={corners
                  .map((c) => c.x * dims.width + "," + c.y * dims.height)
                  .join(" ")}
                stroke={colors.blue}
                strokeWidth={3}
                fill="#40C4FF22"
              />
              {corners.map((c, i) => (
                <Circle
                  key={i}
                  cx={c.x * dims.width}
                  cy={c.y * dims.height}
                  r={9}
                  fill={colors.green}
                  stroke="#111"
                  strokeWidth={2}
                />
              ))}
            </Svg>
          </View>
        ) : (
          <View
            style={{
              ...refineDims,
              alignSelf: "center",
              backgroundColor: "white",
            }}
            onStartShouldSetResponder={() => true}
            onMoveShouldSetResponder={() => true}
            onResponderGrant={(e) => {
              stroke.current = [
                point(
                  e.nativeEvent.locationX,
                  e.nativeEvent.locationY,
                  refineDims.width,
                  refineDims.height,
                ),
              ];
            }}
            onResponderMove={(e) => {
              if (stroke.current)
                stroke.current.push(
                  point(
                    e.nativeEvent.locationX,
                    e.nativeEvent.locationY,
                    refineDims.width,
                    refineDims.height,
                  ),
                );
            }}
            onResponderRelease={() => {
              const points = stroke.current;
              stroke.current = null;
              if (points) setStrokes((v) => [...v, { points, size, erase }]);
            }}
          >
            <View
              pointerEvents="none"
              style={{ width: "100%", height: "100%" }}
            >
              <Image
                source={{ uri: display }}
                style={{ width: "100%", height: "100%" }}
              />
            </View>
          </View>
        )}
      </View>
      <View
        style={{
          backgroundColor: "#1a1a1a",
          borderTopWidth: 4,
          borderColor: neutral.black,
          padding: sp(6),
          gap: sp(3),
        }}
      >
        {stage === "crop" ? (
          <View style={{ alignItems: "center" }}>
            {whiteText(a.t("camera.dragCorners"))}
          </View>
        ) : (
          <>
            <View
              style={{ flexDirection: "row", alignItems: "center", gap: sp(2) }}
            >
              <Btn
                onPress={() => setErase(false)}
                bg={!erase ? colors.blue : "#1f2937"}
                style={{
                  flex: 1,
                  minHeight: 0,
                  height: sp(14),
                  padding: 0,
                  borderRadius: sp(3),
                  borderWidth: 4,
                  borderColor: !erase ? neutral.white : "transparent",
                }}
              >
                <Txt
                  bold
                  color={!erase ? neutral.black : neutral.white}
                  tracking="tighter"
                >
                  {a.t("camera.brush")}
                </Txt>
              </Btn>
              <Btn
                onPress={() => setErase(true)}
                bg={erase ? colors.blue : "#1f2937"}
                style={{
                  flex: 1,
                  minHeight: 0,
                  height: sp(14),
                  padding: 0,
                  borderRadius: sp(3),
                  borderWidth: 4,
                  borderColor: erase ? neutral.white : "transparent",
                }}
              >
                <Txt
                  bold
                  color={erase ? neutral.black : neutral.white}
                  tracking="tighter"
                >
                  {a.t("camera.erase")}
                </Txt>
              </Btn>
              {tool(
                "Undo",
                "undo",
                () => setStrokes((v) => v.slice(0, -1)),
                "#374151",
              )}
              {tool(
                "Invert",
                "invert",
                () => setInverted((v) => !v),
                "#374151",
              )}
              {tool("Flip", "flip", () => setFlipped((v) => !v), "#374151")}
            </View>
            <View style={{ flexDirection: "row", gap: sp(4) }}>
              <View style={{ flex: 1 }}>
                {whiteText(a.t("camera.brushSize"))}
                <Slider
                  accessibilityLabel={a.t("camera.brushSize")}
                  minimumValue={0.01}
                  maximumValue={0.15}
                  step={0.005}
                  value={size}
                  onValueChange={setSize}
                  minimumTrackTintColor={colors.blue}
                  maximumTrackTintColor="#000"
                />
              </View>
              <View style={{ flex: 1 }}>
                {whiteText(a.t("camera.contrast"))}
                <Slider
                  accessibilityLabel={a.t("camera.contrast")}
                  minimumValue={0}
                  maximumValue={2}
                  step={0.05}
                  value={contrast}
                  onSlidingComplete={setContrast}
                  minimumTrackTintColor={colors.blue}
                  maximumTrackTintColor="#000"
                />
              </View>
            </View>
            <View
              style={{ flexDirection: "row", gap: sp(3), alignItems: "center" }}
            >
              <View style={{ flex: 1 }}>
                {whiteText(a.t("camera.stampDate"))}
                <Field
                  value={date}
                  onChangeText={setDate}
                  placeholder="YYYY-MM-DD"
                  style={{
                    backgroundColor: neutral.black,
                    borderWidth: 2,
                    borderColor: neutral.gray600,
                    color: neutral.white,
                    padding: sp(2),
                    minHeight: 0,
                  }}
                />
              </View>
              <View style={{ flex: 1 }}>
                {whiteText(a.t("camera.inkColor"))}
                <View
                  style={{ flexDirection: "row", flexWrap: "wrap", gap: 4 }}
                >
                  {[
                    "#FF5252",
                    "#111111",
                    "#1565C0",
                    "#2E7D32",
                    "#6A1B9A",
                    "#EF6C00",
                  ].map((c) => (
                    <Btn
                      key={c}
                      label={c}
                      bg={c}
                      small
                      onPress={() => setInk(c)}
                      style={{
                        width: 25,
                        height: 25,
                        minHeight: 0,
                        padding: 0,
                        borderWidth: ink === c ? 3 : 1,
                        borderColor: neutral.white,
                        borderRadius: 4,
                      }}
                    >
                      {" "}
                    </Btn>
                  ))}
                </View>
              </View>
            </View>
          </>
        )}
      </View>
    </Page>
  );
}
export function ModelEditor({
  lineId,
  id,
  back,
  onShare,
}: {
  lineId: string;
  id?: string;
  back: () => void;
  onShare: (image: string, tag: string, station: string) => void;
}) {
  const a = useApp(),
    l = a.idx.lines.get(lineId),
    m = id ? a.personal.models[id] : undefined,
    [image, setImage] = useState(m?.image || ""),
    [model, setModel] = useState(m?.name || ""),
    [date, setDate] = useState(dateString(m?.timestamp));
  const sp = (n: number) => spacing(n, a.settings.lang),
    p = usePalette();
  const save = async () => {
    if (!image) throw new Error("Select a photo.");
    await a.model(id || Date.now().toString(), {
      line_id: lineId,
      image,
      name: model.trim() || "Unknown Model",
      timestamp: parseDate(date),
    });
    a.play("confirm");
    back();
    if (!a.guest)
      confirm(
        a.t("post.shareToFeedMsg"),
        () => onShare(image, "New Train Model", ""),
        { title: a.t("post.shareToFeedTitle") },
      );
  };
  return (
    <Page>
      <Head title={a.t("camera.newModel")} back={back} />
      <Content>
        <PhotoPanel
          image={image}
          setImage={setImage}
          caption={
            id ? a.t("camera.editModel") : l ? name(l, a.settings.lang) : lineId
          }
          color={id ? colors.green : l?.color}
          maxSize={800}
        >
          <View
            style={{
              width: "100%",
              maxWidth: sp(96),
              alignSelf: "center",
              gap: sp(4),
            }}
          >
            <Field
              placeholder={a.t("camera.trainModel")}
              value={model}
              onChangeText={setModel}
              style={{
                borderWidth: 4,
                borderRadius: sp(4),
                paddingHorizontal: sp(4),
                paddingVertical: sp(3),
              }}
            />
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                gap: sp(3),
                borderWidth: 4,
                borderColor: p.border,
                backgroundColor: p.input,
                borderRadius: sp(4),
                padding: sp(4),
              }}
            >
              <Txt bold size={12} tracking="widest">
                {a.t("camera.dateSpotted")}
              </Txt>
              <Field
                value={date}
                onChangeText={setDate}
                placeholder="YYYY-MM-DD"
                style={{
                  minHeight: 0,
                  borderWidth: 3,
                  borderRadius: sp(3),
                  padding: sp(2),
                  maxWidth: "60%",
                }}
              />
            </View>
            {!!image && (
              <>
                <View style={{ flexDirection: "row", gap: sp(4) }}>
                  <Btn
                    bg={
                      selectorStyles(a.settings.dark).modelRetake
                        .backgroundColor
                    }
                    onPress={() => setImage("")}
                    style={{
                      flex: 1,
                      borderWidth: 5,
                      borderRadius: sp(4),
                      paddingVertical: sp(4),
                      ...hardShadow(neutral.black, 6),
                    }}
                    textUtility="xl"
                  >
                    <View style={{ alignItems: "center", gap: sp(2) }}>
                      <EkiIcon
                        name="retake"
                        size={sp(8)}
                        strokeWidth={3}
                        color={neutral.black}
                      />
                      <Txt
                        bold
                        utility="xl"
                        color={neutral.black}
                        tracking="tighter"
                      >
                        {a.t("common.retake")}
                      </Txt>
                    </View>
                  </Btn>
                  <Btn
                    bg={colors.green}
                    onPress={save}
                    style={{
                      flex: 1,
                      borderWidth: 5,
                      borderRadius: sp(4),
                      paddingVertical: sp(4),
                      ...hardShadow(neutral.black, 6),
                    }}
                    textUtility="xl"
                  >
                    <View style={{ alignItems: "center", gap: sp(2) }}>
                      <EkiIcon
                        name="check"
                        size={sp(8)}
                        strokeWidth={4}
                        color={neutral.black}
                      />
                      <Txt
                        bold
                        utility="xl"
                        color={neutral.black}
                        tracking="tighter"
                      >
                        {a.t("common.save")}
                      </Txt>
                    </View>
                  </Btn>
                </View>
              </>
            )}
          </View>
        </PhotoPanel>
      </Content>
    </Page>
  );
}
export function StampBook({ back }: { back: () => void }) {
  const a = useApp(),
    [page, setPage] = useState(0),
    [memo, setMemo] = useState(""),
    [query, setQuery] = useState(""),
    [searchFocused, setSearchFocused] = useState(false),
    allItems = useMemo(
      () =>
        Object.entries(a.personal.stamps).sort(
          ([, a], [, b]) => b.timestamp - a.timestamp,
        ),
      [a.personal.stamps],
    ),
    items = useMemo(
      () => filterStampBookEntries(allItems, a.idx.stations, query),
      [allItems, a.idx.stations, query],
    ),
    noMatches = !!query.trim() && allItems.length > 0 && items.length === 0,
    index = Math.min(page, Math.max(0, items.length - 1)),
    entry = items[index],
    id = entry?.[0],
    s = id ? a.idx.stations.get(id) : undefined,
    stamp = entry?.[1],
    rotation = useMemo(() => (Math.random() * 8 - 4).toFixed(1), [id]);
  const memoDirty = useRef(false);
  useEffect(() => {
    let active = true;
    memoDirty.current = false;
    setMemo("");
    if (id)
      AsyncStorage.getItem("eki-memo-" + (a.uid || "demo") + "-" + id)
        .then((v) => {
          if (active && !memoDirty.current) setMemo(v || "");
        })
        .catch(() => {});
    return () => {
      active = false;
    };
  }, [id, a.uid]);
  const insets = useSafeAreaInsets(),
    window = useWindowDimensions(),
    lang = a.settings.lang,
    sp = (n: number) => spacing(n, lang);
  const bookWidth = Math.min(
    window.width - sp(8),
    sp(96),
    Math.max(
      260,
      (window.height - insets.top - insets.bottom - sp(48)) * 0.75,
    ),
  );
  const search = (v: string) => {
    setQuery(v);
    setPage(0);
  };
  const update = (v: string) => {
    memoDirty.current = true;
    setMemo(v);
    if (id)
      AsyncStorage.setItem("eki-memo-" + (a.uid || "demo") + "-" + id, v).catch(
        () => {},
      );
  };
  return (
    <KeyboardAvoidingView
      testID="stamp-book"
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={{ flex: 1, backgroundColor: "rgba(17,24,39,.9)" }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: sp(3),
          paddingTop: insets.top + sp(6),
          paddingHorizontal: sp(6),
          paddingBottom: sp(3),
          zIndex: 50,
        }}
      >
        <View style={{ flex: 1, alignItems: "center" }}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: sp(2),
              width: "100%",
              maxWidth: sp(96),
              backgroundColor: neutral.white,
              borderColor: neutral.black,
              borderWidth: 4,
              borderRadius: sp(4),
              paddingHorizontal: sp(3),
              ...hardShadow(neutral.black, searchFocused ? 6 : 4),
            }}
          >
            <EkiIcon
              name="search"
              color={neutral.black}
              strokeWidth={4}
              size={sp(4)}
            />
            <TextInput
              testID="stamp-book-search-input"
              accessibilityLabel={a.t("book.searchPlaceholder")}
              placeholder={a.t("book.searchPlaceholder")}
              placeholderTextColor={neutral.gray400}
              value={query}
              onChangeText={search}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setSearchFocused(false)}
              onSubmitEditing={() => Keyboard.dismiss()}
              autoCorrect={false}
              autoCapitalize="none"
              returnKeyType="search"
              style={{
                flex: 1,
                minWidth: 0,
                paddingVertical: sp(3),
                ...typeStyle(lang, "sm", { bold: true }),
                color: neutral.black,
                includeFontPadding: false,
              }}
            />
            {!!query && (
              <Pressable
                testID="stamp-book-clear-search"
                accessibilityRole="button"
                accessibilityLabel={a.t("book.clearSearch")}
                onPress={() => search("")}
                hitSlop={6}
                style={{ padding: sp(1) }}
              >
                <EkiIcon
                  name="close"
                  color={neutral.black}
                  strokeWidth={4}
                  size={sp(4)}
                />
              </Pressable>
            )}
          </View>
        </View>
        <Btn
          onPress={back}
          label={a.t("book.close")}
          small
          style={{
            width: sp(12),
            height: sp(12),
            borderRadius: 100,
            borderWidth: 4,
            borderColor: neutral.black,
            backgroundColor: neutral.white,
            padding: 0,
            ...hardShadow(neutral.black, 4),
          }}
        >
          <EkiIcon
            name="close"
            size={sp(6)}
            strokeWidth={4}
            color={neutral.black}
          />
        </Btn>
      </View>
      <ScrollView
        {...hiddenScrollIndicators}
        testID="stamp-book-scroll"
        keyboardShouldPersistTaps="handled"
        style={{ flex: 1 }}
        contentContainerStyle={{
          flexGrow: 1,
          alignItems: "center",
          justifyContent: "center",
          paddingHorizontal: sp(4),
          paddingTop: sp(3),
          paddingBottom: insets.bottom + sp(4),
        }}
      >
        <View
          style={{
            width: bookWidth,
            aspectRatio: 3 / 4,

            borderWidth: 4,
            borderColor: "#111",
            backgroundColor: "#FDFBF7",
            borderTopRightRadius: sp(6),
            borderBottomRightRadius: sp(6),
            borderTopLeftRadius: sp(1.5),
            borderBottomLeftRadius: sp(1.5),
            flexDirection: "row",
            overflow: "hidden",
            ...hardShadow("#000", 12),
          }}
        >
          <View
            style={{
              width: sp(8),
              backgroundColor: "#e5e7eb",
              borderRightWidth: 2,
              borderColor: "#9ca3af",
              justifyContent: "space-evenly",
              alignItems: "center",
            }}
          >
            {[0, 1, 2, 3].map((i) => (
              <View
                key={i}
                style={{
                  width: sp(3),
                  height: sp(3),
                  borderRadius: 6,
                  borderWidth: 2,
                  borderColor: "#111",
                  backgroundColor: "#9ca3af",
                }}
              />
            ))}
          </View>
          {stamp ? (
            <View style={{ flex: 1, padding: sp(6), gap: sp(4) }}>
              <View
                style={{
                  alignItems: "center",
                  borderBottomWidth: 3,
                  borderColor: "#111",
                  paddingBottom: 8,
                }}
              >
                <View
                  style={{
                    backgroundColor: "#111",
                    width: sp(12),
                    height: sp(1),
                    marginBottom: 6,
                  }}
                />
                <Txt color="#111" utility="xl" tracking="tighter" bold>
                  {s ? name(s, a.settings.lang) : id}
                </Txt>
              </View>
              <Image
                source={{ uri: stamp.image }}
                style={{
                  flex: 1,
                  width: "100%",
                  minHeight: 60,
                  transform: [{ rotate: rotation + "deg" }],
                }}
                resizeMode="contain"
              />
              <View
                style={{
                  borderTopWidth: 3,
                  borderColor: "#111",
                  paddingTop: 8,
                  gap: 5,
                }}
              >
                <View style={styles.space}>
                  <Txt color="#111" size={10} tracking="widest" bold>
                    {a.t("book.dateStamped")}
                  </Txt>
                  <Txt color="#555" size={10}>
                    {stamp.timestamp
                      ? new Date(stamp.timestamp).toLocaleDateString(
                          lang === "ja" ? "ja-JP" : "en-US",
                        )
                      : a.t("common.unknown")}
                  </Txt>
                </View>
                <Txt color="#111" bold size={10}>
                  {a.t("book.memo")}
                </Txt>
                <TextInput
                  value={memo}
                  onChangeText={update}
                  placeholder={a.t("book.writeMemory")}
                  multiline
                  style={{
                    minHeight: sp(18),
                    ...typeStyle(lang, "sm", { bold: true }),
                    color: "#333",
                    textAlignVertical: "top",
                    borderBottomWidth: 1,
                    borderColor: "#ccc",
                  }}
                />
              </View>
            </View>
          ) : (
            <View
              style={{
                flex: 1,
                alignItems: "center",
                justifyContent: "center",
                gap: 12,
                padding: sp(6),
              }}
            >
              <EkiIcon name="book" color="#b6bec7" size={sp(16)} />
              <Txt color="#9ca3af" utility="xl" tracking="tighter" bold>
                {a.t(noMatches ? "book.noMatchingStamps" : "book.emptyPages")}
              </Txt>
              <Text
                style={{
                  ...typeStyle(lang, "sm", { bold: true }),
                  color: neutral.gray400,
                  textAlign: "center",
                }}
              >
                {a.t(noMatches ? "book.tryDifferentSearch" : "book.goExplore")}
              </Text>
            </View>
          )}
        </View>
        <View
          style={{
            ...styles.space,
            width: bookWidth,
            marginTop: sp(8),
            paddingHorizontal: sp(4),
          }}
        >
          <Btn
            label={a.t("book.previousPage")}
            disabled={!stamp || index === 0}
            style={{
              width: sp(14),
              height: sp(14),
              borderRadius: 100,
              borderWidth: 4,
              borderColor: neutral.black,
              backgroundColor: neutral.white,
              padding: 0,
              ...hardShadow(neutral.black, 4),
            }}
            onPress={() => {
              setPage(index - 1);
              a.play("page");
            }}
          >
            <EkiIcon
              name="back"
              size={sp(6)}
              strokeWidth={4}
              color={neutral.black}
            />
          </Btn>
          <View
            testID="stamp-book-page-indicator"
            accessibilityLiveRegion="polite"
            style={{
              backgroundColor: "white",
              paddingHorizontal: sp(4),
              justifyContent: "center",
              borderWidth: 4,
              borderColor: "#111",
              borderRadius: 12,
              ...hardShadow("#111", 4),
            }}
          >
            <Txt color="#111" bold utility="lg">
              {stamp ? index + 1 : 0} / {items.length}
            </Txt>
          </View>
          <Btn
            label={a.t("book.nextPage")}
            disabled={!stamp || index === items.length - 1}
            style={{
              width: sp(14),
              height: sp(14),
              borderRadius: 100,
              borderWidth: 4,
              borderColor: neutral.black,
              backgroundColor: neutral.white,
              padding: 0,
              ...hardShadow(neutral.black, 4),
            }}
            onPress={() => {
              setPage(index + 1);
              a.play("page");
            }}
          >
            <View style={{ transform: [{ rotate: "180deg" }] }}>
              <EkiIcon
                name="back"
                size={sp(6)}
                strokeWidth={4}
                color={neutral.black}
              />
            </View>
          </Btn>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
