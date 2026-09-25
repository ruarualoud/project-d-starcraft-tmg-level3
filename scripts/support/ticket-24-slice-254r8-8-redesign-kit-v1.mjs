// Ticket 24 / Slice 254-R8-8 — shared redesign kit for the four remaining
// isolated maps (cloud-kingdom, destination, fighting-spirit, ohana).
// Generalizes the r8-7 Frost machinery: point-in-polygon, ring validity
// guards, topology evaluation, per-component tone/texture-matched texture
// transfer for vacated areas, and whole-piece art translation (river move).
// Deterministic, offline, no Provider calls, no runtime pixel inference.

export function pip(px, py, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
    const xi = ring[i][0]; const yi = ring[i][1];
    const xj = ring[j][0]; const yj = ring[j][1];
    if (((yi > py) !== (yj > py))
      && (px < ((xj - xi) * (py - yi)) / (yj - yi) + xi)) inside = !inside;
  }
  return inside;
}

export function ringArea(ring) {
  let sum = 0;
  for (let i = 0; i < ring.length; i += 1) {
    const a = ring[i]; const b = ring[(i + 1) % ring.length];
    sum += a[0] * b[1] - b[0] * a[1];
  }
  return Math.abs(sum) / 2;
}

function segmentsCross(a1, a2, b1, b2) {
  const orient = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1])
    - (q[1] - p[1]) * (r[0] - p[0]));
  const o1 = orient(a1, a2, b1); const o2 = orient(a1, a2, b2);
  const o3 = orient(b1, b2, a1); const o4 = orient(b1, b2, a2);
  return o1 !== 0 && o2 !== 0 && o3 !== 0 && o4 !== 0
    && o1 !== o2 && o3 !== o4;
}

export function ringSelfIntersects(ring) {
  for (let i = 0; i < ring.length; i += 1) {
    const a1 = ring[i]; const a2 = ring[(i + 1) % ring.length];
    for (let j = i + 1; j < ring.length; j += 1) {
      if (j === i || (j + 1) % ring.length === i
        || (i + 1) % ring.length === j) continue;
      const b1 = ring[j]; const b2 = ring[(j + 1) % ring.length];
      if (segmentsCross(a1, a2, b1, b2)) return true;
    }
  }
  return false;
}

export const fixed = (v) => Number(Number(v).toFixed(3));

const hash2 = (px, py) => (((px * 73856093) ^ (py * 19349663)) >>> 0) & 255;

/**
 * Repaint the vacated area (inside oldRingPx, outside newRingPx) with
 * ground texture. opts:
 *   isGround(r,g,b) — classifier for the target ground/terrain look;
 *   donorRadius — search bound in px (default 240);
 *   speckle — share of fill pixels keeping the original pixel (default 0.05,
 *     set 0 to disable);
 *   fallback — [r,g,b] reference when the neighbourhood has no ground.
 */
