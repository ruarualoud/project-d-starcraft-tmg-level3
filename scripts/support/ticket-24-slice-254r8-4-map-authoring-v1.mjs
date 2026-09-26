// Ticket 24 / Slice 254-R8-4 — per-map authoring runner (17 remaining classic
// maps). One map per run, no shared blob template: each map carries its own
// predicate specs, component picks, hand-authored walls/cliffs/ramps and
// ambiguity records, all reviewed against full-resolution crops.
//
// Usage:
//   node scripts/support/ticket-24-slice-254r8-4-map-authoring-v1.mjs --map <slug> [--survey]
//     --survey: print measured components per predicate (for the review pick)
//     --write-content: emit content/competitive-map-semantic-geometry/r8-maps/<slug>-*.mjs
//   default: write build/ticket-24-slice-254r8-4-maps-v1/<slug>/ evidence
//
// No Provider calls, no credentials, no runtime pixel inference.

import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  cleanGridMajority, loadPng, maskGrid, measureComponents, repoRoot,
  textureMap,
} from "./ticket-24-slice-254r8-2-measure-kit-v1.mjs";
import { createOfficialCompetitiveMapSemanticGeometryBindingV1 } from
  "../../packages/product-composition/official-competitive-map-semantic-geometry-v1.mjs";

const ROOT = repoRoot();
const OUT_ROOT = path.join(ROOT, "build/ticket-24-slice-254r8-4-maps-v1");
const CONTENT_DIR = path.join(ROOT, "content/competitive-map-semantic-geometry/r8-maps");

const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
const sha256Json = (value) => sha256(Buffer.from(JSON.stringify(value)));

export const R8_4_AUTHORING_VERSION = "ticket-24-slice-254r8-4-map-authoring-v1.0.0";
export const REVIEW_AUTHOR = "kimi-project-d-ui-lead";
export const REVIEW_DATE = "2026-09-24";

// ── Shared geometry helpers (same conventions as the R8-2 PoC) ────────────

function ringAreaAbs(ring) {
  let sum = 0;
  for (let i = 0; i < ring.length; i += 1) {
    const [x1, y1] = ring[i]; const [x2, y2] = ring[(i + 1) % ring.length];
    sum += x1 * y2 - x2 * y1;
  }
  return Math.abs(sum / 2);
}
function ringsOf(component) {
  return [component.outer,
    ...component.holes.filter((ring) => ringAreaAbs(ring) >= 25)];
}
function polygonRegion(regionId, label, semanticClass, rings, extra = {}) {
  return { regionId, label, semanticClass,
    rulesSemantics: extra.rulesSemantics || "",
    artEvidence: extra.artEvidence || "",
    reviewNote: extra.reviewNote || "",
    linkedRegionId: extra.linkedRegionId || null,
    geometry: { kind: "polygon", rings } };
}
function polylineRegion(regionId, label, pathPoints, linkedRegionId, extra = {}) {
  return { regionId, label, semanticClass: "cliff_edge",
    rulesSemantics: "blocks_elevation_crossing_except_at_linked_ramps",
    artEvidence: extra.artEvidence || "",
    reviewNote: extra.reviewNote || "",
    linkedRegionId,
    geometry: { kind: "polyline", path: pathPoints } };
}
function rampRegion(regionId, label, pathPoints, widthNormalized, linkedRegionId,
  extra = {}) {
  return { regionId, label, semanticClass: "ramp_access",
    rulesSemantics: "ground_to_high_connector",
    artEvidence: extra.artEvidence || "",
    reviewNote: extra.reviewNote || "",
    linkedRegionId,
    geometry: { kind: "connector", path: pathPoints, widthNormalized,
      connects: ["ground", "high"] } };
}
function cliffRunsFromRing(ring, rampCentres, clearanceNorm) {
  const excluded = ring.map(([x, y]) => rampCentres.some(([rx, ry]) => (
    Math.hypot(x - rx, y - ry) <= clearanceNorm)));
  const runs = [];
  let current = null;
  const n = ring.length;
  for (let i = 0; i < n; i += 1) {
    if (!excluded[i]) {
      if (!current) current = [];
      current.push(ring[i]);
    } else if (current) {
      runs.push(current);
      current = null;
    }
  }
  if (current && runs.length > 0 && !excluded[0] && !excluded[n - 1]) {
    runs[0] = [...current, ...runs[0]];
  } else if (current) {
    runs.push(current);
  }
  return runs.filter((run) => run.length >= 2);
}
function autoRampPath(component, centreNorm, inwardNorm = 15, outwardNorm = 40) {
  const ring = component.outer;
  const cx = ring.reduce((sum, p) => sum + p[0], 0) / ring.length;
  const cy = ring.reduce((sum, p) => sum + p[1], 0) / ring.length;
  let nearest = ring[0];
  let best = Infinity;
  for (const point of ring) {
    const d = Math.hypot(point[0] - centreNorm[0], point[1] - centreNorm[1]);
    if (d < best) { best = d; nearest = point; }
  }
  const dx = nearest[0] - cx; const dy = nearest[1] - cy;
  const len = Math.hypot(dx, dy) || 1;
  const round = (v) => Math.round(v * 2) / 2;
  return [[round(nearest[0] - (dx / len) * inwardNorm),
    round(nearest[1] - (dy / len) * inwardNorm)],
    [round(nearest[0] + (dx / len) * outwardNorm),
      round(nearest[1] + (dy / len) * outwardNorm)]];
}
function dilateRing(ring, amountNorm) {
  const cx = ring.reduce((sum, p) => sum + p[0], 0) / ring.length;
  const cy = ring.reduce((sum, p) => sum + p[1], 0) / ring.length;
  return ring.map(([x, y]) => {
    const dx = x - cx; const dy = y - cy;
    const len = Math.hypot(dx, dy) || 1;
    return [Math.max(0, Math.min(1000,
        Math.round((x + (dx / len) * amountNorm) * 2) / 2)),
      Math.max(0, Math.min(1000,
        Math.round((y + (dy / len) * amountNorm) * 2) / 2))];
  });
}

