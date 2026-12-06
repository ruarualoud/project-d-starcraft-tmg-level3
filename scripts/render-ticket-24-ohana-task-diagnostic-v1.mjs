#!/usr/bin/env node
// Render the saved diagnostic without rerunning its passed graph query.
import assert from "node:assert/strict";
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import sharp from "sharp";
import { createOfficialCompetitiveMapSemanticGeometryBindingV1 } from
  "../packages/product-composition/official-competitive-map-semantic-geometry-v1.mjs";
import { compileOfficialCompetitiveMapSemanticRulesGeometryV1 } from
  "../packages/product-composition/official-competitive-map-semantic-rules-adapter-v1.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
if(process.argv[2]==="--high-clearance-review") {
  const [comparisonFile,bindingFile,geometryFile,output]=process.argv.slice(3).map(p=>path.resolve(root,p));
  assert.ok([comparisonFile,bindingFile,geometryFile,output].every(p=>p.startsWith(path.join(root,"build")+path.sep)));
  const comparison=JSON.parse(await readFile(comparisonFile,"utf8"));
  const binding=JSON.parse(await readFile(bindingFile,"utf8"));
  const geometry=JSON.parse(await readFile(geometryFile,"utf8"));
  assert.equal(comparison.bindingHash,binding.bindingHash);
  assert.equal(comparison.semanticRulesGeometryHash,geometry.semanticRulesGeometryHash);
  const row=comparison.rows.find(r=>r.widestProbe);
  assert.ok(row?.bottleneck&&row.fullBaseHighRouteFound===false);
  const {renderOverlay}=await import("./support/ticket-24-slice-254r8-render-kit-v1.mjs");
  const {loadPng}=await import("./support/ticket-24-slice-254r8-2-measure-kit-v1.mjs");
  const art=loadPng(binding.art.assetPath.replace(/^\//,""));
  const artBytes=await readFile(path.resolve(root,binding.art.assetPath.replace(/^\//,"")));
  const preflight=JSON.parse(await readFile(path.join(path.dirname(bindingFile),"simple-ring-preflight.json"),"utf8"));
  assert.equal(createHash("sha256").update(artBytes).digest("hex"),preflight.artSha256);
  const px=p=>[p.x/1000/binding.battlefield.widthInches*art.width,
    (1-p.y/1000/binding.battlefield.heightInches)*art.height];
  const midpoint={x:(row.bottleneck.segment[0].x+row.bottleneck.segment[1].x)/2,
    y:(row.bottleneck.segment[0].y+row.bottleneck.segment[1].y)/2};
  const [cx,cy]=px(midpoint),width=280,height=260;
  const left=Math.max(0,Math.min(art.width-width,Math.round(cx-width/2)));
  const top=Math.max(0,Math.min(art.height-height,Math.round(cy-height/2)));
  const radius=comparison.baseRadiusMilliInches/1000/binding.battlefield.widthInches*art.width;
  const pathData=row.route.map((p,i)=>`${i?"L":"M"}${px(p)[0]-left},${px(p)[1]-top}`).join(" ");
  const annotation=Buffer.from(`<svg width="${width}" height="${height}">
    <path d="${pathData}" fill="none" stroke="white" stroke-width="1" stroke-dasharray="4 4"/>
    <circle cx="${cx-left}" cy="${cy-top}" r="${radius}" fill="none" stroke="#ff5060" stroke-width="2"/>
    <rect x="0" y="222" width="280" height="38" fill="#071321" opacity="0.95"/>
    <text x="8" y="236" fill="white" font-size="10">Red:32mm base; white:diagnostic centreline</text>
    <text x="8" y="251" fill="#ff9090" font-size="10">NOT a legal move / NOT full-map acceptance</text></svg>`);
  await mkdir(output,{recursive:true});
  const sourceFile=path.join(output,"source-full.png"),rulesFile=path.join(output,"rules-full.png");
  renderOverlay(art,binding.regions.filter(r=>r.regionId===comparison.highRegionId),"layerA",sourceFile);
  const region=geometry.regions.find(r=>r.regionId===comparison.highRegionId);
  renderOverlay(art,region.footprintCells.map((c,i)=>({regionId:`cell-${i}`,semanticClass:"standable_high_ground",
    geometry:{kind:"polygon",rings:[[[c.minXMilliInches,c.minYMilliInches],[c.maxXMilliInches,c.minYMilliInches],
      [c.maxXMilliInches,c.maxYMilliInches],[c.minXMilliInches,c.maxYMilliInches]].map(([x,y])=>[
      x/binding.battlefield.widthInches,y/binding.battlefield.heightInches])]}})),"layerB",rulesFile);
  for(const [name,file] of [["art",artBytes],["source",sourceFile],["rules",rulesFile]]) {
    // sharp performs resize before composite regardless of call order.
    // Materialise the native-pixel annotations before scaling ALL layers.
    const annotated=await sharp(file).extract({left,top,width,height})
      .composite([{input:annotation}]).png().toBuffer();
    await sharp(annotated).resize(width*3,height*3,{kernel:"nearest"})
      .png().toFile(path.join(output,`north-bridge-${name}.png`));
  }
  console.log(JSON.stringify({output,bindingHash:binding.bindingHash,sourceAndCompiledSameArt:true,
    graphRerun:false,roomMutations:0,providerCalls:0,trainingTruth:false}));process.exit(0);
}
if (["--frozen-room-review", "--art-inventory-review"].includes(process.argv[2])) {
  const roomDirectory = path.resolve(root, process.argv[3]);
  const bindingFile = path.resolve(root, process.argv[4]);
  assert.ok([roomDirectory, bindingFile].every(filename =>
    filename.startsWith(path.join(root, "build") + path.sep)));
  const privateFile = path.join(roomDirectory, "private-room-recovery.json");
  assert.equal((await stat(privateFile)).mode & 0o777, 0o600);
  // Only the public frozen geometry is exported; credentials/keys never leave this local read.
  const { dependencies } = JSON.parse(await readFile(privateFile, "utf8"));
  const freeze = dependencies.geometryArtifact.content.competitiveMapRoomFreeze;
  const certificate = freeze.semanticTerrainCertificate;
  const binding = JSON.parse(await readFile(bindingFile, "utf8"));
  assert.equal(binding.bindingHash, freeze.semanticBindingHash);
  assert.equal(binding.bindingHash, certificate.bindingHash);
  // V1 normalization omits a plain art SHA when no overlays exist. Use the
  // paired offline authoring receipt, explicitly not a signed pixel proof.
  const preflight = JSON.parse(await readFile(path.join(path.dirname(bindingFile),
    "simple-ring-preflight.json"), "utf8"));
  assert.equal(preflight.bindingHash, binding.bindingHash);
  const artSha256 = binding.art.sha256 || preflight.artSha256;
  const art = await readFile(path.resolve(root, binding.art.assetPath.replace(/^\//, "")));
  assert.equal(createHash("sha256").update(art).digest("hex"), artSha256);
  const { renderOverlay } = await import("./support/ticket-24-slice-254r8-render-kit-v1.mjs");
  const { loadPng } = await import("./support/ticket-24-slice-254r8-2-measure-kit-v1.mjs");
  const directory = path.join(roomDirectory, "art-rule-review");
  await mkdir(directory, { recursive: true });
  const png = loadPng(binding.art.assetPath.replace(/^\//, ""));
  const rectangles = certificate.terrainPieces.flatMap(piece => piece.footprintCells.map((cell, index) => ({
    regionId: piece.semanticRegionId, cellId: `${piece.semanticRegionId}:${index}`,
    semanticClass: piece.semanticClass, cell,
  })));
  const normalization = cell => [
    [cell.minXMilliInches, cell.minYMilliInches], [cell.maxXMilliInches, cell.minYMilliInches],
    [cell.maxXMilliInches, cell.maxYMilliInches], [cell.minXMilliInches, cell.maxYMilliInches],
  ].map(([x, y]) => [x / (binding.battlefield.widthInches * 1000) * 1000,
    y / (binding.battlefield.heightInches * 1000) * 1000]);
  if (process.argv[2] === "--art-inventory-review") {
    const inventoryFile = path.resolve(root, process.argv[5]);
    assert.ok(inventoryFile.startsWith(path.join(root, "scripts", "support") + path.sep));
    const { ART_INVENTORY: inventory } = await import(pathToFileURL(inventoryFile));
    assert.equal(inventory.seedId, binding.seedId);
    assert.equal(inventory.artSha256, artSha256);
    assert.deepEqual(inventory.pixelSize, { width: png.width, height: png.height });
    assert.equal(inventory.pixelOrigin, "top_left");
    assert.equal(inventory.rulesAuthority, false);
    const xy = point => Array.isArray(point) ? point : [point.x, point.y];
    const pointInRing = ([x, y], ring) => {
      let inside = false;
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [ax, ay] = xy(ring[i]); const [bx, by] = xy(ring[j]);
        if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) inside = !inside;
      }
      return inside;
    };
    const pointInPolygon = (point, rings) => pointInRing(point, rings[0])
      && !rings.slice(1).some(ring => pointInRing(point, ring));
    const rows = inventory.regions.map(region => {
      const source = binding.regions.filter(entry => entry.geometry.kind === "polygon"
        && entry.semanticClass === region.expectedSemanticClass);
      const cells = rectangles.filter(entry => entry.semanticClass === region.expectedSemanticClass);
      const xs = region.pixelRing.map(point => point[0]);
      const ys = region.pixelRing.map(point => point[1]);
      let sampleCount = 0; let sourceCovered = 0; let frozenCovered = 0;
      const sourceRegionIds = new Set(); const frozenRegionIds = new Set();
      for (let y = Math.max(0, Math.floor(Math.min(...ys))); y < Math.min(png.height, Math.ceil(Math.max(...ys))); y++) {
        for (let x = Math.max(0, Math.floor(Math.min(...xs))); x < Math.min(png.width, Math.ceil(Math.max(...xs))); x++) {
          const pixel = [x + 0.5, y + 0.5];
          if (!pointInRing(pixel, region.pixelRing)) continue;
          sampleCount++;
          const normalized = [pixel[0] / png.width * 1000, (1 - pixel[1] / png.height) * 1000];
          const matches = source.filter(entry => pointInPolygon(normalized, entry.geometry.rings));
          matches.forEach(entry => sourceRegionIds.add(entry.regionId));
          if (matches.length) sourceCovered++;
          const mx = normalized[0] * binding.battlefield.widthInches;
          const my = normalized[1] * binding.battlefield.heightInches;
          const occupied = cells.filter(({ cell }) => mx >= cell.minXMilliInches
            && mx <= cell.maxXMilliInches && my >= cell.minYMilliInches && my <= cell.maxYMilliInches);
          occupied.forEach(entry => frozenRegionIds.add(entry.regionId));
          if (occupied.length) frozenCovered++;
        }
      }
      assert.ok(sampleCount > 0, "an art review annotation must contain actual sampled pixels");
      return { regionId: region.regionId, label: region.label,
        expectedSemanticClass: region.expectedSemanticClass, sampleCount,
        sourceCovered, sourceUncovered: sampleCount - sourceCovered,
        frozenCovered, frozenUncovered: sampleCount - frozenCovered,
        sourceCoverageFraction: sourceCovered / sampleCount,
        frozenCoverageFraction: frozenCovered / sampleCount,
        sourceRegionIds: [...sourceRegionIds], frozenRegionIds: [...frozenRegionIds], note: region.note };
    });
    const output = path.join(root, "build/ticket-24-ohana-v8-art-inventory-review-v1");
    await mkdir(output, { recursive: true });
    const overlays = inventory.regions.map(region => ({ regionId: region.regionId,
      // Unknown review-only class renders white; Rules high remains yellow.
      semanticClass: "review_art_surface_not_rules", geometry: { kind: "polygon",
        rings: [region.pixelRing.map(([x, y]) => [x / png.width * 1000, (1 - y / png.height) * 1000])] } }));
    renderOverlay(png, [...binding.regions, ...overlays], "layerA", path.join(output, "art-inventory-versus-source.png"));
    renderOverlay(png, [...rectangles.map(row => ({ regionId: row.cellId, semanticClass: row.semanticClass,
      geometry: { kind: "polygon", rings: [normalization(row.cell)] } })), ...overlays],
    "layerB", path.join(output, "art-inventory-versus-frozen-cells.png"));
    const report = { schema: "ticket24_art_inventory_coverage_review_v1", seedId: binding.seedId,
      bindingHash: binding.bindingHash, overlayHash: freeze.overlayReceipt.overlayHash,
      artSha256, inventoryFile: path.relative(root, inventoryFile),
      inventorySha256: createHash("sha256").update(await readFile(inventoryFile)).digest("hex"),
      interpretation: inventory.interpretation, sampling: "art pixel centre in independent manually traced annotation; union of matching source polygons and actual frozen cells",
      rows, fullMapInventoryComplete: inventory.fullMapInventoryComplete,
      manualArtBoundaryAcceptance: false, rulesAuthority: false, trainingTruth: false,
      noCompilerOrGraphRerun: true, roomMutations: 0, providerCalls: 0,
      caveat: "An annotation is a candidate art interpretation, not a certified height or full-map inventory. Coverage is against the polygon interior, not a pixel classifier or continuous-boundary proof. Review source/height/access before promotion." };
    await writeFile(path.join(output, "art-inventory-coverage-review.json"), JSON.stringify(report, null, 2));
    console.log(JSON.stringify({ output, rows, manualArtBoundaryAcceptance: false, providerCalls: 0 }));
    process.exit(0);
  }
  renderOverlay(png, binding.regions, "layerA", path.join(directory, "art-source-contours.png"));
  renderOverlay(png, rectangles.map(row => ({ regionId: row.cellId,
    semanticClass: row.semanticClass, geometry: { kind: "polygon", rings: [normalization(row.cell)] } })),
  "layerB", path.join(directory, "art-frozen-rule-cells.png"));
  const polygons = binding.regions.filter(region => region.geometry.kind === "polygon");
  const missingSourceRegionIds = polygons.filter(region => !certificate.decompositionByRegion
    .some(row => row.regionId === region.regionId)).map(region => region.regionId);
  const isBlocked = semanticClass => semanticClass.startsWith("impassable_");
  const conflicts = [];
  for (let i = 0; i < rectangles.length; i += 1) {
    const a = rectangles[i];
    for (let j = i + 1; j < rectangles.length; j += 1) {
      const b = rectangles[j];
      if (a.regionId === b.regionId || !(isBlocked(a.semanticClass) || isBlocked(b.semanticClass))) continue;
      const dx = Math.min(a.cell.maxXMilliInches, b.cell.maxXMilliInches)
        - Math.max(a.cell.minXMilliInches, b.cell.minXMilliInches);
      const dy = Math.min(a.cell.maxYMilliInches, b.cell.maxYMilliInches)
        - Math.max(a.cell.minYMilliInches, b.cell.minYMilliInches);
      if (dx > 0 && dy > 0) conflicts.push({ leftRegionId: a.regionId, rightRegionId: b.regionId,
        leftClass: a.semanticClass, rightClass: b.semanticClass,
        intersectionSquareMilliInches: dx * dy });
    }
  }
  const report = { schema: "ticket24_frozen_art_rule_review_v1", seedId: binding.seedId,
    bindingHash: binding.bindingHash, overlayHash: freeze.overlayReceipt.overlayHash,
    artSha256, artHashProvenance: "paired offline authoring receipt; not signed pixel acceptance",
    sourcePolygonCount: polygons.length,
    frozenCellRectangleCount: rectangles.length, missingSourceRegionIds,
    sourceClassSeparation: certificate.classSeparation,
    frozenCellConflictCount: conflicts.length, frozenCellConflicts: conflicts,
    allowedLayering: "high-ground with grass/cover; distinct high/ramp/support pieces need separate gate checks",
    decompositionByRegion: certificate.decompositionByRegion,
    artPixelSemanticCompletenessCertified: false,
    manualArtBoundaryAcceptance: "pending; exact source and frozen-cell PNGs supplied for review",
    noCompilerOrGraphRerun: true, roomMutations: 0, providerCalls: 0, trainingTruth: false };
  await writeFile(path.join(directory, "art-rule-review.json"), JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ directory, sourcePolygonCount: polygons.length,
    frozenCellRectangleCount: rectangles.length, missingSourceRegionIds,
    frozenCellConflictCount: conflicts.length, manualArtBoundaryAcceptance: report.manualArtBoundaryAcceptance }));
  process.exit(0);
}
const reportPath = path.resolve(root, process.argv[2]
  || "build/ticket-24-ohana-char-plains-target-diagnostic-20261003-v2/target-diagnostic.json");
const report = JSON.parse(await readFile(reportPath, "utf8"));
// Historical first diagnostic explicitly used V2; never treat it as V3.
const sourcePath = report.sourceModule
  || "content/competitive-map-semantic-geometry/r8-maps/ohana-semantic-geometry-v2.mjs";
const module_ = await import(pathToFileURL(path.resolve(root, sourcePath)));
const raw = module_[Object.keys(module_).find(name => /_SEMANTIC_GEOMETRY_V\d+$/.test(name))];
const binding = createOfficialCompetitiveMapSemanticGeometryBindingV1(raw);
assert.equal(report.bindingHash, binding.bindingHash);
const geometry = compileOfficialCompetitiveMapSemanticRulesGeometryV1({ binding });
const art = await readFile(path.resolve(root, binding.art.assetPath.replace(/^\//, "")));
const { width, height } = await sharp(art).metadata();
const pixel = ({ x, y }) => ({ x: x / binding.battlefield.widthInches * width,
  y: (1 - y / binding.battlefield.heightInches) * height });
const cells = geometry.regions.filter(region =>
  ["impassable_water", "impassable_structure", "standable_high_ground"]
    .includes(region.semanticClass)).map(region => {
  const color = region.semanticClass === "standable_high_ground" ? "#f9c847"
    : region.semanticClass === "impassable_structure" ? "#fc5571" : "#44aeff";
  return region.footprintCells.map(cell => {
    const lo = pixel({ x: cell.minXMilliInches / 1000,
      y: cell.minYMilliInches / 1000 });
    const hi = pixel({ x: cell.maxXMilliInches / 1000,
      y: cell.maxYMilliInches / 1000 });
    assert.ok([lo.x, lo.y, hi.x, hi.y].every(Number.isFinite));
    return `<rect x="${lo.x}" y="${hi.y}" width="${hi.x-lo.x}" height="${lo.y-hi.y}" fill="${color}" fill-opacity="0.35"/>`;
  }).join("");
}).join("");
const sideId = process.argv.slice(3).find(arg => arg.startsWith("--side="))
  ?.slice("--side=".length) || report.sides[0].sideId;
const side = report.sides.find(row => row.sideId === sideId);
assert.ok(side, `saved diagnostic side required: ${sideId}`);
const xml = value => String(value).replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;",
})[char]);
const entryLines = Object.entries(report.entryEdgesByPlayer || {})
  .flatMap(([id, edge]) => edge.segments.map(segment => {
    const horizontal = ["top", "bottom"].includes(segment.side);
    const boundary = segment.side === "top" ? binding.battlefield.heightInches
      : segment.side === "right" ? binding.battlefield.widthInches : 0;
    const from = pixel(horizontal ? { x: segment.startInches, y: boundary }
      : { x: boundary, y: segment.startInches });
    const to = pixel(horizontal ? { x: segment.endInches, y: boundary }
      : { x: boundary, y: segment.endInches });
    const usable = report.sides.find(row => row.sideId === id)?.entrySegments
      ?.find(row => row.segmentId === segment.segmentId)?.usable;
    return `<line x1="${from.x}" y1="${from.y}" x2="${to.x}" y2="${to.y}" stroke="${id === "player1" ? "#a8f7ff" : "#fa9cff"}" stroke-width="14" ${usable === false ? 'stroke-dasharray="16 8"' : ""}/>`;
  })).join("");
const markers = (report.markerTargets || []).map(marker => {
  const point = pixel(marker.coordinate);
  return `<circle cx="${point.x}" cy="${point.y}" r="12" fill="#081420" stroke="#fff" stroke-width="2"/><text x="${point.x}" y="${point.y + 5}" fill="#fff" font-size="15" text-anchor="middle">${marker.number}</text>`;
}).join("");
const dots = (points, color) => points.map(point => {
  const p = pixel(point);
  return `<circle cx="${p.x}" cy="${p.y}" r="2.2" fill="${color}"/>`;
}).join("");
const p = pixel(side.coordinate);
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
${cells}${dots(side.gridEvidence.reachableGroundCentres, "#72fca0")}
${dots(side.gridEvidence.unreachableGroundCentres, "#ff6470")}
${entryLines}${markers}
<circle cx="${p.x}" cy="${p.y}" r="${side.maximumCentreDistanceInches / binding.battlefield.widthInches * width}" fill="none" stroke="#fff" stroke-width="3"/>
<circle cx="${p.x}" cy="${p.y}" r="7" fill="#fff"/>
<rect x="8" y="8" width="1120" height="94" fill="#041321" fill-opacity="0.94"/>
<text x="20" y="35" fill="#fff" font-size="21">OHANA: ${xml(report.deploymentName || "CHAR PLAINS")} / marker${report.targetNumber || 1} / ${xml(sideId)} / 32mm full base</text>
<text x="20" y="63" fill="#fff" font-size="18">Blue: water; Gold: high; Pink: solid; Green: reached; Red: disconnected</text>
<text x="20" y="89" fill="#fff" font-size="18">Edge: cyan P1 / pink P2; dashed = no full-base entry witness</text></svg>`;
const suffix = report.schema.endsWith("_v2") ? `-${sideId}` : "";
const output = path.join(path.dirname(reportPath), `target-geometry-overlay${suffix}.png`);
await sharp(art).composite([{ input: Buffer.from(svg) }]).png().toFile(output);
await writeFile(path.join(path.dirname(reportPath), `target-geometry-overlay${suffix}.svg`), svg);
await sharp(art).extract({ left: 40, top: 835, width: 540, height: 400 })
  .png().toFile(path.join(path.dirname(reportPath), "southwest-art-crop.png"));
await sharp(art).extract({ left: 495, top: 465, width: 275, height: 295 })
  .png().toFile(path.join(path.dirname(reportPath), "central-grove-art-crop.png"));
console.log(JSON.stringify({ output, graphRerun: false, bindingHash: binding.bindingHash }));
