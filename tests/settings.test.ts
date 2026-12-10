import test from "node:test";
import assert from "node:assert/strict";
import { settingsLayout, settingsColors } from "../src/theme/settings";
import { translations } from "../src/data/translations";
import { feedAuthorIds, canViewPost, visibleFeedPosts } from "../src/data/feed";

test("settings dimensions preserve explicit px and locale-scaled rem geometry", () => {
  const en = settingsLayout("en"),
    ja = settingsLayout("ja");
  assert.equal(en.rowBorder, 4);
  assert.equal(ja.rowBorder, 4);
  assert.equal(en.toggleWidth, 56);
  assert.equal(ja.toggleWidth, 56);
  assert.equal(en.toggleHeight, 32);
  assert.equal(en.knobSize, 18);
  assert.equal(en.knobTravel, 22.5);
  assert.equal(ja.knobTravel, 18);
  assert.equal(en.rowPaddingX, 22.5);
  assert.equal(ja.rowPaddingX, 18);
  assert.equal(en.footerTop, 45);
  assert.equal(ja.footerTop, 36);
});
test("settings dark cards retain slate borders and black controls", () => {
  const dark = settingsColors(true),
    light = settingsColors(false);
  assert.equal(dark.card, "#1e293b");
  assert.equal(dark.cardBorder, "#475569");
  assert.equal(dark.heading, "#ffffff");
  assert.equal(dark.controlBorder, "#000000");
  assert.equal(light.card, "#ffffff");
  assert.equal(light.footer, "#9ca3af");
});
test("all new settings keys are available for both locales", () => {
  assert.deepEqual(
    Object.keys(translations.en.settings).sort(),
    Object.keys(translations.ja.settings).sort(),
  );
  assert.match(translations.en.settings.creditsBody, /Liam Persad/);
  assert.match(
    translations.en.settings.deleteAccountMessage,
    /not automatically deleted/,
  );
});
test("friends feed excludes strangers, self, empty IDs and duplicates; profile is personal", () => {
  assert.deepEqual(
    feedAuthorIds("friends", "me", ["friend", "me", "", "friend", "other"]),
    ["friend", "other"],
  );
  assert.deepEqual(feedAuthorIds("friends", "me", []), []);
  assert.deepEqual(feedAuthorIds("friends", "", ["friend"]), []);
  assert.deepEqual(feedAuthorIds("mine", "me", ["friend"]), ["me"]);
});
test("feed rendering filters mixed/stale results and removes revoked friends immediately", () => {
  const posts = [
    { userId: "stranger" },
    { userId: "me" },
    { userId: "a" },
    { userId: "b" },
  ];
  assert.deepEqual(
    visibleFeedPosts(posts, "friends", "me", ["a", "b"]),
    posts.slice(2),
  );
  assert.deepEqual(visibleFeedPosts(posts, "friends", "me", ["b"]), [posts[3]]);
  assert.deepEqual(visibleFeedPosts(posts, "mine", "me", ["b"]), [posts[1]]);
  assert.deepEqual(visibleFeedPosts(posts, "friends", "", ["a"]), []);
});
test("post details may only render for the owner or an accepted friend", () => {
  assert.equal(canViewPost("me", "me", []), true);
  assert.equal(canViewPost("friend", "me", ["friend"]), true);
  assert.equal(canViewPost("stranger", "me", ["friend"]), false);
  assert.equal(canViewPost("friend", "me", []), false);
  assert.equal(canViewPost("friend", "", ["friend"]), false);
});
