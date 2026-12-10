import { rem, spacing, type Language } from "./original";
export function indexLayout(
  lang: Language,
  ios: boolean,
  safeTop = 0,
  safeBottom = 0,
) {
  const s = (n: number) => spacing(n, lang);
  return {
    topBarTop: safeTop + s(ios ? 2 : 8),
    topBarMax: rem(36, lang),
    filterTop: safeTop + rem(6, lang),
    navHeight: safeBottom + rem(ios ? 5 : 6, lang),
    navRowHeight: s(20),
    navRowMax: rem(32, lang),
    panelTop: safeTop + s(ios ? 2 : 8),
    panelBottom: safeBottom + rem(ios ? 8 : 10, lang),
    panelPadding: s(ios ? 4 : 6),
    frameMax: rem(28, lang),
  };
}
export function zoomForWidth(width: number, longitudeDelta: number) {
  return Math.log2(
    (360 * Math.max(width, 1)) / 256 / Math.max(longitudeDelta, 0.000001),
  );
}
export function markerMetrics(zoom: number) {
  return {
    diameter: Math.max(8, zoom - 4) * 2,
    border: Math.max(5, zoom * 0.5),
    track: Math.round(Math.max(6, zoom * 0.6)),
  };
}
export function lighten(color: string, percent = 40) {
  const raw = color.replace(/^#/, "");
  const hex =
    raw.length === 3
      ? raw
          .split("")
          .map((c) => c + c)
          .join("")
      : raw;
  if (!/^[0-9a-f]{6}$/i.test(hex)) return "#ffffff";
  return (
    "#" +
    [0, 2, 4]
      .map((i) =>
        Math.max(
          0,
          Math.min(
            255,
            parseInt(hex.slice(i, i + 2), 16) + Math.round(2.55 * percent),
          ),
        )
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  );
}
