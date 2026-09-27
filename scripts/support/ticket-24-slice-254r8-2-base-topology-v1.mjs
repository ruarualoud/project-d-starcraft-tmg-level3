// Ticket 24 / Slice 254-R8 (2026-09-24 revision) — base-aware topology and
// player-swap fairness evaluation over the compiled cell geometry.
//
// Implements the frozen acceptance matrix
// (docs/ticket-24-slice-254r8-base-aware-topology-fairness-acceptance-v1-2026-09-24.md):
//
//   - movement profiles per official 4.6: ground_size2 (gap >= 1.0in),
//     ground_size3plus (gap >= 3.0in); transit clearance and physical
//     ending-fit are evaluated separately; flying transit/landing is a
//     distinct profile (transit ignores terrain, landing must fit);
//   - a topology graph per map variant: both deployment/entry regions,
//     required scoring zones, per-profile shortest and alternate routes,
//     bottleneck widths, LoS exposure and cover share;
//   - the player-perspective fairness signature, computed for BOTH sides
//     (the swap comparison for neutral objectives) with the frozen advisory
//     ranges recorded as diagnostics, never as invented legality.
//
// Deterministic, offline, no Provider calls, no runtime pixel inference.

const GRID_STEP_INCHES = 0.5;
const ENTRY_RADIUS_INCHES = 3;
const REFERENCE_SPEED_INCHES_PER_TURN = 5; // frozen assumption (matrix §4)
const COVER_RADIUS_INCHES = 3;

export const BASE_AWARE_PROFILES = Object.freeze([
  Object.freeze({ profileId: "ground_size2", transitClearanceInches: 1.0,
    sizeCategory: "size_2_or_lower",
    rule: "official 4.6: Size 2 or lower may pass through gaps at least 1 inch wide" }),
  Object.freeze({ profileId: "ground_size3plus", transitClearanceInches: 3.0,
    sizeCategory: "size_3_or_larger",
    rule: "official 4.6: Size 3 or larger requires a gap at least 3 inches wide" }),
]);

const BASE_PHYSICAL_FIT = Object.freeze([
  Object.freeze({ baseId: "round_32mm", shape: "round",
    endingRadiusInches: 32 / 25.4 / 2 }),
  Object.freeze({ baseId: "round_40mm", shape: "round",
    endingRadiusInches: 40 / 25.4 / 2 }),
  Object.freeze({ baseId: "round_50mm", shape: "round",
    endingRadiusInches: 50 / 25.4 / 2 }),
  Object.freeze({ baseId: "round_80mm", shape: "round",
    endingRadiusInches: 80 / 25.4 / 2 }),
  Object.freeze({ baseId: "rectangle_40x100mm", shape: "rectangle",
    endingRadiusInches: 40 / 25.4 / 2,
    note: "straight stance on the 40mm narrow side; rotation/facing is a roster-level placement decision, recorded not guessed" }),
]);

function fixed(value) { return Number(Number(value).toFixed(3)); }

// ── Grid + free-space model ───────────────────────────────────────────────

