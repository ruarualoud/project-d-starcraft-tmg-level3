#!/usr/bin/env node

// Offline cross-map physical-clearance diagnostic. It never approves a map.
// The candidate overlay and 0.25in grid can propose a route, but official
// Rules Apply, Room Replay, task/fairness, and Web/art review remain separate.
import { createHash } from "node:crypto";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { R8_MAP_ACCEPTANCE_STATUS_V1 } from
  "../content/competitive-map-semantic-geometry/r8-maps/acceptance-status-v1.mjs";
import { createOfficialCompetitiveMapSemanticGeometryBindingV1 } from
  "../packages/product-composition/official-competitive-map-semantic-geometry-v1.mjs";
import { compileOfficialCompetitiveMapSemanticRulesGeometryV1 } from
  "../packages/product-composition/official-competitive-map-semantic-rules-adapter-v1.mjs";
import { buildOfficialSemanticRoomTerrainOverlayV1,
  SEMANTIC_ROOM_OVERLAY_LOCAL_RAMP_CORRIDOR_V3 } from
  "../packages/product-composition/official-competitive-map-semantic-room-freeze-v1.mjs";
import { diagnoseSemanticRampClearanceV1 } from
  "./support/semantic-ramp-clearance-diagnostic-v1.mjs";
import { createOfficialPhysicalFootprintV1 } from
  "../packages/rule-atoms/official-model-base-geometry-rules-kernel-v1.mjs";
import { loadSavedSemanticMapInputV1 } from
  "./support/saved-semantic-map-input-v1.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CORPUS_DIRS = { poc: "r8-poc", "r8-4": "r8-maps" };
const candidateDaybreakV7 = process.argv.includes("--daybreak-v7-candidate");
const sourceOverrides = new Map();
for (const arg of process.argv.filter((value) => (
  value.startsWith("--source-override=")))) {
  const value = arg.slice("--source-override=".length);
  const colon = value.indexOf(":");
  if (colon <= 0) throw new Error("source override needs slug:path");
  const slug = value.slice(0, colon);
  const filename = path.resolve(ROOT, value.slice(colon + 1));
  const sourceRoot = path.join(ROOT, "content/competitive-map-semantic-geometry");
  const authoredCandidate = filename.startsWith(`${sourceRoot}${path.sep}`)
    && path.basename(filename).match(
      new RegExp(`^${slug}-semantic-geometry-candidate-v\\d+\\.mjs$`, "u"));
  const isolatedGeneratedCandidate = filename.startsWith(
    `${path.join(ROOT, "build")}${path.sep}`)
    && path.basename(filename) === "candidate-binding.mjs";
  if (!Object.hasOwn(R8_MAP_ACCEPTANCE_STATUS_V1, slug)
      || !(authoredCandidate || isolatedGeneratedCandidate)
      || sourceOverrides.has(slug)) {
    throw new Error(`invalid or duplicate source override: ${slug}`);
  }
  sourceOverrides.set(slug, filename);
}
const focus = process.argv.find((arg) => arg.startsWith("--map="))
  ?.slice("--map=".length) || null;
const savedBindingFile = process.argv.find(arg => arg.startsWith("--saved-binding="))
  ?.slice("--saved-binding=".length);
const savedGeometryFile = process.argv.find(arg => arg.startsWith("--saved-geometry="))
  ?.slice("--saved-geometry=".length);
const savedInput = Boolean(savedBindingFile || savedGeometryFile);
if (savedInput && (!savedBindingFile || !savedGeometryFile || !focus
  || !Object.hasOwn(R8_MAP_ACCEPTANCE_STATUS_V1, focus)
  || sourceOverrides.size || candidateDaybreakV7)) {
  throw new Error("saved map input requires one registered map and both files; no source override");
}
const selectedRampIds = [...new Set(process.argv.filter(arg => arg.startsWith("--ramp-id="))
  .map(arg => arg.slice("--ramp-id=".length)))];
if (selectedRampIds.length && (!focus || !(sourceOverrides.has(focus) || savedInput)
    || selectedRampIds.some(id => !/^[a-z][a-z0-9_]+$/u.test(id)))) {
  throw new Error("selected ramps require one focused isolated source override");
}
const excludedMaps = [...new Set(process.argv.filter((arg) => (
  arg.startsWith("--exclude-map="))).map((arg) => (
  arg.slice("--exclude-map=".length))))].sort();
if (excludedMaps.some((slug) => !Object.hasOwn(R8_MAP_ACCEPTANCE_STATUS_V1, slug))
  || focus && excludedMaps.includes(focus)) {
  throw new Error("excluded map must be registered and cannot be the focused map");
}
const diagnosticNodes = process.argv.includes("--diagnostic-nodes");
if (diagnosticNodes && !focus) {
  throw new Error("diagnostic nodes require one focused map");
}
const cellResolution = Number(process.argv.find((arg) => (
  arg.startsWith("--cell-resolution=")))?.slice("--cell-resolution=".length)
  || 250);
