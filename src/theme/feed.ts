import { neutral, spacing, type Language } from "./original";

// feed.html declares max-w-md in the shell and max-w-sm on individual posts.
// The HTML fragment's extra px-6 is preserved when space permits; on narrow
// devices we reduce it enough to keep the original single-row toolbar usable.
export function feedLayout(lang: Language, detail = false) {
  const s = (n: number) => spacing(n, lang);
  return {
    cardMaxWidth: s(96),
    cardPadding: s(detail ? 4 : 5),
    cardRadius: detail ? 20 : 28,
    cardBorder: 4,
    cardShadow: 6,
    itemGap: s(8),
    headerGap: s(3),
    headerMargin: s(8),
    actionGap: s(3),
    actionMargin: s(4),
    tagGap: s(1.5),
    smallActionSize: s(detail ? 7 : 9),
  };
}
export function feedColors(dark: boolean, detail = false) {
  return {
    surface: dark ? neutral.slate900 : neutral.white,
    card: dark ? (detail ? neutral.slate800 : neutral.feedDark) : neutral.white,
    cardBorder: dark
      ? detail
        ? neutral.slate600
        : neutral.feedBorder
      : neutral.black,
    border: dark ? neutral.slate600 : neutral.black,
    text: dark ? neutral.slate100 : neutral.black,
    caption: dark
      ? detail
        ? neutral.gray200
        : neutral.slate400
      : neutral.black,
    muted: neutral.gray400,
    field: dark ? neutral.slate800 : neutral.gray100,
    inactive: dark ? neutral.slate700 : neutral.white,
    filter: dark ? neutral.slate700 : neutral.gray200,
    filterSelected: dark ? neutral.slate800 : neutral.white,
    label: dark ? neutral.gray300 : neutral.black,
  };
}
