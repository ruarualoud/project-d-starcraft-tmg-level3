// Ticket 24 / Slice 254-R8 — shared offline render kit for map evidence
// (Layer A/B overlays, route overlays, self-contained review viewer HTML).
// Mirrors the R8-2 evidence renderer; kept separate so committed gates and
// their verified scripts stay untouched. No runtime use; no Provider.

import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const requireExpo = createRequire(path.join(ROOT, "apps/starcraft-tmg-expo/package.json"));
const { PNG } = requireExpo("pngjs");

export const CLASS_COLOURS = {
  impassable_water: [52, 110, 235],
  impassable_void: [170, 80, 230],
  impassable_structure: [210, 210, 220],
  standable_high_ground: [235, 190, 70],
  cliff_edge: [255, 120, 40],
  ramp_access: [60, 230, 200],
  grass_sight: [70, 190, 80],
  ordinary_cover: [190, 150, 90],
};

export function drawLine(px, width, height, x0, y0, x1, y1, [r, g, b], thick = 1) {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= steps; i += 1) {
    const x = Math.round(x0 + ((x1 - x0) * i) / steps);
    const y = Math.round(y0 + ((y1 - y0) * i) / steps);
    for (let dy = -thick; dy <= thick; dy += 1) {
      for (let dx = -thick; dx <= thick; dx += 1) {
        const xx = x + dx; const yy = y + dy;
        if (xx < 0 || yy < 0 || xx >= width || yy >= height) continue;
        const idx = (yy * width + xx) * 4;
        px[idx] = r; px[idx + 1] = g; px[idx + 2] = b; px[idx + 3] = 255;
      }
    }
  }
}

function fillPolygon(px, width, height, ringPx, [r, g, b], alpha) {
  const xs = ringPx.map((p) => p[0]); const ys = ringPx.map((p) => p[1]);
  const minY = Math.max(0, Math.floor(Math.min(...ys)));
  const maxY = Math.min(height - 1, Math.ceil(Math.max(...ys)));
  for (let y = minY; y <= maxY; y += 1) {
    const hits = [];
    for (let i = 0; i < ringPx.length; i += 1) {
      const [ax, ay] = ringPx[i]; const [bx, by] = ringPx[(i + 1) % ringPx.length];
      if ((ay > y) !== (by > y)) hits.push(ax + ((bx - ax) * (y - ay)) / (by - ay));
    }
    hits.sort((p, q) => p - q);
    for (let k = 0; k + 1 < hits.length; k += 2) {
      const x0 = Math.max(0, Math.ceil(hits[k]));
      const x1 = Math.min(width - 1, Math.floor(hits[k + 1]));
      for (let x = x0; x <= x1; x += 1) {
        const idx = (y * width + x) * 4;
        px[idx] = Math.round(px[idx] * (1 - alpha) + r * alpha);
        px[idx + 1] = Math.round(px[idx + 1] * (1 - alpha) + g * alpha);
        px[idx + 2] = Math.round(px[idx + 2] * (1 - alpha) + b * alpha);
      }
    }
  }
}

function normToPx(point, artW, artH) {
  const px = Array.isArray(point) ? point[0] : point.x;
  const py = Array.isArray(point) ? point[1] : point.y;
  return [px * artW / 1000, (1000 - py) * artH / 1000];
}

export function renderOverlay(art, regions, mode, outPath) {
  const { width, height, data } = art;
  const out = Buffer.from(data);
  for (const region of regions) {
    const colour = CLASS_COLOURS[region.semanticClass] || [255, 255, 255];
    if (region.geometry.kind === "polygon") {
      const rings = region.geometry.rings;
      if (mode === "layerB") {
        fillPolygon(out, width, height, rings[0].map((p) => normToPx(p, width, height)),
          colour, 0.32);
        for (const hole of rings.slice(1)) {
          fillPolygon(out, width, height, hole.map((p) => normToPx(p, width, height)),
            [0, 0, 0], 0.55);
        }
      }
      for (const ring of rings) {
        const pxRing = ring.map((p) => normToPx(p, width, height));
        for (let i = 0; i < pxRing.length; i += 1) {
          const [x0, y0] = pxRing[i]; const [x1, y1] = pxRing[(i + 1) % pxRing.length];
          drawLine(out, width, height, x0, y0, x1, y1, colour, 1);
        }
      }
    } else {
      const pathPx = region.geometry.path.map((p) => normToPx(p, width, height));
      for (let i = 0; i + 1 < pathPx.length; i += 1) {
        drawLine(out, width, height, pathPx[i][0], pathPx[i][1],
          pathPx[i + 1][0], pathPx[i + 1][1], colour, 3);
      }
    }
  }
  const png = new PNG({ width, height });
  out.copy(png.data);
  writeFileSync(outPath, PNG.sync.write(png));
}

