import React, { useEffect, useRef } from "react";
import {
  View,
  StyleSheet,
  Pressable,
  Text,
  useWindowDimensions,
} from "react-native";
import {
  APIProvider,
  Map,
  AdvancedMarker,
  useMap,
} from "@vis.gl/react-google-maps";
import Svg, { Polyline, Circle, Rect } from "react-native-svg";
import { lighten, markerMetrics } from "../theme/indexLayout";
import type { MapProps, Region } from "./railMapTypes";
const key = process.env.EXPO_PUBLIC_GOOGLE_MAPS_WEB_KEY || "";
function GoogleTracks({ p }: { p: MapProps }) {
  const map = useMap();
  useEffect(() => {
    if (!map) return;
    const lines = p.tracks.map((t) => {
      const line = new google.maps.Polyline({
        map,
        path: t.points.map((x) => ({ lat: x.latitude, lng: x.longitude })),
        strokeColor: t.color,
        strokeWeight: markerMetrics(p.zoom).track,
        geodesic: true,
        clickable: true,
      });
      line.addListener("click", (e: google.maps.MapMouseEvent) =>
        p.onLine(
          t.id,
          e.latLng
            ? { latitude: e.latLng.lat(), longitude: e.latLng.lng() }
            : undefined,
        ),
      );
      return line;
    });
    return () =>
      lines.forEach((l) => {
        google.maps.event.clearInstanceListeners(l);
        l.setMap(null);
      });
  }, [map, p.tracks, p.onLine, p.zoom]);
  useEffect(() => {
    if (!map) return;
    const now = map.getCenter(),
      bounds = map.getBounds();
    const span = bounds
      ? bounds.getNorthEast().lng() - bounds.getSouthWest().lng()
      : 0;
    if (
      !now ||
      Math.abs(now.lat() - p.region.latitude) > 0.001 ||
      Math.abs(now.lng() - p.region.longitude) > 0.001 ||
      (span > 0 && Math.abs(span / p.region.longitudeDelta - 1) > 0.15)
    ) {
      map.panTo({ lat: p.region.latitude, lng: p.region.longitude });
      map.setZoom(
        Math.max(
          3,
          Math.min(
            20,
            Math.log2(
              (360 * (map.getDiv().clientWidth / 256)) /
                p.region.longitudeDelta,
            ),
          ),
        ),
      );
    }
  }, [map, p.region]);
  return null;
}
function GoogleRail(p: MapProps) {
  return (
    <APIProvider apiKey={key}>
      <Map
        style={{ width: "100%", height: "100%" }}
        defaultCenter={{ lat: p.region.latitude, lng: p.region.longitude }}
        defaultZoom={14.8}
        mapId={
          process.env.EXPO_PUBLIC_GOOGLE_MAPS_MAP_ID ||
          "c1670ec5a2e905485de80c27"
        }
        colorScheme={p.dark ? "DARK" : "LIGHT"}
        gestureHandling="greedy"
        disableDefaultUI={true}
        onClick={p.onMapPress}
        onDragstart={p.onUserDrag}
        restriction={{
          latLngBounds: { north: 49.5, south: 18, east: 154.5, west: 121 },
          strictBounds: true,
        }}
        onIdle={(e) => {
          const c = e.map.getCenter(),
            b = e.map.getBounds();
          if (!c || !b) return;
          const sw = b.getSouthWest(),
            ne = b.getNorthEast();
          p.onRegion({
            latitude: c.lat(),
            longitude: c.lng(),
            latitudeDelta: ne.lat() - sw.lat(),
            longitudeDelta: ne.lng() - sw.lng(),
          });
        }}
      >
        <GoogleTracks p={p} />
        {p.stations.map((s) => (
          <AdvancedMarker
            key={s.id}
            position={{ lat: s.latitude, lng: s.longitude }}
            title={s.nameEn}
            anchorTop="-50%"
            onClick={() => p.onStation(s.id)}
          >
            <div
              style={{
                width: markerMetrics(p.zoom).diameter,
                height: markerMetrics(p.zoom).diameter,
                borderRadius: 99,
                border:
                  markerMetrics(p.zoom).border +
                  "px solid " +
                  (p.stationColors[s.lineId] || "#000"),
                background: p.visited.has(s.id)
                  ? lighten(p.stationColors[s.lineId] || "#000")
                  : "#fff",
              }}
            />
          </AdvancedMarker>
        ))}
        {p.location && (
          <AdvancedMarker
            position={{ lat: p.location.latitude, lng: p.location.longitude }}
            title="Your location"
            anchorTop="-50%"
          >
            <div
              style={{
                width: 20,
                height: 20,
                borderRadius: 99,
                background: "#4285f4",
                border: "4px solid white",
                boxShadow: "0px 0px 4px rgba(0,0,0,.4)",
              }}
            />
          </AdvancedMarker>
        )}
      </Map>
    </APIProvider>
  );
}
function Schematic(p: MapProps) {
  const [size, setSize] = React.useState({ width: 500, height: 500 });
  const start = useRef<{ x: number; y: number; r: Region } | null>(null);
  const { width: w, height: h } = size,
    r = p.region;
  const x = (lon: number) =>
      ((lon - r.longitude) / r.longitudeDelta) * w + w / 2,
    y = (lat: number) => ((r.latitude - lat) / r.latitudeDelta) * h + h / 2;
  const zoom = (z: number) =>
    p.onRegion({
      ...r,
      latitudeDelta: Math.max(0.002, Math.min(40, r.latitudeDelta * z)),
      longitudeDelta: Math.max(0.002, Math.min(40, r.longitudeDelta * z)),
    });
  return (
    <View
      style={{ flex: 1, backgroundColor: p.dark ? "#1e293b" : "#dcecf0" }}
      onLayout={(e) => setSize(e.nativeEvent.layout)}
    >
      <Text
        style={{
          position: "absolute",
          bottom: 125,
          left: 10,
          color: p.dark ? "#ddd" : "#334155",
          zIndex: 1,
        }}
      >
        Rail schematic · configure Google Maps for basemap
      </Text>
      <View
        style={{ flex: 1 }}
        onStartShouldSetResponder={() => false}
        onMoveShouldSetResponder={() => true}
        onResponderGrant={(e) => {
          p.onUserDrag?.();
          start.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY, r };
        }}
        onResponderRelease={(e) => {
          if (!start.current) return;
          const s = start.current;
          start.current = null;
          p.onRegion({
            ...s.r,
            latitude:
              s.r.latitude +
              ((e.nativeEvent.pageY - s.y) / h) * s.r.latitudeDelta,
            longitude:
              s.r.longitude -
              ((e.nativeEvent.pageX - s.x) / w) * s.r.longitudeDelta,
          });
        }}
      >
        <Svg width={w} height={h}>
          <Rect
            x={0}
            y={0}
            width={w}
            height={h}
            fill="transparent"
            onPress={p.onMapPress}
          />
          {p.tracks.map((t, i) => (
            <Polyline
              key={t.id + i}
              points={t.points
                .map((a) => x(a.longitude) + "," + y(a.latitude))
                .join(" ")}
              stroke={t.color}
              strokeWidth={markerMetrics(p.zoom).track}
              fill="none"
              onPress={() =>
                p.onLine(t.id, {
                  latitude: (t.points[0].latitude + t.points[1].latitude) / 2,
                  longitude:
                    (t.points[0].longitude + t.points[1].longitude) / 2,
                })
              }
            />
          ))}
          {p.stations.map((s) => (
            <Circle
              key={s.id}
              accessibilityLabel={s.nameEn}
              testID={"station-" + s.id}
              cx={x(s.longitude)}
              cy={y(s.latitude)}
              r={
                markerMetrics(p.zoom).diameter / 2 -
                markerMetrics(p.zoom).border / 2
              }
              fill={
                p.visited.has(s.id)
                  ? lighten(p.stationColors[s.lineId] || "#000")
                  : "#fff"
              }
              stroke={p.stationColors[s.lineId] || "#111"}
              strokeWidth={markerMetrics(p.zoom).border}
              onPress={() => p.onStation(s.id)}
            />
          ))}
          {p.location && (
            <Circle
              cx={x(p.location.longitude)}
              cy={y(p.location.latitude)}
              r={7}
              fill="#1967d2"
              stroke="white"
              strokeWidth={2}
            />
          )}
        </Svg>
      </View>
      <View style={{ position: "absolute", right: 12, top: 110, gap: 4 }}>
        {[
          ["+", 0.5],
          ["−", 2],
        ].map(([v, z]) => (
          <Pressable
            key={String(v)}
            onPress={() => zoom(Number(z))}
            style={{
              padding: 12,
              backgroundColor: "white",
              borderWidth: 2,
              borderRadius: 8,
            }}
          >
            <Text>{v}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
export default function RailMap(p: MapProps) {
  return key ? <GoogleRail {...p} /> : <Schematic {...p} />;
}
