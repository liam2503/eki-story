import jpeg from "jpeg-js";
import { Buffer } from "buffer";
// jpeg-js uses Buffer.from for encoding; React Native and browsers do not provide Node Buffer.
if (typeof globalThis.Buffer === "undefined") globalThis.Buffer = Buffer;
import { toByteArray, fromByteArray } from "base64-js";
export type Point = { x: number; y: number };
export type Raw = { width: number; height: number; data: Uint8Array };
export type Stroke = { points: Point[]; size: number; erase: boolean };
export type RefineOptions = {
  color: string;
  contrast: number;
  inverted: boolean;
  flipped: boolean;
  strokes: Stroke[];
};
export const decode = (uri: string): Raw =>
  jpeg.decode(toByteArray(uri.split(",")[1]), {
    useTArray: true,
    maxMemoryUsageInMB: 64,
  });
export const encode = (raw: Raw) =>
  "data:image/jpeg;base64," + fromByteArray(jpeg.encode(raw, 75).data);
function solve(a: number[][], b: number[]) {
  const n = b.length;
  const m = a.map((r, i) => [...r, b[i]]);
  for (let i = 0; i < n; i++) {
    let best = i;
    for (let j = i + 1; j < n; j++)
      if (Math.abs(m[j][i]) > Math.abs(m[best][i])) best = j;
    [m[i], m[best]] = [m[best], m[i]];
    const p = m[i][i];
    if (Math.abs(p) < 1e-8)
      throw new Error("Crop corners must form a valid quadrilateral.");
    for (let k = i; k <= n; k++) m[i][k] /= p;
    for (let j = 0; j < n; j++)
      if (j !== i) {
        const v = m[j][i];
        for (let k = i; k <= n; k++) m[j][k] -= v * m[i][k];
      }
  }
  return m.map((r) => r[n]);
}
export function warp(raw: Raw, points: Point[], max = 600): Raw {
  if (points.length !== 4) throw new Error("Four corners required.");
  const q = points.map((p) => ({
    x: p.x * (raw.width - 1),
    y: p.y * (raw.height - 1),
  }));
  const d = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
  let w = Math.max(d(q[0], q[1]), d(q[2], q[3])),
    h = Math.max(d(q[0], q[3]), d(q[1], q[2]));
  if (w < 5 || h < 5) throw new Error("Crop is too small.");
  const cross = (a: Point, b: Point, c: Point) =>
    (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x);
  const turns = q.map((p, i) => cross(p, q[(i + 1) % 4], q[(i + 2) % 4]));
  if (!turns.every((t) => t > 0))
    throw new Error("Keep the four crop corners in clockwise order.");
  const scale = Math.min(1, max / Math.max(w, h));
  w = Math.max(2, Math.round(w * scale));
  h = Math.max(2, Math.round(h * scale));
  const a: number[][] = [],
    b: number[] = [];
  [
    [0, 0],
    [w - 1, 0],
    [w - 1, h - 1],
    [0, h - 1],
  ].forEach(([x, y], i) => {
    const u = q[i].x,
      v = q[i].y;
    a.push(
      [x, y, 1, 0, 0, 0, -u * x, -u * y],
      [0, 0, 0, x, y, 1, -v * x, -v * y],
    );
    b.push(u, v);
  });
  const m = solve(a, b),
    data = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const den = m[6] * x + m[7] * y + 1,
        sx = Math.max(
          0,
          Math.min(raw.width - 1, (m[0] * x + m[1] * y + m[2]) / den),
        ),
        sy = Math.max(
          0,
          Math.min(raw.height - 1, (m[3] * x + m[4] * y + m[5]) / den),
        );
      const x0 = Math.floor(sx),
        y0 = Math.floor(sy),
        x1 = Math.min(x0 + 1, raw.width - 1),
        y1 = Math.min(y0 + 1, raw.height - 1);
      const fx = sx - x0,
        fy = sy - y0,
        i = (y * w + x) * 4;
      for (let c = 0; c < 3; c++)
        data[i + c] = Math.round(
          (raw.data[(y0 * raw.width + x0) * 4 + c] * (1 - fx) +
            raw.data[(y0 * raw.width + x1) * 4 + c] * fx) *
            (1 - fy) +
            (raw.data[(y1 * raw.width + x0) * 4 + c] * (1 - fx) +
              raw.data[(y1 * raw.width + x1) * 4 + c] * fx) *
              fy,
        );
      data[i + 3] = 255;
    }
  return { width: w, height: h, data };
}
export function refine(raw: Raw, o: RefineOptions): Raw {
  const { width: w, height: h } = raw,
    mask = new Uint8Array(w * h);
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(o.color.slice(i, i + 2), 16));
  const dab = (x: number, y: number, size: number, erase: boolean) => {
    const radius = Math.max(1, size * Math.min(w, h));
    for (
      let j = Math.max(0, Math.floor(y - radius));
      j < Math.min(h, y + radius);
      j++
    )
      for (
        let i = Math.max(0, Math.floor(x - radius));
        i < Math.min(w, x + radius);
        i++
      )
        if ((i - x) ** 2 + (j - y) ** 2 <= radius ** 2)
          mask[j * w + i] = erase ? 1 : 0;
  };
  for (const stroke of o.strokes) {
    const p = stroke.points.map((p) => ({
      x: (o.flipped ? 1 - p.x : p.x) * (w - 1),
      y: p.y * (h - 1),
    }));
    for (let i = 0; i < p.length; i++) {
      const a = p[Math.max(0, i - 1)],
        z = p[i],
        n = Math.max(
          1,
          Math.ceil(
            Math.hypot(z.x - a.x, z.y - a.y) /
              Math.max(1, (stroke.size * Math.min(w, h)) / 2),
          ),
        );
      for (let j = 0; j <= n; j++)
        dab(
          a.x + ((z.x - a.x) * j) / n,
          a.y + ((z.y - a.y) * j) / n,
          stroke.size,
          stroke.erase,
        );
    }
  }
  const data = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4,
        src = (y * w + (o.flipped ? w - 1 - x : x)) * 4;
      let lum =
        (raw.data[src] * 0.3 +
          raw.data[src + 1] * 0.59 +
          raw.data[src + 2] * 0.11) /
        255;
      let alpha = o.inverted ? lum : 1 - lum;
      alpha = mask[src / 4]
        ? 0
        : Math.max(0, Math.min(1, (alpha - 0.5) * o.contrast + 0.5));
      data[idx] = 255 - (255 - r) * alpha;
      data[idx + 1] = 255 - (255 - g) * alpha;
      data[idx + 2] = 255 - (255 - b) * alpha;
      data[idx + 3] = 255;
    }
  return { width: w, height: h, data };
}
