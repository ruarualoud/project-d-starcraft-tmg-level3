import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {gunzipSync} from 'node:zlib';
import fs from 'node:fs/promises';
import path from 'node:path';
import {decodeStarcraftTmgLiveDecisionRecordV1 as decode,createSqliteStarcraftTmgLiveDecisionStoreV1 as sqlite} from '../wave4-offline-resume-20261204/planner-checkpoint/packages/online-agent-session/sqlite-live-decision-store-v1.mjs';
import {createStarcraftTmgLiveFlashDecisionPortV1 as port,selectStarcraftTmgPlannerLocalReplayAttemptV1 as replay,inspectOpeningDeploymentComparisonV1 as opening} from '../wave4-offline-resume-20261204/planner-checkpoint/packages/online-agent-session/live-flash-decision-port-v1.mjs';
import {boundDeploymentRows} from '../wave4-offline-resume-20261204/planner-checkpoint/packages/online-agent-session/bound-deployment-review-v2.mjs';
import {firstDeploymentFacts} from '../wave4-offline-resume-20261204/planner-checkpoint/packages/online-agent-session/deployment-first-plan-facts-v1.mjs';
const here=import.meta.dirname;
const setup=JSON.parse(gunzipSync(await fs.readFile(path.join(here,'../wave4-r23-deployment-reachability-20261204/state/Gate-complete-input.gz'))));
const input={...setup.input,memory:setup.input.matchMemory};
const forbidden=[];
function forbid(key){return ()=>{forbidden.push(key);throw Error(key);};}
globalThis.fetch=forbid('network');
const results=[];
for(const [which,dirname] of [['Sol',path.resolve(here,'../wave4-r23-sol-responses-20261204')],['mini',path.resolve(here,'../wave4-r23-referee-facts-live-20261204')]]){
 const live=JSON.parse(await fs.readFile(path.join(dirname,'single-live/result.public.json')));
 const source=new DatabaseSync(path.join(dirname,'single-live/live-decisions.sqlite'),{readOnly:true});
 let record,choice;
 for(const row of source.prepare('select payload from experiment_commits order by revision').iterate()){
  const snapshot=decode(row.payload);
  const c=Object.values(snapshot.decisions).find(d=>d.authority.stateHash===live.board);
  if(c?.attempts?.[c.attemptKeys[0]]?.status==='completed' && !c.processedAttemptKeys.length){
   record=snapshot;choice=c;break;
  }
 }
 source.close();
 const key=choice.choiceKey,attemptKey=choice.attemptKeys[0],scope=record.scope.scopeKey;
 const opts={eligibleAlreadyRevalidatedAttemptKeys:[attemptKey],onlyValid:true};
 const raw=choice.attempts[attemptKey].safeOutput.providerTurn.toolCalls[0].arguments;
 assert.deepEqual(raw,live.submissions[0].arguments);assert.equal(record.usage.providerCalls,record.budget.maxProviderCalls);
 const start=performance.now();
 const outputDir=await fs.mkdtemp(path.join(here,which+'-cold-'));
 const filename=path.join(outputDir,'local-replay.sqlite');
 const store=sqlite({filename});
 assert((await store.commit(scope,null,{...record,revision:0})).ok);
 let actionSchema=null;
 const engine=port({store,profileCandidates:[record.selectedProfile],providerInteractionMode:'native_tools',
  providerSupervisor:{sendTurn:forbid('send'),readState:forbid('provider-state')},
  promptArtifactStore:{put:({artifact})=>{
   assert.equal(artifact.nodes.find(n=>n.nodeId==='agent-stage').content.stage,'action');
   actionSchema=artifact.agentLoop.tools.find(t=>t.function.parameters.properties?.selection).function.parameters.properties;
   throw Error('OFFLINE_STOP_AT_ACTION_PROMPT');
  },release:forbid('release')},
  profileAvailabilityPort:{check:forbid('discovery')},strategySkillPort:{resolve:forbid('new skills')},spatialQueryPort:{query:forbid('new query')}});
 const response=await engine.decide(input);
 const after=await store.load(scope);store.close();
 const elapsedMs=Math.round(performance.now()-start);
 const c=after.decisions[key];
 assert.equal(c.plannerResultAttemptKey,attemptKey,JSON.stringify({reason:response?.reason,status:c.status,stage:c.stage,warnings:c.warnings}));
 assert.equal(c.stage,'action');assert.equal(c.semanticCorrectionRounds,0);assert.equal(after.usage.providerCalls,record.usage.providerCalls);
 assert.deepEqual(c.attempts[attemptKey].safeOutput,choice.attempts[attemptKey].safeOutput);
 assert.deepEqual(actionSchema.selection.properties.kind.enum,['host_exact']);
 assert.deepEqual(actionSchema.candidateId.enum,[c.plannerResult.recommendedCandidateId]);
 const pin=c.plannerResult.formationIntentSource;
 const witness=setup.receipts.find(r=>r.queryReceiptHash===pin.queryReceiptHash);
 assert.equal(pin.kind,'certified_deployment_instantiation');assert(witness.result.completeFormationPlacementChecked && witness.result.proposalAccepted);
 assert.equal(c.plannerResult.recommendedCandidateId,witness.result.domainId);assert.equal(pin.actionHash,witness.result.actionHash);
 assert.equal(pin.actionHash,c.plannerResult.deploymentChoiceReview.selectedPlacement);
 const cold=sqlite({filename});const saved=(await cold.load(scope)).decisions[key];cold.close();assert.equal(replay(saved,input,opts),attemptKey);
 const forged=structuredClone(saved);forged.queryReceipts.find(r=>r.queryReceiptHash===pin.queryReceiptHash).result.canonicalParameters.path[0].xMilliInches+=1;
 assert.equal(replay(forged,input,opts),null,'changed sealed path must be rejected');
 const missing=structuredClone(saved);missing.queryReceipts=missing.queryReceipts.filter(r=>r.queryReceiptHash!==pin.queryReceiptHash);
 assert.equal(replay(missing,input,opts),null,'missing named witness must be rejected');
 const views=[];
 for(const reverse of [false,true]){
  const temp=structuredClone(choice);if(reverse)temp.deploymentPeerEvidence.rows.reverse();
  const rows=boundDeploymentRows(input,temp),facts=firstDeploymentFacts(rows,temp.deploymentPeerEvidence.conditionalAssaultProbe,temp.authority,input.spatialObservation);
  const view=opening({...input,refereeDeploymentFacts:true,firstDeploymentFacts:facts},temp.queryReceipts);
  const pieces=view.evidence.filter(e=>e.status==='exact').map(e=>e.pieceId).sort();
  assert.deepEqual(pieces,['player2-exact-repair-1','sentry']);views.push(pieces);
 }
 results.push({which,attemptKey,source:record.selectedProfile.model,outputHash:c.attempts[attemptKey].outputHash,accepted:true,
  candidateId:c.plannerResult.recommendedCandidateId,unit:witness.result.action.pieceId,stateRevision:c.authority.stateRevision,
  pin,openingEvidenceBothOrders:views,coldReplay:true,tamperedPathRejected:true,missingReceiptRejected:true,additionalProviderCalls:0,
  stage:c.stage,actionSelectionKind:actionSchema.selection.properties.kind.enum[0],afterPlanning:"offline_stop_before_action_request",elapsedMs,file:path.relative(here,filename)});
}
assert.deepEqual(forbidden,[]);
await fs.writeFile(path.join(here,'replay.public.json'),JSON.stringify({results,providerCalls:0,roomMutations:0},null,2)+'\n');console.log(JSON.stringify(results));
