#!/usr/bin/env node

// Offline authoring diagnostic, not a Room or Rules acceptance certificate.
// It inspects the same frozen authored bindings used by the R8 registry and
// records disconnected high-ground raster components before base clearance.
import { createHash } from "node:crypto";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { R8_MAP_ACCEPTANCE_STATUS_V1 } from
  "../content/competitive-map-semantic-geometry/r8-maps/acceptance-status-v1.mjs";
import { createOfficialCompetitiveMapSemanticGeometryBindingV1 } from
  "../packages/product-composition/official-competitive-map-semantic-geometry-v1.mjs";
import { compileOfficialCompetitiveMapSemanticRulesGeometryV1,
  SEMANTIC_RULES_CELL_RESOLUTION_MILLI_INCHES } from
  "../packages/product-composition/official-competitive-map-semantic-rules-adapter-v1.mjs";
import { buildOfficialSemanticRoomTerrainOverlayV1,
  SEMANTIC_ROOM_OVERLAY_EXACT_GATE_CELLS_V2 } from
  "../packages/product-composition/official-competitive-map-semantic-room-freeze-v1.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CONTENT_DIRS = { poc: "r8-poc", "r8-4": "r8-maps" };
const CELL = SEMANTIC_RULES_CELL_RESOLUTION_MILLI_INCHES;
const candidateDaybreak = process.argv.includes("--daybreak-v7-candidate")
  ? 7 : process.argv.includes("--daybreak-v5-candidate")
  ? 5 : process.argv.includes("--daybreak-v4-candidate") ? 4 : null;
const sourceOverrides = new Map();
for (const arg of process.argv.filter((value) => (
  value.startsWith("--source-override=")))) {
  const value = arg.slice("--source-override=".length);
  const colon = value.indexOf(":");
  if (colon <= 0) throw new Error("source override needs slug:path");
  const slug = value.slice(0, colon);
  const filename = path.resolve(ROOT, value.slice(colon + 1));
  const sourceRoot = path.join(ROOT, "content/competitive-map-semantic-geometry");
  if (!Object.hasOwn(R8_MAP_ACCEPTANCE_STATUS_V1, slug)
      || !filename.startsWith(`${sourceRoot}${path.sep}`)
      || !path.basename(filename).match(
        new RegExp(`^${slug}-semantic-geometry-candidate-v\\d+\\.mjs$`, "u"))
      || sourceOverrides.has(slug)) {
    throw new Error(`invalid or duplicate source override: ${slug}`);
  }
  sourceOverrides.set(slug, filename);
}
const outputArg = process.argv.find((arg) => arg.startsWith("--output-dir="))
  ?.slice("--output-dir=".length);
const outputDir = path.resolve(ROOT, outputArg
  || "build/ticket-24-semantic-source-topology-v1");
if (!outputDir.startsWith(`${ROOT}${path.sep}`)) {
  throw new Error("source topology output must stay inside this worktree");
}

async function moduleFor(slug, corpus) {
  if (sourceOverrides.has(slug)) return sourceOverrides.get(slug);
  if (candidateDaybreak && slug === "daybreak") {
    return path.join(ROOT, "content/competitive-map-semantic-geometry/r8-maps/"
      + `daybreak-semantic-geometry-candidate-v${candidateDaybreak}.mjs`);
  }
  const dirname = path.join(ROOT,
    "content/competitive-map-semantic-geometry", CONTENT_DIRS[corpus]);
  const versions = (await readdir(dirname)).flatMap((name) => {
    const match = name.match(/^(.*)-semantic-geometry-v(\d+)\.mjs$/u);
    return match?.[1] === slug
      ? [{ name, version: Number(match[2]) }] : [];
  }).sort((a, b) => b.version - a.version);
  if (!versions.length) throw new Error(`missing authored map: ${slug}`);
  return path.join(dirname, versions[0].name);
}