export function renderRoutesOverlay(art, binding, topologyPair, outPath) {
  const { width, height, data } = art;
  const out = Buffer.from(data);
  for (const region of binding.regions) {
    const geom = region.geometry;
    const paths = geom.kind === "polygon" ? geom.rings : [geom.path];
    for (const ring of paths) {
      const pxRing = ring.map((p) => normToPx(p, width, height));
      const last = geom.kind === "polygon" ? pxRing.length : pxRing.length - 1;
      for (let i = 0; i < last; i += 1) {
        const [x0, y0] = pxRing[i];
        const [x1, y1] = pxRing[(i + 1) % pxRing.length];
        drawLine(out, width, height, x0, y0, x1, y1, [120, 130, 145], 1);
      }
    }
  }
  const SIDE_COLOURS = [[80, 160, 255], [255, 110, 80]];
  const inchToPx = (point) => [
    point.x * width / binding.battlefield.widthInches,
    height - point.y * height / binding.battlefield.heightInches];
  const drawPath = (pathPoints, colour, dashed) => {
    for (let i = 0; i + 1 < pathPoints.length; i += 1) {
      if (dashed && i % 2 === 1) continue;
      const [x0, y0] = inchToPx(pathPoints[i]);
      const [x1, y1] = inchToPx(pathPoints[i + 1]);
      drawLine(out, width, height, x0, y0, x1, y1, colour, 2);
    }
  };
  for (const target of topologyPair.targets) {
    const [tx, ty] = inchToPx(target.coordinate);
    for (const [dx, dy] of [[-6, 0], [6, 0], [0, -6], [0, 6]]) {
      drawLine(out, width, height, tx, ty, tx + dx, ty + dy, [255, 230, 60], 2);
    }
  }
  topologyPair.topology.sideIds.forEach((sideId, sideIndex) => {
    const side = topologyPair.topology.sides[sideId];
    const colour = SIDE_COLOURS[sideIndex % SIDE_COLOURS.length];
    const [ax, ay] = inchToPx(side.anchor);
    drawLine(out, width, height, ax - 6, ay - 6, ax + 6, ay + 6, colour, 2);
    drawLine(out, width, height, ax - 6, ay + 6, ax + 6, ay - 6, colour, 2);
    for (const target of topologyPair.targets) {
      const route = side.routes[target.targetId];
      for (const [result, dashed] of [
        [route?.ground_size2, false], [route?.ground_size3plus, true]]) {
        if (!result?.reachable || !result.path) continue;
        drawPath(result.path, colour, dashed);
        if (result.alternatePath) drawPath(result.alternatePath,
          colour.map((c) => Math.round(c * 0.65)), dashed);
      }
    }
  });
  const png = new PNG({ width, height });
  out.copy(png.data);
  writeFileSync(outPath, PNG.sync.write(png));
}

