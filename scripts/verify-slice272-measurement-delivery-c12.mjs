// Concrete follow-up: production resolves source:work to workId (not id).
// The configuration projector lost the newly corrected facts at that seam.
import fs from 'node:fs/promises';import assert from 'node:assert/strict';
import {projectRosterMeasurementConfigurationInputsV1 as project} from '../packages/roster-strategist/roster-measurement-configuration-v1.mjs';
import {projectRosterEvidenceReferenceClosureV1 as resolveReferences} from '../packages/roster-strategist/roster-workflow-evidence-lineage-v1.mjs';
const root=new URL('../',import.meta.url).pathname;
const dir=root+'build/slice272-product-generation-v645-UqljZ4/workspace/decision-workflows/decision-a171b8e1-b2f6-480d-a74b-20cd9ea86ef7';
const bytes=await fs.readFile(dir+'/workflow.json','utf8'),state=JSON.parse(bytes),cache=new Map();
const get=async ref=>{if(!cache.has(ref))cache.set(ref,JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8')));return structuredClone(cache.get(ref));};
const author=state.work.find(w=>w.calculationScopeRecoveryOf),assignment=await get(author.inputRef);
const expected=['correctedFacts0','correctedFacts1'].map(key=>{
  const input=assignment.inputs[key],work=state.work.find(w=>w.id===input.workId),entry=state.evidence.find(e=>e.id==='tool:'+work.id);
  return {work,entry};
});
const report={providerCalls:0,nativeCalls:0,productionWrites:0,checks:[]};
const check=(name,fn)=>{try{fn();report.checks.push({name,status:'passed'});}catch(e){report.checks.push({name,status:'failed',error:e.message});}};
for(const directoryMode of ['actual_assignment','with_assigned_directory']){
  const a=structuredClone(assignment);
  if(directoryMode==='with_assigned_directory')a.inputs.sourceDirectory={source:'literal',value:{entries:[{sourceEvidenceId:assignment.inputs.previousStrategicDecision.evidenceId}]}};
  const inputs=await project({assignment:a,state,readArtifact:get,resolveReferences});
  check(directoryMode,()=>{const matrix=inputs.measurementConfigurations?.value;
    assert.ok(matrix);for(const {entry}of expected){const m=matrix.measurements.find(m=>m.sourceEvidenceId===entry.id);assert.ok(m,'Corrected work result was omitted');assert.equal(m.configurationStatus,'resolved');}
  });
}
// The RED run also checked the experience index and it already passed: actual
// receipts contain top-level participant IDs. Do not change or rerun that seam.
report.previouslyPassedNotRerun=['experience participant IDs (xm2a6m)'];
assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);
report.status=report.checks.every(c=>c.status==='passed')?'passed':'failed';if(report.status==='failed')process.exitCode=1;
const out=await fs.mkdtemp(root+'build/slice272-measurement-delivery-c12-');await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
