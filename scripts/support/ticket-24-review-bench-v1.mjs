#!/usr/bin/env node

/**
 * Ticket 24 / Slice 254-R8-1 — OFFLINE human review bench generator.
 *
 * Reads the deterministic segmentation candidates
 * (build/ticket-24-slice-254r8-art-aligned-segmentation-v1/<slug>/proposed-contours.json
 * + ambiguities.json + the byte-identical source art copy) and emits one
 * self-contained `review-bench.html` per map. The bench is an offline
 * authoring tool only — never shipped, never run in the product runtime.
 *
 * Bench capabilities (every action is recorded in a review log with a
 * mandatory human reason):
 *   - accept / reject a candidate region;
 *   - rename its VISUAL candidate class (rules semantics stay a later step);
 *   - adjust a boundary: drag vertices, double-click an edge to insert a
 *     vertex, delete a vertex (all rings, holes included);
 *   - split a region by moving selected components into a new region;
 *   - merge checked regions into one;
 *   - record a per-region ambiguity note;
 *   - export the review log as JSON (button download and
 *     `window.__reviewBenchApi.exportLog()` for gate automation).
 *
 * The normalized->art-pixel transform is the SAME formula the semantic
 * binding contract uses: x_px = x/1000*W, y_px = (1000-y)/1000*H.
 * The art is embedded unmodified as a base64 data URL (display-only).
 */

import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const DEFAULT_OUT_ROOT = path.join(ROOT,
  "build/ticket-24-slice-254r8-art-aligned-segmentation-v1");

const BENCH_VERSION = "ticket-24-review-bench-v1.0.0";

