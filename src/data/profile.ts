export function profileCounts(
  visited: readonly string[],
  stamps: Record<string, unknown>,
) {
  return { stations: visited.length, stamps: Object.keys(stamps).length };
}
export function profileFriendError(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  const keys: Record<string, string> = {
    "You cannot add yourself.": "profile.errorCannotAddSelf",
    "User not found.": "profile.errorUserNotFound",
    "Request already sent.": "profile.errorRequestSent",
    "This user is not accepting requests.": "profile.errorDeclined",
    "Already friends.": "profile.errorAlreadyFriends",
  };
  return keys[message] || "profile.errorRequestFailed";
}
export function mergeOwnPosts<T extends { id: string; userId: string }>(
  previous: T[],
  incoming: T[],
  uid: string,
): T[] {
  // Protect a mounted profile against cached/stale results from another account;
  // retain chronological API order while deduplicating overlap at page boundaries.
  return [
    ...new Map(
      [...previous, ...incoming]
        .filter((p) => p.userId === uid)
        .map((p) => [p.id, p]),
    ).values(),
  ];
}
