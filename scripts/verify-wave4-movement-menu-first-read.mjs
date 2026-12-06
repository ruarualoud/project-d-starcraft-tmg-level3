// Replay the first planning prompt after an independent native comparison.
// Measure one original-model response to the revised menu, before any correction.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {decodeStarcraftTmgLiveDecisionRecordV1 as decode,createSqliteStarcraftTmgLiveDecisionStoreV1 as store} from '../packages/online-agent-session/sqlite-live-decision-store-v1.mjs';
import {decodeStarcraftTmgGeometryColumnReuseV2 as geometry} from '../packages/online-agent-session/exact-geometry-column-reuse-v2.mjs';
import {createStarcraftTmgLiveOpponentProviderStackV1 as stack} from '../packages/online-agent-session/live-opponent-provider-stack-v1.mjs';
import {wave4OriginalBattleProfile} from './support/wave4-original-openai-worker.mjs';
import {readWave4DevelopmentCredential} from './support/wave4-development-keychain.mjs';
const [room,base,revText,out,mode]=process.argv.slice(2),rev=Number(revText);
assert.ok(['check','live','verify-reason','repair-reason','verify-terrain','verify-recovery','verify-action-prompt'].includes(mode));
const json=async p=>JSON.parse(await fs.readFile(p));
function record(folder){
  const db=new DatabaseSync(path.join(folder,'live-decisions.sqlite'),{readOnly:true});
  try{return decode(db.prepare('select record_json from sc_live_decision_records limit 1').get().record_json);}finally{db.close();}
}
const r=record(base),c=Object.values(r.decisions).find(d=>d.authority.stateRevision===rev);
const opportunity=c.movementOpportunity;
assert.equal(opportunity.status,'verified_options');
let first;
for(const k of c.attemptKeys){
  const a=c.attempts[k];if(a.stage!=='planning'||!a.promptArtifactHash)continue;
  const pr=await json(path.join(base,a.promptArtifactHash+'.prompt.json')).catch(()=>null);
  if(pr?.nodes.some(n=>n.nodeId==='movement-opportunity')){first=pr;break;}
}
assert.ok(first,'wait for the retained first look');
const seat=r.scope.seatKey,original=Object.values(record(path.join(room,seat)).decisions).find(d=>d.authority.stateRevision===rev);
const originalAttempt=original.attemptKeys.map(k=>original.attempts[k]).find(a=>a.safeOutput?.providerTurn?.toolCalls?.some(t=>t.name==='submit_planning'));
const source=await json(path.join(room,seat,originalAttempt.promptArtifactHash+'.prompt.json'));
const nodes=Object.fromEntries(source.nodes.map(n=>[n.nodeId,n.content]));
const obs=nodes['current-spatial-observation'];
const space={authority:nodes['current-action-index'].authority,actionSpaceHash:c.authority.spatialActionSpaceHash,
  finiteActions:c.actionIndex.filter(x=>x.kind==='finite').map(x=>({candidateId:x.id,action:x.action})),
  parameterDomains:c.actionIndex.filter(x=>x.kind==='parameterized').map(x=>x.action)};
const input={scope:r.scope,roomProjection:nodes['player-room-projection'],planState:nodes['turn-plan-state'],matchMemory:nodes['same-match-memory'],
  preexecutionSearch:nodes['asynchronous-preexecution'],spatialActionSpace:space,
  spatialObservation:{...obs,...obs.authority,terrain:geometry(obs.terrain)},legalSpace:{...nodes['current-legal-space'],...{finiteActions:space.finiteActions,parameterDomains:space.parameterDomains}}};
