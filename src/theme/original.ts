/**
 * Visual source of truth for Eki Story's original style.css and Tailwind theme.
 * Values are logical units (CSS px on web, dp/pt on React Native).
 * Explicit [Npx] values are intentionally not scaled with root font size.
 */
export type Language = "en" | "ja";
export type StyleArea =
  | "root"
  | "map"
  | "nav"
  | "list"
  | "lineDetail"
  | "profile"
  | "feed"
  | "settings"
  | "stamp"
  | "model";

export const colors = {
  blue: "#40C4FF",
  green: "#B2FF59",
  pink: "#FF80AB",
  red: "#FF5252",
  gray: "#CFD8DC",
  yellow: "#FFD740",
} as const;

export const neutral = {
  black: "#000000",
  white: "#ffffff",
  gray100: "#f3f4f6",
  gray200: "#e5e7eb",
  gray300: "#d1d5db",
  gray400: "#9ca3af",
  gray500: "#6b7280",
  gray600: "#4b5563",
  slate900: "#0f172a",
  slate800: "#1e293b",
  slate700: "#334155",
  slate600: "#475569",
  slate500: "#64748b",
  slate400: "#94a3b8",
  slate100: "#f1f5f9",
  feedDark: "#1a1a2e",
  feedBorder: "#2d2d4a",
  bodyLight: "#f0f0f0",
} as const;

export const rootSize = (lang: Language) => (lang === "ja" ? 12 : 15);
export const rem = (units: number, lang: Language) => units * rootSize(lang);
export const spacing = (tailwindUnits: number, lang: Language) =>
  rem(tailwindUnits / 4, lang);

export const font = {
  normal: "Quantico_400Regular",
  italic: "Quantico_400Regular_Italic",
  bold: "Quantico_700Bold",
  boldItalic: "Quantico_700Bold_Italic",
} as const;

// Tailwind v3 default typography (rem font-size, rem line-height).
// The original installs only Quantico 400 and 700. font-black maps to 700.
export const textSizes = {
  xs: [0.75, 1],
  sm: [0.875, 1.25],
  base: [1, 1.5],
  lg: [1.125, 1.75],
  xl: [1.25, 1.75],
  "2xl": [1.5, 2],
  "3xl": [1.875, 2.25],
  "4xl": [2.25, 2.5],
  "5xl": [3, 3],
  "6xl": [3.75, 3.75],
} as const;
export type TextSize = keyof typeof textSizes;
export type Tracking =
  "tighter" | "tight" | "normal" | "wide" | "wider" | "widest";
const tracking = {
  tighter: -0.05,
  tight: -0.025,
  normal: 0,
  wide: 0.025,
  wider: 0.05,
  widest: 0.1,
};
export function typeStyle(
  lang: Language,
  size: TextSize,
  opts: {
    bold?: boolean;
    italic?: boolean;
    tracking?: Tracking;
    leading?: "none" | "tight" | "normal";
  } = {},
) {
  const [em, leading] = textSizes[size];
  const fontSize = rem(em, lang);
  return {
    fontFamily: opts.bold
      ? opts.italic
        ? font.boldItalic
        : font.bold
      : opts.italic
        ? font.italic
        : font.normal,
    fontSize,
    lineHeight:
      opts.leading === "none"
        ? fontSize
        : opts.leading === "tight"
          ? fontSize * 1.25
          : opts.leading === "normal"
            ? fontSize * 1.5
            : rem(leading, lang),
    letterSpacing: fontSize * tracking[opts.tracking || "normal"],
  };
}

export function hardShadow(color: string = neutral.black, offset = 4) {
  return { boxShadow: `${offset}px ${offset}px 0px ${color}` };
}

