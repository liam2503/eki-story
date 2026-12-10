import * as ImagePicker from "expo-image-picker";
import { manipulateAsync, SaveFormat } from "expo-image-manipulator";
export async function choosePhoto(
  camera: boolean,
  max = 1000,
): Promise<string | null> {
  if (camera) {
    const r = await ImagePicker.requestCameraPermissionsAsync();
    if (!r.granted) throw new Error("Camera permission is required.");
  }
  const r = await (
    camera ? ImagePicker.launchCameraAsync : ImagePicker.launchImageLibraryAsync
  )({ mediaTypes: ["images"], quality: 0.85, allowsEditing: false });
  if (r.canceled) return null;
  const a = r.assets[0];
  return normalizePhoto(a.uri, a.width, a.height, max);
}
export async function normalizePhoto(
  uri: string,
  width: number,
  height: number,
  max = 1000,
): Promise<string> {
  const scale = Math.min(1, max / Math.max(width, height));
  const result = await manipulateAsync(
    uri,
    scale < 1
      ? [
          {
            resize: {
              width: Math.max(1, Math.round(width * scale)),
              height: Math.max(1, Math.round(height * scale)),
            },
          },
        ]
      : [],
    { compress: 0.7, format: SaveFormat.JPEG, base64: true },
  );
  if (!result.base64) throw new Error("Cannot read this photo.");
  return "data:image/jpeg;base64," + result.base64;
}