export function viewerHtml(slug, binding, artBase64) {
  const w = binding.art.pixelSize.width; const h = binding.art.pixelSize.height;
  const project = (point) => {
    const x = Array.isArray(point) ? point[0] : point.x;
    const y = Array.isArray(point) ? point[1] : point.y;
    return `${(x * w / 1000).toFixed(1)},${((1000 - y) * h / 1000).toFixed(1)}`;
  };
  const svgFor = (regions, mode) => regions.map((region) => {
    const colour = `rgb(${CLASS_COLOURS[region.semanticClass]?.join(",") || "255,255,255"})`;
    if (region.geometry.kind === "polygon") {
      const d = region.geometry.rings.map((ring) => (
        `<polygon points="${ring.map(project).join(" ")}" fill="${mode === "fill" ? colour : "none"}" fill-opacity="0.3" fill-rule="evenodd" stroke="${colour}" stroke-width="2"/>`
      )).join("");
      return `<g data-testid="region-${region.regionId}">${d}</g>`;
    }
    return `<g data-testid="region-${region.regionId}"><polyline points="${region.geometry.path.map(project).join(" ")}" fill="none" stroke="${colour}" stroke-width="5" stroke-linecap="round"/></g>`;
  }).join("\n");
  const rows = binding.regions.map((region) => ({
    regionId: region.regionId, label: region.label,
    semanticClass: region.semanticClass,
    reviewNote: region.reviewNote, artEvidence: region.artEvidence }));
  const legend = Object.entries(CLASS_COLOURS).map(([klass, rgb]) => (
    `<span class="chip" style="background:rgb(${rgb.join(",")})"></span><span class="cap">${klass}</span>`
  )).join(" ");
  return `<!doctype html>
<html lang="zh"><head><meta charset="utf-8"><title>R8-4 ${slug} 审校视图</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
:root { color-scheme: dark; }
body { margin: 0; background: #10131a; color: #d8dee9; font: 13px/1.5 system-ui, sans-serif; }
.layout { display: flex; gap: 12px; padding: 12px; }
.board { flex: 1 1 auto; min-width: 0; }
svg { width: 100%; height: auto; display: block; background: #000; }
aside { flex: 0 0 340px; max-height: 96vh; overflow: auto; }
.toolbar { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 8px; }
button { background: #1f2633; color: #d8dee9; border: 1px solid #394156; border-radius: 6px; padding: 6px 10px; font-size: 13px; }
button.active { background: #2f4262; }
.chip { display: inline-block; width: 12px; height: 12px; border-radius: 3px; vertical-align: -2px; }
.cap { margin-right: 8px; color: #aab3c0; }
.region { border-top: 1px solid #262d3a; padding: 6px 4px; cursor: pointer; }
.region:hover { background: #1a2130; }
.region .id { color: #8fd3ff; }
.region .klass { color: #e5c07b; }
.note { color: #97a3b4; font-size: 12px; }
h1 { font-size: 16px; margin: 4px 12px 0; }
.meta { color: #8b96a5; padding: 0 12px 8px; }
@media (max-width: 480px) {
  .layout { flex-direction: column; padding: 8px; }
  aside { flex: 1 1 auto; max-height: none; }
}
</style></head><body>
<h1 data-testid="title">${binding.displayName} — R8-4 人工审校叠加</h1>
<div class="meta">${slug} · binding ${binding.bindingHash.slice(0, 12)} · ${binding.regions.length} 区域 · 桌面/触屏双布局</div>
<div class="layout">
<div class="board">
  <div class="toolbar">
    <button data-testid="toggle-rules" class="active" id="btnRules">规则层(Layer B)</button>
    <button data-testid="toggle-art" id="btnArt">美术分区层(Layer A)</button>
    <button data-testid="toggle-off" id="btnOff">关闭叠加</button>
  </div>
  <svg data-testid="board" viewBox="0 0 ${w} ${h}" role="img">
    <image href="data:image/png;base64,${artBase64}" width="${w}" height="${h}"/>
    <g id="layerRules">${svgFor(binding.regions, "fill")}</g>
    <g id="layerArt" style="display:none">${svgFor(binding.regions, "outline")}</g>
  </svg>
</div>
<aside>
  <div class="toolbar">${legend}</div>
  <div data-testid="detail" class="note">点击区域查看审校说明。</div>
  <div data-testid="region-list">
  ${rows.map((r) => `<div class="region" data-testid="row-${r.regionId}" data-region="${r.regionId}"><span class="id">${r.regionId}</span> · <span class="klass">${r.semanticClass}</span><div class="note">${r.reviewNote || r.artEvidence || ""}</div></div>`).join("\n  ")}
  </div>
</aside>
</div>
<script>
const rows = ${JSON.stringify(rows)};
const byId = Object.fromEntries(rows.map((r) => [r.regionId, r]));
const detail = document.querySelector('[data-testid="detail"]');
document.querySelectorAll(".region").forEach((row) => {
  row.addEventListener("click", () => {
    const r = byId[row.dataset.region];
    detail.textContent = r.regionId + " · " + r.semanticClass + " — " + (r.reviewNote || r.artEvidence || "");
  });
});
const layerRules = document.getElementById("layerRules");
const layerArt = document.getElementById("layerArt");
const buttons = { rules: document.getElementById("btnRules"), art: document.getElementById("btnArt"), off: document.getElementById("btnOff") };
function setMode(mode) {
  layerRules.style.display = mode === "rules" ? "" : "none";
  layerArt.style.display = mode === "art" ? "" : "none";
  for (const [key, button] of Object.entries(buttons)) button.classList.toggle("active", key === mode);
}
buttons.rules.addEventListener("click", () => setMode("rules"));
buttons.art.addEventListener("click", () => setMode("art"));
buttons.off.addEventListener("click", () => setMode("off"));
window.__r82Viewer = { regionCount: rows.length, setMode };
</script>
</body></html>`;
}
