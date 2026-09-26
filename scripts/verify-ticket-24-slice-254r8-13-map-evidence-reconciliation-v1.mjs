#!/usr/bin/env node

// Reconcile retained Ticket 24 map evidence without repeating passed room gates.
// A room sample, a topology preview, and final product acceptance are distinct.

import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { R8_MAP_ACCEPTANCE_STATUS_V1 } from
  "../content/competitive-map-semantic-geometry/r8-maps/acceptance-status-v1.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const EVIDENCE_ROOT = path.resolve(process.argv[2] || ROOT);
const OUTPUT = path.join(ROOT,
  "build/ticket-24-slice-254r8-13-map-evidence-reconciliation-v1/report.json");
const SOURCES = {
  standard: "build/ticket-24-slice-254r8-11-standard-semantic-room-acceptance-v1/acceptance-report.json",
  rampRepair: "build/ticket-24-slice-254r8-11-ramp-probe-repair-v1/ramp-probe-repair-report.json",
  skirmish: "build/ticket-24-slice-254r8-12-skirmish-semantic-room-acceptance-v1/acceptance-report.json",
  grand: "build/ticket-24-slice-254r8-12-grand-offensive-blocker-verification-v1/blocker-report.json",
  lostTempleArt: "build/ticket-24-slice-254r8-11-lt-v4-art-seam-v1/art-seam-report.json",
};

const sha256 = (value) => createHash("sha256").update(value).digest("hex");

async function readReport(relativePath, expectedGate) {
  const report = JSON.parse(await readFile(path.join(EVIDENCE_ROOT,
    relativePath), "utf8"));
  assert.equal(report.gate, expectedGate, `${relativePath}: gate`);
  assert.equal(report.reportHash,
    sha256(JSON.stringify({ ...report, reportHash: undefined })),
    `${relativePath}: report hash`);
  assert.equal(report.checkCount, report.checks.length,
    `${relativePath}: check count`);
  assert.ok(report.checks.every((entry) => entry.passed === true),
    `${relativePath}: passed checks`);
  return report;
}

async function screenshotEvidence(report, relativePath, slug) {
  const names = report.screenshots.filter((name) => name.startsWith(`${slug}-`));
  assert.equal(names.length, 3, `${slug}: three named screenshots`);
  return Promise.all(names.map(async (name) => {
    const bytes = await readFile(path.join(EVIDENCE_ROOT,
      path.dirname(relativePath), "browser-evidence", name));
    return { name, sha256: sha256(bytes), bytes: bytes.length };
  }));
}

function assertCurrentBinding(map) {
  const current = R8_MAP_ACCEPTANCE_STATUS_V1[map.slug];
  assert.ok(current, `${map.slug}: present in current catalogue`);
  assert.equal(map.bindingHash, current.bindingHash,
    `${map.slug}: report uses current registered binding`);
}

function assertRoomSample(map, markerCount) {
  assertCurrentBinding(map);
  assert.equal(map.markersPlaced, markerCount, `${map.slug}: official markers`);
  assert.equal(map.agentQueryOk, true, `${map.slug}: Agent room query`);
  assert.equal(map.fairnessHardFails, 0, `${map.slug}: asymmetric hard failures`);
  assert.equal(map.policy?.everyTargetReachableByAtLeastOneBase, true,
    `${map.slug}: required target reachability`);
  assert.equal(map.policy?.opposingSidesConnectedByAtLeastOneBase, true,
    `${map.slug}: opposing side connectivity`);
  assert.ok(map.roomFreezeHash, `${map.slug}: room freeze`);
}

