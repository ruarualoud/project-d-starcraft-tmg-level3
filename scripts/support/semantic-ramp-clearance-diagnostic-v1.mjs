// Ticket 24 / Slice 254-R8-16 — offline candidate-path diagnostic.
// This is not Rules authority: a successful grid route MUST be checked by the
// official Special Terrain kernel/executor, then the signed Room. A failed
// 0.25in grid search is not a continuous-space impossibility certificate.
import { deriveOfficialSemanticSurfaceSupportV1 } from
  "../../packages/rule-atoms/official-semantic-surface-support-v1.mjs";
import { createOfficialPhysicalFootprintV1,
  evaluateOfficialSweptPhysicalFootprintCollisionV1 } from
  "../../packages/rule-atoms/official-model-base-geometry-rules-kernel-v1.mjs";

const STEP = 250;
const TOLERANCE = 10;
const milli = (value) => Math.round(Number(value) * 1000);
const key = (column, row) => `${column}:${row}`;
const unpack = (value) => value.split(":").map(Number);
const pointRectDistance = (x, y, rect) => Math.hypot(
  Math.max(rect.minXMilliInches - x, 0, x - rect.maxXMilliInches),
  Math.max(rect.minYMilliInches - y, 0, y - rect.maxYMilliInches));
const inRect = (x, y, rect) => x >= rect.minXMilliInches
  && x <= rect.maxXMilliInches && y >= rect.minYMilliInches
  && y <= rect.maxYMilliInches;
const segmentIntersectsRect = (a, b, rect) => {
  let entry = 0;
  let exit = 1;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  for (const [p, q] of [
    [-dx, a.x - rect.minXMilliInches],
    [dx, rect.maxXMilliInches - a.x],
    [-dy, a.y - rect.minYMilliInches],
    [dy, rect.maxYMilliInches - a.y],
  ]) {
    if (p === 0) {
      if (q < 0) return false;
      continue;
    }
    const ratio = q / p;
    if (p < 0) entry = Math.max(entry, ratio);
    else exit = Math.min(exit, ratio);
    if (entry > exit) return false;
  }
  return true;
};
const inchesRectToMilli = (rect) => ({
  minXMilliInches: milli(rect.xMin), maxXMilliInches: milli(rect.xMax),
  minYMilliInches: milli(rect.yMin), maxYMilliInches: milli(rect.yMax),
});

function highCellIndex(region, step) {
  const cells = new Set();
  const centreOffset = Math.round(step / 2);
  for (const rect of region.footprintCells) {
    // Index the query grid's actual integer centres, not source-cell origins.
    // A fine rectangle may start halfway through a coarser query cell; keys
    // derived from its origin would be fractional and never match that query.
    const firstColumn = Math.ceil((rect.minXMilliInches - centreOffset) / step);
    const lastColumn = Math.floor((rect.maxXMilliInches - centreOffset) / step);
    const firstRow = Math.ceil((rect.minYMilliInches - centreOffset) / step);
    const lastRow = Math.floor((rect.maxYMilliInches - centreOffset) / step);
    for (let column = firstColumn; column <= lastColumn; column += 1) {
      for (let row = firstRow; row <= lastRow; row += 1) {
        cells.add(key(column, row));
      }
    }
  }
  return cells;
}

function compressPath(points) {
  return points.filter((point, index) => index === 0
    || index === points.length - 1
    || point.elevation !== points[index - 1].elevation
    || point.elevation !== points[index + 1].elevation
    || (point.xMilliInches - points[index - 1].xMilliInches)
        * (points[index + 1].yMilliInches - point.yMilliInches)
      !== (point.yMilliInches - points[index - 1].yMilliInches)
        * (points[index + 1].xMilliInches - point.xMilliInches));
}

