#!/usr/bin/env node

// Derive physical art/geometry repair sites from the CURRENT frozen official
// deployment audit. The detailed marker probe may contain older rows, so it
// is used only after each current reject and binding hash are matched.
// Read-only: this does not change rules, source geometry, art, or Rooms.
import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { hashStarcraftTmgContract } from
  "../packages/authoritative-engine/referee-crypto-v1.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const INPUT = path.join(ROOT,
  "build/ticket-24-slice-254r8-14-semantic-task-coverage-v1");
const OUTPUT = path.join(ROOT,
  "build/ticket-24-marker-repair-sites-v1/repair-sites.json");
const MARKER_ERROR = "DEPLOYMENT_GEOMETRY_MISSION_MARKER_IMPASSABLE_OVERLAP:";

async function verifiedReport(file) {
  const report = JSON.parse(await readFile(path.join(INPUT, file), "utf8"));
  const { reportHash, ...body } = report;
  assert.equal(reportHash, hashStarcraftTmgContract(body),
    `${file}: report hash`);
  return report;
}

const current = await verifiedReport("report.json");
const olderProbe = await verifiedReport("marker-diagnostic.json");
assert.equal(current.counts.deploymentGeometryAudits, 75,
  "frozen Standard deployment denominator");
const probeByRow = new Map(olderProbe.deploymentRows.map((row) => [
  `${row.slug}:${row.deploymentRecordKey}`, row]));
const sites = new Map();
const reachabilityRows = [];

for (const row of current.deploymentRows) {
  if (row.status !== "semantic_geometry_rejected") continue;
  if (!row.error?.startsWith(MARKER_ERROR)) {
    reachabilityRows.push({ slug: row.slug,
      deploymentRecordKey: row.deploymentRecordKey,
      deploymentName: row.deploymentName, error: row.error });
    continue;
  }
  const probe = probeByRow.get(`${row.slug}:${row.deploymentRecordKey}`);
  assert.ok(probe?.failureDiagnostics,
    `${row.slug}/${row.deploymentName}: matching marker probe`);
  assert.equal(probe.error, row.error,
    `${row.slug}/${row.deploymentName}: same failure`);
  assert.equal(probe.semanticBindingHash, row.semanticBindingHash,
    `${row.slug}/${row.deploymentName}: same map source`);
  const details = probe.failureDiagnostics;
  assert.equal(details.markerNumber,
    Number(row.error.slice(MARKER_ERROR.length)));
  assert.ok(details.overlappingSemanticCells.length > 0);
  const { x, y } = details.officialCoordinateInches;
  const key = `${row.slug}:${x}:${y}`;
  const regions = [...new Map(details.overlappingSemanticCells.map(
    (cell) => [cell.regionId, { regionId: cell.regionId,
      semanticClass: cell.semanticClass, terrainKind: cell.terrainKind }]))
    .values()].sort((a, b) => a.regionId.localeCompare(b.regionId));
  const site = sites.get(key) || { slug: row.slug,
    seedId: row.seedId, scale: row.scale,
    semanticBindingHash: row.semanticBindingHash,
    officialCoordinateInches: { x, y },
    markerDiameterMillimeters: details.markerDiameterMillimeters,
    artPixel: details.artPixel, artAssetPath: details.artAssetPath,
    overlappingRegions: regions, affectedDeployments: [] };
  assert.equal(site.semanticBindingHash, row.semanticBindingHash);
  assert.deepEqual(site.overlappingRegions, regions,
    `${key}: same physical collision`);
  assert.equal(site.markerDiameterMillimeters,
    details.markerDiameterMillimeters,
    `${key}: same physical marker footprint`);
  site.affectedDeployments.push({ deploymentRecordKey:
    row.deploymentRecordKey, deploymentName: row.deploymentName,
    markerNumber: details.markerNumber });
  sites.set(key, site);
}

const repairSites = [...sites.values()].sort((a, b) => (
  a.slug.localeCompare(b.slug)
  || a.officialCoordinateInches.x - b.officialCoordinateInches.x
  || a.officialCoordinateInches.y - b.officialCoordinateInches.y));
for (const site of repairSites) site.affectedDeployments.sort((a, b) => (
  a.deploymentName.localeCompare(b.deploymentName)));
const markerRejectCount = repairSites.reduce((sum, site) => (
  sum + site.affectedDeployments.length), 0);
assert.equal(markerRejectCount + reachabilityRows.length,
  current.counts.geometryRejected,
  "every current rejection classified exactly once");
const body = { schema: "ticket24_marker_repair_sites_v1",
  sourceRefreshPerformed: false, trainingTruth: false,
  scope: "current_frozen_official_audit_only",
  currentReportHash: current.reportHash,
  matchedOlderProbeHash: olderProbe.reportHash,
  caveat: "Marker positions are frozen. Site proposals must change art and rules geometry together and pass base-aware topology, official tasks, Room/Replay and Web checks; this inventory does not certify a map.",
  counts: { deploymentRows: current.counts.deploymentGeometryAudits,
    certified: current.counts.geometryCertified,
    rejected: current.counts.geometryRejected,
    markerRejects: markerRejectCount,
    distinctPhysicalMarkerSites: repairSites.length,
    reachabilityRejects: reachabilityRows.length },
  repairSites, reachabilityRows };
const report = { ...body, reportHash: hashStarcraftTmgContract(body) };
await mkdir(path.dirname(OUTPUT), { recursive: true });
await writeFile(OUTPUT, `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify({ output: path.relative(ROOT, OUTPUT),
  counts: report.counts, reportHash: report.reportHash }));
