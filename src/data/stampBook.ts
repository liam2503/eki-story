import { matches } from "./catalog";

type StationName = { nameEn: string; nameJa: string };

/** Filter only collected stamp pages, preserving their original chronological order. */
export function filterStampBookEntries<T>(
  entries: readonly (readonly [string, T])[],
  stations: ReadonlyMap<string, StationName>,
  query: string,
): (readonly [string, T])[] {
  const term = query.trim();
  if (!term) return [...entries];
  return entries.filter(([id]) => {
    const station = stations.get(id);
    return matches(term, id, station?.nameEn ?? "", station?.nameJa ?? "");
  });
}