function components(region) {
  const remaining = new Set();
  for (const rect of region.footprintCells) {
    for (let x = rect.minXMilliInches; x < rect.maxXMilliInches; x += CELL) {
      for (let y = rect.minYMilliInches; y < rect.maxYMilliInches; y += CELL) {
        remaining.add(`${x / CELL}:${y / CELL}`);
      }
    }
  }
  const found = [];
  while (remaining.size) {
    const first = remaining.values().next().value;
    remaining.delete(first);
    const queue = [first];
    let size = 0;
    let minX = Infinity; let minY = Infinity;
    let maxX = -Infinity; let maxY = -Infinity;
    for (let cursor = 0; cursor < queue.length; cursor += 1) {
      const [x, y] = queue[cursor].split(":").map(Number);
      size += 1;
      minX = Math.min(minX, x); minY = Math.min(minY, y);
      maxX = Math.max(maxX, x); maxY = Math.max(maxY, y);
      for (const neighbor of [`${x - 1}:${y}`, `${x + 1}:${y}`,
        `${x}:${y - 1}`, `${x}:${y + 1}`]) {
        if (remaining.delete(neighbor)) queue.push(neighbor);
      }
    }
    found.push({ cellCount: size,
      boundsInches: { xMin: minX * CELL / 1000,
        xMax: (maxX + 1) * CELL / 1000,
        yMin: minY * CELL / 1000,
        yMax: (maxY + 1) * CELL / 1000 } });
  }
  return found.sort((a, b) => b.cellCount - a.cellCount);
}

function pointRectangleDistance(x, y, rect) {
  return Math.hypot(Math.max(rect.minXMilliInches - x, 0,
    x - rect.maxXMilliInches),
  Math.max(rect.minYMilliInches - y, 0,
    y - rect.maxYMilliInches));
}

async function auditMap(slug, registry) {
  const filename = await moduleFor(slug, registry.corpus);
  const module_ = await import(pathToFileURL(filename).href);
  const exported = Object.keys(module_).find((name) => (
    /_SEMANTIC_GEOMETRY_V\d+$/u.test(name)));
  if (!exported) throw new Error(`missing binding export: ${slug}`);
  const binding = createOfficialCompetitiveMapSemanticGeometryBindingV1(
    module_[exported]);
  const geometry = compileOfficialCompetitiveMapSemanticRulesGeometryV1({ binding });
  const highGround = geometry.regions.filter((region) => (
    region.semanticClass === "standable_high_ground"))
    .map((region) => ({ regionId: region.regionId,
      components: components(region) }));
  const rampPaths = binding.regions.filter((region) => (
    region.semanticClass === "ramp_access"))
    .map((region) => {
      const points = region.geometry.path;
      const pathLengthInches = points.slice(1).reduce((length, point, index) => (
        length + Math.hypot(
          (point.x - points[index].x) * binding.battlefield.widthInches / 1000,
          (point.y - points[index].y) * binding.battlefield.heightInches / 1000)), 0);
      const high = geometry.regions.find((candidate) => (
        candidate.regionId === region.linkedRegionId));
      const accessPoint = high?.accessPoints?.find((entry) => (
        entry.sourceRampRegionId === region.regionId));
      // The compiler chooses the endpoint nearest the linked high cells;
      // connector authoring does not promise that path[0] is the high end.
      const highEnd = accessPoint?.groundApproachPathMilli?.at(-1);
      const highMouthDistanceMilli = highEnd && high?.footprintCells?.length
        ? Math.min(...high.footprintCells.map((rect) => (
          pointRectangleDistance(highEnd.xMilliInches,
            highEnd.yMilliInches, rect))))
        : null;
      const endDistancesMilli = points.map((point) => (
        high?.footprintCells?.length
          ? Math.min(...high.footprintCells.map((rect) => (
            pointRectangleDistance(point.x * binding.battlefield.widthInches,
              point.y * binding.battlefield.heightInches, rect))))
          : null));
      return { regionId: region.regionId,
        linkedRegionId: region.linkedRegionId,
        pathLengthInches: Number(pathLengthInches.toFixed(3)),
        pathNormalized: points.map((point) => ({ x: point.x, y: point.y })),
        artEvidence: region.artEvidence,
        endpointDistancesToLinkedHighInches: endDistancesMilli.map((distance) => (
          distance === null ? null : Number((distance / 1000).toFixed(3)))),
        compiledHighEndPathIndex: endDistancesMilli[0] <= endDistancesMilli[1]
          ? 0 : 1,
        authoredHighMouthDistanceToSourceInches: highMouthDistanceMilli === null
          ? null : Number((highMouthDistanceMilli / 1000).toFixed(3)),
        gateWidthInches: accessPoint?.gateWidthMilliInches
          ? Number((accessPoint.gateWidthMilliInches / 1000).toFixed(3)) : null,
        authoredHighMouthWithinHalfGateWidth: highMouthDistanceMilli === null
          || !accessPoint?.gateWidthMilliInches ? false
          : highMouthDistanceMilli <= accessPoint.gateWidthMilliInches / 2 };
    });
  let exactOverlay = null;
  try {
    const overlay = buildOfficialSemanticRoomTerrainOverlayV1({ binding,
      geometry, overlayCompilerVersion: SEMANTIC_ROOM_OVERLAY_EXACT_GATE_CELLS_V2 });
    exactOverlay = { compiled: true, gateCount: overlay.gateIndex.length,
      terrainPieceCount: overlay.rows.length,
      assignedGateCellCount: overlay.gateIndex.reduce((total, gate) => (
        total + gate.assignedCellCount), 0) };
  } catch (error) {
    exactOverlay = { compiled: false, failure: String(error.message) };
  }
  return { slug, seedId: registry.seedId,
    sourceModule: path.relative(ROOT, filename),
    bindingHash: binding.bindingHash,
    registryBindingHash: registry.bindingHash,
    registeredBindingMatches: !sourceOverrides.has(slug)
      && (!candidateDaybreak || slug !== "daybreak")
      ? binding.bindingHash === registry.bindingHash : null,
    highGround, rampPaths,
    fragmentedHighRegionCount: highGround.filter((region) => (
      region.components.length > 1)).length,
    exactOverlay,
    artRuleAlignmentReviewed: false,
    officialMissionAndDeploymentAudited: false,
    formalRoomAccepted: false };
}

