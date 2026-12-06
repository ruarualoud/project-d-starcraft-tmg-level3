#!/usr/bin/env node
// Corpus differential diagnostic at the public compiler seam, not map admission.
// No pixel inference, source edits, registry promotion, Room creation or Provider.
import { createHash } from "node:crypto";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { R8_MAP_ACCEPTANCE_STATUS_V1 as registry } from
  "../content/competitive-map-semantic-geometry/r8-maps/acceptance-status-v1.mjs";
import { createOfficialCompetitiveMapSemanticGeometryBindingV1 as normalize,
  verifyOfficialCompetitiveMapSemanticGeometryBindingV1 as verifyBinding,
  auditSemanticGeometryClassSeparationV1 as separation,
  semanticRegionAreaSquareInchesV1 as sourceArea,
  SEMANTIC_GEOMETRY_COVERING_CELL_INTERSECTION_POLICY as coveringPolicy,
  SEMANTIC_GEOMETRY_EXCLUSIVE_CELL_OWNERSHIP_POLICY as ownershipPolicy } from
  "../packages/product-composition/official-competitive-map-semantic-geometry-v1.mjs";
import { compileOfficialCompetitiveMapSemanticRulesGeometryV1 as compile,
  verifyOfficialCompetitiveMapSemanticRulesGeometryV1 as verifyGeometry } from
  "../packages/product-composition/official-competitive-map-semantic-rules-adapter-v1.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
function within(relative) {
  const filename = path.resolve(root, relative);
  if (!filename.startsWith(root + path.sep)) throw new Error("CORPUS_PATH_OUTSIDE_WORKTREE");
  return filename;
}
function options(prefix) {
  const values = new Map();
  for (const arg of args.filter(a => a.startsWith(prefix))) {
    const value = arg.slice(prefix.length), colon = value.indexOf(":");
    const slug = value.slice(0, colon);
    if (colon <= 0 || !Object.hasOwn(registry, slug) || values.has(slug)) {
      throw new Error(`CORPUS_OVERRIDE_INVALID:${value}`);
    }
    values.set(slug, within(value.slice(colon + 1)));
  }
  return values;
}
const overrides = options("--source-override=");
const savedGeometry = options("--geometry-evidence=");
const refineThin = args.includes("--refine-thin-blockers");
const requestedSlugs = args.find(a => a.startsWith("--slugs="))?.slice(8).split(",");
if (requestedSlugs?.some(slug => !Object.hasOwn(registry, slug))
  || requestedSlugs && new Set(requestedSlugs).size !== requestedSlugs.length) {
  throw new Error("CORPUS_SLUG_FILTER_INVALID");
}
const output = within(args.find(a => a.startsWith("--output-dir="))
  ?.slice("--output-dir=".length) || "build/ticket-24-map-compiler-corpus-v1");
