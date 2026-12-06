import fs from 'node:fs';
import z from 'node:zlib';
import path from 'node:path';
import assert from 'node:assert/strict';
import {evaluateOfficialChargeEndpointCoverProofV1 as endpoints} from '../packages/rule-atoms/official-charge-composite-cross-section-proof-v1.mjs';
import {evaluateOfficialChargeOccupiedCrossSectionShortfallProofV1 as proof} from '../packages/rule-atoms/official-charge-occupied-cross-section-proof-v1.mjs';
const dir=path.resolve(process.argv[2]);fs.mkdirSync(dir,{recursive:true});
const report={status:'running',checks:[],modelCalls:0,originalWrites:0};
try {
 const state=JSON.parse(z.gunzipSync(fs.readFileSync('build/systematic-repair-20261110/terminal-engineering/daybreak-385.json.gz'))).state;
 report.proof=proof(state);
 assert(report.proof.allLegalChargePathsExcluded,'r385 must have a certified legal failure successor');
 assert.equal(report.proof.algorithmVersion,'endpoint_complete_cover_v1');
 assert.equal(report.proof.targetCertificates.length,6);
 assert.equal(report.proof.terrainTraversalRestricted,false);
 report.checks.push('All six target-model engagement endpoint domains covered; no Raptor traversal restriction used.');
 const noTerrain=structuredClone(state);noTerrain.board.terrain=[];
 report.withoutTerrain=endpoints(noTerrain);
 assert.equal(report.withoutTerrain.allLegalChargePathsExcluded,false);
 const longer=structuredClone(state);longer.pendingAction.maxDistanceMilliInches=18000;
 report.longer=endpoints(longer);
 assert.equal(report.longer.allLegalChargePathsExcluded,false);
 report.checks.push('Removing terrain or allowing 18 inches admits unresolved endpoints: no invented failure.');
 // The r385 proof depends on exact native rectangles, never a composite hull.
 const hulls=structuredClone(state);for(const t of hulls.board.terrain)t.terrainGroupId='counterexample-relaxed-group';
 assert.equal(endpoints(hulls).allLegalChargePathsExcluded,false);
 report.checks.push('Potential composite surface support is omitted rather than blocked by an outer hull.');
 report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack};process.exitCode=1;}
fs.writeFileSync(dir+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
