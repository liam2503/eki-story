import { colors, neutral, spacing, rootSize, type Language } from "./original";
export function settingsLayout(lang: Language) {
  const s = (n: number) => spacing(n, lang);
  return {
    framePadding: s(6),
    frameTop: s(8),
    headingMargin: s(4),
    sectionGap: s(4),
    privacyTop: s(8),
    privacyBottom: s(8),
    rowBorder: 4,
    rowRadius: s(4),
    rowPaddingX: s(6),
    rowPaddingY: s(4),
    rowShadow: 6,
    controlBorder: 3,
    controlRadius: s(3),
    langPaddingX: s(4),
    langPaddingY: s(1),
    toggleWidth: 56,
    toggleHeight: 32,
    knobSize: 18,
    knobOffset: 3,
    knobTravel: 1.5 * rootSize(lang),
    buttonPaddingX: s(5),
    buttonPaddingY: s(3),
    buttonShadow: 4,
    footerTop: s(12),
    footerPadding: s(6),
    footerBottom: s(8),
  };
}
export function settingsColors(dark: boolean) {
  return {
    heading: dark ? neutral.white : neutral.black,
    card: dark ? neutral.slate800 : neutral.white,
    cardBorder: dark ? neutral.slate600 : neutral.black,
    controlBorder: neutral.black,
    selected: colors.green,
    unselected: neutral.gray300,
    unselectedText: neutral.gray600,
    footer: dark ? neutral.gray500 : neutral.gray400,
    footerBorder: dark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)",
  };
}
