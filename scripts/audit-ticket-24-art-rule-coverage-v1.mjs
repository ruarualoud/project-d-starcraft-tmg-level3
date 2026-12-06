#!/usr/bin/env node
// Candidate-only visual diagnostic. Uses actual production compiler cells,
// never a terrain bbox, room freeze substitution, mission mask or new Room.
import assert from "node:assert/strict";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { compileOfficialCompetitiveMapSemanticRulesGeometryV1,
  verifyOfficialCompetitiveMapSemanticRulesGeometryV1 } from
  "../packages/product-composition/official-competitive-map-semantic-rules-adapter-v1.mjs";
import { auditSemanticGeometryClassSeparationV1 } from
  "../packages/product-composition/official-competitive-map-semantic-geometry-v1.mjs";
import { renderOverlay } from "./support/ticket-24-slice-254r8-render-kit-v1.mjs";
import { loadPng } from "./support/ticket-24-slice-254r8-2-measure-kit-v1.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const [bindingArgument, inventoryArgument, outputArgument] = process.argv.slice(2);
assert.ok(bindingArgument && inventoryArgument && outputArgument,
  "usage: audit ... build/BINDING.json scripts/support/INVENTORY.mjs build/OUTPUT");
const bindingFile = path.resolve(root, bindingArgument);
const inventoryFile = path.resolve(root, inventoryArgument);
const output = path.resolve(root, outputArgument);
const savedGeometryArgument=process.argv.slice(5).find(arg=>arg.startsWith("--compiled-geometry="))?.slice("--compiled-geometry=".length);
const boundaryOnly=process.argv.includes("--boundary-review-only");
const regionOverlapOnly=process.argv.includes("--region-overlap-review-only");
const coverageOnly=process.argv.includes("--positive-negative-review-only");
const selectedClass=process.argv.find(arg=>arg.startsWith("--semantic-class="))?.slice("--semantic-class=".length);
assert.ok([boundaryOnly,regionOverlapOnly,coverageOnly].filter(Boolean).length<=1,"choose exactly one focused review scope");
assert.ok(!selectedClass||coverageOnly,"semantic class selection requires focused positive/negative review");
assert.ok(!(boundaryOnly||regionOverlapOnly)||savedGeometryArgument,"focused boundary/overlap review requires saved same-binding compiled cells");
assert.ok([bindingFile, output].every(filename => filename.startsWith(path.join(root, "build") + path.sep)));
assert.ok(inventoryFile.startsWith(path.join(root, "scripts", "support") + path.sep));
const binding = JSON.parse(await readFile(bindingFile, "utf8"));
const preflight = JSON.parse(await readFile(path.join(path.dirname(bindingFile), "simple-ring-preflight.json"), "utf8"));
assert.equal(preflight.bindingHash, binding.bindingHash);
const { ART_INVENTORY: inventory } = await import(pathToFileURL(inventoryFile));
assert.equal(inventory.seedId, binding.seedId);
assert.equal(inventory.pixelOrigin, "top_left");
assert.equal(inventory.rulesAuthority, false);
const artFile = path.resolve(root, binding.art.assetPath.replace(/^\//, ""));
assert.ok(artFile.startsWith(path.join(root, "assets") + path.sep));
const artSha256 = createHash("sha256").update(await readFile(artFile)).digest("hex");
assert.equal(artSha256, preflight.artSha256);
assert.equal(artSha256, inventory.artSha256);
const art = loadPng(binding.art.assetPath.replace(/^\//, ""));
assert.deepEqual(inventory.pixelSize, { width: art.width, height: art.height });
const savedGeometryFile=savedGeometryArgument?path.resolve(root,savedGeometryArgument):null;
assert.ok(!savedGeometryFile||savedGeometryFile.startsWith(path.join(root,"build")+path.sep));
const geometry=savedGeometryFile?JSON.parse(await readFile(savedGeometryFile,"utf8"))
  :compileOfficialCompetitiveMapSemanticRulesGeometryV1({ binding });
verifyOfficialCompetitiveMapSemanticRulesGeometryV1(geometry);
assert.equal(geometry.bindingHash,binding.bindingHash);
if (regionOverlapOnly) {
  await mkdir(output,{recursive:true});
  const { reviewArtRuleRegionOverlapsV1 } = await import("./support/art-class-mask-boundary-review-v1.mjs");
  const representations = await reviewArtRuleRegionOverlapsV1({binding,geometry,art,output});
  const report = {
    schema:"ticket24_candidate_source_compiled_region_overlap_review_v1",
    reviewedScope:["source_impassable_class_separation_contract","source_and_compiled_sampled_pair_overlap"],
    bindingHash:binding.bindingHash,semanticRulesGeometryHash:geometry.semanticRulesGeometryHash,
    artSha256,savedCompiledGeometryFile:path.relative(root,savedGeometryFile),sourceRecompiledByThisRun:false,
    sourceImpassableSeparation:auditSemanticGeometryClassSeparationV1(binding),
    representations,legend:{red:"forbidden positive-area conflict witness",teal:"allowed passable layering"},
    inventoryCompletenessClaim:false,fullMapAcceptance:false,manualArtBoundaryAcceptance:false,
    roomMutations:0,providerCalls:0,trainingTruth:false,
  };
  await writeFile(path.join(output,"region-overlap-review.json"),JSON.stringify(report,null,2));
  console.log(JSON.stringify({...report,representations:representations.map(({pairs,...row})=>({...row,pairCount:pairs.length}))}));
  process.exit(0);
}
const polygons = binding.regions.filter(region => region.geometry.kind === "polygon");
const rectangles = geometry.regions.flatMap(region => region.footprintCells.map((cell, index) => ({
  regionId: region.regionId, cellId: `${region.regionId}:${index}`,
  semanticClass: region.semanticClass, cell,
})));
const xy = p => Array.isArray(p) ? p : [p.x, p.y];
const inRing = ([x,y], ring) => {
  let inside = false;
  for (let i=0,j=ring.length-1; i<ring.length; j=i++) {
    const [ax,ay]=xy(ring[i]); const [bx,by]=xy(ring[j]);
    if ((ay>y)!==(by>y) && x<(bx-ax)*(y-ay)/(by-ay)+ax) inside=!inside;
  }
  return inside;
};
const inPolygon = (point, rings) => inRing(point,rings[0])
  && !rings.slice(1).some(ring => inRing(point,ring));
function sample(region, classes) {
  const sources=polygons.filter(p=>classes.includes(p.semanticClass));
  const cells=rectangles.filter(p=>classes.includes(p.semanticClass));
  const xs=region.pixelRing.map(p=>p[0]); const ys=region.pixelRing.map(p=>p[1]);
  let pixels=0, sourceCovered=0, compiledCovered=0, multipleSource=0;
  const sourceIds=new Set(), compiledIds=new Set();
  for(let y=Math.max(0,Math.floor(Math.min(...ys)));y<Math.min(art.height,Math.ceil(Math.max(...ys)));y++) {
    for(let x=Math.max(0,Math.floor(Math.min(...xs)));x<Math.min(art.width,Math.ceil(Math.max(...xs)));x++) {
      if(!inRing([x+0.5,y+0.5],region.pixelRing)) continue;
      pixels++;
      const n=[(x+0.5)/art.width*1000,(1-(y+0.5)/art.height)*1000];
      const matches=sources.filter(p=>inPolygon(n,p.geometry.rings));
      matches.forEach(p=>sourceIds.add(p.regionId));
      if(matches.length) sourceCovered++;
      if(matches.length>1) multipleSource++;
      const mx=n[0]*binding.battlefield.widthInches, my=n[1]*binding.battlefield.heightInches;
      const occupied=cells.filter(({cell:c})=>mx>=c.minXMilliInches && mx<c.maxXMilliInches
        && my>=c.minYMilliInches && my<c.maxYMilliInches);
      occupied.forEach(p=>compiledIds.add(p.regionId));
      if(occupied.length) compiledCovered++;
    }
  }
  assert.ok(pixels>0);
  return { regionId:region.regionId, pixelCount:pixels, sourceCovered, compiledCovered,
    sourceUncovered:pixels-sourceCovered, compiledUncovered:pixels-compiledCovered,
    sourceCoverageFraction:sourceCovered/pixels, compiledCoverageFraction:compiledCovered/pixels,
    multipleSourceCoveredPixels:multipleSource, sourceRegionIds:[...sourceIds],
    compiledRegionIds:[...compiledIds], note:region.note };
}
assert.ok(!selectedClass||binding.regions.some(region=>region.semanticClass===selectedClass),"selected semantic class exists");
const selectedPositive=selectedClass?inventory.regions.filter(r=>r.expectedSemanticClass===selectedClass):inventory.regions;
const selectedNegative=selectedClass?(inventory.exclusions||[]).filter(r=>r.forbiddenSemanticClasses.includes(selectedClass)):(inventory.exclusions||[]);
const rows=boundaryOnly?[]:selectedPositive.map(region=>({ ...sample(region,[region.expectedSemanticClass]),
  expectedSemanticClass:region.expectedSemanticClass }));
const exclusions=boundaryOnly?[]:selectedNegative.map(region=>({ ...sample(region,selectedClass?[selectedClass]:region.forbiddenSemanticClasses),
  forbiddenSemanticClasses:region.forbiddenSemanticClasses,
  interpretation:"covered means unwanted height/class coverage, not free-ground walkability" }));
const pairs=new Map();
for(let i=0;!boundaryOnly&&!coverageOnly&&i<rectangles.length;i++) for(let j=i+1;j<rectangles.length;j++) {
  const a=rectangles[i],b=rectangles[j];
  if(a.regionId===b.regionId) continue;
  const dx=Math.min(a.cell.maxXMilliInches,b.cell.maxXMilliInches)-Math.max(a.cell.minXMilliInches,b.cell.minXMilliInches);
  const dy=Math.min(a.cell.maxYMilliInches,b.cell.maxYMilliInches)-Math.max(a.cell.minYMilliInches,b.cell.minYMilliInches);
  if(dx<=0||dy<=0) continue;
  const ids=[a.regionId,b.regionId].sort(); const key=ids.join("|");
  const forbidden=a.semanticClass.startsWith("impassable_")||b.semanticClass.startsWith("impassable_")
    ||(a.semanticClass==="standable_high_ground"&&b.semanticClass==="standable_high_ground");
  const entry=pairs.get(key)||{ regionIds:ids, classes:[a.semanticClass,b.semanticClass],
    relation:forbidden?"forbidden_positive_area_overlap":"allowed_passable_layering",
    intersectingRectanglePairs:0, intersectionSquareMilliInches:0 };
  entry.intersectingRectanglePairs++; entry.intersectionSquareMilliInches+=dx*dy; pairs.set(key,entry);
}
const overlaps=[...pairs.values()];
const toNormalized=c=>[
  [c.minXMilliInches,c.minYMilliInches],[c.maxXMilliInches,c.minYMilliInches],
  [c.maxXMilliInches,c.maxYMilliInches],[c.minXMilliInches,c.maxYMilliInches],
].map(([x,y])=>[x/binding.battlefield.widthInches,y/binding.battlefield.heightInches]);
const reviewContours=[...inventory.regions,...(inventory.exclusions||[])].map(region=>({
  regionId:region.regionId, semanticClass:"art_review_only", geometry:{kind:"polygon",
    rings:[region.pixelRing.map(([x,y])=>[x/art.width*1000,(1-y/art.height)*1000])] },
}));
await mkdir(output,{recursive:true});
const {reviewCompleteArtClassesV1}=await import("./support/art-class-mask-boundary-review-v1.mjs");
const completeClassBoundaryReviews=coverageOnly?[]:await reviewCompleteArtClassesV1({binding,geometry,inventory,art,output});
renderOverlay(art,[...binding.regions,...reviewContours],"layerA",path.join(output,"art-source-contours.png"));
renderOverlay(art,[...rectangles.map(row=>({regionId:row.cellId,semanticClass:row.semanticClass,
  geometry:{kind:"polygon",rings:[toNormalized(row.cell)]}})),...reviewContours],
  "layerB",path.join(output,"art-compiled-rule-cells.png"));
const report={schema:"ticket24_candidate_art_rule_coverage_v1",seedId:binding.seedId,
  reviewedScope:coverageOnly?["positive_negative_coverage"]:boundaryOnly?["complete_class_boundary_distance"]:["positive_negative_coverage","cross_region_overlap","complete_class_boundary_distance"],
  selectedSemanticClass:selectedClass||null,
  bindingHash:binding.bindingHash,semanticRulesGeometryHash:geometry.semanticRulesGeometryHash,
  artSha256,inventoryFile:path.relative(root,inventoryFile),
  inventorySha256:createHash("sha256").update(await readFile(inventoryFile)).digest("hex"),
  savedCompiledGeometryFile:savedGeometryFile?path.relative(root,savedGeometryFile):null,
  sourceRecompiledByThisRun:savedGeometryFile===null,
  completeClassBoundaryReviews,
  annotationRevisionEvidence:inventory.annotationRevisionEvidence||null,
  remainingArtFamilies:inventory.remainingFamilies||null,
  rows,exclusions,regionOverlaps:overlaps,
  forbiddenRegionOverlapCount:boundaryOnly||coverageOnly?null:overlaps.filter(p=>p.relation.startsWith("forbidden_")).length,
  sourcePolygonCount:polygons.length,compiledCellRectangleCount:rectangles.length,
  missingCompiledRegionIds:polygons.filter(p=>!geometry.regions.some(r=>r.regionId===p.regionId)).map(p=>p.regionId),
  sampling:"independent art pixel centres compared with source polygons and actual production-compiled footprintCells; never bounding rectangles",
  fullMapInventoryComplete:inventory.fullMapInventoryComplete,manualArtBoundaryAcceptance:false,
  roomFreezeAuthority:false,trainingTruth:false,roomMutations:0,providerCalls:0,
  caveat:"Partial independent annotations do not certify all map pixels. Positive samples quantify missing coverage; negative samples quantify unwanted coverage. Allowed vegetation/cover layering is not rejected. Ramp access/full-base routes and tasks require separate evidence.",
};
await writeFile(path.join(output,"art-rule-coverage-report.json"),JSON.stringify(report,null,2));
await writeFile(path.join(output,"candidate-compiled-geometry.json"),JSON.stringify(geometry,null,2));
console.log(JSON.stringify({output,rows,exclusions,forbiddenRegionOverlapCount:report.forbiddenRegionOverlapCount,
  missingCompiledRegionIds:report.missingCompiledRegionIds,manualArtBoundaryAcceptance:false,providerCalls:0}));
