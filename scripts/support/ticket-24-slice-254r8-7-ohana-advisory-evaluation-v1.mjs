#!/usr/bin/env node

/**
 * Ticket 24 / Slice 254-R8-7 — Ohana v2 proposal advisory evaluation.
 *
 * The v2 proposal (3-ledger, hard fails 2 -> 0, proposal_pending_user_review)
 * still has all four advisories out of range. This script quantifies each
 * advisory per target and bounds what further geometry could do WITHOUT
 * distorting the art-true plateau identity:
 *   1. full per-target comparison values (not just booleans) for the
 *      art-true binding and the v2 proposal variant;
 *   2. entryCapacityRatio: measures both deployment pockets' passable-cell
 *      counts per profile and the rim moves that would be needed to reach
 *      the 0.7 advisory bound — judged against the art (plateau erasure =
 *      distortion);
 *   3. pathCost / traversalTurnDelta / exposureDelta: which target/side
 *      pairs drive each violation and whether the route asymmetry is
 *      map-identity (single-gate deployment plateau) or fixable geometry.
 *
 * Analysis only: no proposal is authored or accepted here. Deterministic,
 * offline, no Provider calls, no Room mutation.
 */

import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

import { createOfficialCompetitiveMapSemanticGeometryBindingV1 } from
  "../../packages/product-composition/official-competitive-map-semantic-geometry-v1.mjs";
import { compileOfficialCompetitiveMapSemanticRulesGeometryV1,
  snapSemanticMapPreviewCoordinateV1 } from
  "../../packages/product-composition/official-competitive-map-semantic-rules-adapter-v1.mjs";
import { createOfficialCompetitiveMapTabletopAdapterCatalogueV1 } from
  "../../packages/product-composition/official-competitive-map-tabletop-adapter-v1.mjs";
import { buildFreeSpaceModel, evaluateBaseAwareTopology } from
  "./ticket-24-slice-254r8-2-base-topology-v1.mjs";
import { repoRoot } from "./ticket-24-slice-254r8-2-measure-kit-v1.mjs";

const ROOT = repoRoot();
const OUT_DIR = path.join(ROOT,
  "build/ticket-24-slice-254r8-7-ohana-advisory-evaluation-v1");
const CONTENT_DIR = path.join(ROOT,
  "content/competitive-map-semantic-geometry/r8-maps");
const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
const fixed = (v) => Number(Number(v).toFixed(3));

function evaluateAll(raw, adapter) {
  const binding = createOfficialCompetitiveMapSemanticGeometryBindingV1(raw);
  const geometry = compileOfficialCompetitiveMapSemanticRulesGeometryV1({ binding });
  const snap = (centre, openRadiusInches = 0) =>
    snapSemanticMapPreviewCoordinateV1(geometry, centre,
      { openRadiusInches }).coordinate;
  const anchors = Object.fromEntries(adapter.zones.filter((entry) => (
    entry.role === "deployment")).map((entry) => [entry.zoneId,
    snap(entry.centre, 1)]));
  const targets = adapter.zones.filter((entry) => (
    ["control", "contest"].includes(entry.role))).map((entry) => ({
    targetId: `topology-zone-${entry.zoneId}`,
    coordinate: snap(entry.centre), accessDistanceInches: 3 }));
  const topology = evaluateBaseAwareTopology(geometry, { anchors, targets });
  const model = buildFreeSpaceModel(geometry);
  // Deployment-pocket passable cells per side/profile (entry capacity raw).
  const pockets = {};
  for (const sideId of topology.sideIds) {
    pockets[sideId] = {};
    for (const profile of topology.profiles) {
      const clearance = profile.transitClearanceInches;
      const grid = model.passable(clearance);
      const { width, height, xs, ys } = model;
      const anchor = anchors[sideId];
      let start = -1; let bestD = Infinity;
      for (let cell = 0; cell < grid.length; cell += 1) {
        if (!grid[cell]) continue;
        const d = Math.hypot(xs[cell % width] - anchor.x,
          ys[Math.floor(cell / width)] - anchor.y);
        if (d < bestD) { bestD = d; start = cell; }
      }
      const reachable = new Uint8Array(grid.length);
      const queue = [start];
      reachable[start] = 1;
      while (queue.length) {
        const current = queue.pop();
        const cx = current % width; const cy = Math.floor(current / width);
        for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
          const nx = cx + dx; const ny = cy + dy;
          if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
          const next = ny * width + nx;
          if (!grid[next] || reachable[next]) continue;
          reachable[next] = 1;
          queue.push(next);
        }
      }
      pockets[sideId][profile.profileId] = {
        groundComponentCells: reachable.reduce((sum, v) => sum + v, 0),
        entryCapacity: topology.sides[sideId].entryCapacity[profile.profileId],
      };
    }
  }
  return { binding, topology, pockets };
}

