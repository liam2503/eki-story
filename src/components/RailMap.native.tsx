import React, { useEffect, useRef } from "react";
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from "react-native-maps";
import Constants from "expo-constants";
import { Platform, StyleSheet, View } from "react-native";
import { lighten, markerMetrics } from "../theme/indexLayout";
import type { MapProps } from "./railMapTypes";
export default function RailMap({
  region,
  onRegion,
  stations,
  tracks,
  visited,
  onStation,
  onLine,
  dark,
  location,
  stationColors,
  onMapPress,
  onUserDrag,
  zoom,
}: MapProps) {
  const ref = useRef<MapView>(null),
    last = useRef(region);
  useEffect(() => {
    if (
      Math.abs(region.latitude - last.current.latitude) > 0.0001 ||
      Math.abs(region.longitude - last.current.longitude) > 0.0001 ||
      Math.abs(region.latitudeDelta - last.current.latitudeDelta) > 0.0001
    ) {
      last.current = region;
      ref.current?.animateToRegion(region, 280);
    }
  }, [region]);
  return (
    <MapView
      ref={ref}
      style={StyleSheet.absoluteFill}
      provider={
        Platform.OS === "android" ||
        Constants.expoConfig?.extra?.googleMapsOnIos
          ? PROVIDER_GOOGLE
          : undefined
      }
      initialRegion={region}
      userInterfaceStyle={dark ? "dark" : "light"}
      showsUserLocation={!!location}
      showsMyLocationButton={false}
      onRegionChangeComplete={(r) => {
        last.current = r;
        onRegion(r);
      }}
      rotateEnabled={false}
      toolbarEnabled={false}
      onPress={onMapPress}
      onPanDrag={onUserDrag}
    >
      {tracks.map((t, i) => (
        <Polyline
          key={t.id + ":" + i}
          coordinates={t.points}
          strokeColor={t.color}
          strokeWidth={markerMetrics(zoom).track}
          tappable
          onPress={(e) => onLine(t.id, e.nativeEvent.coordinate)}
        />
      ))}
      {stations.map((s) => (
        <Marker
          key={
            s.id + ":" + String(visited.has(s.id)) + ":" + Math.round(zoom * 2)
          }
          coordinate={s}
          anchor={{ x: 0.5, y: 0.5 }}
          tracksViewChanges={false}
          onPress={(e) => {
            e.stopPropagation();
            onStation(s.id);
          }}
        >
          <View
            style={{
              width: markerMetrics(zoom).diameter,
              height: markerMetrics(zoom).diameter,
              borderRadius: 100,
              borderWidth: markerMetrics(zoom).border,
              borderColor: stationColors[s.lineId] || "#111",
              backgroundColor: visited.has(s.id)
                ? lighten(stationColors[s.lineId] || "#000")
                : "white",
            }}
          />
        </Marker>
      ))}
    </MapView>
  );
}
