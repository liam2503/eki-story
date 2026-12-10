import test from "node:test";
import assert from "node:assert/strict";
import { filterStampBookEntries } from "../src/data/stampBook";
const stations = new Map([
  ["a", { nameEn: "Tōkyō", nameJa: "東京" }],
  ["b", { nameEn: "Shibuya", nameJa: "渋谷" }],
  ["c", { nameEn: "Shin-Tōkyō", nameJa: "新東京" }],
  ["d", { nameEn: "Shinjuku", nameJa: "新宿" }],
]);
const stamps = [["c", 3], ["b", 2], ["a", 1], ["unknown-id", 0]] as const;
test("stamp search is case-insensitive, supports accents and both languages, retains page order", () => {
  assert.deepEqual(filterStampBookEntries(stamps, stations, " TOKYO "), [stamps[0], stamps[2]]);
  assert.deepEqual(filterStampBookEntries(stamps, stations, "東京"), [stamps[0], stamps[2]]);
  assert.deepEqual(filterStampBookEntries(stamps, stations, "渋谷"), [stamps[1]]);
});
test("stamp search only matches collected pages, handles missing catalog records and clear", () => {
  assert.deepEqual(filterStampBookEntries(stamps, stations, "Shinjuku"), []);
  assert.deepEqual(filterStampBookEntries(stamps, stations, "unknown-id"), [stamps[3]]);
  assert.deepEqual(filterStampBookEntries(stamps, stations, " "), stamps);
  assert.deepEqual(filterStampBookEntries([], stations, "Tokyo"), []);
});
