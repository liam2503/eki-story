import { test } from "node:test";
import assert from "node:assert/strict";
import {
  indexLayout,
  markerMetrics,
  lighten,
  zoomForWidth,
} from "../src/theme/indexLayout";
test("index.html has exact English and Japanese map/nav/panel dimensions", () => {
  assert.deepEqual(indexLayout("en", false), {
    topBarTop: 30,
    topBarMax: 540,
    filterTop: 90,
    navHeight: 90,
    navRowHeight: 75,
    navRowMax: 480,
    panelTop: 30,
    panelBottom: 150,
    panelPadding: 22.5,
    frameMax: 420,
  });
  assert.deepEqual(indexLayout("ja", true, 47, 34), {
    topBarTop: 53,
    topBarMax: 432,
    filterTop: 119,
    navHeight: 94,
    navRowHeight: 60,
    navRowMax: 384,
    panelTop: 53,
    panelBottom: 130,
    panelPadding: 12,
    frameMax: 336,
  });
});
test("map marker and line stroke follow original JS zoom formulas", () => {
  assert.deepEqual(markerMetrics(12), { diameter: 16, border: 6, track: 7 });
  assert.equal(markerMetrics(15).diameter, 22);
  assert.equal(markerMetrics(15).track, 9);
  assert.equal(zoomForWidth(256, 360 / 2 ** 12), 12);
});
test("visited-marker color is additive 40 percent, clamped per channel", () => {
  assert.equal(lighten("#000000"), "#666666");
  assert.equal(lighten("#40C4FF"), "#a6ffff");
  assert.equal(lighten("#ffffff"), "#ffffff");
});
