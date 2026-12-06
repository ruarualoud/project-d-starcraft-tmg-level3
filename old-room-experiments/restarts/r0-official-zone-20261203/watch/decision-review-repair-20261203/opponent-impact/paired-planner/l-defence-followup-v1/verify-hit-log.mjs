import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {gunzipSync} from 'node:zlib';
import {DatabaseSync} from 'node:sqlite';
import {pathToFileURL} from 'node:url';
const fromRoot = p => import(pathToFileURL(path.resolve(p)));
const {hashStarcraftTmgContract:hash} = await fromRoot('packages/authoritative-engine/referee-crypto-v1.mjs');
const {decodeStarcraftTmgLiveDecisionRecordV1:decode} = await fromRoot('packages/online-agent-session/sqlite-live-decision-store-v1.mjs');
const homeDir=import.meta.dirname;
const read = async f=>JSON.parse(await fs.readFile(path.join(homeDir,f),'utf8'));
const unzip = async f=>JSON.parse(gunzipSync(await fs.readFile(path.join(homeDir,f))));
const oldBind=await read('arm-bindings.public.json'),newBind=await read('hit-log-bindings.public.json');
assert.equal(newBind.frozenBaseInputHash,oldBind.commonInputHash);
for(const key of ['seat','model','planHash','seatWorkingMemoryHash','stateHash','legalSpaceHash','actionSpaceHash','observationHash','sourceHead'])assert.deepEqual(newBind[key],oldBind[key],key);
const baseline='scoped_forecast', variant='public_hit_log';
const arms={};
let first;
for(const mode of [baseline,variant]){
  const r=await read(mode+'/result.public.json');
  assert.equal(r.inputHash,mode===baseline?oldBind.commonInputHash:newBind.commonInputHash);
  assert.ok(r.decisionOk&&r.originalUnchanged);
  assert.equal(r.sourceStateHash,newBind.stateHash);
  assert.equal(r.applied.preRevision,15);assert.equal(r.applied.postRevision,16);
  assert.equal(r.applied.postHash,r.applied.replayHash);
  assert.ok(r.attempts.every(a=>a.status==='completed'));
  assert.deepEqual(r.attempts.map(a=>a.prompt_assembly_hash),r.promptMeta.map(p=>p.hash));
  const sentLogEvidence=[];
  for(const [i,p] of r.promptMeta.entries()){
    const a=await unzip(mode+'/'+p.hash+'.prompt.private.gz');
    const {promptArtifactHash,...body}=a;
    assert.equal(hash(body),promptArtifactHash);assert.equal(promptArtifactHash,p.hash);
    const node=id=>a.nodes.find(n=>n.nodeId===id).content;
    const evidence=node('follow-up-menu-evidence');
    assert.deepEqual(evidence.checked,[]);assert.equal(evidence.unlistedCandidateStatus,'not_checked');
    assert.equal(evidence.currentReactionWindow.triggerKind,'before_armour_roll');
    const recent=node('player-room-projection').recentPublicActions;
    if(mode===baseline){assert.equal(recent,undefined);if(!i)first=a;continue;}
    const shot=recent.find(x=>x.weaponName==='Energy Blast');
    assert.equal(shot.actionType,'roll_ranged_attack_hit_pool');assert.equal(shot.targetId,'alarak');
    assert.equal(shot.pieceId,'player1-exact-repair-2');assert.deepEqual(shot.rolledHitPools,[{faces:[4,1,6,1,4],hitsBeforeConversions:3}]);
    assert.equal(recent.at(-1).actionType,'pass_reaction_family_window');assert.equal(recent.at(-1).sideKey,'player1');
    sentLogEvidence.push({stage:p.stage,hash:p.hash,shot});
    if(!i){
      const other=a=>a.nodes.filter(n=>n.nodeId!=='player-room-projection').map(n=>[n.nodeId,n.nodeHash]);
      assert.deepEqual(other(a),other(first));assert.deepEqual(a.agentLoop.tools,first.agentLoop.tools);
      const {recentPublicActions,...oldRoom}=node('player-room-projection');
      assert.deepEqual(oldRoom,first.nodes.find(n=>n.nodeId==='player-room-projection').content);
    }
  }
  const db=new DatabaseSync(path.join(homeDir,mode,'live-decisions.sqlite'),{readOnly:true});
  let decision;
  try{const rec=decode(db.prepare('SELECT record_json FROM sc_live_decision_records').get().record_json);decision=Object.values(rec.decisions).find(c=>c.authority.stateHash===r.sourceStateHash);}
  finally{db.close();}
  const raw=Object.values(decision.attempts).flatMap(a=>(a.safeOutput?.providerTurn?.toolCalls??[]).map(t=>({stage:a.stage,tool:t.name,args:t.arguments})));
  const publicReasons=raw.filter(t=>['submit_planning','submit_decision'].includes(t.tool)).map(({tool,args})=>({
    tool,candidateId:args.recommendedCandidateId??args.candidateId,goal:args.plan?.currentGoal,
    assumptions:args.plan?.assumptions,opponentModel:args.plan?.opponentModel,assessment:args.assessment,
    comparisons:args.candidateComparisons,selectionReason:args.selectedReason,
    followUp:args.lifecycleAssessment?.plannedFollowUpActions,opportunityCost:args.lifecycleAssessment?.opportunityCostSummary, successorRef:args.lifecycleAssessment?.successorEvidenceRef}));
  assert.ok(publicReasons.some(x=>x.tool==='submit_planning')&&publicReasons.some(x=>x.tool==='submit_decision'));
  const {envelope,receipt}=await unzip(mode+'/accepted.private.gz');
  assert.equal(envelope.stateHash,r.applied.postHash);
  assert.equal(receipt.journalHash,r.applied.receiptHash);
  assert.equal(r.candidateId,r.proposal.domainId);
  assert.deepEqual(r.actualSuccessor.menus.player2,[]);
  assert.deepEqual(r.actualSuccessor.menus.player1.map(x=>x.type),['resolve_ranged_attack_defence_pool']);
  assert.equal(r.actualSuccessor.window,null);
  const forge=envelope.state.cardResources.player2.find(c=>c.cardInstanceId==='player2-tactical-1');
  const act=r.applied.action.actionType,ground=act==='resolve_reaction_family_ability';
  if(!ground)assert.equal(act,'pass_reaction_family_window');
  assert.equal(forge.readiness,ground?'exhausted':'ready');
  const events=r.applied.log.flatMap(e=>e.events);
  assert.equal(events.find(e=>e.type==='reaction_window_closed').effectCount,ground?1:0);
  const demand=envelope.state.pendingOfficialRangedPrecisionChoice.armourDemand;
  assert.equal(demand.hits,3);assert.equal(demand.armourDice,3);assert.equal(demand.defenceDiceRolled,false);
  const gameTime={decisionMs:r.decisionMs,signatureMs:r.applyMs,wholeMs:r.wholeMs,requests:r.attempts.length,queries:r.queryTimes};
  const opened=events.filter(e=>e.type==='reaction_ability_resolved');
  arms[mode]={publicReasons,sentLogEvidence,candidateId:r.candidateId,proposal:r.proposal,
    appliedType:act,card:forge.cardName,readiness:forge.readiness,resolvedEffects:opened.map(e=>e.effectKind),successor:r.actualSuccessor,
    initialHits:demand.hits,pendingArmourDice:demand.armourDice,scores:r.applied.scores,postHash:r.applied.postHash,replayHash:r.applied.replayHash,
    receiptHash:r.applied.receiptHash,times:gameTime};
}
const a=arms[baseline],b=arms[variant];
const output={verified:true,revision:15,stateHash:newBind.stateHash,seat:'player2',baseInputHash:newBind.frozenBaseInputHash,
  newInputHash:newBind.commonInputHash,firstPromptDiff:'player-room-projection.recentPublicActions only',controls:{sameModel:newBind.model,
  samePlan:newBind.planHash,sameSeatMemory:newBind.seatWorkingMemoryHash,originalRevision:newBind.sourceHead.revision},arms,
  sameCandidate:a.candidateId===b.candidateId,sameProposal:hash(a.proposal)===hash(b.proposal),samePostHash:a.postHash===b.postHash,
  sameNextMenus:hash(a.successor.menus)===hash(b.successor.menus),decisionDeltaMs:b.times.decisionMs-a.times.decisionMs,
  wholeDeltaMs:b.times.wholeMs-a.times.wholeMs};
await fs.writeFile(path.join(homeDir,variant,'comparison.public.json'),JSON.stringify(output,null,2));
console.log(JSON.stringify({verified:true,action:b.appliedType,samePostHash:output.samePostHash,decisionMs:b.times.decisionMs,wholeMs:b.times.wholeMs}));
