import { matches, type Station } from "./catalog";

export const FEED_PAGE_SIZE = 15;
export const POST_TAGS = [
  { value: "", key: "none" },
  { value: "New Stamp Collected", key: "stamp" },
  { value: "New Train Model", key: "model" },
  { value: "New Station Visited", key: "station" },
] as const;
export function postTagKey(value: string) {
  return POST_TAGS.find((t) => t.value === value || t.key === value)?.key;
}
export function postTagValue(value: string) {
  return (
    POST_TAGS.find((t) => t.value === value || t.key === value)?.value ?? value
  );
}
export function postTime(value: unknown): number {
  if (value == null) return 0;
  if (
    typeof value === "object" &&
    "toMillis" in value &&
    typeof value.toMillis === "function"
  ) {
    return Number(value.toMillis()) || 0;
  }
  if (
    typeof value === "object" &&
    "seconds" in value &&
    typeof value.seconds === "number"
  ) {
    return (
      value.seconds * 1000 +
      (Number("nanoseconds" in value ? value.nanoseconds : 0) || 0) / 1e6
    );
  }
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}
export function normalizePost(d: { id: string; data: () => any }) {
  const p = d.data();
  return {
    id: d.id,
    userId: String(p.userId || ""),
    username: String(p.username || "Guest"),
    imageUrl:
      typeof p.imageUrl === "string" && p.imageUrl
        ? p.imageUrl
        : typeof p.image === "string"
          ? p.image
          : "",
    caption: String(p.caption || ""),
    tag: String(p.tag || ""),
    stationId: String(p.stationId || ""),
    stationName: String(p.stationName || ""),
    timestamp: postTime(p.timestamp),
    yeahs: Array.isArray(p.yeahs)
      ? [
          ...new Set<string>(
            p.yeahs.filter((x: unknown) => typeof x === "string"),
          ),
        ]
      : [],
    commentsCount: Math.max(0, Number(p.commentsCount) || 0),
  };
}
export function groupFeedStations(
  stations: Station[],
  query: string,
  max = 10,
) {
  if (!query.trim()) return [];
  const groups = new Map<string, Station[]>();
  for (const station of stations) {
    if (!matches(query, station.nameEn, station.nameJa)) continue;
    const id = station.groupId || station.id;
    if (!groups.has(id)) {
      if (groups.size >= max) continue;
      groups.set(id, []);
    }
    groups.get(id)!.push(station);
  }
  return [...groups.entries()].map(([id, members]) => ({
    id,
    station: members[0],
    members,
  }));
}
export function pageFeed<T>(
  docs: T[],
  getTime: (doc: T) => number,
  getId: (doc: T) => string,
  pageSize = FEED_PAGE_SIZE,
) {
  // Firestore implicitly orders tied timestamps by document ID in the same
  // direction as orderBy(timestamp, desc). Keep that order across friend chunks.
  const unique = [...new Map(docs.map((d) => [getId(d), d])).values()];
  unique.sort(
    (a, b) =>
      getTime(b) - getTime(a) ||
      (getId(a) < getId(b) ? 1 : getId(a) > getId(b) ? -1 : 0),
  );
  return { items: unique.slice(0, pageSize), more: unique.length > pageSize };
}

// The main feed contains friends' posts only. Personal posts stay on Profile.
export function feedAuthorIds(
  mode: "friends" | "mine",
  uid: string,
  friends: readonly string[],
): string[] {
  if (!uid) return [];
  return mode === "mine"
    ? [uid]
    : [...new Set(friends.filter((id) => !!id && id !== uid))];
}
export function canViewPost(
  author: string,
  uid: string,
  friends: readonly string[],
): boolean {
  return !!uid && !!author && (author === uid || friends.includes(author));
}
export function visibleFeedPosts<T extends { userId: string }>(
  posts: readonly T[],
  mode: "friends" | "mine",
  uid: string,
  friends: readonly string[],
): T[] {
  const allowed = new Set(feedAuthorIds(mode, uid, friends));
  return posts.filter((post) => allowed.has(post.userId));
}