function blockerRects(geometry) {
  return geometry.regions.filter((region) => (
    region.rulesClassification.terrainKind === "impassable"
      || region.rulesClassification.standableHorizontalSurface))
    .flatMap((region) => region.footprintCells.map((cell) => ({
      xMin: cell.minXMilliInches / 1000, xMax: cell.maxXMilliInches / 1000,
      yMin: cell.minYMilliInches / 1000, yMax: cell.maxYMilliInches / 1000 })));
}
function softTerrainRects(geometry) {
  return geometry.regions.filter((region) => (
    ["grass_sight", "ordinary_cover"].includes(region.semanticClass)))
    .flatMap((region) => region.footprintCells.map((cell) => ({
      xMin: cell.minXMilliInches / 1000, xMax: cell.maxXMilliInches / 1000,
      yMin: cell.minYMilliInches / 1000, yMax: cell.maxYMilliInches / 1000 })));
}
function pointRectDistance(x, y, rect) {
  const cx = Math.max(rect.xMin, Math.min(x, rect.xMax));
  const cy = Math.max(rect.yMin, Math.min(y, rect.yMax));
  return Math.hypot(x - cx, y - cy);
}
function segmentIntersectsRect(a, b, rect) {
  const dx = b.x - a.x; const dy = b.y - a.y;
  let minimum = 0; let maximum = 1;
  for (const [direction, offset] of [
    [-dx, a.x - rect.xMin], [dx, rect.xMax - a.x],
    [-dy, a.y - rect.yMin], [dy, rect.yMax - a.y],
  ]) {
    if (direction === 0) { if (offset < 0) return false; continue; }
    const ratio = offset / direction;
    if (direction < 0) minimum = Math.max(minimum, ratio);
    else maximum = Math.min(maximum, ratio);
    if (minimum > maximum) return false;
  }
  return maximum >= 0 && minimum <= 1;
}
function pointSegmentDistance(point, a, b) {
  const dx = b.x - a.x; const dy = b.y - a.y;
  const denominator = dx * dx + dy * dy;
  const t = denominator === 0 ? 0 : Math.max(0, Math.min(1,
    ((point.x - a.x) * dx + (point.y - a.y) * dy) / denominator));
  return Math.hypot(point.x - (a.x + t * dx),
    point.y - (a.y + t * dy));
}
function segmentRectDistance(a, b, rect) {
  if (segmentIntersectsRect(a, b, rect)) return 0;
  const corners = [
    { x: rect.xMin, y: rect.yMin }, { x: rect.xMax, y: rect.yMin },
    { x: rect.xMax, y: rect.yMax }, { x: rect.xMin, y: rect.yMax },
  ];
  return Math.min(pointRectDistance(a.x, a.y, rect),
    pointRectDistance(b.x, b.y, rect),
    ...corners.map((corner) => pointSegmentDistance(corner, a, b)));
}

