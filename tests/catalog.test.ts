import { test } from "node:test";
import assert from "node:assert/strict";
import {
  bundled,
  indexCatalog,
  matches,
  orderedStations,
  progress,
  validColor,
} from "../src/data/catalog";
const idx = indexCatalog(bundled);
test("bundled IDs preserve the source catalogue", () => {
  assert.equal(bundled.stations.length, 11077);
  assert.equal(bundled.lines.length, 619);
  assert.equal(idx.stations.size, bundled.stations.length);
  assert.equal(idx.lines.size, bundled.lines.length);
  assert.equal(idx.stations.get("100201")?.nameJa, "東京");
  assert.equal(idx.stations.get("100201")?.lineId, "1002");
});
test("search matches diacritics and Japanese", () => {
  assert.ok(matches("Tokyo", "Tōkyō"));
  assert.ok(matches("東京", "東京"));
  assert.ok(!matches("Osaka", "Tōkyō"));
});
test("line ordering includes each station once", () => {
  const ordered = orderedStations("1002", idx);
  assert.equal(ordered.length, idx.byLine.get("1002")?.length);
  assert.equal(new Set(ordered.map((x) => x.id)).size, ordered.length);
});
test("all lines can be traversed and all joins reference known stations", () => {
  for (const line of bundled.lines) {
    const list = orderedStations(line.id, idx);
    assert.equal(list.length, idx.byLine.get(line.id)?.length);
    assert.equal(new Set(list.map((s) => s.id)).size, list.length);
  }
  for (const j of bundled.joins) {
    assert.ok(idx.stations.has(j.fromId));
    assert.ok(idx.stations.has(j.toId));
  }
});
test("visited and stamped station deduplication", () => {
  const list = idx.byLine.get("1002")!;
  assert.equal(
    progress(list, new Set([list[0].id]), {
      [list[0].id]: true,
      [list[1].id]: true,
    }),
    2,
  );
});
test("rail colors are CSS-compatible", () => {
  assert.equal(validColor("8000"), "#008000");
  assert.equal(validColor("oops"), "#64748b");
  assert.ok(bundled.lines.every((x) => /^#[0-9a-f]{6}$/i.test(x.color)));
});
