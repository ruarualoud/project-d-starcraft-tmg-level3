import {
  projectRotatedBaseBoundsV1,
  type BattlefieldEntrySegmentV1,
  type BattlefieldModelProfileV1,
  type BattlefieldModelV1,
  type BattlefieldParameterDomainV1,
  type BattlefieldPointV1,
} from "@/lib/level3/battlefield-presentation-v1";

type Edge = Exclude<BattlefieldEntrySegmentV1, { kind: "unit_base_perimeter" }>;
type Board = { widthMilliInches: number; heightMilliInches: number };
type Placement = BattlefieldPointV1 & { modelId: string };

export function isDeploymentEdge(segment: BattlefieldEntrySegmentV1): segment is Edge {
  return segment.kind !== "unit_base_perimeter";
}

export function pointOnDeploymentEdge(edge: Edge, along: number, board: Board): BattlefieldPointV1 {
  return {
    xMilliInches: edge.side === "left" ? 0 : edge.side === "right" ? board.widthMilliInches : along,
    yMilliInches: edge.side === "bottom" ? 0 : edge.side === "top" ? board.heightMilliInches : along,
  };
}

function deploymentBaseBounds(leader: BattlefieldModelProfileV1 | undefined) {
  if (!leader?.baseShape || !leader.baseWidthMilliInches || !leader.baseDepthMilliInches) return null;
  const { baseWidthMilliInches: width, baseDepthMilliInches: depth } = leader;
  const halfWidth = Math.round(width / 2);
  const halfDepth = Math.round(depth / 2);
  return leader.baseShape === "measured_contour"
    ? projectRotatedBaseBoundsV1({
      ...leader, xMilliInches: 0, yMilliInches: 0, baseRotationDegrees: 0,
      baseShape: leader.baseShape, baseWidthMilliInches: width, baseDepthMilliInches: depth,
    })
    : { minXMilliInches: -halfWidth, maxXMilliInches: halfWidth,
      minYMilliInches: -halfDepth, maxYMilliInches: halfDepth };
}

export function deploymentEntryOrigin(edge: Edge, along: number, board: Board,
  leader: BattlefieldModelProfileV1 | undefined): BattlefieldPointV1 | null {
  const bounds = deploymentBaseBounds(leader);
  if (!bounds) return null;
  const horizontal = edge.side === "top" || edge.side === "bottom";
  const min = horizontal ? bounds.minXMilliInches : bounds.minYMilliInches;
  const max = horizontal ? bounds.maxXMilliInches : bounds.maxYMilliInches;
  if (along < Math.round(edge.startInches * 1000) - min
    || along > Math.round(edge.endInches * 1000) - max) return null;
  return {
    xMilliInches: edge.side === "left" ? -bounds.maxXMilliInches
      : edge.side === "right" ? board.widthMilliInches - bounds.minXMilliInches : along,
    yMilliInches: edge.side === "bottom" ? -bounds.maxYMilliInches
      : edge.side === "top" ? board.heightMilliInches - bounds.minYMilliInches : along,
  };
}

export function pickDeploymentEdge(edges: readonly Edge[], at: BattlefieldPointV1,
  board: Board, leader: BattlefieldModelProfileV1 | undefined, tolerance: number) {
  const bounds = deploymentBaseBounds(leader);
  let best: { edge: Edge; offset: number; distance: number } | null = null;
  for (const edge of edges) {
    const horizontal = edge.side === "top" || edge.side === "bottom";
    const along = horizontal ? at.xMilliInches : at.yMilliInches;
    const start = Math.min(edge.startInches, edge.endInches) * 1000;
    const end = Math.max(edge.startInches, edge.endInches) * 1000;
    const nearest = pointOnDeploymentEdge(edge, Math.max(start, Math.min(along, end)), board);
    const distance = Math.hypot(nearest.xMilliInches - at.xMilliInches, nearest.yMilliInches - at.yMilliInches);
    if (distance > tolerance || (best && distance >= best.distance)) continue;
    const lower = Math.ceil(start - (horizontal ? bounds?.minXMilliInches ?? 0 : bounds?.minYMilliInches ?? 0));
    const upper = Math.floor(end - (horizontal ? bounds?.maxXMilliInches ?? 0 : bounds?.maxYMilliInches ?? 0));
    if (lower <= upper) best = { edge, offset: Math.max(lower, Math.min(along, upper)), distance };
  }
  return best;
}

function footprintRadius(model: Pick<BattlefieldModelProfileV1,
  "baseShape" | "baseWidthMilliInches" | "baseDepthMilliInches">) {
  const { baseShape, baseWidthMilliInches: width, baseDepthMilliInches: depth } = model;
  if (!baseShape || !width || !depth) return null;
  return (baseShape === "round" || baseShape === "oval" ? Math.max(width, depth) : Math.hypot(width, depth)) / 2;
}

// A compact local suggestion. The room checks terrain, coherency, and every base
// before allowing any deployment to be confirmed.
export function suggestDeploymentFormation(domain: BattlefieldParameterDomainV1, leaderId: string,
  landing: BattlefieldPointV1, board: Board, onBoard: readonly BattlefieldModelV1[]): Placement[] | null {
  const followers = domain.modelIds.filter(id => id !== leaderId);
  if (!followers.length) return [];
  const partnerRadii = domain.modelIds.map(id => {
    const profile = domain.modelProfiles.find(model => model.modelId === id);
    return profile ? footprintRadius(profile) : null;
  });
  if (partnerRadii.some(radius => radius === null)) return null;
  const radius = Math.max(...partnerRadii.map(value => value ?? 0));
  const gap = Math.ceil(radius * 2 + 35);
  const limit = (domain.raw.constraints as { coherencyRangeMilliInches?: number } | undefined)?.coherencyRangeMilliInches;
  if (!limit || limit <= 0) return null;

  const occupied = onBoard.filter(model => !model.destroyed).map(model => ({ ...model, radius: footprintRadius(model) }));
  const proposals: Array<BattlefieldPointV1 & { distance: number }> = [];
  const bands = Math.min(12, Math.ceil((limit + radius * 2) / gap) + 1);
  for (let row = -bands; row <= bands; row++) {
    for (let column = -bands; column <= bands; column++) {
      if (row === 0 && column === 0) continue;
      const dx = Math.round((column + (Math.abs(row) % 2) / 2) * gap);
      const dy = Math.round(row * Math.sqrt(3) * gap / 2);
      const x = landing.xMilliInches + dx;
      const y = landing.yMilliInches + dy;
      const distance = Math.hypot(dx, dy);
      if (distance + radius > limit || x < radius || x > board.widthMilliInches - radius
        || y < radius || y > board.heightMilliInches - radius) continue;
      if (occupied.some(model => model.radius !== null
        && Math.hypot(x - model.xMilliInches, y - model.yMilliInches) <= radius + model.radius)) continue;
      proposals.push({ xMilliInches: x, yMilliInches: y, distance });
    }
  }
  proposals.sort((a, b) => a.distance - b.distance);
  return proposals.length < followers.length ? null : followers.map((modelId, index) => ({
    modelId, xMilliInches: proposals[index].xMilliInches, yMilliInches: proposals[index].yMilliInches,
  }));
}
