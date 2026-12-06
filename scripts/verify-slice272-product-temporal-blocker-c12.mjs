// Actual E7Jbhw r2 defects: the product facade omitted two Native methods;
// the rejected author command received no field-specific blocker diagnostic.
// Isolated product workspace; no Provider, game or original workflow mutation.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {rosterInvestigationCapabilityContractV1,rosterInvestigationCapabilityErrorV1} from '../packages/roster-strategist/roster-tool-proof-scope-v1.mjs';
import {rosterStrategyProgressContractV1,rosterStrategyProgressErrorsV1} from '../packages/roster-strategist/roster-strategy-progress-contract-v1.mjs';
import {projectRosterWorkflowFeedbackRecoveryV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
const root=process.cwd(),out=await fs.mkdtemp(path.join(root,'build/slice272-product-temporal-blocker-c12-'));
const source=path.join(root,'build/slice272-product-generation-v645-E7Jbhw/workspace/decision-workflows/decision-7a110025-576b-4df8-985a-a34bf3b23226');
const read=file=>fs.readFile(file,'utf8').then(JSON.parse),get=ref=>read(path.join(source,'artifacts',ref+'.json'));
const before=await fs.readFile(path.join(source,'workflow.json'),'utf8'),state=JSON.parse(before);
const work=state.work.find(w=>w.id==='product:after-teach:r2:subject-v1');
const last=work.operationState.calls.at(-1),request=await get(last.requestRef),reply=await get(last.replyRef);
const report={providerCalls:0,liveRoomCalls:0,productionWrites:0,sourceReplyRef:last.replyRef,checks:[]};
async function check(name,fn){try{await fn();report.checks.push({name,status:'passed'});}catch(e){report.checks.push({name,status:'failed',error:e.stack});process.exitCode=1;}}
await check('same-product facade exposes existing bounded tools and truthful proof scopes',async()=>{
  const config=await read(path.join(root,'build/ticket-23-three-arm-performance-baseline-20261010-v1/common-v79-plan-recovery-config.private.json'));
  const product=await createRosterPlanningProductModuleV1({root,fixtureRoot:config.fixtureRoot,
    mapConfiguration:await read(config.mapConfigurationFile),dataDirectory:path.join(out,'workspace')});
  try{
    const draft=await get(state.draftRef);
    const run=await product.openDecisionWorkflow({runId:'product-temporal-wiring',candidateInput:draft.candidateInput,
      setup:{sideKey:'player1',opponentFactionRecordKey:'tactical_cards:kerrigan_s_swarm'}});
    const descriptor=run.tools(),names=descriptor.operations.map(x=>x.operation);
    const missing=['bounded_arrival_control','bounded_unit_temporal'].filter(n=>!names.includes(n));
    assert.deepEqual(missing,[],'Native implements these tools but Web/App product facade omits them');
    const contract=rosterInvestigationCapabilityContractV1(descriptor);
    const temporal=contract.offers.filter(o=>o.operation==='bounded_unit_temporal');
    assert.deepEqual(temporal.map(o=>[o.observation,o.proofRequirement,o.roundKinds]),
      [['arrival_round','conditional_witness',['bounded_rounds']]]);
    const obligation={questionNumber:1,observation:'arrival_round',proofRequirement:'conditional_witness',roundScope:{kind:'bounded_rounds',throughRound:2}};
    assert.equal(rosterInvestigationCapabilityErrorV1({decision:{nextInvestigation:{proofContract:{obligations:[obligation]}}},contract}),null);
    assert.equal(rosterInvestigationCapabilityErrorV1({decision:{nextInvestigation:{proofContract:{obligations:[{...obligation,observation:'earliest_arrival',proofRequirement:'optimality_proof'}]}}},contract}).code,'investigation_capability_unsupported');
    assert.match(descriptor.operations.find(x=>x.operation==='bounded_unit_temporal').proofScope.doesNotProve,/whole-army/);
    assert.equal(contract.factsApproved,false);
    report.productOperations=names;report.mutationProof=run.mutationProof();
  }finally{await product.closeDecisionWorkflows();}
});
await check('actual rejected author receives exact conflicts and one nonrenewable correction',async()=>{
  const assignment=request.promptNodes.find(n=>n.kind==='workflow_role_assignment');
  const contract=rosterStrategyProgressContractV1(assignment),decision=reply.output.decisions[0];
  const errors=rosterStrategyProgressErrorsV1({contract,decision});
  assert.equal(errors[0]?.code,'strategy_workflow_blocker_invalid');
  assert.deepEqual(errors[0].conflictingFields,['/disposition','/mutation']);
  assert.equal(errors[0].diagnosticVersion,2);
  assert.equal(errors[0].factsApproved,false);
  assert.equal(errors[0].hostSelectedResolution,false);
  const retained={...decision,disposition:'retain',mutation:null,strategicChanges:[]};
  assert.deepEqual(rosterStrategyProgressErrorsV1({contract,decision:retained}),[]);
  assert.deepEqual(rosterStrategyProgressErrorsV1({contract,decision:{...decision,workflowBlocker:null}}),[]);
  const badQuestion={...retained,workflowBlocker:{...retained.workflowBlocker,questionNumbers:[999]}};
  assert(rosterStrategyProgressErrorsV1({contract,decision:badQuestion})[0].conflictingFields.includes('/workflowBlocker/questionNumbers'));
  const grant=projectRosterWorkflowFeedbackRecoveryV1({work,reply,request});
  assert.equal(grant?.feedbackVersion,'c12-blocker-diagnostic-v2');
  assert.equal(grant.additionalInvalidResultLimit,1);assert.equal(grant.historyReset,false);
  assert.equal(grant.finalApprovalGranted,false);
  const current=structuredClone(request);
  Object.assign(current.promptNodes.find(n=>n.kind==='strategy_progress_contract'),contract);
  current.promptNodes.find(n=>n.kind==='local_contract_feedback').errors=errors;
  assert.equal(projectRosterWorkflowFeedbackRecoveryV1({work,reply,request:current}),null,'new diagnostic must not renew the exception');
  assert.equal(projectRosterWorkflowFeedbackRecoveryV1({work:{...work,operationState:{...work.operationState,pending:{contextHash:'inflight'}}},reply,request}),null);
});
assert.equal(await fs.readFile(path.join(source,'workflow.json'),'utf8'),before);
report.status=process.exitCode?'failed':'passed';
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2));
console.log(JSON.stringify({out,...report}));
