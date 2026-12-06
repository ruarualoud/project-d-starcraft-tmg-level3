#!/usr/bin/env node

// Visual evidence only: draw the two exact official marker centres, affected
// standable high surfaces, and old/candidate ramp paths over frozen Daybreak
// art. It does not change Rules geometry or source pixels.

import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { DAYBREAK_SEMANTIC_GEOMETRY_V2 as original } from
  "../../content/competitive-map-semantic-geometry/r8-maps/daybreak-semantic-geometry-v2.mjs";
import { DAYBREAK_SEMANTIC_GEOMETRY_V3 as candidate } from
  "../../content/competitive-map-semantic-geometry/r8-maps/daybreak-semantic-geometry-v3.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const SIZE = { width: 1536, height: 1024 };
const out = path.join(ROOT,
  "build/ticket-24-slice-254r8-16-daybreak-candidate-v1/daybreak-ramp-art-review-v1.png");
const compositeOut = path.join(ROOT,
  "build/ticket-24-slice-254r8-16-daybreak-candidate-v1/daybreak-ramp-composite-v1.png");
const spritePath = path.join(ROOT,
  "assets/client/battlefield/maps/starcraft-2/daybreak-industrial-ramp-sprite-v1.png");
const pixel = ([x, y]) => [x / 1000 * SIZE.width,
  (1 - y / 1000) * SIZE.height];
const line = (points) => points.map((point) => pixel(point).join(",")).join(" ");
const escape = (value) => String(value).replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const region = (source, id) => source.regions.find((entry) => (
  entry.regionId === id));
const outlines = ["pad_northwest_center", "pad_southeast_2"]
  .map((id) => region(original, id)).flatMap((entry) => (
    entry.geometry.rings.map((ring, index) => `<polygon points="${line(ring)}"
      fill="none" stroke="${index ? "#e8d674" : "#3de0db"}"
      stroke-width="3" stroke-dasharray="${index ? "8 7" : ""}" />`)));
const rampIds = ["ramp_pnc_south", "ramp_pse2_north"];
const ramps = rampIds.flatMap((id) => [
  `<polyline points="${line(region(original, id).geometry.path)}"
    fill="none" stroke="#ff626b" stroke-width="8"
    stroke-dasharray="14 9" />`,
  `<polyline points="${line(region(candidate, id).geometry.path)}"
    fill="none" stroke="#38edac" stroke-width="8" />`,
]);
const markers = [
  { label: "Breach M4 (18, 6)", inches: [18, 6], dx: -230, dy: -30 },
  { label: "Typhoon M3 (48, 6)", inches: [48, 6], dx: -290, dy: -30 },
].map(({ label, inches, dx, dy }) => {
  const [x, y] = pixel([inches[0] / 54 * 1000, inches[1] / 36 * 1000]);
  return `<circle cx="${x}" cy="${y}" r="18" fill="#fff4af"
      fill-opacity="0.32" stroke="#ffe66d" stroke-width="4" />
    <text x="${x + dx}" y="${y + dy}" fill="#fff5b9"
      font-size="23" font-family="Arial" font-weight="bold"
      paint-order="stroke" stroke="#06111d" stroke-width="5">${escape(label)}</text>`;
});
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1536" height="1024"
  viewBox="0 0 1536 1024"><g>${[...outlines, ...ramps, ...markers].join("")}</g>
  <rect x="460" y="10" width="616" height="43" rx="5" fill="#06111d"
    fill-opacity="0.86" />
  <text x="478" y="39" fill="#fafafa" font-size="23"
    font-family="Arial">red dashed = old ramp · green = candidate · cyan = high edge</text>
  </svg>`;
await mkdir(path.dirname(out), { recursive: true });
await sharp(path.join(ROOT, original.art.assetPath.slice(1)))
  .composite([{ input: Buffer.from(svg) }]).png().toFile(out);
const leftSprite = await sharp(spritePath).resize(160, 120).png().toBuffer();
const rightSprite = await sharp(spritePath).resize(160, 120).flop().png().toBuffer();
await sharp(path.join(ROOT, original.art.assetPath.slice(1)))
  .composite([{ input: leftSprite, left: 449, top: 676 },
    { input: rightSprite, left: 1054, top: 686 }])
  .png().toFile(compositeOut);
console.log(JSON.stringify({ diagnosticOverlay: out, candidateComposite: compositeOut }));
