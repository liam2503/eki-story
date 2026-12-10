import { colors, neutral, spacing, type Language } from "./original";
export function profileLayout(lang: Language) {
  const s = (n: number) => spacing(n, lang);
  return {
    framePadding: s(6),
    frameTop: s(8),
    frameBottom: s(32),
    sectionGap: s(6),
    cardPadding: s(6),
    cardBorder: 5,
    cardRadius: 32,
    cardGap: s(4),
    avatarSize: s(20),
    avatarIcon: s(10),
    avatarBorder: 4,
    statPadding: s(3),
    statRadius: s(4),
    statBorder: 3,
    statGap: s(3),
    rowAvatar: s(8),
    rowIcon: s(4),
    rowBorder: 3,
    rowPadding: s(3),
    rowRadius: s(3),
    rowGap: s(3),
    actionSize: s(8),
    actionIcon: s(5),
    postPadding: s(4),
    postBorder: 3,
    postRadius: s(4),
  };
}
export function profileColors(dark: boolean) {
  return {
    heading: dark ? colors.green : neutral.black,
    card: dark ? neutral.slate800 : neutral.white,
    cardBorder: dark ? neutral.slate700 : neutral.black,
    cardShadow: dark ? neutral.slate700 : neutral.black,
    shadowSize: dark ? 6 : 8,
    innerBorder: dark ? neutral.slate600 : neutral.black,
    row: dark ? neutral.slate700 : neutral.gray100,
    inputFocus: dark ? neutral.slate600 : neutral.white,
    text: dark ? neutral.white : neutral.black,
    caption: dark ? neutral.gray200 : neutral.black,
    secondary: dark ? neutral.gray400 : neutral.gray500,
    muted: neutral.gray400,
    image: dark ? neutral.slate600 : neutral.gray200,
    imageBorder: dark ? neutral.slate500 : neutral.black,
  };
}
