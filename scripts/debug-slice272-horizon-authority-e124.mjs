import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {rosterInvestigationCapabilityErrorV1} from '../packages/roster-strategist/roster-tool-proof-scope-v1.mjs';
const nav=JSON.parse(await fs.readFile('build/e123-live-current.json'));
const request=JSON.parse(await fs.readFile(nav.workflowDirectory+'/artifacts/dc78236aa11c5cf3249ecfc9157cdf1977640579439075861cef7ad507006807.json'));
const contract=request.promptNodes.find(n=>n.kind==='investigation_capability_contract');
const offer=contract.offers.find(o=>o.operation==='bounded_joint_temporal'&&o.observation==='marker_control');
const make=n=>({nextInvestigation:{proofContract:{version:2,obligations:[{questionNumber:1,observation:offer.observation,proofRequirement:offer.proofRequirement,roundScope:{kind:'bounded_rounds',throughRound:n},spatialScope:{unitIds:['a','b'],markerIds:['1','3'],relation:'joint_state'}}]}}});
const report={providerCalls:0,nativeCalls:0,checks:[]};
try{
 assert.equal(offer.spatialScope.maximumThroughRound,2);
 assert.equal(rosterInvestigationCapabilityErrorV1({decision:make(3),contract})?.code,'investigation_capability_unsupported','Author authorization ignores the actual maximumThroughRound=2');
 report.checks.push('unsupported-round-three-is-not-authorized');
 assert.equal(rosterInvestigationCapabilityErrorV1({decision:make(2),contract}),null);
 assert.equal(rosterInvestigationCapabilityErrorV1({decision:make(1000000),contract})?.code,'investigation_capability_unsupported');
 const unsupported=make(2);unsupported.nextInvestigation.proofContract.obligations[0].observation='earliest_arrival';unsupported.nextInvestigation.proofContract.obligations[0].proofRequirement='optimality_proof';
 assert.equal(rosterInvestigationCapabilityErrorV1({decision:unsupported,contract})?.code,'investigation_capability_unsupported');
 report.checks.push('supported-bounded-query-preserved-and-unbounded-or-global-proof-rejected');report.pass=true;
}catch(e){report.pass=false;report.error=e.message;process.exitCode=1;}
console.log(JSON.stringify(report));