if (![125, 250].includes(cellResolution)) {
  throw new Error("cell resolution must be 125 or 250 milli-inches");
}
const baseMm = process.argv.filter((arg) => arg.startsWith("--base-mm="))
  .map((arg) => Number(arg.slice("--base-mm=".length)));
// A Room model profile already carries canonical milli-inch diameters. Do
// not convert those back to millimetres and round their radii independently.
const baseDiameters = process.argv.filter((arg) => arg.startsWith("--base-diameter-milli="))
  .map((arg) => Number(arg.slice("--base-diameter-milli=".length)));
if (baseMm.some((mm) => !Number.isInteger(mm) || mm < 20 || mm > 120)
  || baseMm.length > 0 && !focus) {
  throw new Error("base-mm diagnostics require one focused map and 20..120mm bases");
}
if (baseDiameters.some(diameter => !Number.isSafeInteger(diameter) || diameter <= 0)
  || baseDiameters.length > 0 && (!focus || baseMm.length > 0)) {
  throw new Error("canonical base diameters require one focused map; do not combine with base-mm");
}
const outputRel = process.argv.find((arg) => arg.startsWith("--output-dir="))
  ?.slice("--output-dir=".length)
  || "build/ticket-24-semantic-ramp-clearance-v1";
const outputDir = path.resolve(ROOT, outputRel);
if (!outputDir.startsWith(`${ROOT}${path.sep}`)) {
  throw new Error("ramp clearance report must stay inside this worktree");
}
const diameterInputs = baseDiameters.length
  ? [...new Set(baseDiameters)].map(diameter => ({
    baseId: `round_${diameter}milli`, diameter }))
  : (baseMm.length ? [...new Set(baseMm)] : [32]).map(mm => ({
    baseId: `round_${mm}mm`, diameter: Math.round(mm / 25.4 * 1000) }));
const profiles = diameterInputs.map(({ baseId, diameter }) => {
  const footprint = createOfficialPhysicalFootprintV1({ objectId: baseId, shape: "round",
    widthMilliInches: diameter, depthMilliInches: diameter,
    center: { xMilliInches: 0, yMilliInches: 0 } });
  return { baseId, baseShape: footprint.shape,
    baseWidthMilliInches: footprint.widthMilliInches,
    baseDepthMilliInches: footprint.depthMilliInches,
    radiusMilliInches: footprint.radiusMilliInches };
});
// Short feedback at the actual CLI profile seam, without recompiling any map.
if (process.argv.includes("--profiles-only")) {
  console.log(JSON.stringify({ profiles, providerCalls: 0, roomMutations: 0,
    trainingTruth: false }));
  process.exit(0);
}

async function sourceModule(slug, corpus) {
  if (sourceOverrides.has(slug)) return sourceOverrides.get(slug);
  if (slug === "daybreak" && candidateDaybreakV7) {
    return path.join(ROOT, "content/competitive-map-semantic-geometry/r8-maps/"
      + "daybreak-semantic-geometry-candidate-v7.mjs");
  }
  const directory = path.join(ROOT,
    "content/competitive-map-semantic-geometry", CORPUS_DIRS[corpus]);
  const versions = (await readdir(directory)).flatMap((name) => {
    const match = name.match(/^(.*)-semantic-geometry-v(\d+)\.mjs$/u);
    return match?.[1] === slug
      ? [{ name, version: Number(match[2]) }] : [];
  }).sort((left, right) => right.version - left.version);
  if (!versions.length) throw new Error(`missing authored map: ${slug}`);
  return path.join(directory, versions[0].name);
}

