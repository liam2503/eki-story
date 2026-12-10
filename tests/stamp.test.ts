import { test } from "node:test";
import assert from "node:assert/strict";
import {
  warp,
  refine,
  encode,
  decode,
  type Raw,
  type RefineOptions,
} from "../src/services/stampProcessor";
const src: Raw = { width: 20, height: 20, data: new Uint8Array(20 * 20 * 4) };
for (let y = 0; y < 20; y++)
  for (let x = 0; x < 20; x++) {
    let i = (y * 20 + x) * 4;
    src.data[i] = src.data[i + 1] = src.data[i + 2] = x < 10 ? 0 : 255;
    src.data[i + 3] = 255;
  }
const corners = [
  { x: 0, y: 0 },
  { x: 1, y: 0 },
  { x: 1, y: 1 },
  { x: 0, y: 1 },
];
const options: RefineOptions = {
  color: "#FF0000",
  contrast: 1,
  inverted: false,
  flipped: false,
  strokes: [],
};
test("perspective correction keeps dimensions and dark/light orientation", () => {
  const out = warp(src, corners);
  assert.equal(out.width, 19);
  assert.equal(out.height, 19);
  assert.equal(out.data[0], 0);
  assert.equal(out.data[(out.width - 1) * 4], 255);
});
test("refinement converts dark ink into selected color on white", () => {
  const out = refine(src, options);
  assert.deepEqual([...out.data.slice(0, 4)], [255, 0, 0, 255]);
  assert.deepEqual([...out.data.slice(19 * 4, 20 * 4)], [255, 255, 255, 255]);
});
test("erase, restore, flip and invert", () => {
  const out = refine(src, {
    ...options,
    strokes: [{ points: [{ x: 0.1, y: 0.1 }], size: 0.2, erase: true }],
  });
  assert.equal(out.data[1], 255);
  assert.equal(refine(src, { ...options, flipped: true }).data[1], 255);
  assert.equal(refine(src, { ...options, inverted: true }).data[1], 255);
  const restored = refine(src, {
    ...options,
    strokes: [
      { points: [{ x: 0.1, y: 0.1 }], size: 0.2, erase: true },
      { points: [{ x: 0.1, y: 0.1 }], size: 0.2, erase: false },
    ],
  });
  assert.equal(restored.data[1], 0);
});
test("JPEG export can be decoded", () => {
  const d = decode(encode(src));
  assert.equal(d.width, 20);
  assert.equal(d.height, 20);
});
test("invalid crop rejected", () => {
  assert.throws(() =>
    warp(src, [corners[0], corners[2], corners[1], corners[3]]),
  );
});
