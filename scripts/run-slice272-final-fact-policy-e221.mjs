// One authorized, same-product final-review experiment after the affected engineering gate.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {createRosterPlanningSecureDeliberationFactoryV1} from '../packages/roster-planning-workspace/roster-planning-secure-deliberation-factory-v1.mjs';
import {createRosterDecisionProductJourneyV1} from '../packages/roster-planning-workspace/roster-decision-product-journey-v1.mjs';
import {withRosterCurrentQuestionHistoryV1} from '../packages/roster-strategist/roster-workflow-readiness-v1.mjs';
import {withRosterFinalFactPolicyV1} from '../packages/roster-strategist/roster-final-fact-policy-v1.mjs';
const out=process.argv[2],root=process.cwd(),read=p=>fs.readFile(p,'utf8').then(JSON.parse);
assert(out?.startsWith(root+'/build/'));
const gate=await read(out+'/product-fact-policy.json');
assert.equal(gate.status,'passed');assert.equal(gate.checks.length,5);
assert.equal(gate.realProviderCalls,0);assert.equal(gate.nativeExperiments,0);
const c=await read(out+'/case.json'),dir=c.base+'/workspace/decision-workflows/'+c.id;
const before=await read(dir+'/workflow.json'),meta=await read(c.base+'/workspace/decision-product-journeys/'+c.id+'/journey.json');
const old=before.work.find(w=>w.id==='final-review:r31:plan_continuity:round4');
assert.equal(old.resultRef,'5f407749970074831cb2e18e3090636389f96ac277aa791341e0dedd6fe9dc98');
const workId='final-review:r31:plan_continuity:round5';
assert(!before.work.some(w=>w.id===workId),'One authorized experiment; never restart it by this script.');
const report={status:'initializing',pid:process.pid,startedAt:new Date().toISOString(),workId,workflowId:c.id,
 engineeringEvidence:out+'/product-fact-policy.json',authorization:'user repair -> engineering check -> experiment, 2026-11-06',
 originalReviewId:old.id,originalReviewRef:old.resultRef,originalDraftRef:before.draftRef,
 calls:[],nativeExperiments:0,readOnlyQueries:0,battleStarted:false,formalAcceptanceCalled:false};
const save=()=>fs.writeFile(out+'/live-fact-policy.json',JSON.stringify(report,null,2));
let product,secure,journey,run,stop=false;
try{
 await save();
 const env=await read(c.base+'/product-environment.json');
 secure=await createRosterPlanningSecureDeliberationFactoryV1();
 product=await createRosterPlanningProductModuleV1({root,fixtureRoot:env.fixtureRoot,dataDirectory:c.base+'/workspace',
   mapConfiguration:env.mapConfiguration,referenceArmyRecipes:env.referenceArmyRecipes,deliberationFactory:secure.factory});
 run=await product.openDecisionWorkflow({runId:c.id,setup:meta.seed.setup,candidateInput:meta.seed.candidateInput,
  shouldStopReadQuery:()=>stop,
  onRequest:async request=>{
   assert.equal(request.roleCommunication.workId,workId,'No unrelated role authorized');
   assert.equal(request.finalFactReviewState?.version,1,'Actual new final policy must reach provider');
   report.status='requesting';report.calls.push({preparedAt:new Date().toISOString(),contextHash:request.contextHash,
    outputContractRef:request.responseFormat.outputContractRef});
   await save();console.log(JSON.stringify({stage:'request',index:report.calls.length,workId}));
  },
  onReply:async reply=>{const call=report.calls.at(-1);call.returnedAt=new Date().toISOString();call.receipt=reply.receipt;call.action=reply.output?.action;
   await save();console.log(JSON.stringify({stage:'reply',action:call.action,usage:reply.receipt?.usage,latencyMs:reply.receipt?.latencyMs}));},
  onTool:async event=>{if(['inspect','mission_scoring'].includes(event.operation))report.readOnlyQueries++;
   else {report.nativeExperiments++;throw Error('NO_NEW_EXPERIMENT_AUTHORIZED');}}
 });
 journey=await createRosterDecisionProductJourneyV1({directory:c.base+'/workspace/decision-product-journeys',liveAvailable:()=>true,openWorkflow:async()=>run});
 const state=await run.inspect(),readiness=await run.readiness();
 const inputs=withRosterFinalFactPolicyV1(withRosterCurrentQuestionHistoryV1(old.inputs,{state,readiness}));
 await journey.withWorkflowWriter(c.id,()=>run.enqueue([{id:workId,role:old.role,reviewDomain:old.reviewDomain,
  reviewRound:5,draftRevision:state.draftRevision,bindings:state.scope,inputs}]));
 report.status='running';await save();
 await journey.start(c.id);
 while((await journey.read(c.id)).running)await new Promise(resolve=>setTimeout(resolve,3000));
 const status=await journey.read(c.id),after=await run.inspect(),assessment=await run.finalAssessment();
 const work=after.work.find(w=>w.id===workId),result=work?.resultRef?await run.readArtifact(work.resultRef):null;
 report.status=status.status;report.failure=status.failure??null;report.completedAt=new Date().toISOString();
 report.resultRef=work?.resultRef??null;report.draftUnchanged=after.draftRef===before.draftRef;
 report.originalReviewPreserved=after.work.find(w=>w.id===old.id).resultRef===old.resultRef;
 report.readyForRelease=assessment.readyForRelease;report.semanticIssues=assessment.semanticIssues;
 report.checks=result?.value?.checks??[];report.finalAssessment=assessment;
 await save();console.log(JSON.stringify({stage:'finished',status:report.status,readyForRelease:report.readyForRelease,
   calls:report.calls.length,draftUnchanged:report.draftUnchanged,issues:report.semanticIssues?.length}));
}catch(error){report.status='failed';report.failure={code:error.code??null,message:error.message};process.exitCode=1;await save();console.error(JSON.stringify(report.failure));}
finally{stop=true;await journey?.close();await product?.closeDecisionWorkflows();await secure?.close();await save();}