export function repaintVacated(art, regionId, oldRingPx, newRingPx, opts, report) {
  const { width, height, data } = art;
  const { isGround, donorRadius = 240, speckle = 0.05,
    fallback = [128, 128, 128], minShare = 0.75, hardEdgePenalty = 0.5,
    hardEdgeThreshold = 220, textureSign = 1, donorSampleStride = 5 } = opts;
  let minX = Infinity; let maxX = -Infinity; let minY = Infinity;
  let maxY = -Infinity;
  for (const point of [...oldRingPx, ...newRingPx]) {
    minX = Math.min(minX, point[0]); maxX = Math.max(maxX, point[0]);
    minY = Math.min(minY, point[1]); maxY = Math.max(maxY, point[1]);
  }
  const x0 = Math.max(0, Math.floor(minX));
  const x1 = Math.min(width - 1, Math.ceil(maxX));
  const y0 = Math.max(0, Math.floor(minY));
  const y1 = Math.min(height - 1, Math.ceil(maxY));
  const needed = [];
  for (let py = y0; py <= y1; py += 1) {
    for (let px = x0; px <= x1; px += 1) {
      if (!pip(px, py, oldRingPx) || pip(px, py, newRingPx)) continue;
      const idx = (py * width + px) * 4;
      if (isGround(data[idx], data[idx + 1], data[idx + 2])) continue;
      needed.push([px, py]);
    }
  }
  if (!needed.length) {
    report.push({ regionId, pixelsFilled: 0 });
    return;
  }
  let refCount = 0; const refSum = [0, 0, 0];
  for (let py = y0; py <= y1; py += 3) {
    for (let px = x0; px <= x1; px += 3) {
      if (pip(px, py, oldRingPx)) continue;
      const idx = (py * width + px) * 4;
      if (isGround(data[idx], data[idx + 1], data[idx + 2])) {
        refSum[0] += data[idx]; refSum[1] += data[idx + 1];
        refSum[2] += data[idx + 2]; refCount += 1;
      }
    }
  }
  const refMean = refCount ? refSum.map((v) => v / refCount) : fallback;

  const indexOf = new Map(needed.map((point, index) => [
    `${point[0]},${point[1]}`, index]));
  const componentOf = new Array(needed.length).fill(-1);
  const components = [];
  for (let i = 0; i < needed.length; i += 1) {
    if (componentOf[i] >= 0) continue;
    const id = components.length;
    const queue = [i];
    componentOf[i] = id;
    const members = [];
    while (queue.length) {
      const current = queue.pop();
      members.push(needed[current]);
      const [cx, cy] = needed[current];
      for (const [nx, ny] of [[cx - 1, cy], [cx + 1, cy], [cx, cy - 1],
        [cx, cy + 1]]) {
        const neighbour = indexOf.get(`${nx},${ny}`);
        if (neighbour === undefined || componentOf[neighbour] >= 0) continue;
        componentOf[neighbour] = id;
        queue.push(neighbour);
      }
    }
    components.push(members);
  }

  const orig = Buffer.from(data);
  let filledTotal = 0; let speckledTotal = 0;
  const donorReports = [];
  for (const members of components) {
    let best = null;
    for (let dy = -donorRadius; dy <= donorRadius; dy += 4) {
      for (let dx = -donorRadius; dx <= donorRadius; dx += 4) {
        if (Math.abs(dx) < 24 && Math.abs(dy) < 24) continue;
        let ground = 0; let sampled = 0; const sum = [0, 0, 0];
        for (let i = 0; i < members.length; i += donorSampleStride) {
          const [px, py] = members[i];
          const sx = px + dx; const sy = py + dy;
          if (sx < 0 || sy < 0 || sx >= width || sy >= height) continue;
          sampled += 1;
          const idx = (sy * width + sx) * 4;
          if (isGround(data[idx], data[idx + 1], data[idx + 2])) {
            ground += 1; sum[0] += data[idx]; sum[1] += data[idx + 1];
            sum[2] += data[idx + 2];
          }
        }
        if (!sampled || !ground) continue;
        const share = ground / sampled;
        const mean = sum.map((v) => v / ground);
        const tone = Math.hypot(mean[0] - refMean[0], mean[1] - refMean[1],
          mean[2] - refMean[2]);
        let variance = 0; let varCount = 0;
        for (let i = 0; i < members.length; i += donorSampleStride) {
          const [px, py] = members[i];
          const sx = px + dx; const sy = py + dy;
          if (sx < 1 || sy < 1 || sx >= width - 1 || sy >= height - 1) continue;
          const idx = (sy * width + sx) * 4;
          if (!isGround(data[idx], data[idx + 1], data[idx + 2])) continue;
          const right = (sy * width + sx + 1) * 4;
          const down = ((sy + 1) * width + sx) * 4;
          variance += Math.abs(data[idx] - data[right])
            + Math.abs(data[idx] - data[down]);
          varCount += 1;
        }
        const texture = varCount ? variance / varCount : 0;
        // R8-11: penalize donor patches carrying hard internal edges
        // (e.g. a ripple ring) that would read as a circular splice seam
        // when pasted into flat ground.
        let hardEdges = 0; let edgeSamples = 0;
        for (let i = 0; i < members.length; i += donorSampleStride) {
          const [px, py] = members[i];
          const sx = px + dx; const sy = py + dy;
          if (sx < 1 || sy < 1 || sx >= width - 1 || sy >= height - 1) continue;
          const idx = (sy * width + sx) * 4;
          if (!isGround(data[idx], data[idx + 1], data[idx + 2])) continue;
          const lum = (o) => {
            const j = o * 4;
            return 0.2126 * data[j] + 0.7152 * data[j + 1]
              + 0.0722 * data[j + 2];
          };
          const g = Math.abs(lum(idx) - lum(idx + 4))
            + Math.abs(lum(idx) - lum(idx + width * 4));
          edgeSamples += 1;
          if (g > hardEdgeThreshold) hardEdges += 1;
        }
        const edgeShare = edgeSamples ? hardEdges / edgeSamples : 0;
        const score = share - tone / 128
          + Math.min(texture, 24) / 96 * textureSign
          - edgeShare * hardEdgePenalty;
        if (!best || score > best.score) {
          best = { dx, dy, share, tone, texture, edgeShare, score };
        }
      }
    }
    if (!best || best.share < minShare) {
      throw new Error(`no clean ground donor for ${regionId} component (${
        members.length}px): ${JSON.stringify(best)}`);
    }
    let filled = 0; let speckled = 0;
    for (const [px, py] of members) {
      const sx = px + best.dx; const sy = py + best.dy;
      if (sx < 0 || sy < 0 || sx >= width || sy >= height) continue;
      const sIdx = (sy * width + sx) * 4;
      if (!isGround(data[sIdx], data[sIdx + 1], data[sIdx + 2])) continue;
      const idx = (py * width + px) * 4;
      data[idx] = data[sIdx]; data[idx + 1] = data[sIdx + 1];
      data[idx + 2] = data[sIdx + 2];
      filled += 1;
      if (speckle > 0 && hash2(px, py) < speckle * 256
        && !isGround(orig[idx], orig[idx + 1], orig[idx + 2])) {
        data[idx] = orig[idx]; data[idx + 1] = orig[idx + 1];
        data[idx + 2] = orig[idx + 2];
        speckled += 1;
      }
    }
    filledTotal += filled; speckledTotal += speckled;
    donorReports.push({ pixels: members.length, filled,
      donorOffset: [best.dx, best.dy], donorGroundShare: fixed(best.share),
      donorToneDistance: fixed(best.tone), donorTexture: fixed(best.texture),
      donorHardEdgeShare: fixed(best.edgeShare ?? 0) });
  }
  report.push({ regionId, pixelsNeeded: needed.length,
    pixelsFilled: filledTotal, speckled: speckledTotal,
    components: donorReports });
  // R8-11 visual follow-up: optional seam feather. Filled pixels within
  // featherRadius px of the fill boundary blend back toward the ORIGINAL art
  // (wet-shore gradient), so the paste boundary never reads as a hard
  // circular splice line. featherRadius 0 (default) = off.
  const featherRadius = Number(opts.featherRadius || 0);
  if (featherRadius > 0 && filledTotal > 0) {
    const filledSet = new Set(needed.map(([px, py]) => `${px}:${py}`));
    let feathered = 0;
    for (const [px, py] of needed) {
      let nearest = Infinity;
      for (let dy = -featherRadius; dy <= featherRadius; dy += 1) {
        for (let dx = -featherRadius; dx <= featherRadius; dx += 1) {
          if (!filledSet.has(`${px + dx}:${py + dy}`)) {
            nearest = Math.min(nearest, Math.hypot(dx, dy));
          }
        }
      }
      if (!Number.isFinite(nearest) || nearest > featherRadius) continue;
      const weight = Math.min(1, nearest / featherRadius);
      const idx = (py * width + px) * 4;
      for (let channel = 0; channel < 3; channel += 1) {
        data[idx + channel] = Math.round(weight * data[idx + channel]
          + (1 - weight) * orig[idx + channel]);
      }
      feathered += 1;
    }
    report[report.length - 1].featherRadius = featherRadius;
    report[report.length - 1].pixelsFeathered = feathered;
  }
}

