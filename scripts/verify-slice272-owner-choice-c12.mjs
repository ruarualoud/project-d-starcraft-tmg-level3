// Actual owner48 reintroduced a non-existent 20-mineral ability purchase.
// Verify source-addressed control admission and one public owner repair.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {resolveRosterComparisonDesignRequestV1} from '../packages/roster-strategist/roster-comparison-redesign-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),base=root+'/build/slice272-native-design-owner-c12-FgFdWQ';
const dir=base+'/workspace/decision-workflows/native-design-owner-c12';
const before=await fs.readFile(dir+'/workflow.json','utf8'),state=JSON.parse(before);
const readArtifact=async ref=>JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const retained=JSON.parse(await fs.readFile(base+'/result-48.json','utf8'));
const out=await fs.mkdtemp(root+'/build/slice272-owner-choice-c12-');
const report={status:'running',source:retained.ownerResultRef,checks:[],providerCalls:0,nativeActions:0,productionWrites:0};
try{
  if(process.argv.includes('--after-admission')){
    const previous=JSON.parse(await fs.readFile(root+'/build/slice272-owner-choice-c12-JAkt6o/result.json','utf8'));
    assert.equal(previous.source,retained.ownerResultRef);assert.equal(previous.originalAdmitted,false);
    report.inheritedPassedEvidence='build/slice272-owner-choice-c12-JAkt6o/result.json';
  }else{
    const handoff=await resolveRosterComparisonDesignRequestV1({state,cycle:retained.cycle,readArtifact,authorWorkId:retained.ownerWorkId});
    report.originalAdmitted=Boolean(handoff);
    assert.equal(handoff,null,'Unbound free-text purchase request48 must not schedule another design');
    report.checks.push('actual unbound owner48 cannot authorize new design; raw paid output remains unchanged');
  }
  const {verifyOwnerChoice}=await import('./verify-slice272-owner-choice-c12-cases.mjs');
  await verifyOwnerChoice({base,state,retained,readArtifact,report});
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),before);report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