const relative = filename => path.relative(root, filename);
const sha = bytes => createHash("sha256").update(bytes).digest("hex");
const json = async filename => JSON.parse(await readFile(filename, "utf8"));
const save = async (name, data) => {
  await writeFile(path.join(output, name), JSON.stringify(data, null, 2) + "\n");
};
async function sourceFile(slug, entry) {
  if (overrides.has(slug)) return overrides.get(slug);
  const directory = within("content/competitive-map-semantic-geometry/"
    + ({ poc: "r8-poc", "r8-4": "r8-maps" }[entry.corpus]));
  const versions = (await readdir(directory)).flatMap(name => {
    const match = name.match(/^(.*)-semantic-geometry-v(\d+)\.mjs$/u);
    return match?.[1] === slug ? [{ name, version: Number(match[2]) }] : [];
  }).sort((a, b) => b.version - a.version);
  if (!versions.length) throw new Error(`CORPUS_SOURCE_MISSING:${slug}`);
  return path.join(directory, versions[0].name);
}
async function load(slug, entry) {
  const filename = await sourceFile(slug, entry);
  const bytes = await readFile(filename);
  let raw;
  if (filename.endsWith(".json")) raw = JSON.parse(bytes);
  else {
    const module = await import(pathToFileURL(filename).href);
    const exports = Object.keys(module).filter(name => /_SEMANTIC_GEOMETRY_V\d+$/u.test(name));
    if (exports.length !== 1) throw new Error(`CORPUS_BINDING_EXPORT_AMBIGUOUS:${slug}`);
    raw = module[exports[0]];
  }
  const original = normalize({ ...raw,
    schema: "starcraft_tmg_competitive_map_semantic_geometry_binding_v1" });
  if (original.seedId !== entry.seedId) throw new Error(`CORPUS_SEED_MISMATCH:${slug}`);
  // A normalized JSON override must not silently conceal a damaged saved input.
  if (raw.bindingHash) {
    verifyBinding(raw);
    if (raw.bindingHash !== original.bindingHash) throw new Error(`CORPUS_BINDING_REBUILD_DRIFT:${slug}`);
  }
  const refinement = refineThin ? precisionProposal(original) : null;
  const binding = refinement?.binding ?? original;
  return { binding, comparisonBinding: original, provenance: { slug, seedId: entry.seedId,
    sourceFile: relative(filename), sourceFileSha256: sha(bytes),
    sourceOverride: overrides.has(slug), bindingHash: binding.bindingHash,
    originalBindingHash: original.bindingHash,
    sourceGeometryHash: binding.geometryHash, art: binding.art,
    precisionProposal: refinement?.report ?? null,
    registryBindingHash: entry.bindingHash,
    registryBindingMatches: original.bindingHash === entry.bindingHash,
    savedGeometryFile: savedGeometry.has(slug) ? relative(savedGeometry.get(slug)) : null } };
}
// Offline proposal only. Boundary-band area budget chooses a finer EXISTING
// supported grid for thin covering polygons; actual production coverage bounds still
// decide acceptance. Not a new universal pixel classifier or a source redraw.
function precisionProposal(original) {
  const selected = [];
  const regions = original.regions.map(region => {
    if (region.geometry.kind !== "polygon" || region.semanticClass === "standable_high_ground"
      || region.rasterResolutionMilliInches === 125) return region;
    const polygonArea = sourceArea(region, original);
    const perimeter = region.geometry.rings.reduce((sum, ring) => sum
      + ring.reduce((length, point, i) => {
        const next = ring[(i + 1) % ring.length];
        return length + Math.hypot((point.x - next.x) * original.battlefield.widthInches / 1000,
          (point.y - next.y) * original.battlefield.heightInches / 1000);
      }, 0), 0);
    const distance = Math.SQRT2 * 0.25;
    const boundaryBudgetRatio = (perimeter * distance + Math.PI * distance ** 2) / polygonArea;
    if (boundaryBudgetRatio <= 0.75) return region;
    selected.push({ regionId: region.regionId, fromMilliInches: 250,
      toMilliInches: 125, polygonAreaSquareInches: polygonArea,
      boundaryBudgetRatio, reason: "coarse boundary-band budget exceeds existing 75% covering excess bound" });
    return { ...region, rasterResolutionMilliInches: 125 };
  });
  const binding = normalize({ ...original,
    schema: "starcraft_tmg_competitive_map_semantic_geometry_binding_v1", regions,
    review: { ...original.review, coveringCellIntersectionPolicy: coveringPolicy } });
  const contours = list => list.map(({ rasterResolutionMilliInches: _, ...region }) => region);
  if (!isDeepStrictEqual(contours(binding.regions), contours(original.regions))) {
    throw new Error("CORPUS_PRECISION_PROPOSAL_CHANGED_CONTOURS");
  }
  return { binding, report: { selected, contoursAndAllNonPrecisionRegionFieldsEqual: true,
    artAndBattlefieldUnchanged: true, selectionIsConservativeProposalNotAcceptance: true } };
}
const area = c => Math.max(0, c.maxXMilliInches - c.minXMilliInches)
  * Math.max(0, c.maxYMilliInches - c.minYMilliInches);