assert.equal(input.roomProjection.room.stateHash,c.authority.stateHash);
if(mode==='verify-action-prompt') {
  assert.equal(c.stage,'action');
  const {buildStarcraftTmgLivePromptArtifactV1:build}=await import('../packages/online-agent-session/live-flash-decision-port-v1.mjs');
  for(const protocol of ['native_tools','json_channels_v1']){
    const a=build({...r,providerInteractionMode:protocol},input,c,c.attemptKeys.length+1,c.queryReceipts,'action');
    assert.ok(a.artifact.nodes.some(n=>n.nodeId==='current-query-receipts'&&JSON.stringify(n.content).includes('terrain_rectangles_from_current_observation_v1')));
    console.log(protocol,a.artifact.promptArtifactHash);
  }process.exit(0);
}
if(mode==='verify-recovery') {
  const {createInMemoryStarcraftTmgLiveDecisionStoreV1:memory,createStarcraftTmgLiveFlashDecisionPortV1:port}=await import('../packages/online-agent-session/live-flash-decision-port-v1.mjs');
  const st=memory(),prevKey=c.attemptKeys.at(-1),failed=c.attempts[prevKey];
  assert.equal(failed.providerHttpStatus,400);
  const copy=structuredClone({...r,decisions:{[c.choiceKey]:c},revision:0});copy.budget.maxProviderCalls=copy.usage.providerCalls+3;
  assert.ok((await st.commit(r.scope.scopeKey,null,copy)).ok);
  let newPrompt=null,network=0;
  const forbid=()=>{network++;throw Error('unexpected provider or rules request');};
  const decider=port({store:st,profileCandidates:[r.selectedProfile],providerInteractionMode:r.providerInteractionMode,costAccountingMode:r.costAccountingMode,
    providerSupervisor:{sendTurn:forbid,readState:forbid},profileAvailabilityPort:{check:forbid},strategySkillPort:{resolve:forbid},spatialQueryPort:{query:forbid},
    promptArtifactStore:{put({artifact}){newPrompt=artifact;throw Object.assign(Error('verified revised prompt'),{code:'VERIFIED_REVISED_PROMPT'});},release(){}}});
  const {buildStarcraftTmgLivePromptArtifactV1:buildPreview}=await import('../packages/online-agent-session/live-flash-decision-port-v1.mjs');
  buildPreview(copy,input,c,c.attemptKeys.length+1,c.queryReceipts,'planning',false,true,'query_safety_ceiling_reached');
  const v=await decider.decide({...input,retryApproved:true,retryOnlyAttemptKey:prevKey});
  assert.equal(v.reason,'VERIFIED_REVISED_PROMPT');assert.equal(network,0);
  const tool=newPrompt.agentLoop.continuationMessages.find(x=>x.role==='tool');
  assert.equal(JSON.parse(tool.content).result.nodes.terrain.encoding,'terrain_rectangles_from_current_observation_v1');
  console.log(JSON.stringify({preRevision:rev,failedHttp:400,recoveredStage:newPrompt.receipt.stage,reusedTool:JSON.parse(tool.content).queryReceiptHash,paidCalls:network}));process.exit(0);
}
if(mode==='verify-terrain'){
  const {compactQueryReceiptForPrompt:project}=await import('../packages/online-agent-session/live-flash-decision-port-v1.mjs');
  const {restoreRelationshipTerrain:restore}=await import('../packages/online-agent-session/relationship-observation-terrain-v1.mjs');
  const {restoreExactGeometryVectorsV3:vectors}=await import('../packages/online-agent-session/exact-geometry-vectors-v3.mjs');
  const q=c.queryReceipts.find(q=>q.queryKind==='space.inspect_relationships');
  const old=project(q),after=project(q,input.spatialObservation);
  const shared=after.result.nodes.terrain,before=old.result.nodes.terrain;
  assert.equal(shared.encoding,'terrain_rectangles_from_current_observation_v1');
  assert.deepEqual(restore(shared,input.spatialObservation),geometry(vectors(before)));
  assert.deepEqual({...after,result:{...after.result,nodes:{...after.result.nodes,terrain:before}}},old);
  const altered=structuredClone(input.spatialObservation);
  altered.terrain[0].footprint.minXMilliInches++;
  assert.deepEqual(project(q,altered),old);
  const wrong={...input.spatialObservation,authority:{...input.spatialObservation.authority,stateRevision:rev+1}};
  assert.deepEqual(project(q,wrong),old);
  console.log(JSON.stringify({revision:rev,exactRows:shared.count,oldBytes:Buffer.byteLength(JSON.stringify(before)),newBytes:Buffer.byteLength(JSON.stringify(shared)),changedCoordinateFallsBack:true,changedAuthorityFallsBack:true}));
  process.exit(0);
}
if (mode==='verify-reason'||mode==='repair-reason') {
  assert.equal(c.status,'completed');
  const last=c.attempts[c.attemptKeys.at(-1)];
  assert.equal(last.stage,'action');
  const locked=c.actionIndex.find(a=>a.id===c.completedDecision.candidateId);
  assert.equal(locked.action.actionType,'pass','this check covers the retained finite Pass');
  const oldReason=c.completedDecision.selectedReason;
  const {validateMovementPassFacts}=await import('../packages/online-agent-session/live-flash-decision-port-v1.mjs');
  assert.throws(()=>validateMovementPassFacts(input,locked,[oldReason],c.queryReceipts),e=>String(e.correction).startsWith('MOVEMENT_PASS_OTHER_EXECUTABLE_OPTION_CONFIRMED'));
  for(const valid of ['Pass is the only finite action. The tank can deploy, but all three sites are outside contest range.',
    'Pass is the only option that retains all of our available Supply. The tank has legal placements.',
    '坦克有三个合法落点，均无法争夺任务点。选择等待可以保留后续部署机会。',
    '等待是合法动作，部署是唯一尝试推进的动作。'])
    validateMovementPassFacts(input,locked,[valid],c.queryReceipts);
  if(mode==='verify-reason'){console.log('Retained false exclusivity rejected, strategic Pass permitted',rev);process.exit(0);}
  await fs.mkdir(out,{mode:0o700});
  const retry=structuredClone(c);
  retry.status='generating';retry.stage='action';retry.completedDecision=null;retry.completedAt=null;
  retry.processedAttemptKeys=retry.processedAttemptKeys.filter(k=>k!==last.attemptKey);
  const resumed=structuredClone({...r,decisions:{[c.choiceKey]:retry},lifecycle:'open',revision:0});
  resumed.budget.maxProviderCalls=resumed.usage.providerCalls+2;
  const st=store({filename:path.join(out,'live-decisions.sqlite')});
  try{assert.ok((await st.commit(r.scope.scopeKey,null,resumed)).ok);}finally{st.close();}
  const snap=r.strategySkillSnapshot,entries=snap.skills.map((skill,i)=>({role:snap.skillRefs[i].role,skill,factionRecordKey:snap.ownFaction,ownFaction:snap.ownFaction,opponentFaction:snap.opponentFaction}));
  let live,calls=0,verdict;
  try{
    live=await stack({roomId:r.scope.roomId,seatKey:seat,matchBinding:input.roomProjection.matchBinding,dataDirectory:out,
      ownFaction:snap.ownFaction,opponentFaction:snap.opponentFaction,strategyEntries:entries,providerProfiles:[wave4OriginalBattleProfile],
      providerInteractionMode:r.providerInteractionMode,matchMode:'agent_vs_agent',requestOutputLimit:4096,maxProviderCalls:resumed.budget.maxProviderCalls,
      maxPlanningQueryRounds:1,maxActionQueryRounds:1,transportTimeoutMs:120000,credentialIngress:async()=>({credentialBytes:await readWave4DevelopmentCredential()}),
      onPromptArtifact:async a=>{calls++;assert.ok(calls<=2);assert.ok(a.nodes.some(n=>n.nodeId==='movement-opportunity'));
        assert.ok(JSON.stringify(a.nodes).includes('MOVEMENT_PASS_OTHER_EXECUTABLE_OPTION_CONFIRMED'),'correction must come from replay of the actual reply');
        await fs.writeFile(path.join(out,a.promptArtifactHash+'.prompt.json'),JSON.stringify(a));},
      spatialQueryPort:{async query(){throw Error('no new spatial data in this finite-action correction');}}});
    verdict=await live.decisionPort.decide(input);
  }finally{await live?.close();}
  const end=record(out).decisions[c.choiceKey];
  const reason=end.completedDecision?.selectedReason;
  const report={rev,seat,calls,status:end.status,verdict:verdict.ok,code:verdict.reason,priorReason:oldReason,reason,
    corrected:end.semanticCorrectionFeedbackHistory?.some(e=>e.correction.startsWith('MOVEMENT_PASS_OTHER_EXECUTABLE_OPTION_CONFIRMED')),
    prior:end.attempts[last.attemptKey]?.outputHash===last.outputHash,action:end.completedDecision?.proposal,sourceStateHash:c.authority.stateHash};
  await fs.writeFile(path.join(out,'final-action.json'),JSON.stringify(report,null,2),{flag:'wx'});
  console.log(JSON.stringify(report));assert.equal(report.verdict,true);assert.ok(report.corrected&&report.prior&&calls>0);
  validateMovementPassFacts(input,locked,[reason],c.queryReceipts);process.exit(0);
}
const hashes=first.receipt.queryReceiptHashes;
const receipts=hashes.map(h=>{
  const q=[...c.queryReceipts,...(c.supersededFormationReceipts||[]).map(v=>v.receipt)].find(q=>q.queryReceiptHash===h);
  assert.ok(q);return q;});
