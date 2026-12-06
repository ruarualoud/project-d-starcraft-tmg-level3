// Reproduce r13's real false-positive preflight through the shared product gate.
// Saved model/Native artifacts are read-only; injected verdicts are labelled.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {assessRosterComparisonDecisionPreflightV1} from '../packages/roster-strategist/roster-comparison-purpose-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const dir=root+'/build/slice272-native-design-owner-c12-FgFdWQ/workspace/decision-workflows/native-design-owner-c12';
const original=await fs.readFile(dir+'/workflow.json','utf8'),state=JSON.parse(original);
const readArtifact=async ref=>JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const work=state.work.find(w=>w.id.endsWith(':purpose:v13'));
const preflight=state.work.find(w=>w.comparisonPurposeResultRef===work.resultRef&&w.resultRef);
const out=await fs.mkdtemp(root+'/build/slice272-mechanism-grounding-c12-');
const report={status:'running',design:work.resultRef,review:preflight.resultRef,checks:[],providerCalls:0,nativeActions:0,productionWrites:0};
try{
  const verdict=await assessRosterComparisonDecisionPreflightV1({state,work,preflight,readArtifact});
  report.actualAdmission=verdict.status;
  assert.notEqual(verdict.status,'accepted','Real r13 approval never addressed its individual mechanism claims or original owner scope');
  report.checks.push('real r13 aggregate approval cannot authorize execution without claim-level grounding');
  // Additional focused assertions are loaded only after the initial real RED.
  const {verifyGrounding}=await import('./verify-slice272-mechanism-grounding-c12-cases.mjs');
  await verifyGrounding({state,work,preflight,readArtifact,report});
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),original);
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
console.log(JSON.stringify({out,...report}));