export interface Palette {
  bg: string;
  card: string;
  text: string;
  border: string;
  muted: string;
  input: string;
  placeholder: string;
  shadow: string;
  cardShadow: number;
  heading: string;
  icon: string;
  idleControl: string;
}
export function palette(dark: boolean, area: StyleArea = "root"): Palette {
  const n = neutral;
  const p: Palette = dark
    ? {
        bg: n.slate900,
        card: n.slate800,
        text: n.slate100,
        border: n.slate600,
        muted: n.slate400,
        input: n.slate700,
        placeholder: n.slate500,
        shadow: n.slate600,
        cardShadow: 4,
        heading: n.slate100,
        icon: n.slate100,
        idleControl: n.slate700,
      }
    : {
        bg: n.bodyLight,
        card: n.white,
        text: n.black,
        border: n.black,
        muted: n.gray500,
        input: n.gray100,
        placeholder: n.gray400,
        shadow: n.black,
        cardShadow: 4,
        heading: n.black,
        icon: n.black,
        idleControl: n.gray300,
      };
  if (area === "lineDetail" || area === "stamp" || area === "model") {
    p.bg = dark ? n.slate900 : n.white;
  }
  if (!dark) return p;
  switch (area) {
    case "nav":
      p.icon = n.slate400;
      break;
    case "settings":
      p.heading = n.white;
      break;
    case "feed":
      p.card = n.feedDark;
      p.border = n.feedBorder;
      p.heading = colors.pink;
      p.shadow = n.black;
      break;
    case "list":
      p.border = n.slate700;
      p.shadow = n.slate700;
      p.cardShadow = 8;
      p.heading = colors.blue;
      p.input = n.slate800;
      break;
    case "profile":
      p.border = n.slate700;
      p.shadow = n.slate700;
      p.cardShadow = 6;
      p.heading = colors.green;
      break;
    case "lineDetail":
      p.input = n.slate800;
      p.placeholder = n.slate500;
      p.muted = n.slate500;
      break;
    case "stamp":
    case "model":
      p.card = n.slate900;
      p.input = n.slate800;
      p.border = n.slate700;
      p.shadow = n.black;
      p.placeholder = n.slate600;
      break;
  }
  return p;
}

// Selector-specific exceptions from style.css, kept separate from generic
// palette so individual screens do not accidentally inherit another's colors.
export function selectorStyles(dark: boolean) {
  const n = neutral;
  const base = palette(dark);
  return {
    topBar: {
      backgroundColor: base.card,
      borderColor: base.border,
      ...hardShadow(base.shadow, 8),
    },
    topBarText: { color: base.text },
    versionText: { color: dark ? n.slate100 : n.gray400 },
    stationSearch: {
      backgroundColor: base.input,
      color: base.text,
      borderColor: base.border,
      placeholder: base.placeholder,
    },
    searchResults: { backgroundColor: base.card, borderColor: base.border },
    bottomNav: {
      backgroundColor: base.card,
      borderColor: base.border,
      ...(dark ? hardShadow(n.slate600, 12) : {}),
    },
    navCornerIcon: dark ? n.slate400 : n.black,
    tooltip: {
      backgroundColor: base.card,
      borderColor: base.border,
      color: base.text,
    },
    listSearch: {
      backgroundColor: base.card,
      borderColor: dark ? n.slate700 : n.black,
      color: base.text,
      placeholder: base.placeholder,
    },
    listDropdown: {
      backgroundColor: base.card,
      borderColor: dark ? n.slate700 : n.black,
      hover: dark ? n.slate700 : n.gray100,
    },
    lineDetailBack: {
      backgroundColor: base.card,
      borderColor: base.border,
      ...hardShadow(base.shadow, 4),
    },
    cameraCanvas: {
      backgroundColor: dark ? n.slate800 : n.gray100,
      borderColor: dark ? n.slate700 : n.black,
    },
    cameraClose: {
      backgroundColor: dark ? n.slate800 : n.gray100,
      borderColor: dark ? n.slate700 : n.black,
      icon: base.text,
    },
    cameraPlaceholder: { color: dark ? n.slate600 : n.gray400 },
    modelInput: {
      backgroundColor: dark ? n.slate800 : n.gray100,
      color: base.text,
      borderColor: dark ? n.slate700 : n.black,
    },
    modelRetake: { backgroundColor: dark ? n.slate700 : n.gray100 },
  } as const;
}
export const timing = {
  panel: 500,
  lineDetail: 300,
  tooltip: 200,
  modal: 300,
  book: 500,
} as const;
export const panelTint = (color: string, dark: boolean) => {
  const hex = (dark ? neutral.slate900 : color).slice(1);
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return `rgba(${r}, ${g}, ${b}, ${dark ? 0.95 : 0.9})`;
};
