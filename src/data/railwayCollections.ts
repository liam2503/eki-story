import {
  matches,
  progress,
  type Catalog,
  type Station,
  type indexCatalog,
} from "./catalog";

export type CollectionTab = "stations" | "models";
export function collectedLines(
  catalog: Catalog,
  idx: ReturnType<typeof indexCatalog>,
  visited: Set<string>,
  stamps: Record<string, unknown>,
  models: Record<string, { line_id: string }>,
  prefecture: string,
  company: string,
) {
  const modelLines = new Set(
    Object.values(models).map((m) => String(m.line_id)),
  );
  return catalog.lines.filter((l) => {
    const stations = idx.byLine.get(l.id) || [];
    if (!stations.length) return false;
    if (prefecture && !idx.prefLines.get(prefecture)?.has(l.id)) return false;
    if (company && l.companyId !== company) return false;
    return !!(
      prefecture ||
      company ||
      modelLines.has(l.id) ||
      progress(stations, visited, stamps)
    );
  });
}
export function companiesForPrefecture(
  catalog: Catalog,
  idx: ReturnType<typeof indexCatalog>,
  prefecture: string,
) {
  if (!prefecture) return catalog.companies;
  const ids = new Set(
    catalog.lines
      .filter((l) => idx.prefLines.get(prefecture)?.has(l.id))
      .map((l) => l.companyId),
  );
  return catalog.companies.filter((c) => ids.has(c.id));
}
export function railwaySearch(catalog: Catalog, q: string) {
  const groups = new Map<string, Station[]>();
  if (!q.trim()) return { lines: [], groups: [] as [string, Station[]][] };
  for (const s of catalog.stations) {
    if (!matches(q, s.nameEn, s.nameJa)) continue;
    const id = s.groupId || s.id;
    if (!groups.has(id)) {
      if (groups.size >= 15) continue;
      groups.set(id, []);
    }
    groups.get(id)!.push(s);
  }
  return {
    lines: catalog.lines
      .filter((l) => matches(q, l.nameEn, l.nameJa))
      .slice(0, 5),
    groups: [...groups.entries()],
  };
}
