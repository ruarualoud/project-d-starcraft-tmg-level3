// Throwaway transect scanner for Lost Temple pinch corridors (R8-2 review).
// Samples art pixels along horizontal/vertical transects at chosen normalized
// coordinates and prints class runs (water / light-dirt / dark / foliage /
// other). Not part of the slice gate.
import path from "node:path";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const requireExpo = createRequire(path.join(ROOT, "apps/starcraft-tmg-expo/package.json"));
const { PNG } = requireExpo("pngjs");
const png = PNG.sync.read(readFileSync(path.join(ROOT,
  "assets/client/battlefield/maps/brood-war/lost-temple-display-v2.png")));
const W = png.width; const H = png.height; // 1536x1024

function rgbToHsv(r, g, b) {
  const rn = r / 255; const gn = g / 255; const bn = b / 255;
  const max = Math.max(rn, gn, bn); const min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  if (d > 0) {
    if (max === rn) h = 60 * (((gn - bn) / d) % 6);
    else if (max === gn) h = 60 * ((bn - rn) / d + 2);
    else h = 60 * ((rn - gn) / d + 4);
  }
  if (h < 0) h += 360;
  return { h, s: max === 0 ? 0 : d / max, v: max };
}
function classify(r, g, b) {
  const { h, s, v } = rgbToHsv(r, g, b);
  if (h >= 180 && h <= 250 && s >= 0.35 && v >= 0.15 && b > r + 30) return "W"; // water blue
  if (h >= 55 && h < 175 && s >= 0.22) return "F"; // foliage green
  if (v < 0.16) return "D"; // dark
  if (h >= 15 && h < 55 && s >= 0.18 && v >= 0.3) return "L"; // light dirt
  if (s < 0.25 && v >= 0.45) return "S"; // stone/bright
  return ".";
}
// normalized -> pixel
const nx = (x) => Math.round(x * W / 1000);
const ny = (y) => Math.round((1000 - y) * H / 1000);

function transectH(yNorm, x0, x1, label) {
  console.log(`\n-- ${label}: horizontal at y=${yNorm} (in ${(yNorm * 36 / 1000).toFixed(2)}), x ${x0}-${x1} norm`);
  let runs = [];
  let cur = null;
  for (let x = x0; x <= x1; x += 1) {
    // 3-pixel vertical vote
    const votes = {};
    for (const dy of [-3, 0, 3]) {
      const i = ((ny(yNorm) + dy) * W + nx(x)) * 4;
      const c = classify(png.data[i], png.data[i + 1], png.data[i + 2]);
      votes[c] = (votes[c] || 0) + 1;
    }
    const c = Object.entries(votes).sort((a, b) => b[1] - a[1])[0][0];
    if (!cur || cur.c !== c) { cur = { c, start: x, end: x }; runs.push(cur); }
    else cur.end = x;
  }
  runs = runs.filter((r) => r.end - r.start >= 3);
  for (const r of runs) {
    console.log(`   ${r.c} x ${r.start}-${r.end}  (${(r.end - r.start)} norm = ${((r.end - r.start) * 54 / 1000).toFixed(2)}in)`);
  }
}
function transectV(xNorm, y0, y1, label) {
  console.log(`\n-- ${label}: vertical at x=${xNorm} (in ${(xNorm * 54 / 1000).toFixed(2)}), y ${y0}-${y1} norm`);
  let runs = [];
  let cur = null;
  for (let y = y0; y <= y1; y += 1) {
    const votes = {};
    for (const dx of [-3, 0, 3]) {
      const i = (ny(y) * W + nx(xNorm) + dx) * 4;
      const c = classify(png.data[i], png.data[i + 1], png.data[i + 2]);
      votes[c] = (votes[c] || 0) + 1;
    }
    const c = Object.entries(votes).sort((a, b) => b[1] - a[1])[0][0];
    if (!cur || cur.c !== c) { cur = { c, start: y, end: y }; runs.push(cur); }
    else cur.end = y;
  }
  runs = runs.filter((r) => r.end - r.start >= 3);
  for (const r of runs) {
    console.log(`   ${r.c} y ${r.start}-${r.end}  (${(r.end - r.start)} norm = ${((r.end - r.start) * 36 / 1000).toFixed(2)}in)`);
  }
}

// A: temple SE wall <-> south lake north bulge (norm x600-720, y380-460)
for (const y of [400, 420, 440]) transectH(y, 590, 730, "A temple-SE/lake-bulge");
// B: SW corridor pools <-> plateau west rim (norm x240-380, y150-260)
for (const y of [180, 210, 240]) transectH(y, 230, 400, "B SW corridor");
// C: NW corridor water east arm <-> plateau west face (norm y860-960)
for (const y of [880, 920, 950]) transectH(y, 280, 420, "C NW corridor");
// D: SE corridor lake west arm <-> east bank (norm x560-820, y240-340)
for (const y of [260, 300, 330]) transectH(y, 520, 830, "D SE corridor");
// E: plateau spur <-> lake west arm south-center (norm x450-570, y190-290)
for (const y of [210, 250, 280]) transectH(y, 440, 590, "E spur/lake-arm");
// F: south strip between plateau east face and lake tail at bottom (y 20-120)
for (const y of [30, 60, 90]) transectH(y, 480, 800, "F south strip");
// G: east gap plateau east face <-> east channel (norm y760-870)
for (const y of [780, 820, 860]) transectH(y, 620, 800, "G east gap");
