#!/usr/bin/env node

// Captured three-model Medic failure: isolate topology and solver timing.
// This unsigned, current-source fixture is not a restored or admitted Room.
import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { FIGHTING_SPIRIT_SEMANTIC_GEOMETRY_V3 as raw } from
  "../content/competitive-map-semantic-geometry/r8-maps/fighting-spirit-semantic-geometry-v3.mjs";
import { createOfficialCompetitiveMapSemanticGeometryBindingV1 } from
  "../packages/product-composition/official-competitive-map-semantic-geometry-v1.mjs";
import { compileOfficialCompetitiveMapSemanticRulesGeometryV1 } from
  "../packages/product-composition/official-competitive-map-semantic-rules-adapter-v1.mjs";
import { buildOfficialSemanticRoomTerrainOverlayV1,
  SEMANTIC_ROOM_OVERLAY_LOCAL_RAMP_CORRIDOR_V3 } from
  "../packages/product-composition/official-competitive-map-semantic-room-freeze-v1.mjs";
import { createOfficialStandardRoomInitialStateAuthorityV1 } from
  "../packages/product-composition/official-standard-room-factory-v1.mjs";
import { enumerateOfficialSelectedRosterSpatialActionsV1,
  instantiateOfficialSelectedRosterSpatialActionV1 } from
  "../packages/product-composition/official-selected-roster-spatial-action-runtime-v1.mjs";
import { deriveOfficialModelSurfacePlacementV2 } from
  "../packages/rule-atoms/official-engagement-graph-v2.mjs";
import { searchStarcraftTmgLegalFormationOptionsV1 } from
  "../packages/online-agent-session/legal-formation-search-v1.mjs";
import { loadOfficialDevelopmentTrancheSourceLockFixtureV1 } from
  "./support/official-development-tranche-source-lock-fixture-v1.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const argument = (name, fallback) => process.argv.find(a =>
  a.startsWith(`--${name}=`))?.slice(name.length + 3) || fallback;
const output = path.resolve(ROOT, argument("output-dir",
  "build/ticket-24-medic-ground-approach-baseline-v1"));
assert.ok(output.startsWith(`${ROOT}${path.sep}`));
const captured = JSON.parse(await readFile(path.join(ROOT,
  "build/ticket-24-fighting-spirit-v3-legal-ramp-prefix-v3/acceptance-report.json"), "utf8"));
const capturedMap = captured.maps.find(m => m.slug === "fighting-spirit");
const target = { xMilliInches: 10625, yMilliInches: 25375 };
const stages = [];
const timed = async (stage, fn) => {
  const start = performance.now();
  const value = await fn();
  const elapsedMs = Math.round(performance.now() - start);
  stages.push({ stage, elapsedMs });
  console.log(JSON.stringify({ stage, elapsedMs }));
  return value;
};
const binding = createOfficialCompetitiveMapSemanticGeometryBindingV1(raw);
const geometry = compileOfficialCompetitiveMapSemanticRulesGeometryV1({ binding });
const overlay = buildOfficialSemanticRoomTerrainOverlayV1({ binding, geometry,
  overlayCompilerVersion: SEMANTIC_ROOM_OVERLAY_LOCAL_RAMP_CORRIDOR_V3 });
assert.equal(binding.bindingHash, capturedMap.bindingHash);
assert.equal(overlay.receipt.overlayHash, capturedMap.overlayHash);

// Conservative ground-only diagnostic, with exact swept circular clearance.
// Blocking high interiors prevents ground paths tunnelling across a plateau.
const radius = 630;
const clearance = radius + 10;
const rectangles = [
  ...overlay.rows.filter(r => r.terrainKind !== "grass").map(r => r.footprint),
  ...overlay.ledgerRows.filter(r => r.heightTier === "high_ground")
    .map(r => ({ minXMilliInches: Math.round(r.xMin * 1000),
      maxXMilliInches: Math.round(r.xMax * 1000),
      minYMilliInches: Math.round(r.yMin * 1000),
      maxYMilliInches: Math.round(r.yMax * 1000) })),
];
const rectDistance = (p, r) => Math.hypot(
  Math.max(r.minXMilliInches - p.xMilliInches, 0,
    p.xMilliInches - r.maxXMilliInches),
  Math.max(r.minYMilliInches - p.yMilliInches, 0,
    p.yMilliInches - r.maxYMilliInches));