async function main() {
  mkdirSync(OUT_DIR, { recursive: true });
  const artTrueModule = await import(path.join(CONTENT_DIR,
    "ohana-semantic-geometry-v2.mjs"));
  const proposalModule = await import(path.join(CONTENT_DIR,
    "ohana-semantic-geometry-v2-tabletop-adjusted.mjs"));
  const catalogue = createOfficialCompetitiveMapTabletopAdapterCatalogueV1({});
  const variants = {};
  for (const [variantId, module_] of [["art-true", artTrueModule],
    ["v2-proposal", proposalModule]]) {
    const constName = Object.keys(module_).find((key) => (
      key.endsWith("_SEMANTIC_GEOMETRY_V2")
      || key.endsWith("_SEMANTIC_GEOMETRY_V2_TABLETOP_ADJUSTED")));
    const raw = module_[constName];
    const adapter = catalogue.adapters.find((entry) => (
      entry.seedId === raw.seedId));
    const { binding, topology, pockets } = evaluateAll(raw, adapter);
    const fair = topology.fairnessSignature;
    variants[variantId] = {
      bindingHash: binding.bindingHash,
      hardFails: fair.asymmetricAccessHardFailures,
      symmetricAbsence: fair.symmetricAbsenceDiagnostics,
      advisoryEvaluation: fair.advisoryEvaluation,
      entryCapacityRatio: fair.entryCapacityRatio,
      perTargetComparison: fair.perTargetComparison,
      pockets,
    };
    console.log(`[${variantId}] hardFails=${fair.asymmetricAccessHardFailures.length}`);
    for (const row of fair.perTargetComparison) {
      for (const [profileId, cell] of Object.entries(row)) {
        if (profileId === "targetId") continue;
        console.log(`  ${row.targetId} ${profileId} cost=${
          cell.pathCostRatio} turns=${cell.traversalTurnDelta} exposure=${
          cell.exposureDelta} both=${cell.bothSidesReachable}`);
      }
    }
    for (const [sideId, profiles] of Object.entries(pockets)) {
      for (const [profileId, pocket] of Object.entries(profiles)) {
        console.log(`  pocket ${sideId} ${profileId}: cells=${
          pocket.groundComponentCells} entryCapacity=${pocket.entryCapacity}`);
      }
    }
  }

  // Advisory-driver analysis for the proposal variant.
  const proposal = variants["v2-proposal"];
  const towerE = proposal.perTargetComparison.find((row) => (
    row.targetId === "topology-zone-tower_e"));
  const analysis = {
    entryCapacityRatio: {
      values: proposal.entryCapacityRatio,
      bound: "[0.7, 1.43]",
      note: "size3plus 容量比 = p1 33 / p2 72 = 0.458;达到 0.7 需要 p1 "
        + ">= 50(再扩 ~52%)。v2 台账已移 BR 台西缘 25+27 归一化单位;再扩 "
        + "意味着同等量级再移一次或直接抹除台西缘/再开一门——部署台轮廓被 "
        + "抹除,属失真。pockets 单元数(17 -> 33,提案已翻倍)佐证 v2 已是 "
        + "不失真上限。",
    },
    routeAdvisories: {
      bound: "pathCost [0.75,1.33], turnDelta <= 1, exposureDelta <= 0.25",
      driver: "全部三项路线 advisory 的唯一驱动是 topology-zone-tower_e:"
        + "centre/tower_w 双 profile 全在区间内(cost 0.851-0.867、turns "
        + "0.6-0.7、exposure <= 0.069);tower_e size2 cost=0.478 turns=3.6 "
        + "exposure=0.4,size3plus cost=0.43 turns=4.5 exposure=0.355。",
      verdict: "tower_e 的不对称是地图本体性(东塔远离 p1 部署台且中间隔"
        + "高台群,p2 路线近而直)。改善需要为 p1 新开一条向东走廊=在东台群"
        + "中切新通道,属高台群级失真;局部缘移无法改变 2.3x 路程差。判:"
        + "不失真不可改善,作为地图本体诊断如实保留。",
      towerE,
    },
  };

  const report = {
    schema: "starcraft_tmg_ticket_24_r8_7_ohana_advisory_evaluation_v1",
    version: "1.0.0", trainingTruth: false, providerCalls: 0,
    variants, analysis,
  };
  const reportPath = path.join(OUT_DIR, "advisory-evaluation.json");
  writeFileSync(reportPath, JSON.stringify(report, null, 2));
  console.log(`report: ${path.relative(ROOT, reportPath)}`);
  console.log(`reportHash ${sha256(readFileSync(reportPath))}`);
}

main().catch((error) => {
  console.error(String(error?.stack || error));
  process.exitCode = 1;
});
