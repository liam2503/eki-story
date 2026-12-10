import fs from "node:fs";
import path from "node:path";
const input = process.argv[2];
if (!input)
  throw new Error("Usage: node scripts/migrate-env.mjs /path/to/original/.env");
if (fs.existsSync(".env"))
  throw new Error("A .env file already exists; refusing to overwrite it.");
const source = fs.readFileSync(input, "utf8");
const mapping = {
  VITE_FIREBASE_API_KEY: "EXPO_PUBLIC_FIREBASE_API_KEY",
  VITE_FIREBASE_AUTH_DOMAIN: "EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN",
  VITE_FIREBASE_PROJECT_ID: "EXPO_PUBLIC_FIREBASE_PROJECT_ID",
  VITE_FIREBASE_STORAGE_BUCKET: "EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET",
  VITE_FIREBASE_MESSAGING_SENDER_ID: "EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID",
  VITE_FIREBASE_APP_ID: "EXPO_PUBLIC_FIREBASE_APP_ID",
  VITE_FIREBASE_MEASUREMENT_ID: "EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID",
  VITE_GOOGLE_MAPS_KEY: "EXPO_PUBLIC_GOOGLE_MAPS_WEB_KEY",
  VITE_GOOGLE_CLIENT_ID: "EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID",
};
const vars = Object.fromEntries(
  source
    .split(/\r?\n/)
    .map((x) => x.match(/^\s*([A-Z_0-9]+)\s*=\s*(.*)$/))
    .filter(Boolean)
    .map((m) => [m[1], m[2]]),
);
const output = Object.entries(mapping)
  .filter(([k]) => vars[k])
  .map(([k, v]) => v + "=" + vars[k]);
output.push(
  "# Configure separately with restricted platform keys:",
  "EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID=",
  "GOOGLE_IOS_URL_SCHEME=",
  ...(vars.VITE_GOOGLE_MAPS_KEY ? [] : ["EXPO_PUBLIC_GOOGLE_MAPS_WEB_KEY="]),
  "EXPO_PUBLIC_GOOGLE_MAPS_MAP_ID=c1670ec5a2e905485de80c27",
  "GOOGLE_MAPS_ANDROID_KEY=",
  "GOOGLE_MAPS_IOS_KEY=",
);
fs.writeFileSync(".env", output.join("\n") + "\n", { flag: "wx", mode: 0o600 });
console.log(
  "Created .env using only the allowed Firebase client and Google OAuth configuration fields. Configure platform-specific map and iOS OAuth values separately.",
);