const phase=first.nodes.find(n=>n.nodeId==='agent-stage').content;
const baseChoice={choiceKey:c.choiceKey,authority:c.authority,actionIndex:c.actionIndex,currentPlan:input.planState.plan,
  movementOpportunityPolicy:c.movementOpportunityPolicy,movementOpportunity:opportunity,
  stage:'planning',status:'generating',plannerResult:null,attempts:{},attemptKeys:[],processedAttemptKeys:[],
  queryReceipts:receipts,queryRounds:1,stageQueryRounds:0,semanticCorrectionRounds:0,stageCorrectionRounds:0,proposalValidationRounds:0,
  warnings:[],unavailableCandidateIds:[],providerContinuationMessages:[],formationQueryRequestKeys:c.formationQueryRequestKeys};
const seed=structuredClone({...r,decisions:{[c.choiceKey]:baseChoice},lifecycle:'open',revision:0});
seed.budget.maxProviderCalls=seed.usage.providerCalls+1;
function verify(artifact){
  const menu=artifact.nodes.find(n=>n.nodeId==='current-action-index').content;
  const row=menu.parameterDomains.find(d=>d.candidateId===opportunity.candidateId);
  assert.equal(menu.currentExecutableComparison.evidenceRef,opportunity.evidenceRef);
  assert.equal(row.verifiedLayoutCount,opportunity.options.length);
  assert.equal(row.formationEvidenceRef,opportunity.evidenceRef);
  if(!row.parameterContract.paymentCombinationsByChoice&&!space.parameterDomains.find(d=>d.domainId===row.domainId)?.parameterSchema?.required?.includes('paymentCardInstanceIds'))
    assert.equal(row.parameterContract.noPaymentCombinationMeansUnavailable,false);
  assert.deepEqual(artifact.receipt.queryReceiptHashes,hashes);
}
const {buildStarcraftTmgLivePromptArtifactV1:build}=await import('../packages/online-agent-session/live-flash-decision-port-v1.mjs');
for(const protocol of ['native_tools','json_channels_v1'])verify(build({...seed,providerInteractionMode:protocol},input,baseChoice,1,receipts,'planning').artifact);
if(mode==='check'){console.log('menu on both protocols',rev,opportunity.pieceId,opportunity.options.length);process.exit(0);}
await fs.mkdir(out,{mode:0o700});
const st=store({filename:path.join(out,'live-decisions.sqlite')});
try{assert.ok((await st.commit(seed.scope.scopeKey,null,seed)).ok);}finally{st.close();}
const snapshot=r.strategySkillSnapshot;
const entries=snapshot.skills.map((skill,i)=>({role:snapshot.skillRefs[i].role,skill,factionRecordKey:snapshot.ownFaction,ownFaction:snapshot.ownFaction,opponentFaction:snapshot.opponentFaction}));
let live,promptCount=0;
const readsAfterFirst=[];
try{
  live=await stack({roomId:r.scope.roomId,seatKey:seat,matchBinding:input.roomProjection.matchBinding,dataDirectory:out,
    ownFaction:snapshot.ownFaction,opponentFaction:snapshot.opponentFaction,strategyEntries:entries,providerProfiles:[wave4OriginalBattleProfile],
    providerInteractionMode:'native_tools',matchMode:'agent_vs_agent',requestOutputLimit:4096,
    maxProviderCalls:seed.budget.maxProviderCalls,maxPlanningQueryRounds:phase.terminalSubmissionForced?0:1,maxActionQueryRounds:1,
    transportTimeoutMs:120000,credentialIngress:async()=>({credentialBytes:await readWave4DevelopmentCredential()}),
    onPromptArtifact:async a=>{promptCount++;verify(a);assert.equal(promptCount,1);await fs.writeFile(path.join(out,a.promptArtifactHash+'.prompt.json'),JSON.stringify(a));},
    spatialQueryPort:{async query({request}){assert.equal(promptCount,1,'unexpected read before first view');readsAfterFirst.push(request.queryKind);throw Error('FIRST_READ_TEST_ENDED');}}});
  await live.decisionPort.decide(input);
}finally{await live?.close();}
const finish=record(out).decisions[c.choiceKey],a=Object.values(finish.attempts).find(v=>v.safeOutput);
const firstCall=a?.safeOutput?.providerTurn?.toolCalls?.[0],value=firstCall?.arguments;
const pick=c.actionIndex.find(x=>x.id===value?.recommendedCandidateId);
const compared=value?.candidateComparisons||[];
const report={rev,seat,originalEvidenceHashes:hashes,target:opportunity.targetId,offered:opportunity.pieceId,
  policy:a?.promptPolicyVersion??null,reportedModel:a?.reportedModel??null,tool:firstCall?.name??null,
  selected:pick?.action.actionType??null,unit:pick?.action.pieceId??null,
  comparedOffered:compared.some(x=>x.candidateId===opportunity.candidateId),
  comparisons:compared.map(x=>({candidate:c.actionIndex.find(a=>a.id===x.candidateId)?.action?.actionType,
    unit:c.actionIndex.find(a=>a.id===x.candidateId)?.action?.pieceId,reason:x.evaluation||x.reason})),
  status:a?.status??finish.status,readsAfterFirst,firstPromptCount:promptCount};
await fs.writeFile(path.join(out,'first-read.json'),JSON.stringify(report,null,2),{flag:'wx'});
console.log(JSON.stringify({rev,tool:report.tool,selected:report.selected,unit:report.unit,compared:report.comparedOffered,status:report.status}));
