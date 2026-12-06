import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {gunzipSync} from 'node:zlib';
import {readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {decodeStarcraftTmgLiveDecisionRecordV1 as decode} from '../wave4-offline-resume-20261204/planner-checkpoint/packages/online-agent-session/sqlite-live-decision-store-v1.mjs';
import {selectStarcraftTmgPlannerLocalReplayAttemptV1 as replay} from '../wave4-offline-resume-20261204/planner-checkpoint/packages/online-agent-session/live-flash-decision-port-v1.mjs';
const dir=import.meta.dirname;
const read=async name=>JSON.parse(await readFile(path.resolve(dir,name)));
const gunzip=async name=>JSON.parse(gunzipSync(await readFile(path.resolve(dir,name))));
const mini=await read('../wave4-r23-referee-facts-live-20261204/comparison.public.json');
const failed=await read('../wave4-r23-sol-comparison-20261204/single-live/result.public.json');
const sol=await read('single-live/result.public.json');
const wire=await read('wire.public.json'), checked=await read('offline-ready/checked.json');
const setup=await gunzip('../wave4-r23-deployment-reachability-20261204/state/Gate-complete-input.gz');
const prompt=await gunzip('single-live/prompt.private.gz');
const oldPrompt=await gunzip('../wave4-r23-referee-facts-live-20261204/single-live/prompt.private.gz');
for(const k of ['promptPack','nodes','agentLoop','responseContract'])assert.deepEqual(prompt[k],oldPrompt[k]);
assert.equal(wire.profileHash,checked.profileHash);
assert.deepEqual(sol.room,mini.room);assert.equal(failed.room.stateHash,sol.room.stateHash);
assert.equal(sol.board,mini.boardStateHash);assert.equal(sol.roomActions,0);
assert.equal(sol.attempts.length,1);assert.equal(failed.attempts.length,1);
const source=sol.attempts[0], raw=sol.submissions[0]?.arguments;
const db=new DatabaseSync(path.join(dir,'single-live/live-decisions.sqlite'),{readOnly:true});
const snapshot=decode(db.prepare('select record_json from sc_live_decision_records').get().record_json);
const current=Object.values(snapshot.decisions).find(c=>c.authority.stateHash===sol.board);
assert.equal(snapshot.selectedProfile.model,'gpt-6.2-sol');
const att=current.attempts[current.attemptKeys[0]];
const attInfo={status:att.status,failure:att.failure??null,http:att.providerHttpStatus??null,receivedModel:att.reportedModel??att.safeOutput?.usageReceipt?.reportedModel??null};
let cold=null;
if(sol.boundary?.accepted){
 const {input,receipts}=setup;
 const key=sol.boundary.attemptKey;
 for(const row of db.prepare('select revision,payload from experiment_commits order by revision').iterate()){
  const c=decode(row.payload).decisions[current.choiceKey];
  if(c?.plannerResultAttemptKey!==key||!c.firstDeploymentPlanAccepted)continue;
  assert.equal(replay(c,{...input,memory:input.matchMemory},{eligibleAlreadyRevalidatedAttemptKeys:[key],onlyValid:true}),key);
  const actionHash=c.plannerResult.deploymentChoiceReview?.selectedPlacement;
  if(actionHash){
   const witness=receipts.find(r=>r.result?.actionHash===actionHash && r.result?.domainId===c.plannerResult.recommendedCandidateId);
   assert(witness?.result?.proposalAccepted && witness?.result?.completeFormationPlacementChecked);
   cold={snapshotRevision:row.revision,replayKey:key,candidateId:c.plannerResult.recommendedCandidateId,actionHash,piece:witness.result.action.pieceId,fullFormationReceipt:witness.queryReceiptHash};
  }else cold={snapshotRevision:row.revision,replayKey:key,candidateId:c.plannerResult.recommendedCandidateId};
  break;
 }
 assert(cold);
}
db.close();
const legacy=prompt.nodes.find(n=>n.nodeId==='opening-deployment-comparison').content;
const paired=prompt.nodes.find(n=>n.nodeId==='deployment-choice-review').content;
const report={board:sol.board,revision:23,room:sol.room,roomActions:sol.roomActions,stage:'deployment first plan only',
criteria:'../wave4-r23-sol-comparison-20261204/criteria.public.json',identicalSeatContentHash:checked.miniSeatPayloadHash,
mini:{rawDecision:mini.rawDecision,rawGoal:mini.rawGoal,timing:mini.currentTiming,firstSigned:mini.firstVerdict.accepted,requests:1,tokenUsage:[mini.inputTokens,mini.outputTokens]},
initialSol:{outcome:failed.returnReason,http:400,requests:1,knownUsage:false,modelReply:false},
responsesSol:{requestedModel:snapshot.selectedProfile.model,attInfo,requests:1,usageKnown:Boolean(source.usage_known),inputTokens:source.reported_input_units,outputTokens:source.reported_output_units,
 timing:{modelMs:Date.parse(source.settled_at)-Date.parse(source.dispatched_at),firstVerdictMs:sol.boundary?.elapsedMs??null,wholeDecisionMs:sol.decideMs},boundary:sol.boundary??null,choice:raw?.deploymentDecision??null,plan:raw?.plan??null,cold,corrections:sol.corrections,stop:sol.returnReason},
inputAudit:{legacyOpeningEvidence:legacy.evidence,paired:paired.placements,scope:paired.observation.scope,opponentTest:paired.observation,comparisonScope:'between-model on one board; no counterfactual model arm'}};
await writeFile(path.join(dir,'comparison.public.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({model:report.responsesSol.requestedModel,attInfo,choice:report.responsesSol.choice,goal:report.responsesSol.plan?.currentGoal,stop:sol.returnReason,signed:sol.boundary?.accepted,timing:report.responsesSol.timing,cold},null,2));