export function buildFreeSpaceModel(geometry) {
  const battlefield = geometry.battlefield;
  const blockers = blockerRects(geometry);
  const soft = softTerrainRects(geometry);
  // Ramp portals: a standable region may be entered or crossed only through
  // its declared access points (official 4.6 + access-point semantics).
  // Each access point's ground-side landing is the footprint centre snapped
  // to its groundApproachPath[0]; crossing the top costs the footprint-pair
  // distance plus a small penalty. Landing positions must still physically
  // fit (checked by the ending-fit predicate).
  const portals = geometry.regions.filter((region) => (
    region.semanticClass === "standable_high_ground"
      && (region.accessPoints || []).length > 0)).map((region) => ({
    regionId: region.regionId,
    landings: region.accessPoints.map((accessPoint) => ({
      rect: { xMin: accessPoint.footprint.minXMilliInches / 1000,
        xMax: accessPoint.footprint.maxXMilliInches / 1000,
        yMin: accessPoint.footprint.minYMilliInches / 1000,
        yMax: accessPoint.footprint.maxYMilliInches / 1000 },
      x: (accessPoint.footprint.minXMilliInches
          + accessPoint.footprint.maxXMilliInches) / 2000,
      y: (accessPoint.footprint.minYMilliInches
          + accessPoint.footprint.maxYMilliInches) / 2000,
      // Declared gate width (inches) from the connector's authored
      // widthNormalized — used by the profile clearance check in bfsPath
      // (official 4.6). The footprint's own min-dimension is NOT the width
      // for short connectors (it measures path length), so the declared
      // width rides the access point directly.
      gateWidthInches: accessPoint.gateWidthMilliInches != null
        ? accessPoint.gateWidthMilliInches / 1000
        : Math.min(
          (accessPoint.footprint.maxXMilliInches
            - accessPoint.footprint.minXMilliInches) / 1000,
          (accessPoint.footprint.maxYMilliInches
            - accessPoint.footprint.minYMilliInches) / 1000),
    })),
  }));
  const xs = []; const ys = [];
  for (let v = GRID_STEP_INCHES; v <= battlefield.widthInches - GRID_STEP_INCHES + 0.001;
    v += GRID_STEP_INCHES) xs.push(fixed(v));
  for (let v = GRID_STEP_INCHES; v <= battlefield.heightInches - GRID_STEP_INCHES + 0.001;
    v += GRID_STEP_INCHES) ys.push(fixed(v));
  const width = xs.length; const height = ys.length;
  const inflated = (clearance) => blockers.map((rect) => ({
    xMin: rect.xMin - clearance / 2, xMax: rect.xMax + clearance / 2,
    yMin: rect.yMin - clearance / 2, yMax: rect.yMax + clearance / 2 }));
  const passableCache = new Map();
  const passable = (clearance) => {
    const key = String(clearance);
    if (passableCache.has(key)) return passableCache.get(key);
    const rects = inflated(clearance);
    const grid = new Uint8Array(width * height);
    for (let iy = 0; iy < height; iy += 1) {
      for (let ix = 0; ix < width; ix += 1) {
        const x = xs[ix]; const y = ys[iy];
        if (!rects.some((rect) => x >= rect.xMin && x <= rect.xMax
          && y >= rect.yMin && y <= rect.yMax)) {
          grid[iy * width + ix] = 1;
          continue;
        }
        // Gap-rule boundary fix (2026-09-25): pure inflation reads an exactly
        // 3.0in legal gap as zero-width (blocked), because its centreline
        // sits exactly clearance/2 from both walls. Instrument defect proven
        // against real geometry on Lost Temple (art-true diagonal channel,
        // analytic spine 3.1-3.8in, read as blocked). A cell inside an
        // inflated rect is still free when it is outside every RAW blocker
        // and the analytic corridor width at the cell (2 x nearest-blocker
        // distance) meets the clearance — the official 4.6 gap semantics.
        const rawBlocked = blockers.some((rect) => x >= rect.xMin
          && x <= rect.xMax && y >= rect.yMin && y <= rect.yMax);
        if (!rawBlocked && freeWidthAt(x, y) >= clearance) {
          grid[iy * width + ix] = 1;
        }
      }
    }
    passableCache.set(key, grid);
    return grid;
  };
  const freeWidthAt = (x, y) => {
    let best = Infinity;
    for (const rect of blockers) {
      best = Math.min(best, pointRectDistance(x, y, rect));
    }
    return fixed(2 * best);
  };
  const edgeCache = new Map();
  const edgePassable = (clearance, a, b) => {
    const left = `${a.x},${a.y}`; const right = `${b.x},${b.y}`;
    const key = `${clearance}:${left < right ? `${left}:${right}`
      : `${right}:${left}`}`;
    if (edgeCache.has(key)) return edgeCache.get(key);
    const radius = clearance / 2;
    const minX = Math.min(a.x, b.x) - radius;
    const maxX = Math.max(a.x, b.x) + radius;
    const minY = Math.min(a.y, b.y) - radius;
    const maxY = Math.max(a.y, b.y) + radius;
    const allowed = blockers.every((rect) => (
      rect.xMax < minX || rect.xMin > maxX
      || rect.yMax < minY || rect.yMin > maxY
      || segmentRectDistance(a, b, rect) >= radius - 0.0005));
    edgeCache.set(key, allowed);
    return allowed;
  };
  const losClear = (a, b) => !blockers.some((rect) => (
    segmentIntersectsRect(a, b, rect)));
  const endingFits = (point, endingRadiusInches) => blockers.every((rect) => (
    pointRectDistance(point.x, point.y, rect) > endingRadiusInches - 0.001));
  return { battlefield, xs, ys, width, height, blockers, soft, passable,
    freeWidthAt, edgePassable, losClear, endingFits, portals };
}

// ── Path search (BFS with reconstruction + alternate via edge penalty) ────

