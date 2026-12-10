import { collection, getDocs } from "firebase/firestore";
import { requireDb } from "./firebaseConfig";
import {
  bundled,
  type Catalog,
  type Station,
  validColor,
} from "../data/catalog";
export async function refreshCatalog(): Promise<Catalog> {
  const db = requireDb();
  const [ss, ll, cc, pp, jj] = await Promise.all(
    ["stations", "lines", "companies", "prefectures", "joins"].map((c) =>
      getDocs(collection(db, c)),
    ),
  );
  const stations: Station[] = ss.docs
    .map((x) => {
      const d = x.data();
      return {
        id: x.id,
        groupId: String(d.station_g_id ?? ""),
        nameEn: String(d.station_name_en ?? ""),
        nameJa: String(d.station_name_jp ?? ""),
        lineId: String(d.line_id),
        prefId: String(d.pref_id ?? d.pref_cd),
        latitude: Number(d.lat),
        longitude: Number(d.lon),
        address: String(d.address ?? ""),
        postal: String(d.post ?? ""),
      };
    })
    .filter((s) => Number.isFinite(s.latitude) && Number.isFinite(s.longitude));
  const counts = new Map<string, number>();
  for (const s of stations)
    counts.set(s.lineId, (counts.get(s.lineId) || 0) + 1);
  const lines = ll.docs
    .map((x) => {
      const d = x.data();
      return {
        id: x.id,
        companyId: String(d.company_id ?? d.company_cd ?? ""),
        nameEn: String(d.line_name_en ?? d.name_en ?? d.name_jp ?? x.id),
        nameJa: String(d.name_jp ?? x.id),
        color: validColor(d.color ?? d.line_color_c ?? d.line_color),
        latitude: Number(d.lat || 35.68),
        longitude: Number(d.lon || 139.76),
        zoom: Number(d.zoom || 10),
        total: counts.get(x.id) || 0,
      };
    })
    .filter((l) => l.total > 0);
  const companies = cc.docs.map((x) => {
    const d = x.data();
    return {
      id: x.id,
      nameEn: String(d.company_name_en ?? d.name_en ?? x.id),
      nameJa: String(
        d.company_name_jp ?? d.name_jp ?? d.company_name_en ?? x.id,
      ),
      url: String(d.company_url ?? ""),
      logoUrl: String(d.logo_url ?? ""),
    };
  });
  const prefectures = pp.docs.map((x) => {
    const d = x.data();
    return {
      id: x.id,
      nameEn: String(d.pref_name_en ?? d.name_en ?? x.id),
      nameJa: String(
        d.pref_name_jp ??
          d.name_jp ??
          bundled.prefectures.find((p) => p.id === x.id)?.nameJa ??
          d.pref_name_en ??
          x.id,
      ),
    };
  });
  const joins = jj.docs.map((x) => {
    const d = x.data();
    return {
      lineId: String(d.line_id),
      fromId: String(d.station_id1),
      toId: String(d.station_id2),
    };
  });
  if (!stations.length || !lines.length)
    throw new Error("Remote catalogue is empty; keeping the bundled data.");
  return {
    stations,
    lines,
    companies: companies.length ? companies : bundled.companies,
    prefectures: prefectures.length ? prefectures : bundled.prefectures,
    joins: joins.length ? joins : bundled.joins,
  };
}