function minHeap() {
  const values = [];
  const less = (left, right) => left.distance < right.distance
    || left.distance === right.distance && left.id < right.id;
  return {
    push(value) {
      values.push(value);
      for (let index = values.length - 1; index > 0;) {
        const parent = Math.floor((index - 1) / 2);
        if (!less(values[index], values[parent])) break;
        [values[index], values[parent]] = [values[parent], values[index]];
        index = parent;
      }
    },
    pop() {
      if (!values.length) return null;
      const first = values[0];
      const last = values.pop();
      if (values.length) {
        values[0] = last;
        for (let index = 0;;) {
          const left = index * 2 + 1;
          const right = left + 1;
          if (left >= values.length) break;
          const child = right < values.length && less(values[right], values[left])
            ? right : left;
          if (!less(values[child], values[index])) break;
          [values[index], values[child]] = [values[child], values[index]];
          index = child;
        }
      }
      return first;
    },
    get length() { return values.length; },
  };
}

export function diagnoseSemanticRampClearanceV1(input = {}) {
  const { binding, geometry, overlay, gate } = input;
  const radius = Number(input.baseRadiusMilliInches);
  const step = Number(input.cellResolutionMilliInches || STEP);
  if (!binding || !geometry || !overlay || !gate
    || !Number.isSafeInteger(radius) || radius <= 0
    || ![125, STEP].includes(step)) {
    throw new Error("SEMANTIC_RAMP_CLEARANCE_INPUT_INVALID");
  }
  const offsets = [[step, 0], [-step, 0], [0, step], [0, -step],
    [step, step], [step, -step], [-step, step], [-step, -step]];
  const sourceRamp = binding.regions.find((region) => (
    region.regionId === gate.sourceRampRegionId));
  const highRegion = geometry.regions.find((region) => (
    region.regionId === gate.regionId));
  if (sourceRamp?.geometry?.kind !== "connector"
    || sourceRamp.linkedRegionId !== gate.regionId || !highRegion) {
    throw new Error(`SEMANTIC_RAMP_CLEARANCE_SOURCE_INVALID:${gate.accessPointId}`);
  }
  // Authoring does not define path[0] as the high endpoint. The Rules
  // compiler resolves the ordered ground→high approach against linked
  // high-ground cells; use that same orientation for the clearance search.
  const compiledAccess = highRegion.accessPoints?.find((entry) => (
    entry.accessPointId === gate.accessPointId
      && entry.sourceRampRegionId === sourceRamp.regionId));
  const [groundEndpoint, highEndpoint] =
    compiledAccess?.groundApproachPathMilli || [];
  if (!groundEndpoint || !highEndpoint) {
    throw new Error(`SEMANTIC_RAMP_CLEARANCE_APPROACH_MISSING:${gate.accessPointId}`);
  }
  const highMouth = { x: highEndpoint.xMilliInches,
    y: highEndpoint.yMilliInches };
  const groundMouth = { x: groundEndpoint.xMilliInches,
    y: groundEndpoint.yMilliInches };
  const gateRect = inchesRectToMilli(gate.gateFootprint);
  const accessRect = inchesRectToMilli(gate.accessPointFootprint);
  const highCells = highCellIndex(highRegion, step);
  const highContains = (x, y) => highCells.has(key(
    Math.floor(x / step), Math.floor(y / step)));
  const margin = Number(input.localMarginMilliInches || 6500);
  const bounds = {
    minX: Math.max(radius, Math.floor((Math.min(groundMouth.x,
      highMouth.x, gateRect.minXMilliInches) - margin) / step) * step),
    maxX: Math.min(milli(binding.battlefield.widthInches) - radius,
      Math.ceil((Math.max(groundMouth.x, highMouth.x,
        gateRect.maxXMilliInches) + margin) / step) * step),
    minY: Math.max(radius, Math.floor((Math.min(groundMouth.y,
      highMouth.y, gateRect.minYMilliInches) - margin) / step) * step),
    maxY: Math.min(milli(binding.battlefield.heightInches) - radius,
      Math.ceil((Math.max(groundMouth.y, highMouth.y,
        gateRect.maxYMilliInches) + margin) / step) * step),
  };
  const nearBounds = (rect) => rect.maxXMilliInches >= bounds.minX - radius
    && rect.minXMilliInches <= bounds.maxX + radius
    && rect.maxYMilliInches >= bounds.minY - radius
    && rect.minYMilliInches <= bounds.maxY + radius;
  const physical = overlay.rows.filter((row) => row.isRemoved !== true
    && row.terrainKind !== "grass" && nearBounds(row.footprint));
  const movementBlockers = physical.filter((row) => row.terrainKind === "impassable"
    || (row.terrainKind === "ordinary" && row.size >= 2
      && !row.accessPoints?.length));
  // A ground model whose base already touches a standable elevated piece
  // derives high/mid support in the product engagement graph. Centre-only
  // exclusion from the authored high polygon produced false ground starts.
  const elevatedSurfaces = physical.filter((row) => (
    row.elevationSurface === true && Number(row.size) >= 1));
  const groundBaseClear = (x, y) => elevatedSurfaces.every((piece) => (
    pointRectDistance(x, y, piece.footprint) > radius + TOLERANCE));
  const gatePiece = elevatedSurfaces.find((piece) => (
    piece.id === gate.gatePieceId));
  if (!gatePiece) {
    throw new Error(`SEMANTIC_RAMP_CLEARANCE_GATE_SURFACE_MISSING:${gate.accessPointId}`);
  }
  const touchesGate = (x, y) => pointRectDistance(
    x, y, gatePiece.footprint) <= radius + TOLERANCE;
  // Same geometry interface as the product, but with a deliberately
  // non-authoritative local certificate shell. The actual Room freeze is
  // still required before any route can become a game action.
  const diagnosticState = {
    officialDeploymentGeometryBinding: { bindingHash: "offline-diagnostic" },
    officialTerrainHeightTierLedger: { ledgerHash: "offline-diagnostic",
      deploymentGeometryBindingHash: "offline-diagnostic" },
    officialCompetitiveMapRoomFreeze: {
      overlayReceipt: overlay.receipt,
      terrainHeightTierLedgerHash: "offline-diagnostic",
      semanticTerrainCertificateHash: "offline-diagnostic",
      semanticTerrainCertificate: { heightTierLedgerRows: overlay.ledgerRows },
    },
    board: { terrain: overlay.rows },
  };
  const fullySupportedHighLanding = (x, y) => (
    deriveOfficialSemanticSurfaceSupportV1(diagnosticState, {
      shape: "round", center: { xMilliInches: x, yMilliInches: y },
      radiusMilliInches: radius,
    })?.elevation === "high");
  const gridMinX = Math.ceil((bounds.minX - step / 2) / step);
  const gridMaxX = Math.floor((bounds.maxX - step / 2) / step);
  const gridMinY = Math.ceil((bounds.minY - step / 2) / step);
  const gridMaxY = Math.floor((bounds.maxY - step / 2) / step);
  // Rules plans require integer milli-inch positions. An odd 125-milli
  // diagnostic cell formerly emitted *.5 positions while advertising a
  // supported denominator. Search the rounded grid itself, not a path
  // snapped after collision/support checks. Default 250 centres are unchanged.
  const centre = (column, row) => ({ x: Math.round(column * step + step / 2),
    y: Math.round(row * step + step / 2) });
  const openCache = new Map();
  const open = (column, row) => {
    const id = key(column, row);
    if (!openCache.has(id)) {
      const { x, y } = centre(column, row);
      openCache.set(id, column >= gridMinX && column <= gridMaxX
        && row >= gridMinY && row <= gridMaxY
        && movementBlockers.every((blocker) => (
          pointRectDistance(x, y, blocker.footprint) > radius + TOLERANCE)));
    }
    return openCache.get(id);
  };
  const edgeOpen = (aColumn, aRow, bColumn, bRow) => {
    if (!open(bColumn, bRow)) return false;
    const a = centre(aColumn, aRow); const b = centre(bColumn, bRow);
    return [0.25, 0.5, 0.75].every((ratio) => movementBlockers.every(
      (blocker) => pointRectDistance(a.x + (b.x - a.x) * ratio,
        a.y + (b.y - a.y) * ratio, blocker.footprint)
          > radius + TOLERANCE));
  };
  const allHighLandings = [];
  const gateNodes = [];
  const groundSeeds = [];
  for (let column = gridMinX; column <= gridMaxX; column += 1) {
    for (let row = gridMinY; row <= gridMaxY; row += 1) {
      if (!open(column, row)) continue;
      const { x, y } = centre(column, row);
      const id = key(column, row);
      const atGate = touchesGate(x, y) && inRect(x, y, accessRect);
      if (atGate) gateNodes.push(id);
      if (!highContains(x, y) && groundBaseClear(x, y)
        && Math.hypot(x - groundMouth.x, y - groundMouth.y) <= 1500) {
        groundSeeds.push(id);
      }
      if (highContains(x, y) && physical.every((piece) => (
        pointRectDistance(x, y, piece.footprint) > radius + TOLERANCE))
        && fullySupportedHighLanding(x, y)) {
        allHighLandings.push(id);
      }
    }
  }
  groundSeeds.sort((left, right) => {
    const a = centre(...unpack(left)); const b = centre(...unpack(right));
    return Math.hypot(a.x - groundMouth.x, a.y - groundMouth.y)
      - Math.hypot(b.x - groundMouth.x, b.y - groundMouth.y);
  });
  const limitedSeeds = groundSeeds.slice(0, 16);
  const flood = (seeds, allowed) => {
    const queue = seeds.filter((id) => {
      const [column, row] = unpack(id);
      const { x, y } = centre(column, row);
      return open(column, row) && allowed(x, y);
    });
    const parent = new Map(queue.map((id) => [id, null]));
    for (let head = 0; head < queue.length; head += 1) {
      const [column, row] = unpack(queue[head]);
      for (const [dx, dy] of offsets) {
        const nextColumn = column + dx / step;
        const nextRow = row + dy / step;
        const nextId = key(nextColumn, nextRow);
        if (parent.has(nextId) || !edgeOpen(column, row, nextColumn, nextRow)) {
          continue;
        }
        const { x, y } = centre(nextColumn, nextRow);
        if (!allowed(x, y)) continue;
        parent.set(nextId, queue[head]); queue.push(nextId);
      }
    }
    return { parent, queue };
  };
  const ground = flood(limitedSeeds, (x, y) => (
    !highContains(x, y) && groundBaseClear(x, y)));
  const gateSet = new Set(gateNodes);
  const entryGroundByGate = new Map();
  for (const groundId of ground.queue) {
    const [column, row] = unpack(groundId);
    const from = centre(column, row);
    for (const [dx, dy] of offsets) {
      const nextColumn = column + dx / step;
      const nextRow = row + dy / step;
      const gateId = key(nextColumn, nextRow);
      if (!gateSet.has(gateId)
        || !edgeOpen(column, row, nextColumn, nextRow)
        || !segmentIntersectsRect(from, centre(nextColumn, nextRow), accessRect)) {
        continue;
      }
      const prior = entryGroundByGate.get(gateId);
      const gateCentre = centre(nextColumn, nextRow);
      const candidateDistance = Math.hypot(from.x - gateCentre.x,
        from.y - gateCentre.y);
      if (prior) {
        const priorCentre = centre(...unpack(prior));
        const priorDistance = Math.hypot(priorCentre.x - gateCentre.x,
          priorCentre.y - gateCentre.y);
        if (priorDistance < candidateDistance
          || priorDistance === candidateDistance && prior < groundId) continue;
      }
      entryGroundByGate.set(gateId, groundId);
    }
  }
  // A whole ground base must be clear of the elevated surface, while the
  // centre's transition segment must cross its declared access footprint.
  // Those conditions can leave a contact band wider than one grid step.
  // Only if ordinary adjacent transitions found none, propose bounded longer
  // crossings; never erase that band from terrain or relax the Rules gate.
  let contactBandBridgeUsed = false;
  if (entryGroundByGate.size === 0 && ground.queue.length && gateNodes.length) {
    const blockers = movementBlockers.map(piece => {
      const rect = piece.footprint;
      return createOfficialPhysicalFootprintV1({ objectId: piece.id,
        shape: "rectangle", widthMilliInches: rect.maxXMilliInches - rect.minXMilliInches,
        depthMilliInches: rect.maxYMilliInches - rect.minYMilliInches,
        center: { xMilliInches: Math.round((rect.minXMilliInches + rect.maxXMilliInches) / 2),
          yMilliInches: Math.round((rect.minYMilliInches + rect.maxYMilliInches) / 2) } });
    });
    const baseCache = new Map();
    const baseAt = id => {
      if (!baseCache.has(id)) {
        const point = centre(...unpack(id));
        baseCache.set(id, createOfficialPhysicalFootprintV1({ objectId: `contact-${id}`,
          shape: "round", widthMilliInches: (radius + TOLERANCE) * 2,
          depthMilliInches: (radius + TOLERANCE) * 2,
          center: { xMilliInches: point.x, yMilliInches: point.y } }));
      }
      return baseCache.get(id);
    };
    const maximumSteps = Math.ceil((radius + 2 * step) / step);
    for (const groundId of ground.queue) {
      const [column, row] = unpack(groundId);
      const from = centre(column, row);
      if (pointRectDistance(from.x, from.y, accessRect) > radius + 2 * step) continue;
      for (let steps = 2; steps <= maximumSteps; steps += 1) {
        for (const [dx, dy] of offsets) {
          const nextColumn = column + dx / step * steps;
          const nextRow = row + dy / step * steps;
          const gateId = key(nextColumn, nextRow);
          if (!gateSet.has(gateId)) continue;
          const to = centre(nextColumn, nextRow);
          if (!segmentIntersectsRect(from, to, accessRect)
            || blockers.some(blocker => evaluateOfficialSweptPhysicalFootprintCollisionV1({
              movingStart: baseAt(groundId), movingEnd: baseAt(gateId), blocker }).collides)) continue;
          const prior = entryGroundByGate.get(gateId);
          const priorCentre = prior ? centre(...unpack(prior)) : null;
          const distance = Math.hypot(from.x - to.x, from.y - to.y);
          const priorDistance = priorCentre
            ? Math.hypot(priorCentre.x - to.x, priorCentre.y - to.y) : Infinity;
          if (priorDistance < distance || priorDistance === distance && prior < groundId) continue;
          entryGroundByGate.set(gateId, groundId);
          contactBandBridgeUsed = true;
        }
      }
    }
  }
  const reachableGateNodes = [...entryGroundByGate.keys()];
  const high = (() => {
    const heap = minHeap();
    const distance = new Map();
    const parent = new Map();
    const sourceGate = new Map();
    const queue = [];
    for (const gateId of reachableGateNodes) {
      const groundId = entryGroundByGate.get(gateId);
      const a = centre(...unpack(groundId));
      const b = centre(...unpack(gateId));
      const cost = Math.hypot(a.x - b.x, a.y - b.y);
      if (cost >= (distance.get(gateId) ?? Infinity)) continue;
      distance.set(gateId, cost); parent.set(gateId, null);
      sourceGate.set(gateId, gateId);
      heap.push({ id: gateId, distance: cost });
    }
    while (heap.length) {
      const current = heap.pop();
      if (current.distance !== distance.get(current.id)) continue;
      queue.push(current.id);
      const [column, row] = unpack(current.id);
      for (const [dx, dy] of offsets) {
        const nextColumn = column + dx / step;
        const nextRow = row + dy / step;
        if (!edgeOpen(column, row, nextColumn, nextRow)) continue;
        const { x, y } = centre(nextColumn, nextRow);
        if (!highContains(x, y) && !touchesGate(x, y)) continue;
        const nextId = key(nextColumn, nextRow);
        const nextDistance = current.distance + Math.hypot(dx, dy);
        if (nextDistance >= (distance.get(nextId) ?? Infinity)) continue;
        distance.set(nextId, nextDistance);
        parent.set(nextId, current.id);
        sourceGate.set(nextId, sourceGate.get(current.id));
        heap.push({ id: nextId, distance: nextDistance });
      }
    }
    return { queue, parent, distance, sourceGate };
  })();
  const highLandingSet = new Set(allHighLandings);
  const reachedHighLandings = high.queue.filter((id) => highLandingSet.has(id));
  const nearest = reachedHighLandings.sort((left, right) => {
    const a = centre(...unpack(left)); const b = centre(...unpack(right));
    return high.distance.get(left) - high.distance.get(right)
      || Math.hypot(a.x - highMouth.x, a.y - highMouth.y)
        - Math.hypot(b.x - highMouth.x, b.y - highMouth.y);
  })[0];
  const route = nearest ? (() => {
    const highReversed = [];
    for (let id = nearest; id !== null; id = high.parent.get(id)) {
      highReversed.push(id);
    }
    const highIds = highReversed.reverse();
    const entryGateId = high.sourceGate.get(nearest);
    const groundIds = [entryGroundByGate.get(entryGateId)];
    const points = [...groundIds
      .map((id) => ({ id, elevation: "ground" })),
      ...highIds.map((id) => ({ id, elevation: "high" }))]
      .map(({ id, elevation }) => {
        const { x, y } = centre(...unpack(id));
        return { xMilliInches: x, yMilliInches: y, elevation };
      });
    const proposedPath = compressPath(points);
    const transitionIndex = proposedPath.findIndex((point) => (
      point.elevation === "high")) - 1;
    return { gatePoint: centre(...unpack(entryGateId)),
      landingPoint: centre(...unpack(nearest)),
      transitionIndex, proposedPath,
      routeSelectionPolicy: contactBandBridgeUsed
        ? "exact_swept_contact_band_crossing_then_full_base_landing_v1"
        : "shortest_local_ground_to_full_base_high_landing_v2",
      groundStartReachableFromAuthoredMouth: ground.parent.has(groundIds[0]),
      gridTravelMilliInches: Math.ceil(high.distance.get(nearest)),
      groundBaseClearOfElevatedSurfaces: groundIds.every((id) => {
        const { x, y } = centre(...unpack(id));
        return groundBaseClear(x, y);
      }),
      rulesPlanPointDenominatorSupported: proposedPath.length >= 2
        && proposedPath.length <= 64 && transitionIndex >= 0
        && proposedPath.every(point => Number.isSafeInteger(point.xMilliInches)
          && Number.isSafeInteger(point.yMilliInches)) };
  })() : null;
  const nearMouthBlockers = movementBlockers.map((piece) => ({
    terrainId: piece.id,
    distanceMilliInches: Math.round(pointRectDistance(highMouth.x,
      highMouth.y, piece.footprint)),
  })).sort((left, right) => left.distanceMilliInches
    - right.distanceMilliInches || left.terrainId.localeCompare(right.terrainId))
    .slice(0, 8);
  return { schema: "ticket24_semantic_ramp_clearance_diagnostic_v1",
    accessPointId: gate.accessPointId, sourceRampRegionId: gate.sourceRampRegionId,
    highRegionId: gate.regionId, baseRadiusMilliInches: radius,
    cellResolutionMilliInches: step, localBoundsMilliInches: bounds,
    groundMouthMilliInches: groundMouth, highMouthMilliInches: highMouth,
    groundSeedCount: limitedSeeds.length, gateNodeCount: gateNodes.length,
    ...(contactBandBridgeUsed ? { contactBandBridgeUsed: true,
      transitionCollisionPrecision: "official_exact_complete_base_sweep" } : {}),
    reachableGateNodeCount: reachableGateNodes.length,
    highLandingNodeCount: allHighLandings.length,
    reachableHighLandingNodeCount: reachedHighLandings.length,
    nearestHighMouthBlockers: nearMouthBlockers,
    ...(input.includeDiagnosticNodes === true ? {
      diagnosticNodes: {
        reachableGateCentresMilliInches: reachableGateNodes.map((id) => (
          centre(...unpack(id)))),
        highLandingCentresMilliInches: allHighLandings.map((id) => (
          centre(...unpack(id)))),
      },
    } : {}),
    route, routeStatus: route ? "grid_witness_requires_rules"
      : "no_bounded_grid_witness_not_continuous_impossibility",
    officialRulesApplied: false, formalRoomAccepted: false,
    artAlignmentReviewed: false, trainingTruth: false };
}