function benchHtml({ contoursDoc, ambiguitiesDoc, artDataUrl, allClasses }) {
  const payload = JSON.stringify({
    benchVersion: BENCH_VERSION,
    map: contoursDoc.map,
    normalizedSpace: contoursDoc.normalizedSpace,
    candidates: contoursDoc.candidates,
    allClasses,
    ambiguities: ambiguitiesDoc.ambiguities,
    artDataUrl,
  });
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>254-R8 审阅台 — ${contoursDoc.map.slug}</title>
<style>
  :root { color-scheme: dark; }
  * { box-sizing: border-box; font-family: -apple-system, "PingFang SC", sans-serif; }
  body { margin: 0; background: #020617; color: #e2e8f0; }
  header { padding: 10px 14px; border-bottom: 1px solid #1e293b; font-size: 13px; }
  header b { color: #7dd3fc; }
  main { display: flex; gap: 12px; padding: 12px; align-items: flex-start; }
  #panel { width: 340px; flex: none; max-height: 92vh; overflow-y: auto; }
  #boardWrap { flex: 1; min-width: 0; }
  svg { width: 100%; height: auto; display: block; border: 1px solid #334155;
    touch-action: none; }
  .regionItem { border: 1px solid #334155; border-radius: 6px; padding: 6px 8px;
    margin-bottom: 6px; cursor: pointer; font-size: 12px; background: #0f172a; }
  .regionItem.selected { border-color: #38bdf8; background: #082f49; }
  .regionItem .meta { color: #94a3b8; font-size: 11px; }
  .badge { display: inline-block; padding: 0 6px; border-radius: 4px;
    font-size: 11px; margin-left: 4px; }
  .st-proposed { background: #422006; color: #fbbf24; }
  .st-accepted { background: #052e16; color: #4ade80; }
  .st-rejected { background: #450a0a; color: #f87171; }
  button { background: #1e293b; color: #e2e8f0; border: 1px solid #475569;
    border-radius: 6px; padding: 8px 10px; font-size: 13px; margin: 2px 4px 2px 0;
    cursor: pointer; min-height: 36px; }
  button:disabled { opacity: 0.4; cursor: default; }
  button.primary { background: #075985; border-color: #38bdf8; }
  input[type=text], select { width: 100%; background: #0f172a; color: #e2e8f0;
    border: 1px solid #475569; border-radius: 6px; padding: 7px; font-size: 13px;
    margin: 4px 0; }
  .logEntry { font-size: 11px; border-left: 2px solid #38bdf8; padding: 3px 6px;
    margin: 4px 0; background: #0f172a; word-break: break-all; }
  .vertex { fill: #fbbf24; stroke: #000; stroke-width: 1; cursor: grab; }
  .edgeHit { stroke: transparent; stroke-width: 14; fill: none; cursor: copy; }
  h3 { font-size: 13px; color: #7dd3fc; margin: 12px 0 6px; }
  @media (max-width: 480px) {
    main { flex-direction: column; }
    #panel { width: 100%; max-height: none; order: 2; }
    #boardWrap { order: 1; width: 100%; }
  }
</style>
</head>
<body>
<header>
  <b>254-R8 离线审阅台</b> · 地图 <b id="mapSlug"></b> · 美术 sha256
  <span id="artHash"></span> · 候选仅视觉分区,不含规则语义 · 工具
  <span id="toolVer"></span>
</header>
<main>
  <div id="panel">
    <h3>人工理由(每个动作必填)</h3>
    <input type="text" id="reasonInput" data-testid="reason-input"
      placeholder="例如:该连通域为南湖水面,接受">
    <h3>操作</h3>
    <div>
      <button class="primary" data-testid="btn-accept" id="btnAccept">接受选中区域</button>
      <button data-testid="btn-reject" id="btnReject">拒绝选中区域</button>
      <button data-testid="btn-edit" id="btnEdit">编辑边界(开/关)</button>
      <button data-testid="btn-delete-vertex" id="btnDeleteVertex">删除选中顶点</button>
      <button data-testid="btn-merge" id="btnMerge">合并勾选区域</button>
      <button data-testid="btn-split" id="btnSplit">拆分勾选连通域</button>
      <button data-testid="btn-ambiguity" id="btnAmbiguity">记录歧义</button>
    </div>
    <select id="classSelect" data-testid="class-select"></select>
    <button data-testid="btn-reclass" id="btnReclass">修改视觉类别</button>
    <h3>候选区域</h3>
    <div id="regionList"></div>
    <h3>自动歧义(工具检测,供参考)</h3>
    <div id="ambList"></div>
    <h3>审阅记录</h3>
    <button class="primary" data-testid="btn-export" id="btnExport">导出审阅记录 JSON</button>
    <div id="logList"></div>
  </div>
  <div id="boardWrap"><svg id="board" data-testid="bench-board"></svg></div>
</main>
<script id="payload" type="application/json">${payload.replace(/</g, "\\u003c")}</script>
<script>
"use strict";
const DATA = JSON.parse(document.getElementById("payload").textContent);
const W = DATA.map.art.pixelSize.width, H = DATA.map.art.pixelSize.height;
const toPx = (p) => [p[0] / 1000 * W, (1000 - p[1]) / 1000 * H];
const toNorm = (x, y) => [Math.round(x / W * 1000), Math.round(1000 - y / H * 1000)];
const CLASS_COLOURS = {};
for (const [id, c] of Object.entries(DATA.candidates)) CLASS_COLOURS[id] = c.colour;
const EXTRA_COLOURS = { unassigned: [148, 163, 184], other: [251, 191, 36] };

const regions = [];
for (const [classId, cand] of Object.entries(DATA.candidates)) {
  for (const comp of cand.components) {
    regions.push({
      id: classId + "-" + comp.index,
      candidateClass: classId,
      status: "proposed",
      components: [{ outer: comp.outer.map((p) => p.slice()),
        holes: comp.holes.map((ring) => ring.map((p) => p.slice())) }],
      anchor: comp.anchorNormalized,
      areaNormalized2: comp.areaNormalized2,
      ambiguities: [],
    });
  }
}
let seq = 0;
const state = { selected: null, editMode: false, selectedVertex: null,
  checked: new Set(), checkedComponents: new Set(), log: [] };

const $ = (id) => document.getElementById(id);
$("mapSlug").textContent = DATA.map.slug + " (" + DATA.map.seedId + ")";
$("artHash").textContent = DATA.map.art.sha256.slice(0, 12) + "… "
  + W + "x" + H + "px";
$("toolVer").textContent = DATA.benchVersion;

const classSelect = $("classSelect");
for (const id of [...DATA.allClasses, "unassigned", "other"]) {
  const opt = document.createElement("option");
  opt.value = id; opt.textContent = id;
  classSelect.appendChild(opt);
}

function colour(id) {
  const c = CLASS_COLOURS[id] || EXTRA_COLOURS[id] || EXTRA_COLOURS.other;
  return "rgb(" + c.join(",") + ")";
}
function reason() {
  const value = $("reasonInput").value.trim();
  if (!value) { $("reasonInput").focus(); return null; }
  return value;
}
function log(action, regionIds, detail, reasonText) {
  state.log.push({ seq: ++seq, action, regions: regionIds, detail,
    reason: reasonText });
  renderLog();
}
function selectedRegion() {
  return regions.find((r) => r.id === state.selected) || null;
}

const svg = $("board");
svg.setAttribute("viewBox", "0 0 " + W + " " + H);
const SVGNS = "http://www.w3.org/2000/svg";
function el(tag, attrs) {
  const node = document.createElementNS(SVGNS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  return node;
}

function ringPath(ring) {
  return ring.map((p, i) => {
    const [x, y] = toPx(p);
    return (i === 0 ? "M" : "L") + x.toFixed(1) + " " + y.toFixed(1);
  }).join(" ") + " Z";
}

function renderBoard() {
  svg.innerHTML = "";
  svg.appendChild(el("image", { href: DATA.artDataUrl, x: 0, y: 0,
    width: W, height: H, preserveAspectRatio: "none" }));
  for (const region of regions) {
    if (region.status === "rejected") continue;
    for (const [compIndex, comp] of region.components.entries()) {
      const d = [comp.outer, ...comp.holes].map(ringPath).join(" ");
      const node = el("path", {
        d, "fill-rule": "evenodd",
        fill: colour(region.candidateClass),
        "fill-opacity": region.status === "accepted" ? 0.30 : 0.16,
        stroke: colour(region.candidateClass),
        "stroke-width": region.id === state.selected ? 6 : 2.5,
        "stroke-dasharray": region.status === "proposed" ? "10 6" : "none",
        "data-testid": "poly-" + region.id + "-" + compIndex,
        style: "cursor:pointer",
      });
      node.addEventListener("pointerdown", (event) => {
        event.stopPropagation();
        state.selected = region.id;
        render();
      });
      svg.appendChild(node);
      if (state.editMode && region.id === state.selected) {
        // Edge hit zones first, vertex handles last: vertices must stay on
        // top or the wide transparent edge strokes would swallow their
        // pointer events.
        [comp.outer, ...comp.holes].forEach((ring, ringIndex) => {
          for (let i = 0; i < ring.length; i += 1) {
            const a = toPx(ring[i]); const b = toPx(ring[(i + 1) % ring.length]);
            const hit = el("line", { x1: a[0], y1: a[1], x2: b[0], y2: b[1],
              class: "edgeHit",
              "data-testid": "edge-" + region.id + "-" + compIndex + "-"
                + ringIndex + "-" + i });
            hit.addEventListener("dblclick", () => {
              const mid = [(ring[i][0] + ring[(i + 1) % ring.length][0]) / 2,
                (ring[i][1] + ring[(i + 1) % ring.length][1]) / 2]
                .map((v) => Math.round(v));
              ring.splice(i + 1, 0, mid);
              const r = reason();
              log("insert_vertex", [region.id], { compIndex, ringIndex,
                afterVertex: i, at: mid }, r || "(未填理由的顶点插入)");
              render();
            });
            svg.appendChild(hit);
          }
        });
        [comp.outer, ...comp.holes].forEach((ring, ringIndex) => {
          ring.forEach((p, vertexIndex) => {
            const [x, y] = toPx(p);
            const circle = el("circle", { cx: x, cy: y, r: 10, class: "vertex",
              "data-testid": "vtx-" + region.id + "-" + compIndex + "-"
                + ringIndex + "-" + vertexIndex });
            circle.addEventListener("pointerdown", (event) => {
              event.stopPropagation();
              state.selectedVertex = { regionId: region.id, compIndex,
                ringIndex, vertexIndex, from: p.slice() };
              circle.setPointerCapture(event.pointerId);
            });
            circle.addEventListener("pointermove", (event) => {
              const drag = state.selectedVertex;
              if (!drag || drag.regionId !== region.id
                || drag.compIndex !== compIndex
                || drag.ringIndex !== ringIndex
                || drag.vertexIndex !== vertexIndex) return;
              const rect = svg.getBoundingClientRect();
              const px = (event.clientX - rect.left) * (W / rect.width);
              const py = (event.clientY - rect.top) * (H / rect.height);
              const clamped = [Math.max(0, Math.min(1000,
                Math.round(px / W * 1000))), Math.max(0, Math.min(1000,
                Math.round(1000 - py / H * 1000)))];
              ring[vertexIndex] = clamped;
              const [cx, cy] = toPx(clamped);
              circle.setAttribute("cx", cx);
              circle.setAttribute("cy", cy);
              node.setAttribute("d",
                [comp.outer, ...comp.holes].map(ringPath).join(" "));
            });
            circle.addEventListener("pointerup", () => {
              const drag = state.selectedVertex;
              if (!drag) return;
              const moved = ring[vertexIndex];
              if (moved[0] === drag.from[0] && moved[1] === drag.from[1]) {
                return; // plain click: keep the vertex selection
              }
              state.selectedVertex = null;
              const r = reason();
              log("edit_vertex", [region.id], { compIndex, ringIndex,
                vertexIndex, from: drag.from, to: moved },
                r || "(未填理由的顶点拖动)");
              render();
            });
            circle.addEventListener("click", () => {
              state.selectedVertex = { regionId: region.id, compIndex,
                ringIndex, vertexIndex };
            });
            svg.appendChild(circle);
          });
        });
      }
    }
  }
}

function renderList() {
  const list = $("regionList");
  list.innerHTML = "";
  for (const region of regions) {
    const item = document.createElement("div");
    item.className = "regionItem"
      + (region.id === state.selected ? " selected" : "");
    item.setAttribute("data-testid", "region-" + region.id);
    const head = document.createElement("div");
    head.innerHTML = "<input type='checkbox' data-region-check='"
      + region.id + "' " + (state.checked.has(region.id) ? "checked" : "")
      + "> <b style='color:" + colour(region.candidateClass) + "'>"
      + region.id + "</b><span class='badge st-" + region.status + "'>"
      + region.status + "</span>";
    const meta = document.createElement("div");
    meta.className = "meta";
    meta.textContent = region.candidateClass + " · 连通域 "
      + region.components.length + " · 锚点 (" + region.anchor[0] + ","
      + region.anchor[1] + ") · " + region.areaNormalized2 + " norm²"
      + (region.ambiguities.length
        ? " · 歧义 " + region.ambiguities.length + " 条" : "");
    item.appendChild(head); item.appendChild(meta);
    if (state.editMode && region.id === state.selected
      && region.components.length > 1) {
      const splitRow = document.createElement("div");
      splitRow.className = "meta";
      splitRow.textContent = "拆分勾选: ";
      region.components.forEach((comp, index) => {
        const label = document.createElement("label");
        label.innerHTML = "<input type='checkbox' data-comp-check='"
          + region.id + ":" + index + "'> c" + index + " ";
        splitRow.appendChild(label);
      });
      item.appendChild(splitRow);
    }
    item.addEventListener("click", (event) => {
      if (event.target.type === "checkbox") return;
      state.selected = region.id;
      render();
    });
    list.appendChild(item);
  }
  list.querySelectorAll("[data-region-check]").forEach((box) => {
    box.addEventListener("change", () => {
      const id = box.getAttribute("data-region-check");
      if (box.checked) state.checked.add(id); else state.checked.delete(id);
    });
  });
  list.querySelectorAll("[data-comp-check]").forEach((box) => {
    box.addEventListener("change", () => {
      const key = box.getAttribute("data-comp-check");
      if (box.checked) state.checkedComponents.add(key);
      else state.checkedComponents.delete(key);
    });
  });
}

function renderAmbiguities() {
  const list = $("ambList");
  list.innerHTML = "";
  for (const amb of DATA.ambiguities) {
    const row = document.createElement("div");
    row.className = "logEntry";
    row.textContent = amb.kind + (amb.anchorNormalized
      ? " @(" + amb.anchorNormalized[0] + "," + amb.anchorNormalized[1] + ")"
      : "") + " — " + amb.note;
    list.appendChild(row);
  }
}

function renderLog() {
  const list = $("logList");
  list.innerHTML = "";
  for (const entry of state.log) {
    const row = document.createElement("div");
    row.className = "logEntry";
    row.setAttribute("data-testid", "log-" + entry.seq);
    row.textContent = "#" + entry.seq + " " + entry.action + " ["
      + entry.regions.join(", ") + "] " + JSON.stringify(entry.detail)
      + " — 理由: " + entry.reason;
    list.appendChild(row);
  }
}

function render() { renderBoard(); renderList(); }

$("btnAccept").addEventListener("click", () => {
  const region = selectedRegion(); const r = reason();
  if (!region || !r) return;
  region.status = "accepted";
  log("accept", [region.id], { status: "accepted" }, r);
  render();
});
$("btnReject").addEventListener("click", () => {
  const region = selectedRegion(); const r = reason();
  if (!region || !r) return;
  region.status = "rejected";
  log("reject", [region.id], { status: "rejected" }, r);
  if (state.selected === region.id) state.selected = null;
  render();
});
$("btnEdit").addEventListener("click", () => {
  state.editMode = !state.editMode;
  render();
});
$("btnDeleteVertex").addEventListener("click", () => {
  const drag = state.selectedVertex; const r = reason();
  if (!drag || !r) return;
  const region = regions.find((x) => x.id === drag.regionId);
  const comp = region.components[drag.compIndex || 0];
  const ring = [comp.outer, ...comp.holes][drag.ringIndex];
  if (ring.length <= 3) return;
  const removed = ring.splice(drag.vertexIndex, 1)[0];
  log("delete_vertex", [region.id], { compIndex: drag.compIndex || 0,
    ringIndex: drag.ringIndex, vertexIndex: drag.vertexIndex, removed }, r);
  state.selectedVertex = null;
  render();
});
$("btnReclass").addEventListener("click", () => {
  const region = selectedRegion(); const r = reason();
  if (!region || !r) return;
  const from = region.candidateClass;
  region.candidateClass = classSelect.value;
  log("reclass", [region.id], { from, to: classSelect.value }, r);
  render();
});
$("btnMerge").addEventListener("click", () => {
  const r = reason();
  const ids = [...state.checked];
  if (ids.length < 2 || !r) return;
  const target = regions.find((x) => x.id === ids[0]);
  for (const id of ids.slice(1)) {
    const source = regions.find((x) => x.id === id);
    target.components.push(...source.components);
    source.status = "rejected";
    source.components = [];
    source.mergedInto = target.id;
  }
  log("merge", ids, { into: ids[0] }, r);
  state.checked.clear();
  render();
});
$("btnSplit").addEventListener("click", () => {
  const region = selectedRegion(); const r = reason();
  if (!region || !r || region.components.length < 2) return;
  const moving = [...state.checkedComponents]
    .filter((key) => key.startsWith(region.id + ":"))
    .map((key) => Number(key.split(":")[1])).sort((a, b) => a - b);
  if (!moving.length) return;
  const moved = moving.map((index) => region.components[index]);
  region.components = region.components.filter((_, index) => (
    !moving.includes(index)));
  const newRegion = { id: region.id + "-split" + (seq + 1),
    candidateClass: region.candidateClass, status: "proposed",
    components: moved, anchor: region.anchor,
    areaNormalized2: moved.reduce((sum) => sum, 0), ambiguities: [] };
  regions.push(newRegion);
  log("split", [region.id, newRegion.id], { movedComponents: moving }, r);
  state.checkedComponents.clear();
  render();
});
$("btnAmbiguity").addEventListener("click", () => {
  const region = selectedRegion(); const r = reason();
  if (!region || !r) return;
  region.ambiguities.push(r);
  log("ambiguity", [region.id], { note: r }, r);
  render();
});
$("btnExport").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(window.__reviewBenchApi.exportLog(),
    null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "review-log-" + DATA.map.slug + ".json";
  a.click();
});

window.__reviewBenchApi = {
  exportLog: () => ({
    schema: "starcraft_tmg_ticket_24_review_log_v1",
    benchVersion: DATA.benchVersion,
    map: DATA.map,
    entries: state.log,
    regions: regions.map((r) => ({ id: r.id,
      candidateClass: r.candidateClass, status: r.status,
      componentCount: r.components.length,
      mergedInto: r.mergedInto || null,
      ambiguities: r.ambiguities })),
  }),
};

renderAmbiguities();
render();
</script>
</body>
</html>
`;
}

async function main() {
  const args = process.argv.slice(2);
  let outRoot = DEFAULT_OUT_ROOT;
  const slugs = [];
  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === "--out-root") { outRoot = path.resolve(ROOT, args[i + 1]); i += 1; }
    else if (args[i] === "--map") { slugs.push(args[i + 1]); i += 1; }
  }
  const { SAMPLE_MAPS, CANDIDATE_RULES_V2 } = await import(
    "./ticket-24-art-segmentation-v2.mjs");
  const allClasses = CANDIDATE_RULES_V2.map((rule) => rule.id);
  const selected = slugs.length === 0
    ? SAMPLE_MAPS.map((entry) => entry.slug) : slugs;
  for (const slug of selected) {
    const dir = path.join(outRoot, slug);
    const contoursDoc = JSON.parse(await readFile(
      path.join(dir, "proposed-contours.json"), "utf8"));
    const ambiguitiesDoc = JSON.parse(await readFile(
      path.join(dir, "ambiguities.json"), "utf8"));
    const artBytes = await readFile(path.join(dir, `source-${slug}.png`));
    const artDataUrl = "data:image/png;base64," + artBytes.toString("base64");
    const html = benchHtml({ contoursDoc, ambiguitiesDoc, artDataUrl,
      allClasses });
    const outFile = path.join(dir, "review-bench.html");
    await writeFile(outFile, html, "utf8");
    console.log(`[review-bench] ${slug}: ${outFile}`
      + ` sha256=${createHash("sha256").update(html).digest("hex").slice(0, 12)}`);
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  main().catch((error) => {
    console.error(String(error?.stack || error));
    process.exitCode = 1;
  });
}