function intersect(a, b) {
  const c = { minXMilliInches: Math.max(a.minXMilliInches, b.minXMilliInches),
    maxXMilliInches: Math.min(a.maxXMilliInches, b.maxXMilliInches),
    minYMilliInches: Math.max(a.minYMilliInches, b.minYMilliInches),
    maxYMilliInches: Math.min(a.maxYMilliInches, b.maxYMilliInches) };
  return area(c) > 0 ? c : null;
}
function forbiddenPair(a, b) {
  return a.rulesClassification.blocksPlacement || b.rulesClassification.blocksPlacement
    || a.semanticClass === "standable_high_ground" && b.semanticClass === "standable_high_ground";
}
function overlaps(geometry) {
  let count = 0, areaMilliSquare = 0;
  const witnesses = [];
  for (let a = 0; a < geometry.regions.length; a++) {
    const left = geometry.regions[a];
    for (let b = a + 1; b < geometry.regions.length; b++) {
      const right = geometry.regions[b];
      if (!forbiddenPair(left, right) || !intersect(left.footprint, right.footprint)) continue;
      for (const l of left.footprintCells) for (const r of right.footprintCells) {
        const hit = intersect(l, r);
        if (!hit) continue;
        count++; areaMilliSquare += area(hit);
        if (witnesses.length < 12) witnesses.push({ left: left.regionId,
          right: right.regionId, rectangle: hit });
      }
    }
  }
  return { positiveAreaRectanglePairs: count,
    pairwiseOverlapSquareInches: areaMilliSquare / 1e6, witnesses,
    scope: "exact actual rectangles; impassable-vs-any polygon and high-vs-high; legal grass/cover layering excluded" };
}
function geometryDelta(before, after) {
  const byId = new Map(before.regions.map(region => [region.regionId, region]));
  const changed = after.regions.filter(region => !isDeepStrictEqual(region, byId.get(region.regionId)));
  const highBefore = before.regions.filter(r => r.semanticClass === "standable_high_ground");
  const highAfter = after.regions.filter(r => r.semanticClass === "standable_high_ground");
  return { changedRegionCount: changed.length,
    highSurfacesAndAccessesEqual: isDeepStrictEqual(highBefore, highAfter),
    changes: changed.map(r => ({ regionId: r.regionId, semanticClass: r.semanticClass,
      beforeAreaSquareInches: byId.get(r.regionId)?.cellAreaSquareInches ?? null,
      afterAreaSquareInches: r.cellAreaSquareInches,
      beforeRectangles: byId.get(r.regionId)?.cellRectCount ?? null,
      afterRectangles: r.cellRectCount })) };
}
function failureCategory(error) {
  const message = String(error.message);
  if (message.includes("SOURCE_CONFLICT")) return "source_class_conflict";
  if (message.includes("COVERAGE_OUT_OF_BOUNDS") || message.includes("OWNERSHIP_EMPTY")) {
    return "raster_coverage_or_ownership_contract";
  }
  if (message.includes("RAMP") || message.includes("ACCESS")) return "source_or_compiled_access";
  return "compiler_or_binding_contract";
}
await mkdir(output, { recursive: true });
const inputs = [];
for (const [slug, entry] of Object.entries(registry)
  .filter(([slug]) => !requestedSlugs || requestedSlugs.includes(slug))
  .sort(([a], [b]) => a.localeCompare(b))) {
  try { inputs.push(await load(slug, entry)); }
  catch (error) { inputs.push({ provenance: { slug, seedId: entry.seedId },
    loadFailure: String(error.message) }); }
}
await save("input-manifest.json", inputs.map(input => input.provenance));
const maps = [];
for (const { binding, comparisonBinding, provenance, loadFailure } of inputs) {
  const row = { ...provenance, category: null, failure: null,
    fullArtInventoryComplete: false, sameVersionTaskAcceptance: false,
    formalRoomAccepted: false };
  const start = performance.now();
  try {
    if (loadFailure) throw new Error(loadFailure);
    const source = separation(binding);
    row.sourceSeparation = source;
    let before;
    if (savedGeometry.has(row.slug)) {
      before = await json(savedGeometry.get(row.slug));
      if (before.bindingHash !== binding.bindingHash) throw new Error("CORPUS_SAVED_GEOMETRY_WRONG_BINDING");
      row.baselineMode = "read_saved_geometry_no_old_gate_rerun";
    } else {
      before = compile({ binding: comparisonBinding });
      row.baselineMode = "compile_for_new_policy_differential_only";
    }
    row.baselineVersion = before.version;
    row.baselineGeometryHash = before.semanticRulesGeometryHash;
    row.beforeForbiddenOverlaps = overlaps(before);
    if (!source.overlapFree) {
      row.category = "source_class_conflict";
      row.failure = "Existing source conflict: never conceal by raster arbitration";
    } else {
      const candidate = normalize({ ...binding,
        schema: "starcraft_tmg_competitive_map_semantic_geometry_binding_v1",
        review: { ...binding.review, coveringCellIntersectionPolicy: coveringPolicy,
          impassableCellOwnershipPolicy: ownershipPolicy } });
      row.candidateBindingHash = candidate.bindingHash;
      row.sourceGeometryUnchanged = candidate.geometryHash === binding.geometryHash
        && isDeepStrictEqual(candidate.regions, binding.regions);
      if (!row.sourceGeometryUnchanged) throw new Error("CORPUS_SOURCE_GEOMETRY_DRIFT");
      const alreadyCurrent = candidate.bindingHash === before.bindingHash;
      const after = alreadyCurrent ? before : compile({ binding: candidate });
      row.candidateMode = alreadyCurrent ? "reuse_already_current_policy_evidence" : "isolated_shared_policy_compile";
      if (!alreadyCurrent) verifyGeometry(after);
      row.candidateVersion = after.version;
      row.candidateGeometryHash = after.semanticRulesGeometryHash;
      row.delta = geometryDelta(before, after);
      row.afterForbiddenOverlaps = overlaps(after);
      row.category = row.afterForbiddenOverlaps.positiveAreaRectanglePairs
        ? "actual_cell_conflict" : row.delta.highSurfacesAndAccessesEqual
          ? "shared_compiler_applicable" : "high_or_access_delta_requires_review";
      await save(`${row.slug}-candidate-binding.json`, candidate);
      await save(`${row.slug}-candidate-geometry.json`, after);
    }
  } catch (error) {
    row.category = loadFailure ? "source_load_failure" : failureCategory(error);
    row.failure = String(error.message);
  }
  row.elapsedMilliseconds = Math.round(performance.now() - start);
  maps.push(row);
  console.log(JSON.stringify({ slug: row.slug, category: row.category, failure: row.failure,
    elapsedMilliseconds: row.elapsedMilliseconds }));
  // Keep completed diagnostics recoverable; a failed map never stops its peers.
  await save("maps-progress.json", maps);
}
const report = { schema: "ticket24_map_compiler_corpus_differential_v1", maps,
  requestedSlugs: requestedSlugs ?? null, precisionProposalEnabled: refineThin,
  mapCount: maps.length,
  categories: Object.fromEntries([...new Set(maps.map(r => r.category))]
    .map(category => [category, maps.filter(r => r.category === category).length])),
  scope: "Common covering/ownership compiler only, source contours unchanged. Not ART classification, topology, task fairness, physical actions, signed Room, Replay or Web acceptance.",
  artColourThresholdsAreNotUniversal: true, sourceOrRegistryChanged: false,
  providerCalls: 0, roomCreations: 0, fullMapAcceptedCount: 0 };
await save("report.json", report);
const lines = ["# 20-map shared compiler differential", "",
  "Diagnostic only. Compiler applicable does not mean map accepted.", "",
  "| Map | Source → candidate | Changed regions | Exact cell conflicts before → after | Category |",
  "| --- | --- | ---: | --- | --- |"];
for (const r of maps) lines.push(`| ${r.slug} | ${r.baselineVersion ?? "—"} → ${r.candidateVersion ?? "—"} | ${r.delta?.changedRegionCount ?? "—"} | ${r.beforeForbiddenOverlaps?.positiveAreaRectanglePairs ?? "—"} → ${r.afterForbiddenOverlaps?.positiveAreaRectanglePairs ?? "—"} | ${r.category}${r.failure ? ": " + r.failure.replaceAll("|", "/") : ""} |`);
await writeFile(path.join(output, "matrix.md"), lines.join("\n") + "\n");
console.log(JSON.stringify({ report: relative(path.join(output, "report.json")),
  mapCount: report.mapCount, categories: report.categories, fullMapAcceptedCount: 0 }));