const maps = [];
for (const [slug, registry] of Object.entries(R8_MAP_ACCEPTANCE_STATUS_V1)
  .sort(([a], [b]) => a.localeCompare(b))) {
  try { maps.push(await auditMap(slug, registry)); }
  catch (error) { maps.push({ slug, seedId: registry.seedId,
    sourceReadFailure: String(error.message), formalRoomAccepted: false }); }
}
const report = { schema: "ticket24_semantic_source_topology_diagnostic_v1",
  candidateDaybreak,
  sourceOverrides: Object.fromEntries([...sourceOverrides].map(
    ([slug, filename]) => [slug, path.relative(ROOT, filename)])),
  mapCount: maps.length, maps,
  registryMismatchCount: maps.filter((map) => (
    map.registeredBindingMatches === false)).length,
  sourceFailureCount: maps.filter((map) => map.sourceReadFailure).length,
  exactOverlayFailureCount: maps.filter((map) => (
    map.exactOverlay?.compiled === false)).length,
  fragmentedMapCount: maps.filter((map) => (
    map.fragmentedHighRegionCount > 0)).length,
  authoredRampMouthOutsideHalfWidthCount: maps.flatMap((map) => (
    map.rampPaths || [])).filter((ramp) => (
    !ramp.authoredHighMouthWithinHalfGateWidth)).length,
  providerCalls: 0, trainingTruth: false,
  caveat: "Static source contact diagnostic only; half-gate-width proximity is not base-clearance or art proof. No official task, Rules action, Room replay or art review." };
report.reportHash = createHash("sha256")
  .update(JSON.stringify(report)).digest("hex");
await mkdir(outputDir, { recursive: true });
const reportFile = path.join(outputDir, "source-topology-report.json");
await writeFile(reportFile, `${JSON.stringify(report, null, 2)}\n`);
// Re-read what was persisted so the displayed counts refer to the artifact.
const persisted = JSON.parse(await readFile(reportFile, "utf8"));
console.log(JSON.stringify({ reportFile: path.relative(ROOT, reportFile),
  mapCount: persisted.mapCount, fragmentedMapCount: persisted.fragmentedMapCount,
  exactOverlayFailureCount: persisted.exactOverlayFailureCount,
  sourceFailureCount: persisted.sourceFailureCount,
  registryMismatchCount: persisted.registryMismatchCount,
  authoredRampMouthOutsideHalfWidthCount:
    persisted.authoredRampMouthOutsideHalfWidthCount,
  reportHash: persisted.reportHash, providerCalls: 0 }));