function bfsPath(model, clearance, start, goal) {
  const grid = model.passable(clearance);
  const { width, height, xs, ys } = model;
  const toIndexWithin = (point, maxDist) => {
    let best = -1; let bestD = Infinity;
    for (let iy = 0; iy < height; iy += 1) {
      for (let ix = 0; ix < width; ix += 1) {
        if (!grid[iy * width + ix]) continue;
        const d = Math.hypot(xs[ix] - point.x, ys[iy] - point.y);
        if (d < bestD) { bestD = d; best = iy * width + ix; }
      }
    }
    return bestD <= maxDist ? best : -1;
  };
  const toIndex = (point) => toIndexWithin(point, Infinity);
  const startIndex = toIndex(start);
  const goalIndex = toIndex(goal);
  if (startIndex < 0 || goalIndex < 0) return null;
  // Ramp portals: crossing a standable region between two declared access
  // landings counts as one edge (the top traverse); reaching a landing from
  // the grid requires being within 0.76in of it.
  const portalLinks = (model.portals || []).flatMap((portal) => {
    if (portal.landings.length < 2) return [];
    const links = [];
    for (let a = 0; a < portal.landings.length; a += 1) {
      for (let b = 0; b < portal.landings.length; b += 1) {
        if (a === b) continue;
        links.push({ regionId: portal.regionId,
          from: portal.landings[a], to: portal.landings[b],
          cost: Math.hypot(portal.landings[a].x - portal.landings[b].x,
            portal.landings[a].y - portal.landings[b].y) + 1 });
      }
    }
    return links;
  });
  const insidePortalRect = (point, rect, margin) => (
    point.x >= rect.xMin - margin && point.x <= rect.xMax + margin
      && point.y >= rect.yMin - margin && point.y <= rect.yMax + margin);
  const previous = new Int32Array(width * height).fill(-1);
  const previousHop = new Array(width * height).fill(null);
  const distance = new Float64Array(width * height).fill(Infinity);
  distance[startIndex] = 0;
  previous[startIndex] = startIndex;
  // Dijkstra over grid steps (cost = step length) plus portal hops.
  const queue = [[0, startIndex]];
  const point = (cell) => ({ x: xs[cell % width], y: ys[Math.floor(cell / width)] });
  while (queue.length) {
    queue.sort((a, b) => a[0] - b[0]);
    const [cost, current] = queue.shift();
    if (cost > distance[current] + 0.001) continue;
    if (current === goalIndex) break;
    const cx = current % width; const cy = Math.floor(current / width);
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1],
      [-1, -1], [-1, 1], [1, -1], [1, 1]]) {
      const nx = cx + dx; const ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
      const next = ny * width + nx;
      if (!grid[next]) continue;
      if (!model.edgePassable(clearance, { x: xs[cx], y: ys[cy] },
        { x: xs[nx], y: ys[ny] })) continue;
      const stepCost = Math.hypot(xs[nx] - xs[cx], ys[ny] - ys[cy]);
      if (cost + stepCost < distance[next] - 0.001) {
        distance[next] = cost + stepCost;
        previous[next] = current;
        previousHop[next] = null;
        queue.push([distance[next], next]);
      }
    }
    for (const link of portalLinks) {
      const currentPoint = point(current);
      // The from-side approach zone scales with the profile's clearance:
      // the ramp mouth's blocked inflation must not swallow the approach.
      if (!insidePortalRect(currentPoint, link.from.rect,
        clearance / 2 + 0.55)) continue;
      // Gate-width check (2026-09-25, Ohana review): official 4.6 — a Size≥3
      // profile may only transit a gate whose DECLARED (art-measured) width
      // meets the profile clearance. Declared widths carry an authored
      // rim-gap uncertainty of ~7 normalized units (0.35in at this scale),
      // so the check blocks only gates clearly below clearance beyond that
      // tolerance — Ohana's 1.8in gate still fails; 2.7-3.0in borderline
      // gates within tolerance pass.
      const GATE_DECLARED_TOLERANCE_INCHES = 0.35;
      if ((link.from.gateWidthInches ?? Infinity)
        + GATE_DECLARED_TOLERANCE_INCHES < clearance - 0.001) {
        continue;
      }
      const landingTarget = link.to.approach || link.to;
      const landingIndex = toIndexWithin(landingTarget, clearance / 2 + 1.05);
      if (landingIndex < 0) continue;
      if (cost + link.cost < distance[landingIndex] - 0.001) {
        distance[landingIndex] = cost + link.cost;
        previous[landingIndex] = current;
        previousHop[landingIndex] = { regionId: link.regionId, to: link.to };
        queue.push([distance[landingIndex], landingIndex]);
      }
    }
  }
  if (!Number.isFinite(distance[goalIndex])) return null;
  const cells = [];
  for (let cursor = goalIndex; ; cursor = previous[cursor]) {
    cells.push(cursor);
    if (cursor === startIndex) break;
  }
  cells.reverse();
  const path = [];
  for (let i = 0; i < cells.length; i += 1) {
    if (i > 0 && previousHop[cells[i]]) {
      path.push({ x: previousHop[cells[i]].to.x, y: previousHop[cells[i]].to.y,
        portal: previousHop[cells[i]].regionId });
    }
    path.push(point(cells[i]));
  }
  const length = path.slice(1).reduce((sum, pt, index) => (
    sum + Math.hypot(pt.x - path[index].x, pt.y - path[index].y)), 0);
  const bottleneck = Math.min(...path.filter((pt) => !pt.portal)
    .map((pt) => model.freeWidthAt(pt.x, pt.y)));
  return { path, lengthInches: fixed(length), bottleneckInches: fixed(bottleneck) };
}