const pointSegmentDistance = (p, a, b) => {
  const dx = b.xMilliInches - a.xMilliInches;
  const dy = b.yMilliInches - a.yMilliInches;
  const ratio = dx || dy ? Math.max(0, Math.min(1,
    ((p.xMilliInches - a.xMilliInches) * dx
      + (p.yMilliInches - a.yMilliInches) * dy) / (dx * dx + dy * dy))) : 0;
  return Math.hypot(p.xMilliInches - a.xMilliInches - ratio * dx,
    p.yMilliInches - a.yMilliInches - ratio * dy);
};
const segmentDistance = (a, b, r) => {
  let lo = 0; let hi = 1; let intersects = true;
  for (const [direction, offset] of [
    [a.xMilliInches - b.xMilliInches, a.xMilliInches - r.minXMilliInches],
    [b.xMilliInches - a.xMilliInches, r.maxXMilliInches - a.xMilliInches],
    [a.yMilliInches - b.yMilliInches, a.yMilliInches - r.minYMilliInches],
    [b.yMilliInches - a.yMilliInches, r.maxYMilliInches - a.yMilliInches],
  ]) {
    if (direction === 0) {
      if (offset < 0) { intersects = false; break; }
      continue;
    }
    const ratio = offset / direction;
    if (direction < 0) lo = Math.max(lo, ratio);
    else hi = Math.min(hi, ratio);
    if (lo > hi) { intersects = false; break; }
  }
  if (intersects) return 0;
  return Math.min(rectDistance(a, r), rectDistance(b, r),
    ...[r.minXMilliInches, r.maxXMilliInches].flatMap(xMilliInches =>
      [r.minYMilliInches, r.maxYMilliInches].map(yMilliInches =>
        pointSegmentDistance({ xMilliInches, yMilliInches }, a, b))));
};
const nearby = (r, a, b = a) => r.minXMilliInches
  <= Math.max(a.xMilliInches, b.xMilliInches) + clearance
  && r.maxXMilliInches >= Math.min(a.xMilliInches, b.xMilliInches) - clearance
  && r.minYMilliInches <= Math.max(a.yMilliInches, b.yMilliInches) + clearance
  && r.maxYMilliInches >= Math.min(a.yMilliInches, b.yMilliInches) - clearance;
const clear = p => rectangles.every(r => !nearby(r, p)
  || rectDistance(p, r) > clearance);
const segmentClear = (a, b) => rectangles.every(r => !nearby(r, a, b)
  || segmentDistance(a, b, r) > clearance);
const pointKey = p => `${p.xMilliInches}:${p.yMilliInches}`;

