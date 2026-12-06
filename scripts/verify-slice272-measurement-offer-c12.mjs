// Actual r2 falsely accepted scenario construction as a casualty measurement.
// This reproduces that exact admission error; no model or Native execution.
import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';
import {assessRosterComparisonDesignSubmissionV1} from '../packages/roster-strategist/roster-comparison-participant-preflight-v1.mjs';
import {assessRosterComparisonDecisionPreflightV1,rosterComparisonPurposeFromProposalV1} from '../packages/roster-strategist/roster-comparison-purpose-v1.mjs';
import {rosterToolCapabilityCatalogueV1,resolveRosterToolDescriptorV1} from '../packages/roster-strategist/roster-tool-proof-scope-v1.mjs';
import {rosterComparisonResultPartitionV2} from '../packages/roster-strategist/roster-comparison-decision-test-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),proof=path.join(root,'build/slice272-decision-test-proof-c12-HKuUk3');
const base=path.join(root,'build/slice272-product-generation-v645-UqljZ4/workspace/decision-workflows/decision-a171b8e1-b2f6-480d-a74b-20cd9ea86ef7');
const bytes=await fs.readFile(path.join(proof,'workflow/workflow.json'),'utf8'),state=JSON.parse(bytes);
const get=async ref=>{try{return JSON.parse(await fs.readFile(path.join(proof,'workflow/artifacts',ref+'.json'),'utf8'));}
catch(e){if(e.code!=='ENOENT')throw e;return JSON.parse(await fs.readFile(path.join(base,'artifacts',ref+'.json'),'utf8'));}};
const original=state.work.find(w=>w.id==='decision-test-proof:design:r2'),review=state.work.find(w=>w.id===original.id+':preflight');
const purpose=rosterComparisonPurposeFromProposalV1(await get(original.resultRef));
const directory=JSON.parse(await fs.readFile(proof+'/request-12.json','utf8')).request.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs.tools.value;
const descriptor=await resolveRosterToolDescriptorV1({descriptor:directory,state,readArtifact:get});
const catalogue=rosterToolCapabilityCatalogueV1(descriptor);
const work={...original,inputs:{...original.inputs,comparisonCapabilities:{source:'literal',value:catalogue}}};
const out=await fs.mkdtemp(path.join(root,'build/slice272-measurement-offer-c12-'));
const report={status:'running',originalDesign:original.resultRef,actualReview:review.resultRef,checks:[],providerCalls:0,nativeCalls:0};
try{
  assert.equal(descriptor.schema,'roster_workflow_tools_v1');
  assert.throws(()=>rosterToolCapabilityCatalogueV1(directory),/REQUIRES_FULL_TOOL_DESCRIPTOR/);
  const result=await assessRosterComparisonDesignSubmissionV1({state,work,purpose,readArtifact:get});
  assert.equal(result.status,'decision_contract_invalid','Constructing a scene does not measure casualty outcomes');
  assert.ok(result.decisionErrors.some(e=>e.code==='comparison_measurement_projection_unavailable'));
  assert.equal((await assessRosterComparisonDecisionPreflightV1({state,work,preflight:review,readArtifact:get})).status,'decision_contract_invalid');
  report.checks.push('Actual false-green review cannot authorize the unimplemented measurement');
  const valid=structuredClone(purpose),metric=valid.decisionTest.measurements[0];
  Object.assign(metric,{toolOperation:'probability',queryKind:null,mathKind:null,observable:'expectedCasualties',valueType:'number',unit:'models'});
  Object.assign(valid.decisionTest.comparisonRule,{direction:'lower',minimumDifference:0.5});
  assert.equal((await assessRosterComparisonDesignSubmissionV1({state,work,purpose:valid,readArtifact:get})).status,'matched');
  for(const modification of [{observable:'inventedDamage'},{unit:'HP'},{valueType:'boolean',unit:'boolean'}]){
    const changed=structuredClone(valid);Object.assign(changed.decisionTest.measurements[0],modification);
    if(modification.valueType==='boolean')changed.decisionTest.comparisonRule.minimumDifference=0;
    assert.equal((await assessRosterComparisonDesignSubmissionV1({state,work,purpose:changed,readArtifact:get})).status,'decision_contract_invalid');
  }
  report.checks.push('Actual calculator metric passes addressing only; fabricated field/unit/type fail. This injected purpose is NOT semantic strategy approval');
  const partition=rosterComparisonResultPartitionV2(purpose.decisionTest);
  assert.equal(partition.booleanTruthTable.find(row=>row.current===true&&row.alternative===false).branch,'refutes');
  assert.equal(partition.booleanTruthTable.find(row=>row.current===false&&row.alternative===true).branch,'supports');
  report.checks.push('Exact counterexample to actual reviewer: higher prefers a TRUE alternative, not FALSE');
  assert.equal(await fs.readFile(path.join(proof,'workflow/workflow.json'),'utf8'),bytes);
  report.status='passed';
}catch(e){report.status='failed';report.error=e.message;process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
