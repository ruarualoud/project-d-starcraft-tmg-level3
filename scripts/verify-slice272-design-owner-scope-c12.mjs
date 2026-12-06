// Real r7 drifted from the delegated counter-charge decision to an upgrade
// comparison; preflight received the proposed design, not the owner request.
import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';
import {createRosterComparisonPreflightWorkV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),base=root+'/build/slice272-native-design-owner-c12-FgFdWQ/workspace/decision-workflows/native-design-owner-c12';
const bytes=await fs.readFile(base+'/workflow.json','utf8'),state=JSON.parse(bytes);
const purpose=state.work.find(w=>w.id.endsWith(':purpose:v7'));
const oldReview=state.work.find(w=>w.id.endsWith(':purpose:v7:native-measurement-preflight'));
const out=await fs.mkdtemp(root+'/build/slice272-design-owner-scope-c12-');
const report={checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
try{
  assert.ok(purpose.inputs.redesignContract?.value?.source?.request?.decisionToEnable);
  assert.equal(oldReview.inputs.designOwnerScope,undefined,'Saved failure source must stay unchanged');
  const work=createRosterComparisonPreflightWorkV1({current:state,id:'injected:scope:preflight',
    cycleId:purpose.strategyComparisonDesignCycleId,purposeWorkId:purpose.id,purposeResultRef:purpose.resultRef,
    toolDescriptor:oldReview.inputs.tools.value,decisionContract:oldReview.inputs.comparisonDecisionContract.value});
  assert.deepEqual(work.inputs.designOwnerScope,purpose.inputs.redesignContract,
    'Preflight lacks the strategic owner decision it must hold the design against');
  assert.deepEqual(work.inputs.designOwnerRequest,purpose.inputs.authorRedesignRequest);
  assert.match(work.inputs.decisionTestReview.value.instruction,/same delegated decision/);
  assert.equal(work.inputs.proposedDesign.id,'role:'+purpose.id);
  report.checks.push('real preflight receives exact owner scope and source separately from the proposed replacement');
  const plain=structuredClone(state);const p=plain.work.find(w=>w.id===purpose.id);
  delete p.inputs.redesignContract;delete p.inputs.authorRedesignRequest;
  const ordinary=createRosterComparisonPreflightWorkV1({current:plain,id:'injected:scope:ordinary',
    cycleId:p.strategyComparisonDesignCycleId,purposeWorkId:p.id,purposeResultRef:p.resultRef,
    toolDescriptor:oldReview.inputs.tools.value});
  assert.equal(ordinary.inputs.designOwnerScope,undefined);
  report.checks.push('ordinary first design does not invent an owner instruction');
  assert.equal(await fs.readFile(base+'/workflow.json','utf8'),bytes);report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
