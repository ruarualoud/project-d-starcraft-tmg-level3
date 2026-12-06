// Offline comparison of independent ART-class masks with exact source
// polygons and saved production cells. Pixel evidence, not Rules authority.
import assert from "node:assert/strict";
import path from "node:path";
import sharp from "sharp";

const xy = point => Array.isArray(point) ? point : [point.x, point.y];
function insideRing(x, y, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, ay] = xy(ring[i]), [bx, by] = xy(ring[j]);
    if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) inside = !inside;
  }
  return inside;
}
export function polygonUnion(width, height, shapes) {
  const mask = new Uint8Array(width * height);
  for (const rings of shapes) {
    const xs = rings[0].map(p => xy(p)[0]), ys = rings[0].map(p => xy(p)[1]);
    const minX = Math.max(0, Math.floor(Math.min(...xs))), maxX = Math.min(width, Math.ceil(Math.max(...xs)));
    const minY = Math.max(0, Math.floor(Math.min(...ys))), maxY = Math.min(height, Math.ceil(Math.max(...ys)));
    for (let y = minY; y < maxY; y++) for (let x = minX; x < maxX; x++) {
      if (mask[y * width + x] || !insideRing(x + 0.5, y + 0.5, rings[0])) continue;
      if (!rings.slice(1).some(ring => insideRing(x + 0.5, y + 0.5, ring))) mask[y * width + x] = 1;
    }
  }
  return mask;
}
export function rectangleUnion(width, height, cells, battlefield) {
  const mask = new Uint8Array(width * height);
  for (const cell of cells) {
    // Pixel-centre tests use the exact cell bounds, not a region envelope.
    const x0 = cell.minXMilliInches / (battlefield.widthInches * 1000) * width;
    const x1 = cell.maxXMilliInches / (battlefield.widthInches * 1000) * width;
    const y0 = (1 - cell.maxYMilliInches / (battlefield.heightInches * 1000)) * height;
    const y1 = (1 - cell.minYMilliInches / (battlefield.heightInches * 1000)) * height;
    for (let y = Math.max(0, Math.ceil(y0 - 0.5)); y < Math.min(height, Math.ceil(y1 - 0.5)); y++) {
      for (let x = Math.max(0, Math.ceil(x0 - 0.5)); x < Math.min(width, Math.ceil(x1 - 0.5)); x++) mask[y * width + x] = 1;
    }
  }
  return mask;
}

// Separate source/cell overlap witnesses. Pixel-centre sampling can expose a
// positive-area conflict but cannot prove absence of subpixel intersections.
export async function reviewArtRuleRegionOverlapsV1({ binding, geometry, art, output }) {
  assert.equal(binding.bindingHash, geometry.bindingHash);
  const { width, height } = art;
  const px = p => { const [x, y] = xy(p); return [x / 1000 * width, (1 - y / 1000) * height]; };
  const results = [];
  for (const representation of ["source", "compiled"]) {
    const regions = (representation === "source" ? binding.regions : geometry.regions)
      .filter(region => representation !== "source" || region.geometry.kind === "polygon");
    const first = new Uint16Array(width * height), extraOccupants = new Map(), pairs = new Map();
    assert.ok(regions.length < 65535);
    for (let r = 0; r < regions.length; r++) {
      const region = regions[r];
      const mask = representation === "source"
        ? polygonUnion(width, height, [region.geometry.rings.map(ring => ring.map(px))])
        : rectangleUnion(width, height, region.footprintCells, binding.battlefield);
      for (let i = 0; i < mask.length; i++) {
        if (!mask[i]) continue;
        if (!first[i]) { first[i] = r + 1; continue; }
        const previous = [first[i] - 1, ...(extraOccupants.get(i) || [])];
        for (const p of previous) {
          const a = regions[p], b = region, key = p + ":" + r;
          const forbidden = a.semanticClass.startsWith("impassable_") || b.semanticClass.startsWith("impassable_")
            || a.semanticClass === "standable_high_ground" && b.semanticClass === "standable_high_ground";
          const entry = pairs.get(key) || {
            regionIds: [a.regionId, b.regionId], classes: [a.semanticClass, b.semanticClass],
            relation: forbidden ? "forbidden_positive_area_overlap" : "allowed_passable_layering",
            sampledOverlapPixels: 0, witnessPixelCentre: { x: i % width + 0.5, y: Math.floor(i / width) + 0.5 },
          };
          entry.sampledOverlapPixels++;
          pairs.set(key, entry);
        }
        extraOccupants.set(i, [...(extraOccupants.get(i) || []), r]);
      }
    }
    const heat = Buffer.from(art.data);
    let coveredPixels = 0, forbiddenOverlapPixels = 0, allowedOnlyOverlapPixels = 0;
    for (let i = 0; i < first.length; i++) {
      if (first[i]) coveredPixels++;
      const more = extraOccupants.get(i);
      if (!more) continue;
      const occupants = [first[i] - 1, ...more].map(index => regions[index]);
      const highCount = occupants.filter(region => region.semanticClass === "standable_high_ground").length;
      const forbidden = occupants.some(region => region.semanticClass.startsWith("impassable_")) || highCount > 1;
      if (forbidden) forbiddenOverlapPixels++; else allowedOnlyOverlapPixels++;
      const colour = forbidden ? [255, 45, 85] : [45, 195, 195];
      colour.forEach((value, channel) => { heat[i * 4 + channel] = Math.round(heat[i * 4 + channel] * 0.45 + value * 0.55); });
    }
    const imageName = representation + "-region-overlap-witnesses.png";
    await sharp(heat, { raw: { width, height, channels: 4 } }).png().toFile(path.join(output, imageName));
    results.push({
      representation, regionCount: regions.length, sampledCoveredPixels: coveredPixels,
      noExplicitPolygonAtPixelCount: first.length - coveredPixels,
      forbiddenOverlapPixels, allowedOnlyOverlapPixels, pairs: [...pairs.values()], imageName,
      ruleCoverageCompleteness: false, continuousNoOverlapProof: false,
      caveat: "Uncovered pixels may be valid implicit ordinary ground or unreviewed terrain. Pixel sampling does not classify ART or certify subpixel source intersections; compiled cells also need the exact rectangle-pair report.",
    });
  }
  return results;
}

