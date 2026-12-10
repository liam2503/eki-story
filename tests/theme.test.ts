import test from "node:test";
import assert from "node:assert/strict";
import {
  rootSize,
  rem,
  spacing,
  typeStyle,
  palette,
  selectorStyles,
  hardShadow,
  panelTint,
  timing,
  colors,
} from "../src/theme/original";

test("original HTML rem sizes differ for English and Japanese", () => {
  assert.equal(rootSize("en"), 15);
  assert.equal(rootSize("ja"), 12);
  assert.equal(rem(2, "en"), 30);
  assert.equal(rem(2, "ja"), 24);
  assert.equal(spacing(8, "en"), 30);
  assert.equal(spacing(8, "ja"), 24);
});

test("Tailwind font-black uses loaded Quantico bold; sizing and tracking match CSS", () => {
  const en = typeStyle("en", "4xl", { bold: true, tracking: "tighter" });
  const ja = typeStyle("ja", "4xl", { bold: true, tracking: "tighter" });
  assert.equal(en.fontSize, 33.75);
  assert.equal(en.lineHeight, 37.5);
  assert.equal(en.letterSpacing, -1.6875);
  assert.equal(ja.fontSize, 27);
  assert.equal(ja.lineHeight, 30);
  assert.equal(en.fontFamily, "Quantico_700Bold");
  assert.equal(
    typeStyle("en", "xs", { italic: true }).fontFamily,
    "Quantico_400Regular_Italic",
  );
  assert.equal(typeStyle("en", "sm", { leading: "none" }).lineHeight, 13.125);
});

test("body, top bar, navigation and tooltip colors match style.css", () => {
  const light = palette(false);
  const dark = palette(true);
  assert.equal(light.bg, "#f0f0f0");
  assert.equal(light.border, "#000000");
  assert.equal(dark.bg, "#0f172a");
  const css = selectorStyles(true);
  assert.equal(css.topBar.backgroundColor, "#1e293b");
  assert.equal(css.topBar.borderColor, "#475569");
  assert.equal(css.topBar.boxShadow, "8px 8px 0px #475569");
  assert.equal(css.stationSearch.backgroundColor, "#334155");
  assert.equal(css.stationSearch.placeholder, "#64748b");
  assert.equal(css.bottomNav.boxShadow, "12px 12px 0px #475569");
  assert.equal(css.navCornerIcon, "#94a3b8");
  assert.equal(css.tooltip.backgroundColor, "#1e293b");
});

test("feed, list and profile retain their distinct dark selectors", () => {
  const feed = palette(true, "feed"),
    list = palette(true, "list"),
    profile = palette(true, "profile");
  assert.equal(feed.card, "#1a1a2e");
  assert.equal(feed.border, "#2d2d4a");
  assert.equal(list.border, "#334155");
  assert.equal(list.cardShadow, 8);
  assert.equal(profile.border, "#334155");
  assert.equal(profile.cardShadow, 6);
  assert.equal(feed.heading, colors.pink);
  assert.equal(list.heading, colors.blue);
  assert.equal(profile.heading, colors.green);
  assert.equal(selectorStyles(true).listDropdown.hover, "#334155");
});

test("camera and line-detail dark exceptions do not modify the root palette", () => {
  const css = selectorStyles(true);
  assert.equal(palette(true, "stamp").card, "#0f172a");
  assert.equal(palette(true, "model").input, "#1e293b");
  assert.equal(css.cameraCanvas.borderColor, "#334155");
  assert.equal(css.cameraPlaceholder.color, "#475569");
  assert.equal(css.modelRetake.backgroundColor, "#334155");
  assert.equal(palette(true, "lineDetail").input, "#1e293b");
  assert.equal(palette(true).input, "#334155");
  assert.equal(palette(false, "model").bg, "#ffffff");
});

test("original opacity, timing and solid offset shadows are exact", () => {
  assert.equal(panelTint(colors.blue, false), "rgba(64, 196, 255, 0.9)");
  assert.equal(panelTint(colors.blue, true), "rgba(15, 23, 42, 0.95)");
  assert.equal(timing.panel, 500);
  assert.equal(timing.lineDetail, 300);
  assert.equal(hardShadow("#000000", 8).boxShadow, "8px 8px 0px #000000");
});