async function inspectMap(slug, registry) {
  let filename, binding, geometry;
  if (savedInput) {
    ({ binding, geometry } = await loadSavedSemanticMapInputV1({ root: ROOT,
      bindingFile: savedBindingFile, geometryFile: savedGeometryFile,
      expectedSeedId: registry.seedId }));
  } else {
    filename = await sourceModule(slug, registry.corpus);
    const module_ = await import(pathToFileURL(filename).href);
    const exportName = Object.keys(module_).find((name) => (
      /_SEMANTIC_GEOMETRY_V\d+$/u.test(name)));
    if (!exportName) throw new Error(`missing binding export: ${slug}`);
    binding = createOfficialCompetitiveMapSemanticGeometryBindingV1(module_[exportName]);
    geometry = compileOfficialCompetitiveMapSemanticRulesGeometryV1({ binding });
  }
  if (binding.seedId !== registry.seedId) {
    throw new Error(`candidate seed mismatch: ${slug}`);
  }
  const result = { slug, seedId: registry.seedId,
    ...(savedInput ? { sourceBindingFile: path.relative(ROOT, path.resolve(ROOT, savedBindingFile)),
      sourceGeometryFile: path.relative(ROOT, path.resolve(ROOT, savedGeometryFile)),
      savedGeometryReused: true, sourceRecompiled: false }
      : { sourceModule: path.relative(ROOT, filename) }),
    bindingHash: binding.bindingHash,
    registryBindingMatches: savedInput || sourceOverrides.has(slug)
      || slug === "daybreak" && candidateDaybreakV7
      ? null : binding.bindingHash === registry.bindingHash,
    overlayCompilerVersion: SEMANTIC_ROOM_OVERLAY_LOCAL_RAMP_CORRIDOR_V3,
    baseProfiles: profiles.map(({ baseId }) => baseId), ramps: [] };
  let overlay;
  try {
    overlay = buildOfficialSemanticRoomTerrainOverlayV1({ binding, geometry,
      overlayCompilerVersion: SEMANTIC_ROOM_OVERLAY_LOCAL_RAMP_CORRIDOR_V3 });
  } catch (error) {
    result.overlayFailure = String(error?.message || error);
    return result;
  }
  result.overlayHash = overlay.receipt.overlayHash;
  const gates = selectedRampIds.length ? overlay.gateIndex.filter(gate =>
    selectedRampIds.includes(gate.accessPointId.replace(/^semantic:/u, ""))) : overlay.gateIndex;
  if (selectedRampIds.some(id => !gates.some(gate => gate.accessPointId === `semantic:${id}`))) {
    throw new Error("selected ramp not present in current source overlay");
  }
  if (selectedRampIds.length) result.rampScope = {
    selectedRampIds, availableRampCount: overlay.gateIndex.length,
    completeMapRampProof: false,
  };
  result.ramps = gates.flatMap((gate) => profiles.map((profile) => {
    try {
      return diagnoseSemanticRampClearanceV1({ binding, geometry, overlay,
        gate, baseRadiusMilliInches: profile.radiusMilliInches,
        cellResolutionMilliInches: cellResolution,
        includeDiagnosticNodes: diagnosticNodes });
    } catch (error) {
      return { accessPointId: gate.accessPointId,
        baseRadiusMilliInches: profile.radiusMilliInches,
        diagnosticFailure: String(error?.message || error),
        officialRulesApplied: false, formalRoomAccepted: false,
        trainingTruth: false };
    }
  }));
  return result;
}

const maps = [];
for (const [slug, registry] of Object.entries(R8_MAP_ACCEPTANCE_STATUS_V1)
  .sort(([left], [right]) => left.localeCompare(right))) {
  if (focus && slug !== focus) continue;
  if (excludedMaps.includes(slug)) continue;
  try { maps.push(await inspectMap(slug, registry)); }
  catch (error) { maps.push({ slug, seedId: registry.seedId,
    sourceFailure: String(error?.message || error), ramps: [] }); }
}
const ramps = maps.flatMap((map) => map.ramps || []);
const report = { schema: "ticket24_semantic_ramp_clearance_audit_v1",
  diagnosticImplementationHash: createHash("sha256").update(await readFile(
    path.join(ROOT, "scripts/support/semantic-ramp-clearance-diagnostic-v1.mjs")))
    .digest("hex"),
  candidateDaybreakV7,
  sourceOverrides: Object.fromEntries([...sourceOverrides].map(
    ([slug, filename]) => [slug, path.relative(ROOT, filename)])),
  focus, excludedMaps, mapCount: maps.length,
  overlayCompiledMapCount: maps.filter((map) => map.overlayHash).length,
  overlayFailureMapCount: maps.filter((map) => map.overlayFailure).length,
  sourceFailureMapCount: maps.filter((map) => map.sourceFailure).length,
  profileCount: profiles.length, profiles,
  cellResolutionMilliInches: cellResolution,
  rampProfileCount: ramps.length,
  groundMouthReachableGateCount: ramps.filter((ramp) => (
    ramp.reachableGateNodeCount > 0)).length,
  candidateHighLandingRouteCount: ramps.filter((ramp) => (
    ramp.reachableHighLandingNodeCount > 0)).length,
  diagnosticFailureCount: ramps.filter((ramp) => ramp.diagnosticFailure).length,
  maps, officialRulesApplied: false, formalRoomAccepted: false,
  artAlignmentReviewed: false, providerCalls: 0, trainingTruth: false,
  caveat: "A bounded-grid diagnostic route is not a Rules-approved action; absence is not a continuous-space impossibility proof. Registered-map acceptance counts do not change." };
report.reportHash = createHash("sha256")
  .update(JSON.stringify(report)).digest("hex");
await mkdir(outputDir, { recursive: true });
const reportFile = path.join(outputDir, "ramp-clearance-report.json");
await writeFile(reportFile, `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify({ reportFile: path.relative(ROOT, reportFile),
  mapCount: report.mapCount,
  overlayCompiledMapCount: report.overlayCompiledMapCount,
  overlayFailureMapCount: report.overlayFailureMapCount,
  sourceFailureMapCount: report.sourceFailureMapCount,
  rampProfileCount: report.rampProfileCount,
  groundMouthReachableGateCount: report.groundMouthReachableGateCount,
  candidateHighLandingRouteCount: report.candidateHighLandingRouteCount,
  diagnosticFailureCount: report.diagnosticFailureCount,
  reportHash: report.reportHash, providerCalls: 0, trainingTruth: false }));
