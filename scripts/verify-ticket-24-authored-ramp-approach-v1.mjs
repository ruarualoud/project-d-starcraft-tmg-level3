#!/usr/bin/env node
// Concrete regression: an authored open-ground endpoint was unconditionally
// extrapolated by 6.48in. Compile semantics only, not a map/Room acceptance gate.
import assert from "node:assert/strict";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { OHANA_SEMANTIC_GEOMETRY_V13 as source } from
  "../build/ticket-24-ohana-v13-art-access-candidate-v1/candidate-binding.mjs";
import { createOfficialCompetitiveMapSemanticGeometryBindingV1 } from
  "../packages/product-composition/official-competitive-map-semantic-geometry-v1.mjs";
import { compileOfficialCompetitiveMapSemanticRulesGeometryV1,
  verifyOfficialCompetitiveMapSemanticRulesGeometryV1,
  SEMANTIC_RULES_AUTHORED_APPROACH_POLICY, SEMANTIC_RULES_AUTHORED_APPROACH_VERSION } from
  "../packages/product-composition/official-competitive-map-semantic-rules-adapter-v1.mjs";

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const output=path.join(root,"build/ticket-24-authored-ramp-approach-regression-v1");
const binding=createOfficialCompetitiveMapSemanticGeometryBindingV1(source);
const saved=JSON.parse(await readFile(path.join(root,
  "build/ticket-24-ohana-v13-art-access-review-v1/candidate-compiled-geometry.json"),"utf8"));
const legacy=compileOfficialCompetitiveMapSemanticRulesGeometryV1({binding});
assert.deepEqual(legacy,saved,"new optional policy must not alter the complete legacy geometry/hash");

const reviewed=structuredClone(source);
const ramp=reviewed.regions.find(region=>region.regionId==="ramp_pem_west");
ramp.geometry.approachPolicy=SEMANTIC_RULES_AUTHORED_APPROACH_POLICY;
const currentBinding=createOfficialCompetitiveMapSemanticGeometryBindingV1(reviewed);
const current=compileOfficialCompetitiveMapSemanticRulesGeometryV1({binding:currentBinding});
const access=current.regions.find(region=>region.regionId==="plateau_east_mid")
  .accessPoints.find(point=>point.sourceRampRegionId===ramp.regionId);
const expected=ramp.geometry.path.map(point=>({
  xMilliInches:Math.round(point[0]/1000*currentBinding.battlefield.widthInches*1000),
  yMilliInches:Math.round(point[1]/1000*currentBinding.battlefield.heightInches*1000),
}));
assert.deepEqual(access.groundApproachPathMilli,expected,"explicit ground/high endpoint order and values must survive compilation");
assert.equal(current.version,SEMANTIC_RULES_AUTHORED_APPROACH_VERSION);
assert.equal(verifyOfficialCompetitiveMapSemanticRulesGeometryV1(current),true);

const reversed=structuredClone(reviewed);
reversed.regions.find(region=>region.regionId===ramp.regionId).geometry.path.reverse();
assert.throws(()=>compileOfficialCompetitiveMapSemanticRulesGeometryV1({
  binding:createOfficialCompetitiveMapSemanticGeometryBindingV1(reversed),
}),/SEMANTIC_RULES_AUTHORED_APPROACH_INVALID:ramp_pem_west/u,
"explicit reversed ground/high intent must fail instead of being silently inferred or snapped");
const report={schema:"ticket24_authored_ramp_approach_regression_v1",
  checks:["legacy_complete_geometry_unchanged","authored_endpoints_preserved_with_version","reversed_intent_rejected"],
  legacyBindingHash:binding.bindingHash,legacyGeometryHash:legacy.semanticRulesGeometryHash,
  currentBindingHash:currentBinding.bindingHash,currentGeometryHash:current.semanticRulesGeometryHash,
  authoredEndpoints:expected,legacyDerivedEndpoints:saved.regions.find(region=>region.regionId==="plateau_east_mid").accessPoints[0].groundApproachPathMilli,
  sourceChangedForPolicyOnly:true,mapAcceptance:false,roomMutations:0,providerCalls:0,trainingTruth:false};
await mkdir(output,{recursive:true});
await writeFile(path.join(output,"report.json"),JSON.stringify(report,null,2));
console.log(JSON.stringify({checks:report.checks,authoredEndpoints:expected,
  reportFile:path.relative(root,path.join(output,"report.json")),providerCalls:0}));
