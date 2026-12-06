// Ground charge candidates for equal round bases. The native query validates the
// swept leader path, each model's placement, engagement and final coherency.
const turn = 2 * Math.PI;
const radians = degrees => degrees * Math.PI / 180;
const milli = inches => Math.round(inches * 1000);
const liveModels = piece => piece.models.filter(model => !model.isDestroyed && model.isOnField !== false);
const round = model => model.baseShape === 'round' && model.baseWidthInches > 0
  && model.baseWidthInches === model.baseDepthInches;
const point = (x, y) => ({ xMilliInches: x, yMilliInches: y, rotationDegrees: 0,
  elevation: 'ground', supportTerrainIds: [] });

function contactPoint(target, radius, angle) {
  const tx = milli(target.xInches), ty = milli(target.yInches);
  const x = tx + radius * Math.cos(angle), y = ty + radius * Math.sin(angle);
  let nearest = null, best = Infinity;
  for (const px of [Math.floor(x), Math.ceil(x)]) for (const py of [Math.floor(y), Math.ceil(y)]) {
    const distance = Math.hypot(px - tx, py - ty);
    const error = Math.hypot(px - x, py - y);
    if (distance >= radius && distance <= radius + 1 && error < best) {
      nearest = point(px, py);
      best = error;
    }
  }
  return nearest;
}

function followerOffsets(diameter, coherency) {
  // Leave three thousandths of an inch between neighbours before grid rounding.
  const pitch = diameter + 3;
  const rowSpacing = pitch * Math.sqrt(3) / 2;
  const extent = Math.ceil(coherency / rowSpacing);
  const offsets = [];
  for (let i = -extent; i <= extent; i++) for (let j = -extent; j <= extent; j++) {
    const x = pitch * (i + j / 2), y = rowSpacing * j;
    const radius = Math.hypot(x, y);
    if (radius > 0 && radius <= coherency) offsets.push({ x, y, radius });
  }
  return offsets.sort((a, b) => Math.round(a.radius) - Math.round(b.radius)
    || Math.atan2(a.y, a.x) - Math.atan2(b.y, b.x));
}

export function* roundSquadChargeContacts(domain, visible) {
  const { constraints } = domain;
  if (!domain.parameterSchema.outcome?.includes('success')) return;
  const pieces = visible.pieces.filter(piece => piece.isOnField && !piece.isDestroyed);
  const actor = pieces.find(piece => piece.id === domain.pieceId && piece.sideKey === domain.sideKey);
  if (!actor) return;
  const models = liveModels(actor);
  const leader = models.find(m => m.id === constraints.leadingModelId);
  if (!leader || !models.every(m => round(m) && m.baseWidthInches === leader.baseWidthInches
    && (m.elevation ?? 'ground') === 'ground')) return;
  const followers = models.filter(m => m !== leader);
  const radius = leader.baseWidthInches * 500;
  const offsets = followerOffsets(radius * 2, constraints.coherencyRangeMilliInches);
  if (offsets.length < followers.length) return;
  const declared = new Set(constraints.declaredTargets.map(t => t.unitId));
  const targets = pieces.filter(p => declared.has(p.id)).flatMap(liveModels).filter(round);
  const obstacles = [];
  for (const p of pieces) {
    if (p === actor) continue;
    for (const m of liveModels(p)) {
      const clearance = round(m) ? m.baseWidthInches * 500 : Math.hypot(m.baseWidthInches, m.baseDepthInches) * 500;
      obstacles.push({ x: milli(m.xInches), y: milli(m.yInches), clearance: radius + clearance
        + (p.sideKey !== actor.sideKey && !declared.has(p.id) ? 1000 : 0) });
    }
  }
  const width = milli(visible.board.widthInches), height = milli(visible.board.heightInches);
  // Keep this family of ground approaches clear of terrain. Other formation
  // families handle routed movement and supported landings.
  const rects = (visible.board.terrain ?? []).filter(t => !t.isRemoved
    && t.footprint?.shape === 'axis_aligned_rectangle').map(t => t.footprint);
  const allowed = (x, y, terrain) => x >= radius && x <= width - radius && y >= radius && y <= height - radius
    && obstacles.every(o => Math.hypot(x - o.x, y - o.y) >= o.clearance)
    && terrain.every(r => Math.hypot(Math.max(r.minXMilliInches - x, 0, x - r.maxXMilliInches),
      Math.max(r.minYMilliInches - y, 0, y - r.maxYMilliInches)) > radius);
  const startX = milli(leader.xInches), startY = milli(leader.yInches);
  const seen = new Set();
  for (const target of targets) {
    const tx = milli(target.xInches), ty = milli(target.yInches);
    const contact = radius + target.baseWidthInches * 500;
    const reach = contact + constraints.coherencyRangeMilliInches + radius + 1;
    const terrain = rects.filter(r => r.minXMilliInches <= tx + reach && r.maxXMilliInches >= tx - reach
      && r.minYMilliInches <= ty + reach && r.maxYMilliInches >= ty - reach);
    const direct = Math.atan2(startY - ty, startX - tx);
    for (let index = 0; index < 48; index++) {
      const spoke = index % 2 === 0 ? index / 2 : -(index + 1) / 2;
      const end = contactPoint(target, contact, direct + turn * spoke / 48);
      if (!end) continue;
      const { xMilliInches: x, yMilliInches: y } = end;
      if (!allowed(x, y, terrain) || Math.hypot(x - startX, y - startY) > constraints.maxDistanceMilliInches) continue;
      const key = x + ',' + y;
      if (seen.has(key)) continue;
      for (let degrees = 0; degrees < 60; degrees += 5) {
        const c = Math.cos(radians(degrees)), s = Math.sin(radians(degrees));
        const placements = [];
        for (const offset of offsets) {
          if (placements.length === followers.length) break;
          const px = Math.round(x + offset.x * c - offset.y * s);
          const py = Math.round(y + offset.x * s + offset.y * c);
          if (allowed(px, py, terrain)) placements.push({ modelId: followers[placements.length].id, ...point(px, py) });
        }
        if (placements.length === followers.length) {
          seen.add(key);
          yield { outcome: 'success', path: [end], placements };
          break;
        }
      }
    }
  }
}
