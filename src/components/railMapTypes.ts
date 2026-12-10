import type { Station } from "../data/catalog";
export type Region = {
  latitude: number;
  longitude: number;
  latitudeDelta: number;
  longitudeDelta: number;
};
export type Point = { latitude: number; longitude: number };
export type Track = {
  id: string;
  color: string;
  visited: boolean;
  points: Point[];
};
export type MapProps = {
  region: Region;
  onRegion: (r: Region) => void;
  stations: Station[];
  tracks: Track[];
  visited: Set<string>;
  onStation: (id: string) => void;
  onLine: (id: string, point?: Point) => void;
  zoom: number;
  stationColors: Record<string, string>;
  onMapPress?: () => void;
  onUserDrag?: () => void;
  dark: boolean;
  locating?: boolean;
  location?: Point | null;
};
