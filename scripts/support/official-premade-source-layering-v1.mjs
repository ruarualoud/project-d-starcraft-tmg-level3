// Offline source envelopes may overlap when one visible object sits on another.
// This records source occlusion only: no Size, elevation, support or legal setup.
const pairKey = (ids) => [...ids].sort().join(" × ");
const fail = (code) => { throw new Error(code); };

export function classifyOfficialPremadeSourceLayeringV1({ instanceIds,
  sourceLayerRelationships = [], overlaps, instanceAreas, areaTolerance = 0 }) {
  const ids = new Set(instanceIds);
  if (ids.size !== instanceIds.length || !Array.isArray(sourceLayerRelationships)
    || !Array.isArray(overlaps) || !Number.isFinite(areaTolerance) || areaTolerance < 0) {
    fail("OFFICIAL_SOURCE_LAYERING_INPUT_INVALID");
  }
  const relationships = new Map(); const graph = new Map();
  for (const relation of sourceLayerRelationships) {
    if (!relation || relation.kind !== "observed_source_overlay"
      || relation.coverage !== "overlay_fully_within_underlay"
      || !ids.has(relation.underlayInstanceId) || !ids.has(relation.overlayInstanceId)
      || relation.underlayInstanceId === relation.overlayInstanceId
      || typeof relation.evidence !== "string" || !relation.evidence.trim()) {
      fail("OFFICIAL_SOURCE_LAYERING_RELATION_INVALID");
    }
    const key = pairKey([relation.underlayInstanceId, relation.overlayInstanceId]);
    if (relationships.has(key)) fail("OFFICIAL_SOURCE_LAYERING_DUPLICATE_PAIR");
    relationships.set(key, relation);
    const edges = graph.get(relation.underlayInstanceId) || [];
    edges.push(relation.overlayInstanceId); graph.set(relation.underlayInstanceId, edges);
  }
  const visiting = new Set(); const visited = new Set();
  const visit = (id) => {
    if (visiting.has(id)) fail("OFFICIAL_SOURCE_LAYERING_CYCLE");
    if (visited.has(id)) return;
    visiting.add(id);
    for (const next of graph.get(id) || []) visit(next);
    visiting.delete(id); visited.add(id);
  };
  for (const id of ids) visit(id);

  const measured = new Map();
  for (const overlap of overlaps) {
    if (!Array.isArray(overlap.instances) || overlap.instances.length !== 2
      || overlap.instances.some(id => !ids.has(id))
      || !Number.isFinite(overlap.amount) || overlap.amount <= 0) {
      fail("OFFICIAL_SOURCE_LAYERING_MEASUREMENT_INVALID");
    }
    const key = pairKey(overlap.instances);
    measured.set(key, (measured.get(key) || 0) + overlap.amount);
  }
  const declaredOverlaps = [];
  for (const [key, relation] of relationships) {
    const overlayArea = instanceAreas[relation.overlayInstanceId];
    const amount = measured.get(key) || 0;
    const contained = Number.isFinite(overlayArea) && overlayArea > 0 && amount > 0
      && Math.abs(amount - overlayArea) <= areaTolerance;
    declaredOverlaps.push({ ...relation, measuredOverlap: amount, overlayArea,
      overlayCompletelyContained: contained, passed: contained });
  }
  const unexpectedOverlaps = [...measured].filter(([key]) => !relationships.has(key))
    .map(([pair, amount]) => ({ pair, amount }));
  return { schema: "starcraft_tmg_official_source_layering_verification_v1",
    version: "1.0.0", declaredOverlaps, unexpectedOverlaps, areaTolerance,
    sourceLayeringChecksPassed: unexpectedOverlaps.length === 0
      && declaredOverlaps.every(row => row.passed),
    footprintsChanged: false, scope: "source_occlusion_not_gameplay_layering",
    runtimeLayeringValidated: false, rulesAuthorityGranted: false,
    roomAdmitted: false, trainingTruth: false };
}
