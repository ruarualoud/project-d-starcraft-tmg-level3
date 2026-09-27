#!/usr/bin/env node

// Audit every frozen official deployment against the CURRENT semantic map
// binding. This is geometry coverage, not a claim that every mission has a
// playable Room factory or that a human has accepted the artwork.

import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { hashStarcraftTmgContract } from
  "../packages/authoritative-engine/referee-crypto-v1.mjs";
import { R8_MAP_ACCEPTANCE_STATUS_V1 } from
  "../content/competitive-map-semantic-geometry/r8-maps/acceptance-status-v1.mjs";
import { createOfficialCompetitiveMapSeedCatalogueV1 } from
  "../packages/product-composition/official-competitive-map-seed-catalogue-v1.mjs";
import { createOfficialCompetitiveMapTabletopAdapterCatalogueV1 } from
  "../packages/product-composition/official-competitive-map-tabletop-adapter-v1.mjs";
import { compileOfficialCompetitiveMapTwoLayerV1 } from
  "../packages/product-composition/official-competitive-map-two-layer-compiler-v1.mjs";
import { createOfficialCompetitiveMapSemanticGeometryBindingV1 } from
  "../packages/product-composition/official-competitive-map-semantic-geometry-v1.mjs";
import { compileOfficialCompetitiveMapSemanticRulesGeometryV1 } from
  "../packages/product-composition/official-competitive-map-semantic-rules-adapter-v1.mjs";
import { certifyAndFreezeOfficialCompetitiveMapSemanticRoomV1 } from
  "../packages/product-composition/official-competitive-map-semantic-room-freeze-v1.mjs";
import { createOfficialMissionDeploymentDraftDataBundleV1 } from
  "../packages/source-data/official-mission-deployment-draft-data-bundle-v1.mjs";
import { createOfficialDeploymentGeometryDataBundleV1 } from
  "../packages/source-data/official-deployment-geometry-data-bundle-v1.mjs";
import { createOfficialDeploymentGeometryBindingV1 } from
  "../packages/rule-atoms/official-deployment-geometry-rules-kernel-v1.mjs";
import { completeOfficialRoomDraftV1 } from
  "../packages/product-composition/official-standard-room-factory-v1.mjs";
import { loadOfficialDevelopmentTrancheSourceLockFixtureV1 } from
  "./support/official-development-tranche-source-lock-fixture-v1.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE_ROOT = path.resolve(process.argv[2] || ROOT);
const OUTPUT = path.join(ROOT,
  "build/ticket-24-slice-254r8-14-semantic-task-coverage-v1/report.json");
const REACHABILITY_ONLY = process.argv.includes("--reachability-failures-only");
const MARKER_ONLY = process.argv.includes("--marker-failures-only");
assert.ok(!(REACHABILITY_ONLY && MARKER_ONLY),
  "diagnostic filters are mutually exclusive");
const DIAGNOSTIC_OUTPUT = path.join(ROOT,
  "build/ticket-24-slice-254r8-14-semantic-task-coverage-v1/reachability-diagnostic.json");
const MARKER_DIAGNOSTIC_OUTPUT = path.join(ROOT,
  "build/ticket-24-slice-254r8-14-semantic-task-coverage-v1/marker-diagnostic.json");
const CANDIDATE_MAP = process.argv.find((argument) => (
  argument.startsWith("--candidate-map=")))?.slice("--candidate-map=".length)
  || null;
const CANDIDATE_BINDING = process.argv.find((argument) => (
  argument.startsWith("--candidate-binding=")))?.slice("--candidate-binding=".length)
  || null;
const CHECK_REGISTERED_BINDING = process.argv.includes(
  "--check-registered-binding");
const CANDIDATE_OUTPUT = CANDIDATE_MAP ? path.join(ROOT,
  `build/ticket-24-slice-254r8-14-semantic-task-coverage-v1/${CANDIDATE_MAP}-candidate-retest.json`)
  : null;
assert.ok(!CANDIDATE_MAP || /^[a-z0-9-]+$/u.test(CANDIDATE_MAP),
  "candidate map slug invalid");
assert.ok(!CANDIDATE_BINDING || CANDIDATE_MAP,
  "an explicit candidate binding requires one candidate map");
assert.ok(!CANDIDATE_BINDING || path.resolve(CANDIDATE_BINDING).startsWith(
  path.join(ROOT, "build") + path.sep),
"candidate binding must be quarantined under this worktree build directory");
assert.ok(!CANDIDATE_MAP || !(REACHABILITY_ONLY || MARKER_ONLY),
  "candidate retest and prior-failure filters are mutually exclusive");
const CONTENT_DIRS = { poc: "content/competitive-map-semantic-geometry/r8-poc",
  "r8-4": "content/competitive-map-semantic-geometry/r8-maps" };
