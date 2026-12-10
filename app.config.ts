import type { ExpoConfig } from "expo/config";
const iosScheme = process.env.GOOGLE_IOS_URL_SCHEME;
const androidKey = process.env.GOOGLE_MAPS_ANDROID_KEY;
const iosMapKey = process.env.GOOGLE_MAPS_IOS_KEY;
const easProjectId = process.env.EAS_PROJECT_ID;
const config: ExpoConfig = {
  name: "Eki Story",
  slug: "eki-story",
  version: "1.0.6",
  scheme: "ekistory",
  orientation: "default",
  userInterfaceStyle: "automatic",
  icon: "./assets/LegacyAssets/AppIcon.appiconset/AppIcon.png",
  ios: {
    bundleIdentifier: "com.liamp.ekistory",
    supportsTablet: true,
    icon: {
      light: "./assets/LegacyAssets/AppIcon.appiconset/AppIcon.png",
      dark: "./assets/LegacyAssets/AppIcon.appiconset/AppIcon-Dark.png",
      tinted: "./assets/LegacyAssets/AppIcon.appiconset/AppIcon-Tinted.png",
    },
    infoPlist: {
      NSLocationWhenInUseUsageDescription:
        "Show your position near railway stations.",
    },
  },
  android: {
    package: "com.liamp.ekistory",
    adaptiveIcon: {
      foregroundImage: "./assets/graphics/icon-r.png",
      backgroundColor: "#40C4FF",
    },
  },
  extra: {
    googleMapsOnIos: !!iosMapKey,
    ...(easProjectId ? { eas: { projectId: easProjectId } } : {}),
  },
  ...(easProjectId
    ? {
        runtimeVersion: { policy: "appVersion" as const },
        updates: { url: "https://u.expo.dev/" + easProjectId },
      }
    : {}),
  web: { bundler: "metro", favicon: "./assets/graphics/icon-r.png" },
  // GitHub Pages supplies its actual base path at web export time.
  // Local development and native builds continue to use the default root.
  ...(process.env.EXPO_WEB_BASE_URL
    ? { experiments: { baseUrl: process.env.EXPO_WEB_BASE_URL } }
    : {}),
  plugins: [
    [
      "expo-camera",
      {
        cameraPermission: "Photograph station stamps and trains.",
        recordAudioAndroid: false,
      },
    ],
    [
      "expo-image-picker",
      {
        photosPermission: "Select a photo of your railway memories.",
        cameraPermission: "Photograph station stamps and trains.",
        microphonePermission: false,
      },
    ],
    [
      "expo-location",
      {
        locationWhenInUsePermission:
          "Show your position near railway stations.",
      },
    ],
    [
      "react-native-maps",
      {
        ...(androidKey ? { androidGoogleMapsApiKey: androidKey } : {}),
        ...(iosMapKey ? { iosGoogleMapsApiKey: iosMapKey } : {}),
      },
    ],
    ...(iosScheme
      ? [
          [
            "@react-native-google-signin/google-signin",
            { iosUrlScheme: iosScheme },
          ] as [string, object],
        ]
      : []),
    [
      "expo-splash-screen",
      {
        backgroundColor: "#40C4FF",
        image: "./assets/graphics/icon-r.png",
        imageWidth: 180,
      },
    ],
    "expo-dev-client",
  ],
};
export default config;
