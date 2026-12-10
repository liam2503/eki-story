import assert from "node:assert/strict";
import { test } from "node:test";
import { profileLayout, profileColors } from "../src/theme/profile";
import {
  profileCounts,
  profileFriendError,
  mergeOwnPosts,
} from "../src/data/profile";
import {
  hiddenScrollbarCss,
  hiddenScrollIndicators,
} from "../src/theme/scrollbars";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";

test("profile rem geometry follows original English and Japanese layout", () => {
  const en = profileLayout("en"),
    ja = profileLayout("ja");
  assert.equal(en.avatarSize, 75);
  assert.equal(ja.avatarSize, 60);
  assert.equal(en.avatarIcon, 37.5);
  assert.equal(ja.avatarIcon, 30);
  assert.equal(en.cardBorder, 5);
  assert.equal(ja.cardBorder, 5);
  assert.equal(en.cardRadius, 32);
  assert.equal(ja.cardRadius, 32);
  assert.equal(en.frameBottom, 120);
  assert.equal(ja.frameBottom, 96);
  assert.equal(en.rowAvatar, 30);
  assert.equal(ja.rowAvatar, 24);
});
test("profile dark selectors preserve original card/inner border distinction", () => {
  assert.equal(profileColors(true).card, "#1e293b");
  assert.equal(profileColors(true).cardBorder, "#334155");
  assert.equal(profileColors(true).innerBorder, "#475569");
  assert.equal(profileColors(true).caption, "#e5e7eb");
  assert.equal(profileColors(true).shadowSize, 6);
  assert.equal(profileColors(false).shadowSize, 8);
});
test("profile counts match original separate visited stations and stamp totals", () => {
  assert.deepEqual(profileCounts(["1", "2"], { "2": {}, "3": {}, "4": {} }), {
    stations: 2,
    stamps: 3,
  });
  assert.deepEqual(profileCounts([], {}), { stations: 0, stamps: 0 });
});
test("friend request feedback maps existing backend errors to localized messages", () => {
  assert.equal(
    profileFriendError(new Error("You cannot add yourself.")),
    "profile.errorCannotAddSelf",
  );
  assert.equal(
    profileFriendError(new Error("User not found.")),
    "profile.errorUserNotFound",
  );
  assert.equal(
    profileFriendError(new Error("Request already sent.")),
    "profile.errorRequestSent",
  );
  assert.equal(
    profileFriendError(new Error("Already friends.")),
    "profile.errorAlreadyFriends",
  );
  assert.equal(
    profileFriendError(new Error("This user is not accepting requests.")),
    "profile.errorDeclined",
  );
  assert.equal(
    profileFriendError(new Error("unknown failure")),
    "profile.errorRequestFailed",
  );
});
test("personal post pages deduplicate and never retain another user's post", () => {
  const a = { id: "a", userId: "me" },
    b = { id: "b", userId: "me" },
    c = { id: "c", userId: "other" };
  assert.deepEqual(mergeOwnPosts([a, c], [a, b, c], "me"), [a, b]);
  assert.deepEqual(mergeOwnPosts([a, b], [c], "other"), [c]);
});
test("scrollbars are hidden without disabling scroll; all current list/scroll JSX uses shared convention", () => {
  assert.deepEqual(hiddenScrollIndicators, {
    showsVerticalScrollIndicator: false,
    showsHorizontalScrollIndicator: false,
  });
  assert.match(hiddenScrollbarCss, /scrollbar-width:\s*none/);
  assert.match(hiddenScrollbarCss, /::-webkit-scrollbar/);
  assert.doesNotMatch(hiddenScrollbarCss, /overflow:\s*hidden/);
  const offenders: string[] = [];
  let seen = 0;
  function check(dir: string) {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, e.name);
      if (e.isDirectory()) {
        check(path);
        continue;
      }
      if (!e.name.endsWith(".tsx")) continue;
      const sf = ts.createSourceFile(
        path,
        readFileSync(path, "utf8"),
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX,
      );
      function visit(node: ts.Node) {
        if (
          (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) &&
          ["ScrollView", "FlatList", "SectionList", "VirtualizedList"].includes(
            node.tagName.getText(sf),
          )
        ) {
          seen++;
          if (
            !node.attributes.properties.some(
              (p) =>
                ts.isJsxSpreadAttribute(p) &&
                p.expression.getText(sf) === "hiddenScrollIndicators",
            )
          )
            offenders.push(
              path +
                ":" +
                sf.getLineAndCharacterOfPosition(node.getStart(sf)).line,
            );
        }
        ts.forEachChild(node, visit);
      }
      visit(sf);
    }
  }
  check("src");
  assert.ok(seen > 10);
  assert.deepEqual(offenders, []);
});
