import assert from "node:assert/strict";
import { test } from "node:test";
import { feedColors, feedLayout } from "../src/theme/feed";
import {
  FEED_PAGE_SIZE,
  groupFeedStations,
  normalizePost,
  pageFeed,
  postTagKey,
  postTagValue,
  postTime,
} from "../src/data/feed";
import type { Station } from "../src/data/catalog";

test("source feed cards use exact fixed and rem sizes in each language", () => {
  assert.deepEqual(feedLayout("en"), {
    cardMaxWidth: 360,
    cardPadding: 18.75,
    cardRadius: 28,
    cardBorder: 4,
    cardShadow: 6,
    itemGap: 30,
    headerGap: 11.25,
    headerMargin: 30,
    actionGap: 11.25,
    actionMargin: 15,
    tagGap: 5.625,
    smallActionSize: 33.75,
  });
  assert.equal(feedLayout("ja", true).cardMaxWidth, 288);
  assert.equal(feedLayout("ja", true).cardPadding, 12);
  assert.equal(feedLayout("ja", true).smallActionSize, 21);
  assert.equal(feedLayout("ja", true).cardRadius, 20);
});
test("dark feed cards honor style.css exceptions independently of detail", () => {
  assert.equal(feedColors(true).card, "#1a1a2e");
  assert.equal(feedColors(true).cardBorder, "#2d2d4a");
  assert.equal(feedColors(true, true).card, "#1e293b");
  assert.equal(feedColors(true, true).cardBorder, "#475569");
  assert.equal(feedColors(false).card, "#ffffff");
});
test("original long tags and short share tags map to localized keys", () => {
  assert.equal(postTagKey("New Stamp Collected"), "stamp");
  assert.equal(postTagKey("model"), "model");
  assert.equal(postTagValue("station"), "New Station Visited");
  assert.equal(postTagKey(""), "none");
  assert.equal(postTagValue("Custom"), "Custom");
});
test("legacy image, timestamp, station ID and malformed reaction field", () => {
  const data = normalizePost({
    id: "p",
    data: () => ({
      image: "data:image/jpeg;base64,AAA",
      tag: "model",
      stationId: 123,
      timestamp: { seconds: 2, nanoseconds: 500000000 },
      yeahs: ["a", "a", null],
      commentsCount: -1,
    }),
  });
  assert.equal(data.imageUrl, "data:image/jpeg;base64,AAA");
  assert.equal(data.stationId, "123");
  assert.equal(data.timestamp, 2500);
  assert.deepEqual(data.yeahs, ["a"]);
  assert.equal(data.commentsCount, 0);
  assert.equal(postTime({ toMillis: () => 12345 }), 12345);
  assert.equal(
    normalizePost({ id: "p", data: () => ({ image: "old", imageUrl: "new" }) })
      .imageUrl,
    "new",
  );
});
test("friend chunks merge in correct descending order with lookahead and tied timestamps", () => {
  const docs = Array.from({ length: 20 }, (_, i) => ({
    id: String(i).padStart(2, "0"),
    time: i < 4 ? 0 : 100,
  }));
  const page = pageFeed(
    [...docs, docs[18]],
    (d) => d.time,
    (d) => d.id,
  );
  assert.equal(FEED_PAGE_SIZE, 15);
  assert.equal(page.items.length, 15);
  assert.equal(page.items[0].id, "19");
  assert.equal(page.items.at(-1)?.id, "05");
  assert.equal(page.more, true);
  assert.equal(
    pageFeed(
      docs.slice(0, 15),
      (d) => d.time,
      (d) => d.id,
    ).more,
    false,
  );
});
test("station search groups interchangeable lines, caps distinct station groups and uses both languages", () => {
  const stations = Array.from(
    { length: 12 },
    (_, i) =>
      ({
        id: String(i),
        groupId: String(i),
        nameEn: "Tokyo " + i,
        nameJa: "東京" + i,
        lineId: "1",
      }) as Station,
  );
  stations.push({ ...stations[0], id: "extra", lineId: "2" });
  const groups = groupFeedStations(stations, "東京");
  assert.equal(groups.length, 10);
  assert.equal(groups[0].members.length, 2);
  assert.equal(groups[0].station.id, "0");
  assert.equal(groupFeedStations(stations, "Tokyo 11")[0].station.id, "11");
  assert.equal(groupFeedStations(stations, "").length, 0);
});
