import assert from "node:assert/strict";
import { test } from "node:test";
import { bundled, indexCatalog, progress } from "../src/data/catalog";
import {
  collectedLines,
  companiesForPrefecture,
  railwaySearch,
} from "../src/data/railwayCollections";
import { railwayLayout, railwayColors } from "../src/theme/railwayCollections";

const idx = indexCatalog(bundled);
const yamanote = idx.byLine.get("11302")!;
const target = yamanote[0];
test("unfiltered progress lists only lines with collected stations or models", () => {
  assert.deepEqual(collectedLines(bundled, idx, new Set(), {}, {}, "", ""), []);
  const lines = collectedLines(
    bundled,
    idx,
    new Set([target.id]),
    { [target.id]: true },
    { model: { line_id: "1002" } },
    "",
    "",
  );
  assert.deepEqual(new Set(lines.map((x) => x.id)), new Set(["11302", "1002"]));
  assert.equal(
    progress(yamanote, new Set([target.id]), { [target.id]: true }),
    1,
  );
});
test("filters include uncollected routes and intersect by prefecture and company", () => {
  const all = collectedLines(bundled, idx, new Set(), {}, {}, "13", "");
  assert.ok(all.length > 1);
  const filtered = collectedLines(bundled, idx, new Set(), {}, {}, "13", "2");
  assert.ok(filtered.some((l) => l.id === "11302"));
  assert.ok(
    filtered.every(
      (l) => l.companyId === "2" && idx.prefLines.get("13")?.has(l.id),
    ),
  );
  assert.equal(
    collectedLines(bundled, idx, new Set(), {}, {}, "", "99999").length,
    0,
  );
});
test("prefecture dropdown limits companies to operators serving it", () => {
  assert.equal(
    companiesForPrefecture(bundled, idx, "").length,
    bundled.companies.length,
  );
  const companies = companiesForPrefecture(bundled, idx, "13");
  const ids = new Set(companies.map((c) => c.id));
  assert.ok(ids.has("2"));
  assert.ok(companies.length < bundled.companies.length);
  for (const l of bundled.lines.filter((l) =>
    idx.prefLines.get("13")?.has(l.id),
  ))
    assert.ok(ids.has(l.companyId));
});
test("list search returns grouped stations, capped lines and both languages", () => {
  const en = railwaySearch(bundled, "Tokyo"),
    ja = railwaySearch(bundled, "東京");
  assert.ok(en.groups.some(([, ss]) => ss.length > 1));
  assert.ok(ja.groups.some(([, ss]) => ss.length > 1));
  assert.ok(en.lines.length <= 5 && en.groups.length <= 15);
  assert.ok(
    railwaySearch(bundled, "山手線").lines.some((l) => l.id === "11302"),
  );
  assert.deepEqual(railwaySearch(bundled, " "), { lines: [], groups: [] });
});
test("list source rem sizing preserves exact fixed border and selector values", () => {
  const en = railwayLayout("en"),
    ja = railwayLayout("ja");
  assert.equal(en.selectorHeight, 44);
  assert.equal(ja.selectorHeight, 44);
  assert.equal(en.fractionSize, 52.5);
  assert.equal(ja.fractionSize, 42);
  assert.equal(en.stationDot, 30);
  assert.equal(ja.stationDot, 24);
  assert.equal(en.stampSize, 120);
  assert.equal(ja.stampSize, 96);
  assert.equal(en.cardBorder, 3);
  assert.equal(ja.cardRadius, 20);
  assert.equal(en.stationRowGap, 45);
  assert.equal(ja.stationRowGap, 36);
});
test("list dark cards and line detail borders match independent CSS selectors", () => {
  assert.equal(railwayColors(true).card, "#1e293b");
  assert.equal(railwayColors(true).border, "#334155");
  assert.equal(railwayColors(true).detailBorder, "#475569");
  assert.equal(railwayColors(true).cardShadow, 8);
  assert.equal(railwayColors(false).cardShadow, 4);
});
