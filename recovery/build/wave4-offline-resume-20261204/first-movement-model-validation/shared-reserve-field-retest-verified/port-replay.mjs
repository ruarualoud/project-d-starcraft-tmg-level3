import assert from 'node:assert/strict';import {read,write,start} from './trial.mjs';
import {createStarcraftTmgLiveFlashDecisionPortV1 as portFactory} from '../../code/packages/online-agent-session/live-flash-decision-port-v1.mjs';
import {createInMemoryStarcraftTmgPromptArtifactStoreV1 as artifacts} from '../../code/packages/online-agent-session/prompt-artifact-store-v1.mjs';
const step=Number(process.argv[2]),t=start(step),x=t.x,key=x.c.choiceKey,profiles=x.m.selectedProfile;
const turn1=read('s'+step+'/turn-1.response.json');
let record=structuredClone(x.m);record.lifecycle='open';record.budget.maxProviderCalls=30;record.usage.providerCalls=0;
record.decisions={[key]:{choiceKey:key,authority:x.c.authority,actionIndex:x.c.actionIndex,status:'generating',stage:'planning',currentPlan:x.input.planState.plan,
  deploymentComparison:x.c.deploymentComparison,deploymentComparisonPolicy:x.c.deploymentComparisonPolicy,movementOpportunityPolicy:x.c.movementOpportunityPolicy,
  attempts:{},attemptKeys:[],processedAttemptKeys:[],queryReceipts:x.receipts,queryRounds:x.receipts.length,stageQueryRounds:x.receipts.length,
  semanticCorrectionRounds:0,stageCorrectionRounds:0,proposalValidationRounds:0,repeatedSemanticFailureCount:0,unavailableCandidateIds:[],
  providerContinuationMessages:t.base.agentLoop.continuationMessages,warnings:[],plannerResult:null,completedDecision:null}};
const art=artifacts({maxArtifactBytes:8*1024*1024});let latest,calls=0,accepted;
const stop='FROZEN_PLAN_ACCEPTED';
const port=portFactory({providerInteractionMode:'native_tools',profileCandidates:[profiles],costAccountingMode:'provider_usage_only',
  store:{load:async()=>structuredClone(record),commit:async(_k,rev,next)=>{assert.equal(rev,record.revision);record=structuredClone(next);
    if(record.decisions[key]?.plannerResult){accepted=record.decisions[key].plannerResult;throw Error(stop);}return {ok:true};}},
  promptArtifactStore:{put(v){latest=v.artifact;return art.put(v)},release:r=>art.release(r)},
  profileAvailabilityPort:{check:async()=>({ok:true,available:true})},strategySkillPort:{resolve:async()=>({ok:true,snapshot:x.m.strategySkillSnapshot})},
  memoryQueryPort:{query:async()=>{throw Error('UNEXPECTED_MEMORY')}},spatialQueryPort:{query:async()=>{throw Error('UNEXPECTED_RULE_QUERY')}},
  providerSupervisor:{readState:async()=>({}),sendTurn:async()=>{
    calls++;assert.ok(calls<=2,'unexpected request '+calls);assert.equal(latest.receipt.stage,'planning');assert.equal(latest.receipt.stateHash,x.c.authority.stateHash);
    const result=structuredClone(calls===1?t.bad:turn1);
    if(calls===2){
      const form=latest.agentLoop.tools.find(tool=>tool.function.name==='correct_reserve_field');assert.ok(form,'no local edit');
      const call=result.output.providerTurn.toolCalls[0];if(call.name==='correct_reserve_field')call.arguments.reserveEditKey=form.function.parameters.properties.reserveEditKey.enum[0];
    }
    return {ok:true,output:result.output,usageReceipt:{inputUnits:1,outputUnits:1,totalUnits:2},providerEvidence:{reportedModel:turn1.usageReceipt.reportedModel}};
  }}});
const input={...x.input,spatialObservation:{...x.input.spatialObservation,observationHash:x.c.authority.spatialObservationHash}};
delete input.deploymentComparison;
let ended;try{ended=await port.decide(input)}catch(e){ended={error:e.message};}
if(!accepted)console.log('STOP',ended?.reason,ended?.error,ended?.diagnostics,record.decisions[key]?.status,calls,Object.keys(record.decisions));
assert.ok(accepted,'normal decision port did not accept');assert.equal(calls,2);assert.equal(accepted.plannerGoalContract.reserveRepair.mode,'keep');
const result={step,calls,field:record.decisions[key].reserveFieldRepair.fields,selection:accepted.recommendedCandidateId,mode:accepted.plannerGoalContract.reserveRepair.mode,roomWrites:0,providerRequests:0};
write('s'+step+'/product-replay.json',result);console.log(JSON.stringify(result));
