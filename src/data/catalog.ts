import rawStations from "./stations.json";
import rawLines from "./lines.json";
import rawCompanies from "./companies.json";
import rawPrefs from "./prefectures.json";
import rawJoins from "./joins.json";
export type Lang = "en" | "ja";
export type Station = {
  id: string;
  groupId: string;
  nameEn: string;
  nameJa: string;
  lineId: string;
  prefId: string;
  latitude: number;
  longitude: number;
  address: string;
  postal: string;
};
export type Line = {
  id: string;
  companyId: string;
  nameEn: string;
  nameJa: string;
  color: string;
  latitude: number;
  longitude: number;
  zoom: number;
  total: number;
};
export type Company = {
  id: string;
  nameEn: string;
  nameJa: string;
  url?: string;
  logoUrl?: string;
};
export type Prefecture = { id: string; nameEn: string; nameJa: string };
export type Join = { lineId: string; fromId: string; toId: string };
export type Catalog = {
  stations: Station[];
  lines: Line[];
  companies: Company[];
  prefectures: Prefecture[];
  joins: Join[];
};
export const bundled: Catalog = {
  stations: rawStations,
  lines: rawLines,
  companies: rawCompanies,
  prefectures: rawPrefs,
  joins: rawJoins,
};
export const name = (a: { nameEn: string; nameJa: string }, lang: Lang) =>
  lang === "ja" ? a.nameJa || a.nameEn : a.nameEn || a.nameJa;
export const normalize = (value: string) =>
  value.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().trim();
export function indexCatalog(c: Catalog) {
  const stations = new Map(c.stations.map((s) => [s.id, s])),
    lines = new Map(c.lines.map((l) => [l.id, l])),
    companies = new Map(c.companies.map((x) => [x.id, x]));
  const byLine = new Map<string, Station[]>(),
    prefLines = new Map<string, Set<string>>();
  for (const s of c.stations) {
    if (!byLine.has(s.lineId)) byLine.set(s.lineId, []);
    byLine.get(s.lineId)!.push(s);
    if (!prefLines.has(s.prefId)) prefLines.set(s.prefId, new Set());
    prefLines.get(s.prefId)!.add(s.lineId);
  }
  const joinsByLine = new Map<string, Join[]>();
  for (const j of c.joins) {
    if (!joinsByLine.has(j.lineId)) joinsByLine.set(j.lineId, []);
    joinsByLine.get(j.lineId)!.push(j);
  }
  return { stations, lines, companies, byLine, prefLines, joinsByLine };
}
export const matches = (q: string, ...values: string[]) =>
  values.some((x) => normalize(x).includes(normalize(q)));
export function orderedStations(
  lineId: string,
  c: ReturnType<typeof indexCatalog>,
): Station[] {
  const nodes = c.byLine.get(lineId) || [],
    joins = c.joinsByLine.get(lineId) || [],
    adjacency = new Map<string, string[]>();
  for (const j of joins) {
    for (const [a, b] of [
      [j.fromId, j.toId],
      [j.toId, j.fromId],
    ]) {
      if (!adjacency.has(a)) adjacency.set(a, []);
      adjacency.get(a)!.push(b);
    }
  }
  const seen = new Set<string>(),
    result: Station[] = [];
  const walk = (id: string) => {
    if (seen.has(id)) return;
    seen.add(id);
    const s = c.stations.get(id);
    if (s?.lineId === lineId) result.push(s);
    for (const b of adjacency.get(id) || []) walk(b);
  };
  for (const s of nodes.filter((s) => adjacency.get(s.id)?.length === 1))
    walk(s.id);
  for (const s of nodes) walk(s.id);
  return result;
}
export const validColor = (v: unknown) => {
  const s = String(v ?? "").replace(/^#/, "");
  return /^[0-9a-f]{1,6}$/i.test(s) ? "#" + s.padStart(6, "0") : "#64748b";
};
export const progress = (
  stations: Station[],
  visited: Set<string>,
  stamps: Record<string, unknown>,
) =>
  stations.reduce(
    (n, s) => n + (visited.has(s.id) || !!stamps[s.id] ? 1 : 0),
    0,
  );