async function main() {
  const [standard, repair, skirmish, grand, art] = await Promise.all([
    readReport(SOURCES.standard,
      "ticket-24-slice-254r8-11-standard-semantic-room-acceptance"),
    readReport(SOURCES.rampRepair,
      "ticket-24-slice-254r8-11-ramp-probe-repair"),
    readReport(SOURCES.skirmish,
      "ticket-24-slice-254r8-12-skirmish-semantic-room-acceptance"),
    readReport(SOURCES.grand,
      "ticket-24-slice-254r8-12-grand-offensive-blocker-verification"),
    readReport(SOURCES.lostTempleArt,
      "ticket-24-slice-254r8-11-lt-v4-art-seam"),
  ]);
  assert.equal(standard.maps.length, 9);
  assert.equal(skirmish.maps.length, 6);
  assert.equal(grand.maps.length, 5);
  assert.equal(repair.results.length, 2);
  assert.equal(Object.keys(R8_MAP_ACCEPTANCE_STATUS_V1).length, 20);
  assert.equal(art.checkCount, 4);
  assert.equal(standard.browserErrorCount, 0);
  assert.equal(skirmish.browserErrorCount, 0);
  assert.equal(grand.browserErrorCount, 0);

  const repairs = new Map(repair.results.map((entry) => [entry.slug, entry]));
  const maps = [];
  for (const map of standard.maps) {
    assertRoomSample(map, 5);
    let rampEvidence = map.rampProbe.status;
    if (rampEvidence === "failed") {
      const replacement = repairs.get(map.slug);
      assert.ok(replacement, `${map.slug}: failed probe needs focused repair`);
      assert.equal(replacement.bindingHash, map.bindingHash);
      assert.equal(replacement.overlayHash, map.overlayHash);
      assert.equal(replacement.accessPointId, map.rampProbe.accessPointId);
      assert.equal(replacement.status, "applied");
      assert.equal(replacement.appliedTo?.elevation, "high");
      assert.ok(replacement.accessPointUses?.some((entry) => (
        entry.accessPointId === replacement.accessPointId)),
      `${map.slug}: repaired climb uses authored access point`);
      repairs.delete(map.slug);
      rampEvidence = "applied_by_same_binding_focused_repair";
    } else if (rampEvidence === "skipped_no_ramp") {
      assert.equal(map.elevationPortalCount, 0,
        `${map.slug}: no ramp only when no portal exists`);
    } else {
      assert.equal(rampEvidence, "applied", `${map.slug}: ramp execution`);
    }
    maps.push({ slug: map.slug, seedId: map.seedId, scale: "Standard",
      bindingHash: map.bindingHash, overlayHash: map.overlayHash,
      roomSample: "passed", rampEvidence, officialMarkerCount: 5,
      fairnessHardFails: 0, visualReview: map.slug === "lost-temple"
        ? "outline_user_accepted_art_not_fully_signed_off"
        : "screenshots_captured_human_signoff_pending",
      allApplicableTasks: "not_tested", finalRelease: "not_certified",
      screenshots: await screenshotEvidence(standard, SOURCES.standard,
        map.slug) });
  }
  assert.equal(repairs.size, 0, "no unmatched focused ramp repairs");

  for (const map of skirmish.maps) {
    assertRoomSample(map, 3);
    assert.equal(map.rampProbe.status, "applied",
      `${map.slug}: ramp execution`);
    maps.push({ slug: map.slug, seedId: map.seedId, scale: "Skirmish",
      bindingHash: map.bindingHash, overlayHash: map.overlayHash,
      roomSample: "passed", rampEvidence: "applied",
      officialMarkerCount: 3, fairnessHardFails: 0,
      visualReview: "screenshots_captured_human_signoff_pending",
      allApplicableTasks: "not_tested", finalRelease: "not_certified",
      screenshots: await screenshotEvidence(skirmish, SOURCES.skirmish,
        map.slug) });
  }

  for (const map of grand.maps) {
    assertCurrentBinding(map);
    assert.equal(map.fairnessHardFails, 0);
    assert.equal(map.bootBlocker?.blocked, true);
    assert.equal(map.bootBlocker?.code,
      "SKIRMISH_500_ROOM_COMPETITIVE_MAP_SCALE_MISMATCH");
    maps.push({ slug: map.slug, seedId: map.seedId,
      scale: "Grand Offensive", bindingHash: map.bindingHash,
      overlayHash: map.overlayHash, roomSample: "not_available",
      topologyPreview: "passed", fairnessHardFails: 0,
      visualReview: "screenshots_captured_human_signoff_pending",
      allApplicableTasks: "no_grand_cards_in_frozen_bundle",
      finalRelease: "blocked_not_certified",
      note: "A Skirmish factory scale rejection does not prove a Grand Offensive room route is wired.",
      screenshots: await screenshotEvidence(grand, SOURCES.grand,
        map.slug) });
  }

  assert.equal(maps.length, 20);
  assert.equal(new Set(maps.map((map) => map.slug)).size, 20);
  const report = {
    schema: "starcraft_tmg_ticket_24_map_evidence_reconciliation_v1",
    source: "committed_current_bindings_plus_retained_hashed_receipts",
    evidenceRoot: EVIDENCE_ROOT,
    sourceReports: Object.fromEntries(Object.entries(SOURCES).map(([key,
      relativePath]) => [key, { relativePath,
      reportHash: { standard, rampRepair: repair, skirmish, grand,
        lostTempleArt: art }[key].reportHash }])),
    interpretation: {
      roomSample: "One frozen official Mission + Deployment combination per supported scale, not all applicable tasks.",
      visual: "Screenshot presence and content hashes prove evidence identity, not art-to-rule contour correctness.",
      grand: "The frozen bundle has no Grand Offensive Mission/Deployment cards; the recorded Skirmish factory rejection does not certify a Grand Offensive factory.",
    },
    counts: { maps: 20, roomSamplePassed: 15,
      topologyPreviewOnly: 5, finalReleaseCertified: 0,
      screenshots: maps.reduce((sum, map) => sum + map.screenshots.length, 0) },
    maps, providerCalls: 0, trainingTruth: false,
  };
  report.reportHash = sha256(JSON.stringify({ ...report, reportHash: undefined }));
  await mkdir(path.dirname(OUTPUT), { recursive: true });
  await writeFile(OUTPUT, JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ output: OUTPUT, reportHash: report.reportHash,
    counts: report.counts, maps: maps.map(({ slug, scale, roomSample,
      finalRelease }) => ({ slug, scale, roomSample, finalRelease })) },
  null, 2));
}

main().catch((error) => {
  console.error(error.stack || String(error));
  process.exitCode = 1;
});
