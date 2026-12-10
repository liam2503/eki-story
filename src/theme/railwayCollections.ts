import { spacing, type Language, neutral } from "./original";
export function railwayLayout(lang: Language) {
  const s = (n: number) => spacing(n, lang);
  return {
    framePadding: s(6),
    frameTop: s(8),
    frameGap: s(6),
    selectorHeight: 44,
    selectorGap: s(3),
    cardBorder: 3,
    cardRadius: 20,
    cardPadding: s(4),
    cardGap: s(3),
    fractionSize: s(14),
    segmentHeight: s(2),
    segmentGap: s(1),
    stationDot: s(8),
    stationDotTop: s(1),
    stationGap: s(6),
    stationRowGap: s(12),
    trackWidth: s(4),
    detailPadding: s(8),
    stampSize: s(32),
    modelGap: s(4),
    previewMax: s(96),
  };
}
export function railwayColors(dark: boolean) {
  return {
    card: dark ? neutral.slate800 : neutral.white,
    border: dark ? neutral.slate700 : neutral.black,
    detailBorder: dark ? neutral.slate600 : neutral.black,
    text: dark ? neutral.slate100 : neutral.black,
    cardShadow: dark ? 8 : 4,
    dropdownHover: dark ? neutral.slate700 : neutral.gray100,
    muted: dark ? neutral.slate500 : neutral.gray400,
    segment: neutral.gray200,
    detailBg: dark ? neutral.slate900 : neutral.white,
  };
}