const SNAP_LIMIT = { "blue-storm": 4.5 };

function bindingModulePath(corpus, slug) {
  if (CANDIDATE_BINDING) return path.resolve(CANDIDATE_BINDING);
  const dir = path.join(ROOT, CONTENT_DIRS[corpus]);
  const candidates = readdirSync(dir).map((name) => ({ name,
    match: name.match(/^(.*)-semantic-geometry-v(\d+)\.mjs$/u) }))
    .filter(({ match }) => match?.[1] === slug)
    .sort((a, b) => Number(b.match[2]) - Number(a.match[2]));
  assert.ok(candidates.length, `${slug}: semantic binding module`);
  return path.join(dir, candidates[0].name);
}

async function main() {
  let reachabilityFailures = null;
  let markerFailures = null;
  if (REACHABILITY_ONLY || MARKER_ONLY) {
    const baseline = JSON.parse(await readFile(OUTPUT, "utf8"));
    const { reportHash, ...body } = baseline;
    assert.equal(reportHash, hashStarcraftTmgContract(body),
      "previous all-deployment audit must be intact");
    if (REACHABILITY_ONLY) {
      reachabilityFailures = new Set(baseline.deploymentRows.filter((row) => (
        row.error?.startsWith("SEMANTIC_RULES_REACHABILITY_FAILED:")))
        .map((row) => `${row.slug}:${row.deploymentRecordKey}`));
      assert.ok(reachabilityFailures.size > 0,
        "current full audit has no reachability failures to diagnose");
    } else {
      markerFailures = new Set(baseline.deploymentRows.filter((row) => (
        row.error?.startsWith(
          "DEPLOYMENT_GEOMETRY_MISSION_MARKER_IMPASSABLE_OVERLAP:")))
        .map((row) => `${row.slug}:${row.deploymentRecordKey}`));
      assert.ok(markerFailures.size > 0,
        "current full audit has no marker failures to diagnose");
    }
  }
  const source = await loadOfficialDevelopmentTrancheSourceLockFixtureV1({
    root: SOURCE_ROOT });
  const draftBundle = createOfficialMissionDeploymentDraftDataBundleV1({
    dataset: source.dataset });
  const geometryBundle = createOfficialDeploymentGeometryDataBundleV1({
    dataset: source.dataset, missionDeploymentDraftDataBundle: draftBundle });
  const seedById = new Map(createOfficialCompetitiveMapSeedCatalogueV1()
    .seeds.map((seed) => [seed.seedId, seed]));
  const catalogue = createOfficialCompetitiveMapTabletopAdapterCatalogueV1();
  const maps = [];
  const deploymentRows = [];
  const missionRows = [];

  for (const [slug, entry] of Object.entries(R8_MAP_ACCEPTANCE_STATUS_V1)) {
    if (CANDIDATE_MAP && slug !== CANDIDATE_MAP) continue;
    const scale = seedById.get(entry.seedId)?.recommendedEngagementScale;
    assert.ok(scale, `${slug}: recommended scale`);
    const module_ = await import(bindingModulePath(entry.corpus, slug));
    const exportKey = Object.keys(module_).find((key) => (
      /_SEMANTIC_GEOMETRY_V\d+$/u.test(key)));
    assert.ok(exportKey, `${slug}: binding export`);
    const binding = createOfficialCompetitiveMapSemanticGeometryBindingV1(
      module_[exportKey]);
    if (!CANDIDATE_MAP || CHECK_REGISTERED_BINDING) {
      assert.equal(binding.bindingHash, entry.bindingHash,
        `${slug}: current registry binding`);
    }
    const map = { slug, seedId: entry.seedId, scale,
      semanticBindingHash: binding.bindingHash,
      deploymentCount: 0, geometryPassed: 0, geometryFailed: 0 };
    maps.push(map);
    if (scale === "Grand Offensive") {
      map.status = "no_frozen_official_mission_or_deployment_cards";
      continue;
    }
    const deployments = geometryBundle.geometryProfiles.filter((profile) => (
      profile.engagementScale === scale));
    const missions = draftBundle.missionProfiles.filter((profile) => (
      profile.engagementScale === scale));
    assert.equal(deployments.length, 5, `${scale}: deployment denominator`);
    assert.equal(missions.length, 5, `${scale}: mission denominator`);
    const compilation = compileOfficialCompetitiveMapTwoLayerV1({
      adapterCatalogue: catalogue, seedId: entry.seedId });
    let diagnosticGeometry = null;

    for (const deployment of deployments) {
      if (reachabilityFailures && !reachabilityFailures.has(
        `${slug}:${deployment.recordKey}`)) continue;
      if (markerFailures && !markerFailures.has(
        `${slug}:${deployment.recordKey}`)) continue;
      const row = { slug, scale, seedId: entry.seedId,
        semanticBindingHash: binding.bindingHash,
        deploymentRecordKey: deployment.recordKey,
        deploymentName: deployment.name, status: "unverified" };
      map.deploymentCount += 1;
      const portalDiagnostics = [];
      let geometryBinding = null;
      try {
        // The official mission card changes scoring, not deployment marker
        // geometry. Pick one frozen mission to derive the Rules binding,
        // then bind all five mission cards to this explicit geometry result.
        const draft = completeOfficialRoomDraftV1(draftBundle,
          missions[0].recordKey, deployment.recordKey, scale);
        geometryBinding = createOfficialDeploymentGeometryBindingV1({
          deploymentGeometryDataBundle: geometryBundle,
          missionDeploymentDraftDataBundle: draftBundle,
          missionDeploymentDraftState: draft });
        const { freeze } = certifyAndFreezeOfficialCompetitiveMapSemanticRoomV1({
          adapterCatalogue: catalogue, compilation,
          roomId: `ticket24-r8-14-${slug}-${deployment.name.toLowerCase().replace(/[^a-z0-9]+/gu, "-")}`,
          semanticTerrain: { binding: module_[exportKey],
            bindingHash: binding.bindingHash },
          participantIds: ["player1", "player2"],
          deploymentGeometryBinding: geometryBinding,
          deploymentGeometryDataBundle: geometryBundle,
          ...(SNAP_LIMIT[slug] === undefined ? {} : {
            quarterProbeSnapLimitInches: SNAP_LIMIT[slug] }),
          ...(REACHABILITY_ONLY ? { reachabilityDiagnosticSink: (entry) => {
            portalDiagnostics.push(entry);
          } } : {}),
        });
        row.status = "semantic_geometry_certified";
        row.deploymentGeometryBindingHash = geometryBinding.bindingHash;
        row.roomFreezeHash = freeze.roomFreezeHash;
        row.officialMarkerPlacementHash = freeze.missionMarkerPlacementHash;
        row.officialReachabilityAuditHash =
          freeze.missionSpatialReachabilityAuditHash;
        row.semanticTerrainCertificateHash =
          freeze.semanticTerrainCertificateHash;
        row.everySideEnterable =
          freeze.everySideEnterableByAtLeastOneCurrentBase;
        row.everyTargetReachable =
          freeze.everyMarkerAndQuarterReachableByAtLeastOneCurrentBase;
        row.opposingSidesConnected =
          freeze.opposingSidesConnectedByAtLeastOneCurrentBase;
        map.geometryPassed += 1;
      } catch (error) {
        row.status = "semantic_geometry_rejected";
        row.error = String(error?.message || error);
        if (MARKER_ONLY && geometryBinding
          && row.error.startsWith(
            "DEPLOYMENT_GEOMETRY_MISSION_MARKER_IMPASSABLE_OVERLAP:")) {
          diagnosticGeometry ||= compileOfficialCompetitiveMapSemanticRulesGeometryV1({
            binding });
          const number = Number(row.error.split(":")[1]);
          const marker = geometryBinding.markerTargets.find((target) => (
            Number(target.number) === number));
          assert.ok(marker, "failed official marker must exist");
          const { x, y } = marker.coordinate;
          const xMilli = Math.round(x * 1000);
          const yMilli = Math.round(y * 1000);
          const radiusMilli = Number(marker.diameterInches) * 500;
          const supports = diagnosticGeometry.regions.flatMap((region) => (
            region.footprintCells.filter((cell) => (
              Math.max(cell.minXMilliInches - xMilli, 0,
                xMilli - cell.maxXMilliInches) ** 2
              + Math.max(cell.minYMilliInches - yMilli, 0,
                yMilli - cell.maxYMilliInches) ** 2
                < radiusMilli ** 2)).map((cell) => ({
                regionId: region.regionId,
                semanticClass: region.semanticClass,
                terrainKind: region.rulesClassification.terrainKind,
                cell,
              }))));
          row.failureDiagnostics = { markerNumber: number,
            markerDiameterMillimeters: marker.diameterMm,
            officialCoordinateInches: { x, y },
            normalizedCoordinate: { x: x / binding.battlefield.widthInches * 1000,
              y: y / binding.battlefield.heightInches * 1000 },
            artPixel: { x: x / binding.battlefield.widthInches
              * binding.art.pixelSize.width,
            y: (1 - y / binding.battlefield.heightInches)
              * binding.art.pixelSize.height },
            overlappingSemanticCells: supports,
            artAssetPath: binding.art.assetPath };
        }
        if (REACHABILITY_ONLY && error?.reachabilityAudit) {
          const audit = error.reachabilityAudit;
          row.failureDiagnostics = {
            auditHash: audit.auditHash,
            portalTraversal: portalDiagnostics,
            perBase: audit.baseProfileAudits.map((base) => ({
              baseId: base.baseId,
              clearanceRadiusInches: base.clearanceRadiusInches,
              turningDiameterInches: base.turningDiameterInches,
              portals: (base.elevationPortalAudits || []).map((portal) => ({
                portalId: portal.portalId, regionId: portal.regionId,
                usable: portal.usable, failureCode: portal.failureCode || null,
              })),
              sides: base.sideAudits.map((side) => ({
                sideId: side.sideId,
                legalEntryWitnessCount: side.legalEntryWitnessCount,
                opponentEntryReachable: side.opponentEntryReachable,
                failedTargets: side.targetAudits.filter((target) => (
                  !target.reachable)).map((target) => ({
                    targetId: target.targetId,
                    failureCode: target.failureCode,
                    blockingTerrainPieceIds:
                      target.blockingTerrainPieceIds,
                  })),
              })),
            })),
          };
        }
        map.geometryFailed += 1;
      }
      deploymentRows.push(row);
      for (const mission of missions) missionRows.push({
        slug, scale, missionRecordKey: mission.recordKey,
        missionName: mission.name,
        deploymentRecordKey: deployment.recordKey,
        deploymentName: deployment.name,
        geometryStatus: row.status,
        geometryEvidenceHash: row.roomFreezeHash || null,
        playableRoomStatus: /^Hold Position/iu.test(mission.name)
          ? "factory_support_requires_separate_room_sample"
          : "mission_room_factory_not_implemented",
      });
      console.log(`${slug} / ${deployment.name}: ${row.status}`);
    }
  }
  const counts = { maps: maps.length,
    officialScaleMaps: maps.filter((map) => map.scale !== "Grand Offensive").length,
    grandPreviewOnlyMaps: maps.filter((map) => map.scale === "Grand Offensive").length,
    deploymentGeometryAudits: deploymentRows.length,
    geometryCertified: deploymentRows.filter((row) => (
      row.status === "semantic_geometry_certified")).length,
    geometryRejected: deploymentRows.filter((row) => (
      row.status === "semantic_geometry_rejected")).length,
    missionDeploymentRows: missionRows.length };
  assert.equal(counts.maps, CANDIDATE_MAP ? 1 : 20);
  assert.equal(counts.officialScaleMaps, CANDIDATE_MAP ? 1 : 15);
  assert.equal(counts.grandPreviewOnlyMaps, CANDIDATE_MAP ? 0 : 5);
  assert.equal(counts.deploymentGeometryAudits, CANDIDATE_MAP ? 5
    : REACHABILITY_ONLY ? reachabilityFailures.size
    : MARKER_ONLY ? markerFailures.size : 75);
  assert.equal(counts.missionDeploymentRows, CANDIDATE_MAP ? 25
    : REACHABILITY_ONLY ? reachabilityFailures.size * 5
    : MARKER_ONLY ? markerFailures.size * 5 : 375);
  const body = { schema: REACHABILITY_ONLY
      ? "ticket24_slice254r8_14_reachability_diagnostic_v1"
      : MARKER_ONLY
        ? "ticket24_slice254r8_14_marker_diagnostic_v1"
      : CANDIDATE_MAP
        ? "ticket24_slice254r8_14_single_map_candidate_retest_v1"
      : "ticket24_slice254r8_14_semantic_task_coverage_v1",
    sourceRefreshPerformed: false, trainingTruth: false,
    scope: REACHABILITY_ONLY
      ? "frozen_prior_reachability_failures_only"
      : MARKER_ONLY
        ? "frozen_prior_marker_overlap_failures_only"
      : CANDIDATE_MAP
        ? "unpromoted_single_map_candidate_vs_frozen_official_task_geometry"
      : "current_semantic_binding_vs_frozen_official_task_geometry",
    warning: "Geometry certification is not all-mission Room execution or visual acceptance.",
    sourceHashes: { draftBundleHash: draftBundle.bundleHash,
      geometryBundleHash: geometryBundle.bundleHash },
    maps, deploymentRows, missionRows, counts };
  const report = { ...body, reportHash: hashStarcraftTmgContract(body) };
  const output = REACHABILITY_ONLY ? DIAGNOSTIC_OUTPUT
    : MARKER_ONLY ? MARKER_DIAGNOSTIC_OUTPUT
      : CANDIDATE_MAP ? CANDIDATE_OUTPUT : OUTPUT;
  await mkdir(path.dirname(output), { recursive: true });
  await writeFile(output, `${JSON.stringify(report, null, 2)}\n`);
  console.log(JSON.stringify({ output, counts,
    reportHash: report.reportHash }));
  if (counts.geometryRejected > 0) process.exitCode = 1;
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