const topology = await timed("source_bound_ground_topology", () => {
  const nodes = new Map();
  for (let xMilliInches = 1125; xMilliInches < 53000; xMilliInches += 250) {
    for (let yMilliInches = 1125; yMilliInches < 35000; yMilliInches += 250) {
      const p = { xMilliInches, yMilliInches };
      if (clear(p)) nodes.set(pointKey(p), p);
    }
  }
  const connections = p => [...nodes.values()].filter(q =>
    Math.hypot(q.xMilliInches - p.xMilliInches,
      q.yMilliInches - p.yMilliInches) < 1000 && segmentClear(p, q));
  const distances = new Map(); const parents = new Map();
  // Finite grid; a heap stores unequal cardinal/diagonal edge costs.
  const heap = [];
  const push = v => {
    heap.push(v);
    for (let i = heap.length - 1; i > 0;) {
      const p = (i - 1) >> 1;
      if (heap[p].cost <= heap[i].cost) break;
      [heap[p], heap[i]] = [heap[i], heap[p]]; i = p;
    }
  };
  const pop = () => {
    const first = heap[0], last = heap.pop();
    if (heap.length) {
      heap[0] = last;
      for (let i = 0;;) {
        const l = i * 2 + 1, r = l + 1;
        if (l >= heap.length) break;
        const c = r < heap.length && heap[r].cost < heap[l].cost ? r : l;
        if (heap[i].cost <= heap[c].cost) break;
        [heap[c], heap[i]] = [heap[i], heap[c]]; i = c;
      }
    }
    return first;
  };
  for (const p of connections(target)) {
    const cost = Math.hypot(p.xMilliInches - target.xMilliInches,
      p.yMilliInches - target.yMilliInches);
    distances.set(pointKey(p), cost);
    parents.set(pointKey(p), pointKey(p) === pointKey(target) ? null : target);
    push({ point: p, cost });
  }
  while (heap.length) {
    const { point: p, cost } = pop();
    if (cost !== distances.get(pointKey(p))) continue;
    for (const dx of [-250, 0, 250]) for (const dy of [-250, 0, 250]) {
      if (!dx && !dy) continue;
      const q = nodes.get(`${p.xMilliInches + dx}:${p.yMilliInches + dy}`);
      const next = cost + Math.hypot(dx, dy);
      if (!q || next >= (distances.get(pointKey(q)) ?? Infinity)
        || !segmentClear(p, q)) continue;
      distances.set(pointKey(q), next); parents.set(pointKey(q), p);
      push({ point: q, cost: next });
    }
  }
  const starts = [...capturedMap.signedRoomRampPrefix.trace
    .filter(t => t.actionType === "move_approach").map(t => t.modelStart),
  capturedMap.signedRoomRampPrefix.finalModel[0]];
  return starts.map(start => {
    const p = { xMilliInches: Math.round(start.xInches * 1000),
      yMilliInches: Math.round(start.yInches * 1000) };
    const routes = connections(p).filter(q => distances.has(pointKey(q)))
      .map(q => ({ q, cost: distances.get(pointKey(q)) + Math.hypot(
        q.xMilliInches - p.xMilliInches, q.yMilliInches - p.yMilliInches) }))
      .sort((a, b) => a.cost - b.cost);
    const path = [p];
    const visited = new Set();
    for (let q = routes[0]?.q; q; q = parents.get(pointKey(q))) {
      assert.ok(!visited.has(pointKey(q)), "ground diagnostic parent cycle");
      visited.add(pointKey(q)); path.push(q);
    }
    return { start: p, directClear: segmentClear(p, target),
      connected: routes.length > 0,
      boundedGridPathLengthMilliInches: routes[0]?.cost ?? null,
      path, continuousSpaceOptimalityClaimed: false };
  });
});

const source = await timed("load_frozen_source", () =>
  loadOfficialDevelopmentTrancheSourceLockFixtureV1({ root: path.resolve(ROOT, "../..") }));
const seed = await timed("default_source_factory_without_map_audit", () =>
  createOfficialStandardRoomInitialStateAuthorityV1({ dataset: source.dataset,
    snapshot: source.snapshot, serverSeatPlan: ["player1", "player2"].map(seatKey =>
      ({ label: seatKey, seatKey, roleMode: "supervisor", principalType: "human" })) }));
const state = structuredClone(seed.state);
state.board.terrain = structuredClone(overlay.rows);
state.board.specialTerrainAgreement = structuredClone(overlay.agreement);
state.board.accessPoints = overlay.agreement.terrainEntries.flatMap(e =>
  e.accessPoints.map(p => ({ ...p, terrainId: e.terrainId })));
state.officialTerrainHeightTierLedger = { ledgerHash: "unsigned-diagnostic",
  deploymentGeometryBindingHash: state.officialDeploymentGeometryBinding.bindingHash };