// ── Topology evaluation per side/target/profile ───────────────────────────

function evaluateRoute(model, profile, from, to, opponentAnchor) {
  const clearance = profile.transitClearanceInches;
  const primary = bfsPath(model, clearance, from, to);
  if (!primary) return { reachable: false };
  // Alternate: penalize the primary corridor by banning its cells, then retry.
  const grid = model.passable(clearance);
  const banned = new Set(primary.path.map((point) => (
    `${Math.round(point.x * 2)}:${Math.round(point.y * 2)}`)));
  const saved = grid.slice();
  for (let cell = 0; cell < grid.length; cell += 1) {
    const x = model.xs[cell % model.width];
    const y = model.ys[Math.floor(cell / model.width)];
    if (banned.has(`${Math.round(x * 2)}:${Math.round(y * 2)}`)) grid[cell] = 0;
  }
  const alternate = bfsPath(model, clearance, from, to);
  grid.set(saved);
  // Exposure: share of path points with clear LoS back to the opponent anchor.
  const exposed = primary.path.filter((point) => (
    model.losClear(point, opponentAnchor))).length;
  const covered = primary.path.filter((point) => model.soft.some((rect) => (
    pointRectDistance(point.x, point.y, rect) <= COVER_RADIUS_INCHES))).length;
  const endingFitByBase = Object.fromEntries(BASE_PHYSICAL_FIT.map((base) => [
    base.baseId, model.endingFits(to, base.endingRadiusInches)]));
  return {
    reachable: true,
    lengthInches: primary.lengthInches,
    bottleneckInches: primary.bottleneckInches,
    traversalTurnsAtReferenceSpeed: fixed(
      primary.lengthInches / REFERENCE_SPEED_INCHES_PER_TURN),
    alternateRoute: alternate
      ? { lengthInches: alternate.lengthInches,
        bottleneckInches: alternate.bottleneckInches }
      : null,
    exposureShareToOpponentAnchor: fixed(
      primary.path.length ? exposed / primary.path.length : 0),
    coverShareWithin3In: fixed(
      primary.path.length ? covered / primary.path.length : 0),
    endingFitByBase,
    path: primary.path,
    alternatePath: alternate?.path || null,
  };
}