/**
 * Multi-ring variant of repaintVacated: repaints pixels inside oldRingPx
 * that are outside EVERY ring in newRingPxList (used by the Tau Cross
 * centre-pool split, where the vacated strip is old-minus-two-lobes).
 */
export function repaintVacatedMulti(art, regionId, oldRingPx, newRingPxList,
  opts, report) {
  const insideNew = (px, py) => newRingPxList.some((ring) => pip(px, py, ring));
  const { width, height, data } = art;
  const { isGround, donorRadius = 240, speckle = 0.05,
    fallback = [128, 128, 128] } = opts;
  let minX = Infinity; let maxX = -Infinity; let minY = Infinity;
  let maxY = -Infinity;
  for (const point of oldRingPx) {
    minX = Math.min(minX, point[0]); maxX = Math.max(maxX, point[0]);
    minY = Math.min(minY, point[1]); maxY = Math.max(maxY, point[1]);
  }
  const x0 = Math.max(0, Math.floor(minX));
  const x1 = Math.min(width - 1, Math.ceil(maxX));
  const y0 = Math.max(0, Math.floor(minY));
  const y1 = Math.min(height - 1, Math.ceil(maxY));
  const needed = [];
  for (let py = y0; py <= y1; py += 1) {
    for (let px = x0; px <= x1; px += 1) {
      if (!pip(px, py, oldRingPx) || insideNew(px, py)) continue;
      const idx = (py * width + px) * 4;
      if (isGround(data[idx], data[idx + 1], data[idx + 2])) continue;
      needed.push([px, py]);
    }
  }
  if (!needed.length) { report.push({ regionId, pixelsFilled: 0 }); return; }
  let refCount = 0; const refSum = [0, 0, 0];
  for (let py = y0; py <= y1; py += 3) {
    for (let px = x0; px <= x1; px += 3) {
      if (pip(px, py, oldRingPx)) continue;
      const idx = (py * width + px) * 4;
      if (isGround(data[idx], data[idx + 1], data[idx + 2])) {
        refSum[0] += data[idx]; refSum[1] += data[idx + 1];
        refSum[2] += data[idx + 2]; refCount += 1;
      }
    }
  }
  const refMean = refCount ? refSum.map((v) => v / refCount) : fallback;
  let best = null;
  for (let dy = -donorRadius; dy <= donorRadius; dy += 4) {
    for (let dx = -donorRadius; dx <= donorRadius; dx += 4) {
      if (Math.abs(dx) < 24 && Math.abs(dy) < 24) continue;
      let ground = 0; let sampled = 0; const sum = [0, 0, 0];
      for (let i = 0; i < needed.length; i += 5) {
        const [px, py] = needed[i];
        const sx = px + dx; const sy = py + dy;
        if (sx < 0 || sy < 0 || sx >= width || sy >= height) continue;
        sampled += 1;
        const idx = (sy * width + sx) * 4;
        if (isGround(data[idx], data[idx + 1], data[idx + 2])) {
          ground += 1; sum[0] += data[idx]; sum[1] += data[idx + 1];
          sum[2] += data[idx + 2];
        }
      }
      if (!sampled || !ground) continue;
      const share = ground / sampled;
      const mean = sum.map((v) => v / ground);
      const tone = Math.hypot(mean[0] - refMean[0], mean[1] - refMean[1],
        mean[2] - refMean[2]);
      const score = share - tone / 128;
      if (!best || score > best.score) best = { dx, dy, share, tone, score };
    }
  }
  if (!best || best.share < 0.75) {
    throw new Error(`no clean ground donor for ${regionId} `
      + `(${needed.length}px): ${JSON.stringify(best)}`);
  }
  let filled = 0; let speckled = 0;
  const orig = Buffer.from(data);
  for (const [px, py] of needed) {
    const sx = px + best.dx; const sy = py + best.dy;
    if (sx < 0 || sy < 0 || sx >= width || sy >= height) continue;
    const sIdx = (sy * width + sx) * 4;
    if (!isGround(data[sIdx], data[sIdx + 1], data[sIdx + 2])) continue;
    const idx = (py * width + px) * 4;
    data[idx] = data[sIdx]; data[idx + 1] = data[sIdx + 1];
    data[idx + 2] = data[sIdx + 2];
    filled += 1;
    if (speckle > 0 && hash2(px, py) < speckle * 256
      && !isGround(orig[idx], orig[idx + 1], orig[idx + 2])) {
      data[idx] = orig[idx]; data[idx + 1] = orig[idx + 1];
      data[idx + 2] = orig[idx + 2];
      speckled += 1;
    }
  }
  report.push({ regionId, pixelsNeeded: needed.length, pixelsFilled: filled,
    speckled, donorOffset: [best.dx, best.dy], donorGroundShare: fixed(best.share),
    donorToneDistance: fixed(best.tone) });
}