export function boundary(mask, width, height) {
  const result = new Uint8Array(mask.length);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const i = y * width + x, here = mask[i];
    result[i] = (x ? mask[i - 1] : 0) !== here || (x + 1 < width ? mask[i + 1] : 0) !== here
      || (y ? mask[i - width] : 0) !== here || (y + 1 < height ? mask[i + width] : 0) !== here ? 1 : 0;
  }
  return result;
}
// Exact separable squared Euclidean transform of sampled boundary centres.
// Finite sentinel keeps empty rows well-defined; this is not a continuous
// polygon Hausdorff theorem. Metric is binding normalized-space units.
export function squaredDistances(edges, width, height) {
  const transform = (values, scale) => {
    const n = values.length, sites = new Int32Array(n), breaks = new Float64Array(n + 1);
    const result = new Float64Array(n);
    let k = 0; sites[0] = 0; breaks[0] = -Infinity; breaks[1] = Infinity;
    for (let q = 1; q < n; q++) {
      let s;
      for (;;) {
        const p = sites[k];
        s = (values[q] - values[p] + (q * q - p * p) * scale * scale) / (2 * (q - p) * scale);
        if (s > breaks[k]) break;
        k--;
      }
      sites[++k] = q; breaks[k] = s; breaks[k + 1] = Infinity;
    }
    k = 0;
    for (let q = 0; q < n; q++) {
      while (breaks[k + 1] < q * scale) k++;
      result[q] = ((q - sites[k]) * scale) ** 2 + values[sites[k]];
    }
    return result;
  };
  const rows = new Float64Array(edges.length), values = new Float64Array(edges.length);
  for (let y = 0; y < height; y++) {
    const input = new Float64Array(width);
    for (let x = 0; x < width; x++) input[x] = edges[y * width + x] ? 0 : 1e12;
    rows.set(transform(input, 1000 / width), y * width);
  }
  for (let x = 0; x < width; x++) {
    const input = new Float64Array(height);
    for (let y = 0; y < height; y++) input[y] = rows[y * width + x];
    const column = transform(input, 1000 / height);
    for (let y = 0; y < height; y++) values[y * width + x] = column[y];
  }
  return values;
}
export async function reviewCompleteArtClassesV1({ binding, geometry, inventory, art, output }) {
  assert.equal(binding.bindingHash, geometry.bindingHash);
  const { width, height } = art, tolerance = binding.review.contourToleranceNormalized;
  assert.ok(Number.isFinite(tolerance) && tolerance > 0);
  const px = p => {const [x, y] = xy(p); return [x / 1000 * width, (1 - y / 1000) * height];};
  const rows = [];
  for (const semanticClass of inventory.completeSemanticClasses || []) {
    assert.ok(/^[a-z_]+$/u.test(semanticClass));
    const refs = inventory.regions.filter(r => r.expectedSemanticClass === semanticClass);
    assert.ok(refs.length > 0);
    const expected = polygonUnion(width, height, refs.map(r => [r.pixelRing]));
    const source = polygonUnion(width, height, binding.regions.filter(r =>
      r.semanticClass === semanticClass && r.geometry.kind === "polygon").map(r => r.geometry.rings.map(ring => ring.map(px))));
    const compiled = rectangleUnion(width, height, geometry.regions.filter(r =>
      r.semanticClass === semanticClass).flatMap(r => r.footprintCells), binding.battlefield);
    const referenceEdges = boundary(expected, width, height), referenceDistances = squaredDistances(referenceEdges, width, height);
    assert.ok(referenceEdges.some(Boolean));
    const actuals = [];
    for (const [name, actual] of [["source", source], ["compiled", compiled]]) {
      const actualEdges = boundary(actual, width, height), actualDistances = squaredDistances(actualEdges, width, height);
      const counts = { expectedPixels: 0, actualPixels: 0, missingPixels: 0, extraPixels: 0,
        missingBeyondDeclaredTolerancePixels: 0, extraBeyondDeclaredTolerancePixels: 0 };
      const maxima = { missing: {distanceNormalized:0,pixelCentre:null}, extra:{distanceNormalized:0,pixelCentre:null},
        expectedBoundaryToActualBoundary:{distanceNormalized:0,pixelCentre:null},actualBoundaryToExpectedBoundary:{distanceNormalized:0,pixelCentre:null} };
      const heat = Buffer.from(art.data), record = (kind, distance, i) => {
        if (distance <= maxima[kind].distanceNormalized) return;
        maxima[kind] = {distanceNormalized:distance,pixelCentre:{x:i % width + 0.5,y:Math.floor(i / width) + 0.5}};
      };
      for (let i = 0; i < expected.length; i++) {
        counts.expectedPixels += expected[i]; counts.actualPixels += actual[i];
        if (referenceEdges[i]) record("expectedBoundaryToActualBoundary", Math.sqrt(actualDistances[i]), i);
        if (actualEdges[i]) record("actualBoundaryToExpectedBoundary", Math.sqrt(referenceDistances[i]), i);
        if (expected[i] === actual[i]) continue;
        const kind = expected[i] ? "missing" : "extra", distance = Math.sqrt(referenceDistances[i]);
        counts[`${kind}Pixels`]++;
        const beyond = distance > tolerance;
        if (beyond) counts[`${kind}BeyondDeclaredTolerancePixels`]++;
        record(kind, distance, i);
        const colour = kind === "missing" ? beyond ? [255,40,75] : [190,90,220]
          : beyond ? [255,230,70] : [235,135,60];
        colour.forEach((value, channel) => {heat[i * 4 + channel] = Math.round(heat[i * 4 + channel] * 0.25 + value * 0.75);});
      }
      const imageName = `${semanticClass}-${name}-boundary-difference.png`;
      await sharp(heat,{raw:{width,height,channels:4}}).png().toFile(path.join(output,imageName));
      actuals.push({representation:name,...counts,maxima,imageName,
        areaDifferenceBeyondDeclaredTolerance:counts.missingBeyondDeclaredTolerancePixels + counts.extraBeyondDeclaredTolerancePixels > 0,
        boundaryDeviationBeyondDeclaredTolerance:Math.max(maxima.expectedBoundaryToActualBoundary.distanceNormalized,
          maxima.actualBoundaryToExpectedBoundary.distanceNormalized)>tolerance,
        beyondToleranceDifferenceFound:counts.missingBeyondDeclaredTolerancePixels + counts.extraBeyondDeclaredTolerancePixels > 0
          || Math.max(maxima.expectedBoundaryToActualBoundary.distanceNormalized,
            maxima.actualBoundaryToExpectedBoundary.distanceNormalized)>tolerance,
        manualAcceptance:false});
    }
    rows.push({semanticClass,referenceRegionIds:refs.map(r=>r.regionId),
      inventoryCompletenessClaim:inventory.classInventoryInterpretation,
      declaredContourToleranceNormalized:tolerance,
      thresholdChanged:false,
      pixelBoundaryQuantizationNormalized:Math.hypot(1000/width,1000/height),
      metric:"Euclidean distance to 4-neighbour boundary pixel centres in normalized image coordinates; sampled evidence, not a continuous-boundary proof",
      differenceLegend:{purple:"missing near boundary",red:"missing beyond declared tolerance",
        orange:"extra near boundary",yellow:"extra beyond declared tolerance"},
      representations:actuals,fullMapAcceptance:false});
  }
  return rows;
}
