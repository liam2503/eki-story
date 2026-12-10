import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Catalog } from "../data/catalog";
const KEY = "eki-expo-catalog-v1";
export async function readCatalog(): Promise<Catalog | null> {
  try {
    const v = await AsyncStorage.getItem(KEY);
    if (v) {
      const d = JSON.parse(v);
      if (d.stations?.length && d.lines?.length) return d;
    }
  } catch {}
  return null;
}
export async function writeCatalog(data: Catalog) {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    /* The bundled catalogue remains available if storage is full. */
  }
}