/**
 * Translate a whole art piece (everything inside oldRingPx) by [dx, dy] px,
 * then repaint the leftover hole (old-minus-new) with ground texture.
 * Used by the Fighting Spirit river-junction move.
 */
export function translateArtPiece(art, regionId, oldRingPx, newRingPx, movePx,
  opts, report) {
  const { width, height, data } = art;
  const orig = Buffer.from(data);
  const moves = [];
  for (let py = 0; py < height; py += 1) {
    for (let px = 0; px < width; px += 1) {
      if (!pip(px, py, oldRingPx)) continue;
      const tx = px + movePx[0]; const ty = py + movePx[1];
      if (tx < 0 || ty < 0 || tx >= width || ty >= height) continue;
      moves.push([px, py, tx, ty]);
    }
  }
  for (const [px, py, tx, ty] of moves) {
    const sIdx = (py * width + px) * 4;
    const tIdx = (ty * width + tx) * 4;
    data[tIdx] = orig[sIdx]; data[tIdx + 1] = orig[sIdx + 1];
    data[tIdx + 2] = orig[sIdx + 2]; data[tIdx + 3] = orig[sIdx + 3];
  }
  report.push({ regionId, op: "translateArtPiece", pixelsMoved: moves.length,
    movePx });
  repaintVacated(art, regionId, oldRingPx, newRingPx,
    { ...opts, speckle: 0 }, report);
}