// ── Map spec execution ────────────────────────────────────────────────────

export function runMapMeasures(spec) {
  const png = loadPng(spec.art.assetPath.replace(/^\//, ""));
  const texture = textureMap(png);
  const out = {};
  for (const [key, measure] of Object.entries(spec.measures || {})) {
    let grid = cleanGridMajority(
      maskGrid(png, measure.fn, texture), measure.cleanPasses ?? 2);
    // Optional cut bands: zero out grid cells inside reviewed corridor strips
    // (e.g. a road the predicate leaks onto), severing bands at the corridor.
    for (const cut of measure.cutBands || []) {
      const gx0 = Math.floor((cut.min ?? 0) / 5); const gx1 = Math.ceil((cut.max ?? 1000) / 5);
      if ((cut.axis ?? "x") === "x") {
        for (let gy = 0; gy < 200; gy += 1) for (let gx = gx0; gx < gx1; gx += 1) {
          grid[gy * 200 + gx] = 0;
        }
      } else {
        for (let gy = gx0; gy < gx1; gy += 1) for (let gx = 0; gx < 200; gx += 1) {
          grid[gy * 200 + gx] = 0;
        }
      }
    }
    // Optional morphological closing (dilate then erode, N passes each):
    // bridges snow-cap gaps inside rock/ridge bands so each band measures as
    // one component. Symmetric counterpart of openingPasses.
    if (measure.closingPasses) {
      const passes = measure.closingPasses;
      for (let p = 0; p < passes; p += 1) {
        const next = new Uint8Array(grid);
        for (let gy = 0; gy < 200; gy += 1) for (let gx = 0; gx < 200; gx += 1) {
          if (grid[gy * 200 + gx]) continue;
          let hit = false;
          for (let dy = -1; dy <= 1 && !hit; dy += 1) {
            for (let dx = -1; dx <= 1; dx += 1) {
              const x = gx + dx; const y = gy + dy;
              if (x >= 0 && y >= 0 && x < 200 && y < 200
                && grid[y * 200 + x]) { hit = true; break; }
            }
          }
          if (hit) next[gy * 200 + gx] = 1;
        }
        grid = next;
      }
      for (let p = 0; p < passes; p += 1) {
        const next = new Uint8Array(40000);
        for (let gy = 0; gy < 200; gy += 1) for (let gx = 0; gx < 200; gx += 1) {
          if (!grid[gy * 200 + gx]) continue;
          let ok = true;
          for (let dy = -1; dy <= 1 && ok; dy += 1) {
            for (let dx = -1; dx <= 1; dx += 1) {
              const x = gx + dx; const y = gy + dy;
              if (x < 0 || y < 0 || x >= 200 || y >= 200
                || !grid[y * 200 + x]) { ok = false; break; }
            }
          }
          if (ok) next[gy * 200 + gx] = 1;
        }
        grid = next;
      }
    }
    // Optional morphological opening (erode then dilate, N passes each):
    // severs narrow lane necks so wide platform bodies measure as their own
    // components while the lane network stays unmarked ground.
    if (measure.openingPasses) {
      const passes = measure.openingPasses;
      for (let p = 0; p < passes; p += 1) {
        const next = new Uint8Array(40000);
        for (let gy = 0; gy < 200; gy += 1) for (let gx = 0; gx < 200; gx += 1) {
          if (!grid[gy * 200 + gx]) continue;
          let ok = true;
          for (let dy = -1; dy <= 1 && ok; dy += 1) {
            for (let dx = -1; dx <= 1; dx += 1) {
              const x = gx + dx; const y = gy + dy;
              if (x < 0 || y < 0 || x >= 200 || y >= 200
                || !grid[y * 200 + x]) { ok = false; break; }
            }
          }
          if (ok) next[gy * 200 + gx] = 1;
        }
        grid = next;
      }
      for (let p = 0; p < passes; p += 1) {
        const next = new Uint8Array(grid);
        for (let gy = 0; gy < 200; gy += 1) for (let gx = 0; gx < 200; gx += 1) {
          if (grid[gy * 200 + gx]) continue;
          let hit = false;
          for (let dy = -1; dy <= 1 && !hit; dy += 1) {
            for (let dx = -1; dx <= 1; dx += 1) {
              const x = gx + dx; const y = gy + dy;
              if (x >= 0 && y >= 0 && x < 200 && y < 200
                && grid[y * 200 + x]) { hit = true; break; }
            }
          }
          if (hit) next[gy * 200 + gx] = 1;
        }
        grid = next;
      }
    }
    const components = measureComponents(grid, {
      minCells: measure.minCells ?? 12,
      epsilon: measure.epsilon ?? 6 });
    out[key] = { predicateText: measure.text, grid, components,
      picked: (measure.pick || []).map((index, order) => ({
        name: measure.names[order], component: components[index] })),
      gridHash: sha256(Buffer.from(grid)) };
  }
  return out;
}

export function buildMapRegions(spec, measures) {
  const regions = [];
  const byId = {};
  const put = (region) => { regions.push(region); byId[region.regionId] = region; };
  const rampCentresByTarget = {};
  for (const ramp of spec.ramps || []) {
    if (!rampCentresByTarget[ramp.linked]) rampCentresByTarget[ramp.linked] = [];
    rampCentresByTarget[ramp.linked].push(ramp.centre);
  }
  for (const step of spec.regions) {
    if (step.kind === "measured") {
      const measure = measures[step.measureKey];
      const picked = step.only
        ? measure.picked.filter((entry) => step.only.includes(entry.name))
        : measure.picked;
      for (const { name, component } of picked) {
        const targetName = step.namePrefix ? `${step.namePrefix}${name}` : name;
        const rings = step.dilateNorm || step.insetNorm
          ? [dilateRing(component.outer,
              (step.dilateNorm ?? 0) - (step.insetNorm ?? 0)),
            ...component.holes.filter((ring) => ringAreaAbs(ring) >= 25)]
          : ringsOf(component);
        put(polygonRegion(targetName, step.labels?.[name]
          || targetName.replace(/_/g, " "), step.semanticClass,
          step.carveHoles
            ? [...rings, ...step.carveHoles.map((carve) => {
              const source = measures[carve.measureKey].picked.find((entry) => (
                entry.name === carve.name))?.component;
              if (!source) throw new Error(`R8-4 carveHoles source missing: ${carve.name}`);
              return dilateRing(source.outer, carve.dilateNorm ?? 6);
            })]
            : rings, {
          rulesSemantics: step.rulesSemantics,
          artEvidence: `measured (predicate ${step.measureKey}: ${measure.predicateText}); component #${component.index}, ${component.size} cells${step.dilateNorm ? `, dilated ${step.dilateNorm} norm to a capsule for reliable 0.25in covering rasterization` : ""}`,
          reviewNote: step.reviewNote || "",
        }));
        if (step.semanticClass === "standable_high_ground") {
          const runs = cliffRunsFromRing(component.outer,
            rampCentresByTarget[targetName] || [],
            spec.rampClearanceNorm ?? 45);
          runs.forEach((run, index) => {
            put(polylineRegion(`${targetName}_cliff_${index + 1}`,
              `${targetName} cliff ${index + 1}`, run, targetName, {
                artEvidence: "measured rim minus reviewed ramp gaps" }));
          });
        }
      }
    } else if (step.kind === "hand") {
      put(polygonRegion(step.regionId, step.label, step.semanticClass,
        step.rings, {
          rulesSemantics: step.rulesSemantics,
          artEvidence: step.artEvidence, reviewNote: step.reviewNote || "" }));
    } else if (step.kind === "handPolyline") {
      put(polylineRegion(step.regionId, step.label, step.path,
        step.linkedRegionId, { artEvidence: step.artEvidence,
          reviewNote: step.reviewNote || "" }));
    }
  }
  for (const ramp of spec.ramps || []) {
    if (Array.isArray(ramp.path)) {
      put(rampRegion(ramp.regionId, ramp.label, ramp.path,
        ramp.widthNormalized, ramp.linked, { artEvidence: ramp.artEvidence,
          reviewNote: ramp.reviewNote || "" }));
      continue;
    }
    const target = measures[ramp.measureKey]?.picked.find((entry) => (
      (ramp.namePrefix ? `${ramp.namePrefix}${entry.name}` : entry.name)
        === ramp.linked))?.component;
    if (!target) throw new Error(`R8-4 ramp target missing: ${ramp.regionId}`);
    put(rampRegion(ramp.regionId, ramp.label,
      autoRampPath(target, ramp.centre), ramp.widthNormalized, ramp.linked,
      { artEvidence: ramp.artEvidence, reviewNote: ramp.reviewNote || "" }));
  }
  // Recorded bridge/feature holes carved into existing measured regions.
  for (const carve of spec.carveHolesInto || []) {
    const region = byId[carve.regionId];
    if (!region || region.geometry.kind !== "polygon") {
      throw new Error(`R8-4 carveHolesInto target missing: ${carve.regionId}`);
    }
    region.geometry = { kind: "polygon",
      rings: [...region.geometry.rings, ...carve.holes] };
  }
  return regions;
}

export function buildMapRawBinding(spec, regions) {
  return {
    schema: "starcraft_tmg_competitive_map_semantic_geometry_binding_v1",
    version: spec.bindingVersion || "2.0.0",
    seedId: spec.seedId, displayName: spec.displayName, gameEra: spec.gameEra,
    art: { ...spec.art },
    normalizedSpace: { width: 1000, height: 1000, origin: "bottom_left" },
    battlefield: { ...spec.battlefield },
    regions,
    runtimePixelInferenceAllowed: false,
    rulesAuthorityBeforeIntegration: false,
    trainingTruth: false,
    review: {
      authoredAt: REVIEW_DATE, author: REVIEW_AUTHOR,
      method: "cv_candidate_human_reviewed_r8-4",
      runtimePixelInference: false,
      contourToleranceNormalized: 16,
      sourceTopologyAnchors: [],
      ambiguities: [...spec.ambiguities],
    },
  };
}

const VISUAL_CLASS_BY_SEMANTIC = {
  impassable_water: "water_blue",
  impassable_void: "void_black",
  impassable_structure: "structure_grey",
  standable_high_ground: "high_ground_top",
  cliff_edge: "cliff_rim",
  ramp_access: "ramp_opening",
  grass_sight: "foliage",
  ordinary_cover: "cover_rubble",
};

export function buildLayerA(spec, rawBinding, measures) {
  const measuredSource = {};
  for (const measure of Object.values(measures)) {
    for (const { name, component } of measure.picked) {
      measuredSource[name] = {
        kind: "r8-4-measure",
        predicateSpec: measure.predicateText,
        componentIndex: component.index,
        componentCells: component.size,
        gridHash: measure.gridHash,
        epsilonUsed: component.epsilonUsed,
      };
    }
  }
  const partitions = rawBinding.regions.map((region) => {
    const sourceKey = Object.keys(measuredSource).find((key) => (
      region.regionId === key || region.regionId.endsWith(key)));
    return {
      partitionId: region.regionId,
      label: region.label,
      visualClass: VISUAL_CLASS_BY_SEMANTIC[region.semanticClass] || "unassigned",
      geometry: structuredClone(region.geometry),
      source: measuredSource[sourceKey]
        || (region.regionId.includes("_cliff_")
          ? measuredSource[region.regionId.replace(/_cliff_\d+$/, "")] : null)
        || { kind: "hand-authored",
          note: "hand-fitted against full-resolution crops" },
      reviewNote: region.reviewNote,
    };
  });
  const body = {
    schema: "starcraft_tmg_competitive_map_art_partition_v1",
    version: rawBinding.version,
    seedId: rawBinding.seedId,
    displayName: rawBinding.displayName,
    gameEra: rawBinding.gameEra,
    art: structuredClone(rawBinding.art),
    normalizedSpace: { width: 1000, height: 1000, origin: "bottom_left" },
    battlefield: structuredClone(rawBinding.battlefield),
    partitions,
    review: {
      authoredAt: REVIEW_DATE, author: REVIEW_AUTHOR,
      method: rawBinding.review.method,
      toolchain: "ticket-24-slice-254r8-2-measure-kit-v1",
      candidateContoursOnly: "visual classes carry no rules semantics",
      ambiguities: [...rawBinding.review.ambiguities],
    },
    rulesSemanticsLayer: "separate: see the paired semantic-geometry binding",
    trainingTruth: false,
  };
  return { ...body, artPartitionHash: sha256Json(body) };
}

// ── CLI ───────────────────────────────────────────────────────────────────

async function main() {
  const args = process.argv.slice(2);
  const slug = args[args.indexOf("--map") + 1];
  if (!slug) throw new Error("--map <slug> required");
  const specModule = await import(
    path.join(ROOT, "scripts/support/r8-4-map-specs", `${slug}.mjs`));
  const spec = specModule.default || specModule.SPEC;
  const measures = runMapMeasures(spec);
  if (args.includes("--survey")) {
    for (const [key, measure] of Object.entries(measures)) {
      console.log(`\n== ${slug} / ${key}: ${measure.components.length} components ==`);
      measure.components.slice(0, 24).forEach((component) => {
        const b = component.outer;
        const xs = b.map((p) => p[0]); const ys = b.map((p) => p[1]);
        console.log(`  [${component.index}] cells=${component.size}`
          + ` bbox=(${Math.min(...xs)}-${Math.max(...xs)},`
          + `${Math.min(...ys)}-${Math.max(...ys)})`
          + ` anchor=(${component.anchorNormalized.map((v) => v.toFixed(0))})`
          + ` pts=${component.outer.length} holes=${component.holes.length}`);
      });
    }
    return;
  }
  const regions = buildMapRegions(spec, measures);
  const raw = buildMapRawBinding(spec, regions);
  const binding = createOfficialCompetitiveMapSemanticGeometryBindingV1(raw);
  const layerA = buildLayerA(spec, raw, measures);
  const dir = path.join(OUT_ROOT, slug);
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, "layer-b-binding.json"),
    JSON.stringify(binding, null, 2));
  writeFileSync(path.join(dir, "layer-a-art-partition.json"),
    JSON.stringify(layerA, null, 2));
  if (args.includes("--write-content")) {
    mkdirSync(CONTENT_DIR, { recursive: true });
    const constBase = slug.replace(/-/g, "_").toUpperCase();
    writeFileSync(path.join(CONTENT_DIR, `${slug}-semantic-geometry-v2.mjs`),
      `// Ticket 24 / Slice 254-R8-4 — ${spec.displayName} Layer B rules-semantics\n`
      + `// binding (art-true), human-reviewed. Generated deterministically by\n`
      + `// scripts/support/ticket-24-slice-254r8-4-map-authoring-v1.mjs;\n`
      + `// regeneration must be byte-identical (drift guard in the slice gate).\n\n`
      + `export const ${constBase}_SEMANTIC_GEOMETRY_V2 = Object.freeze(`
      + `${JSON.stringify(raw, null, 2)});\n`);
    writeFileSync(path.join(CONTENT_DIR, `${slug}-art-partition-v1.mjs`),
      `// Ticket 24 / Slice 254-R8-4 — ${spec.displayName} Layer A art partition\n`
      + `// (human-reviewed measured partitions; visual classes only).\n\n`
      + `export const ${constBase}_ART_PARTITION_V1 = Object.freeze(`
      + `${JSON.stringify(layerA, null, 2)});\n`);
  }
  console.log(JSON.stringify({ ok: true, slug,
    regions: binding.regions.length,
    bindingHash: binding.bindingHash,
    artPartitionHash: layerA.artPartitionHash }, null, 2));
}

if (process.argv[1]
  && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  main().catch((error) => {
    console.error(String(error?.stack || error));
    process.exitCode = 1;
  });
}