state.officialCompetitiveMapRoomFreeze = { overlayReceipt: overlay.receipt,
  terrainHeightTierLedgerHash: "unsigned-diagnostic",
  semanticTerrainCertificateHash: "unsigned-diagnostic",
  semanticTerrainCertificate: { heightTierLedgerRows: overlay.ledgerRows } };
state.phase = "movement"; state.stage = "movement"; state.round = 4;
state.activeSideKey = "player1";
state.phaseFirstActorByRound = { "4:movement": { round: 4, phase: "movement",
  markerHolderSideKey: "player1", chosenFirstActorSideKey: "player1" } };
const actor = state.pieces.find(p => p.id === "player1-medic");
assert.equal(actor.models.length, 3);
actor.isOnField = true; actor.isInReserves = false;
actor.activatedPhases = { movement: false, assault: false, combat: false };
for (const [index, model] of actor.models.entries()) {
  Object.assign(model, capturedMap.signedRoomRampPrefix.finalModel[index],
    { isOnField: true, isDestroyed: false, supportTerrainIds: [], adjacentAccessPointIds: [] });
  const surface = deriveOfficialModelSurfacePlacementV2(state, { pieceId: actor.id, modelId: model.id });
  model.supportTerrainIds = [...surface.supportTerrainIds];
  model.adjacentAccessPointIds = [...surface.adjacentAccessPointIds];
}
const legal = await timed("spatial_enumeration", () =>
  enumerateOfficialSelectedRosterSpatialActionsV1(state, { sideKey: "player1", includeDisabled: true }));
const domain = legal.parameterDomains.find(d => d.actionType === "move" && d.pieceId === actor.id);
assert.ok(domain, JSON.stringify(legal.candidates.filter(c => c.pieceId === actor.id)));
const progress = [];
const solved = await timed("formation_search", () => searchStarcraftTmgLegalFormationOptionsV1({
  state, domain, request: { maximumOptions: 1, maximumCandidateAttempts: 96,
    preferredAnchor: target, formationObjectives: [{ kind: "advance", weight: 1, targetIds: [] }] },
  instantiate: instantiateOfficialSelectedRosterSpatialActionV1,
  observeProgress: p => {
    progress.push(p);
    if (p.stage === "search_completed") console.log(JSON.stringify(p));
  },
}));
const compareReport = argument("compare-report", null);
if (compareReport) {
  const priorPath = path.resolve(ROOT, compareReport);
  assert.ok(priorPath.startsWith(`${ROOT}${path.sep}`));
  const prior = JSON.parse(await readFile(priorPath, "utf8"));
  assert.equal(prior.bindingHash, binding.bindingHash);
  assert.equal(prior.overlayHash, overlay.receipt.overlayHash);
  assert.deepEqual(solved, prior.formation,
    "packing optimization must preserve every option, layout, receipt and rejection");
  stages.push({ stage: "exact_baseline_option_parity", passed: true });
}
const report = { bindingHash: binding.bindingHash, overlayHash: overlay.receipt.overlayHash,
  topology, stages, formation: solved, progress, signedRoomCreated: false,
  providerCalls: 0, trainingTruth: false, harnessLoopUsed: true,
  targetGames: ["starcraft-tmg"], promptPackRoutes: [],
  harnessToolsCalled: ["ground topology diagnostic", "official selected-roster Move", "space.solve_formation"],
  uiTraceEvidence: null, agentDecisionEvidence: null, memoryTraceEvidence: null,
  trainingTraceCandidates: [], rollbackOrDemotionRules: ["different source", "Rule rejection", "different option semantics"],
  userVisibleChecks: ["captured three-model coordinates and solver timing; no new Web acceptance"] };
await mkdir(output, { recursive: true });
await writeFile(path.join(output, "diagnostic-report.json"), `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify({ output, stages, topology: topology.map(({ path: _path, ...r }) => r),
  optionCount: solved.optionCount, failures: solved.failureCounts }));
assert.ok(stages.find(s => s.stage === "formation_search").elapsedMs
  < Number(argument("max-search-ms", "15000")), "captured Medic search exceeds focused latency budget");