export function evaluateBaseAwareTopology(geometry, input) {
  const model = buildFreeSpaceModel(geometry);
  const sideIds = Object.keys(input.anchors).sort();
  const sides = {};
  for (const sideId of sideIds) {
    const anchor = input.anchors[sideId];
    const opponentAnchor = input.anchors[sideIds.find((id) => id !== sideId)];
    const entryCapacity = Object.fromEntries(BASE_AWARE_PROFILES.map((profile) => {
      const grid = model.passable(profile.transitClearanceInches);
      let count = 0;
      for (let cell = 0; cell < grid.length; cell += 1) {
        if (!grid[cell]) continue;
        const x = model.xs[cell % model.width];
        const y = model.ys[Math.floor(cell / model.width)];
        if (Math.hypot(x - anchor.x, y - anchor.y)
          <= ENTRY_RADIUS_INCHES + 0.001) count += 1;
      }
      return [profile.profileId, count];
    }));
    const endingFitByBase = Object.fromEntries(BASE_PHYSICAL_FIT.map((base) => [
      base.baseId, model.endingFits(anchor, base.endingRadiusInches)]));
    const routes = {};
    for (const target of input.targets) {
      routes[target.targetId] = Object.fromEntries(BASE_AWARE_PROFILES.map(
        (profile) => [profile.profileId, evaluateRoute(
          model, profile, anchor, target.coordinate, opponentAnchor)]));
    }
    sides[sideId] = { anchor, entryCapacity, endingFitByBase, routes };
  }
  // Flying diagnostic: straight-line transit distance + landing fit.
  const flying = {};
  for (const sideId of sideIds) {
    const anchor = input.anchors[sideId];
    flying[sideId] = Object.fromEntries(input.targets.map((target) => [
      target.targetId, {
        transitIgnoresGapClearance: true,
        directInches: fixed(Math.hypot(
          target.coordinate.x - anchor.x, target.coordinate.y - anchor.y)),
        landingFitByBase: Object.fromEntries(BASE_PHYSICAL_FIT.map((base) => [
          base.baseId, model.endingFits(target.coordinate,
            base.endingRadiusInches)])),
      }]));
  }
  // Fairness signature + swap comparison (both player perspectives, neutral
  // objectives): ratios recorded as diagnostics against the frozen ranges.
  const perTargetComparison = input.targets.map((target) => {
    const row = { targetId: target.targetId };
    for (const profile of BASE_AWARE_PROFILES) {
      const a = sides[sideIds[0]].routes[target.targetId][profile.profileId];
      const b = sides[sideIds[1]].routes[target.targetId][profile.profileId];
      row[profile.profileId] = {
        bothSidesReachable: Boolean(a?.reachable && b?.reachable),
        oneSideReachable: Boolean(a?.reachable) !== Boolean(b?.reachable),
        pathCostRatio: a?.reachable && b?.reachable
          ? fixed(Math.min(a.lengthInches, b.lengthInches)
              / Math.max(a.lengthInches, b.lengthInches))
          : null,
        traversalTurnDelta: a?.reachable && b?.reachable
          ? fixed(Math.abs(a.traversalTurnsAtReferenceSpeed
              - b.traversalTurnsAtReferenceSpeed))
          : null,
        exposureDelta: a?.reachable && b?.reachable
          ? fixed(Math.abs(a.exposureShareToOpponentAnchor
              - b.exposureShareToOpponentAnchor))
          : null,
      };
    }
    return row;
  });
  const capacityRatio = Object.fromEntries(BASE_AWARE_PROFILES.map((profile) => {
    const a = sides[sideIds[0]].entryCapacity[profile.profileId];
    const b = sides[sideIds[1]].entryCapacity[profile.profileId];
    return [profile.profileId, a && b ? fixed(Math.min(a, b) / Math.max(a, b)) : null];
  }));
  return {
    profiles: BASE_AWARE_PROFILES.map((profile) => ({ ...profile })),
    referenceSpeedInchesPerTurn: REFERENCE_SPEED_INCHES_PER_TURN,
    sideIds, sides, flying,
    fairnessSignature: {
      // Hard failure (matrix §4): a required scoring route available to one
      // player but not the other, per profile. Symmetric absence (both sides
      // unreachable for a profile) is a map-identity mobility restriction,
      // reported as a diagnostic, never a fairness verdict.
      asymmetricAccessHardFailures: perTargetComparison.flatMap((row) => (
        BASE_AWARE_PROFILES.flatMap((profile) => {
          const cell = row[profile.profileId];
          return cell.bothSidesReachable === false
            && cell.oneSideReachable === true
            ? [`${row.targetId}:${profile.profileId}`] : [];
        }))),
      symmetricAbsenceDiagnostics: perTargetComparison.flatMap((row) => (
        BASE_AWARE_PROFILES.flatMap((profile) => {
          const cell = row[profile.profileId];
          return cell.bothSidesReachable === false
            && cell.oneSideReachable === false
            ? [`${row.targetId}:${profile.profileId}`] : [];
        }))),
      perTargetComparison,
      entryCapacityRatio: capacityRatio,
      advisoryEvaluation: {
        entryCapacityRatioWithinAdvisory: Object.values(capacityRatio)
          .every((ratio) => ratio === null || (ratio >= 0.7 && ratio <= 1.43)),
        pathCostRatioWithinAdvisory: perTargetComparison.every((row) => (
          BASE_AWARE_PROFILES.every((profile) => {
            const ratio = row[profile.profileId].pathCostRatio;
            return ratio === null || (ratio >= 0.75 && ratio <= 1.33);
          }))),
        traversalTurnDeltaWithinAdvisory: perTargetComparison.every((row) => (
          BASE_AWARE_PROFILES.every((profile) => (
            row[profile.profileId].traversalTurnDelta === null
              || row[profile.profileId].traversalTurnDelta <= 1)))),
        exposureDeltaWithinAdvisory: perTargetComparison.every((row) => (
          BASE_AWARE_PROFILES.every((profile) => (
            row[profile.profileId].exposureDelta === null
              || row[profile.profileId].exposureDelta <= 0.25)))),
      },
    },
    rulesVersusGuidance: "4.6/7.1/9.3-sequence bind; density counts and advisory ranges are diagnostics only",
    trainingTruth: false,
  };
}
