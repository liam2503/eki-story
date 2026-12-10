import { File, Paths } from "expo-file-system";
import type { Catalog } from "../data/catalog";
const getFile = () => new File(Paths.cache, "eki-expo-catalog-v1.json");
export async function readCatalog(): Promise<Catalog | null> {
  try {
    const f = getFile();
    if (f.exists) {
      const d = JSON.parse(await f.text());
      if (d.stations?.length && d.lines?.length) return d;
    }
  } catch {}
  return null;
}
export async function writeCatalog(data: Catalog) {
  try {
    getFile().write(JSON.stringify(data));
  } catch {}
}
