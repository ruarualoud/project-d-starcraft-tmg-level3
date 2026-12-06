// Specific consumer defect: the product's EARLY Teach stage only lets a complete
// purpose return to its owner; an honest unavailable design waits for a full army.
// Real journey/start/nextStage; injected Run and result, zero Provider/Native.
import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';
import {createRosterDecisionProductJourneyV1} from '../packages/roster-planning-workspace/roster-decision-product-journey-v1.mjs';
import {rosterProductHypothesisCycleIdV1,assessRosterProductHypothesisCycleV1} from '../packages/roster-planning-workspace/roster-hypothesis-cycle-v1.mjs';
import {projectRosterComparisonDesignReturnV1,rosterComparisonDesignReturnErrorsV1,rosterComparisonDesignReturnFromResultV1} from '../packages/roster-strategist/roster-comparison-design-return-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),base=root+'/build/slice272-product-generation-v645-UqljZ4/workspace/decision-workflows/decision-a171b8e1-b2f6-480d-a74b-20cd9ea86ef7';
const bytes=await fs.readFile(base+'/workflow.json','utf8'),saved=JSON.parse(bytes),get=ref=>fs.readFile(base+'/artifacts/'+ref+'.json','utf8').then(JSON.parse);
const draft=await get(saved.draftRef),cycleId=rosterProductHypothesisCycleIdV1(saved,draft);
const teacher=saved.work.find(w=>w.id===cycleId+':teach');assert.ok(teacher?.resultRef);
const report={checks:[],providerCalls:0,nativeCalls:0,productionWrites:0,injection:true},out=await fs.mkdtemp(root+'/build/slice272-design-return-product-c12-');
const fields={disposition:'no_useful_comparison',decisionQuestion:'Injected local choice',attemptedHypothesis:'No distinguishable outcome under the proposed conditions',
  obstacle:'Fixing the affected intermediate outcome removes this hypothesized effect',requiredChange:'Owner must redesign the scene or identify the necessary measurement',evidenceNumbers:[1]};
const output={action:'finish',reads:[],catalogueQueries:[],proposals:[],comparisonDesignReturn:fields};
let journey;
try{
  const value=projectRosterComparisonDesignReturnV1({output,lookup:()=>({id:'role:'+teacher.id,artifactRef:teacher.resultRef})});
  const result={kind:'proposal',value:{proposals:[],originalReplyRef:'injected-reply-not-paid',comparisonDesignReturn:value}};
  const purpose={id:cycleId+':purpose:injected-return',role:'roster_workflow_local_teach',status:'evidence_ready',
    strategyComparisonDesignCycleId:cycleId,designRevision:1,resultRef:'injected-design-result',
    bindings:Object.fromEntries(Object.entries(saved.scope).filter(([key])=>key!=='plan')),
    inputs:{comparisonDesignGoal:{source:'literal',value:{version:2}}}};
  const state={...structuredClone(saved),work:[structuredClone(teacher),purpose]};
  const scheduled=[];let releaseBoundary;const boundary=new Promise(resolve=>{releaseBoundary=resolve;});
  const run={initializeDraft:async()=>{},prepareStrategyResources:async()=>{},prepareContext:async()=>{},
    inspect:async()=>structuredClone(state),currentDraft:async()=>structuredClone(draft),
    readArtifact:async ref=>ref===purpose.resultRef?structuredClone(result):get(ref),
    readiness:async()=>({activeWork:[{id:'other-pending-evidence'}],mechanicalBlockers:[{code:'INCOMPLETE_TEST_DRAFT'}],mechanicalReady:false}),
    reconsiderParticipantConfiguration:async()=>({scheduled:[]}),
    requestDecision:async job=>{scheduled.push({kind:'decision',job});state.work.push({...job,role:'roster_workflow_strategy_decision',status:'ready'});},
    requestTeach:async job=>{scheduled.push({kind:'teach',job});},
    advance:async()=>{releaseBoundary();throw Error('INJECTED_SINGLE_STEP_BOUNDARY');}};
  assert.equal((await assessRosterProductHypothesisCycleV1({state,draft,readArtifact:run.readArtifact})).comparisonDesignReturn?.report.disposition,
    'no_useful_comparison','fixture must use current factual bindings just like the production design constructor');
  journey=await createRosterDecisionProductJourneyV1({directory:out+'/journeys',openWorkflow:async()=>run,liveAvailable:()=>true,
    prepareSeed:async()=>({mode:draft.mode,candidateInput:draft.candidateInput,setup:{},provenance:{injected:true}})});
  const created=await journey.create({});await journey.start(created.workflowId);await boundary;await journey.close();
  assert.equal(scheduled[0]?.kind,'decision','early stage skipped design return and scheduled unrelated Teach');
  assert.equal(scheduled[0].job.id,purpose.id+':design-return:decision');
  assert.equal(scheduled.length,1);
  report.checks.push('real product start/nextStage returns unavailable design before budget completion; only one owner decision queued');
  assert.equal(rosterComparisonDesignReturnFromResultV1(result).report.disposition,'no_useful_comparison');
  for(const bad of [{...output,action:'read'},{...output,proposals:[{}]},{...output,reads:[{evidenceNumber:1,pointer:''}]},
    {...output,comparisonDesignReturn:{...fields,obstacle:' '}}, {...output,comparisonDesignReturn:{...fields,evidenceNumbers:[]}}])
    assert.ok(rosterComparisonDesignReturnErrorsV1(bad).length);
  const approved=structuredClone(result);approved.value.comparisonDesignReturn.planApproved=true;
  assert.equal(rosterComparisonDesignReturnFromResultV1(approved),null);
  report.checks.push('no-useful-comparison is an unproven control return; mixed operations, empty reasons/sources and forged approval rejected');
  assert.equal(await fs.readFile(base+'/workflow.json','utf8'),bytes);report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
finally{await journey?.close();}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
