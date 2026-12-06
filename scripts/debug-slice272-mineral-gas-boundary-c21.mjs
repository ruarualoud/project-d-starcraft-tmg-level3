// Actual C retained 1920 after the new generic "no forced spending" wording.
// User-requested mineral completion must remain distinct from optional gas use.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {assessRosterWorkflowReadinessV1,rosterWorkflowPlanAuthoringContractV1}
  from '../packages/roster-strategist/roster-workflow-readiness-v1.mjs';
import {createRosterDecisionProductJourneyV1} from '../packages/roster-planning-workspace/roster-decision-product-journey-v1.mjs';
const root=new URL('../',import.meta.url).pathname,runDir=root+'build/slice272-product-generation-v645-4NftZx';
const id='decision-37ee784a-09e2-4719-b7ed-93ee954d71d2',dir=runDir+'/workspace/decision-workflows/'+id;
const out=await fs.mkdtemp(root+'build/slice272-mineral-gas-boundary-c21-');
const report={checks:[],providerCalls:0,nativeCalls:0,productionWrites:0,executionPortsStubbed:true};
let journey;
try{
  const bytes=await fs.readFile(dir+'/workflow.json','utf8'),state=JSON.parse(bytes);
  const read=async ref=>JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
  const draft=await read(state.draftRef),verdict=await read(draft.builderVerdictRef);
  assert.equal(draft.revision,6);assert.equal(verdict.summary.mineralSpent,1920);
  const old=state.work.find(w=>w.id==='product:complete:r6:requirements-v1:3640da40e6b93688:repair');
  assert.ok(old?.draftOutcomeRef);assert.equal((await read(old.draftOutcomeRef)).status,'retain');
  const settledDecisionIds=state.work.filter(w=>w.draftOutcomeRef).map(w=>w.id);
  const ready=()=>assessRosterWorkflowReadinessV1({draft,verdict,state,settledDecisionIds});
  const facts=ready().mechanicalFacts.resourceAllocation;
  assert.equal(facts.minerals.targetRequired,true,'resource contract omits mandatory user mineral target');
  assert.equal(facts.minerals.targetMet,false);
  assert.equal(facts.vespene.exhaustionRequired,false);
  assert.equal(ready().mechanicalReady,false);
  const contract=rosterWorkflowPlanAuthoringContractV1({role:'roster_workflow_strategy_decision',inputs:{
    wholeDraft:{value:{mode:'editable',rosterEditAuthority:'agent_may_reselect_after_evidence'}},requirements:{value:ready()}}});
  const allocation=contract.actions.find(a=>a.ownerAction==='explain_resource_allocation');
  assert.equal(allocation.forcedSpend,undefined);
  assert.equal(allocation.forcedVespeneSpend,false);
  assert.ok(contract.actions.some(a=>a.ownerAction==='complete_requested_roster_and_plan'));
  report.checks.push('actual 1920 mineral shortfall remains mandatory; gas may be reasonedly unspent; no broad spending waiver');
  const decisions=[];let boundaryResolve;
  const boundary=new Promise(resolve=>{boundaryResolve=resolve;});
  const run={inspect:async()=>structuredClone(state),currentDraft:async()=>draft,readArtifact:read,
    initializeDraft:async()=>{},prepareStrategyResources:async()=>{},prepareContext:async()=>{},
    reconsiderParticipantConfiguration:async()=>({scheduled:[]}),readiness:async()=>ready(),
    requestTeach:async()=>{throw Error('NO_EXTRA_BROAD_TEACH');},
    requestDecision:async input=>{decisions.push(input);state.work.push({id:input.id,role:'roster_workflow_strategy_decision',status:'ready',bindings:state.scope,inputs:input.inputs});},
    advance:async()=>{boundaryResolve();return{state,ran:[]};},
    finalAssessment:async()=>({...ready(),stoppedReviewDomains:[],readyForRelease:false})};
  const jobs=out+'/jobs';await fs.mkdir(jobs+'/'+id,{recursive:true});
  await fs.copyFile(runDir+'/workspace/decision-product-journeys/'+id+'/journey.json',jobs+'/'+id+'/journey.json');
  journey=await createRosterDecisionProductJourneyV1({directory:jobs,openWorkflow:async()=>run,
    prepareSeed:async()=>{throw Error('NO_NEW_WORKFLOW');},liveAvailable:()=>true});
  await journey.start(id);let timer;
  try{await Promise.race([boundary,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('NO_SCHEDULING_BOUNDARY')),10000);})]);}
  finally{clearTimeout(timer);await journey.close();}
  assert.equal(decisions.length,1,'repaired construction contract must not reuse completed v1 retain as completion');
  assert.ok(decisions[0].id.startsWith('product:complete:r6:requirements-v2:'));
  assert.equal(state.work.find(w=>w.id===old.id).draftOutcomeRef,old.draftOutcomeRef);
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);
  report.checks.push('real product scheduling creates one v2 author task, preserves original retain and source; no executed call or release');
  report.status='passed';report.scheduledId=decisions[0].id;
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
finally{await journey?.close();}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
