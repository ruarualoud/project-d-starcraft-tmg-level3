import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
const [root,archive,restore]=process.argv.slice(2),imp=file=>import(pathToFileURL(path.join(root,file)));
const read=async file=>JSON.parse(await fs.readFile(file,'utf8'));
const {restoredRoom:directory,room:roomId}=await read(restore);
const {openWave3EngineeringRoomV1}=await imp('scripts/support/wave3-room-boundary-fixture-v1.mjs');
const {createPpoCombatHistory}=await imp('scripts/support/starcraft-ppo-combat-history.mjs');
const {COMBAT_PLAYER_ENCODER:v4,PLAYER_ENCODER:v2,RANGED_PLAYER_ENCODER:v3}=await imp('packages/ppo/player-knowledge-v2.mjs');
const {projectStarcraftTmgStateForViewerV3:project}=await imp('packages/room-runtime/in-memory-room-v1.mjs');
const {knowledgeAtEnvelope,readLivePpoKnowledge}=await imp('scripts/support/starcraft-ppo-v31-host-v1.mjs');
const {verifyPpoSeatKnowledge}=await imp('scripts/support/starcraft-ppo-seat-visibility-audit.mjs');
const {encodeVisibleDecision,createPpoDecisionPort}=await imp('packages/ppo/decision-port-v1.mjs');
const {evaluate,createPolicy,randomStream}=await imp('packages/ppo/actor-critic-v1.mjs');
const {assessFullMatchTraining}=await imp('packages/ppo/full-match-training-v2.mjs');
const {hashStarcraftTmgContract:hash}=await imp('packages/authoritative-engine/referee-crypto-v1.mjs');
const native=openWave3EngineeringRoomV1({directory,filename:'room.sqlite',readOnly:true});
try {
 const {initialEnvelope,privateJournal}=await native.store.loadOwnedReplayInputs(roomId);
 const journal=privateJournal.filter(row=>row.payload.type==='accepted_transition').map(row=>row.payload.payload.receipt);
 const publicRows=await native.store.readJournal(roomId,'public',0),accepted=publicRows.filter(row=>row.payload.type==='accepted_transition');
 assert.equal(accepted.length,296);
 const steps=journal.map((s,i)=>({stateRevision:i,stateHash:s.preStateHash,publicJournalSequence:i?accepted[i-1].sequence:1}));
 const historyArgs={initialEnvelope,journal,publicRows,steps},frame=createPpoCombatHistory(historyArgs);
 const head=await native.store.loadOwnedRoom(roomId),credentials=await read(path.join(directory,roomId+'.seats.private.json'));
 const dataset=await read(path.join(root,'content/source-releases/wave4-20261127/dataset.json')),policy=await read(path.join(archive,'behavior-checkpoint.json'));
 const freeze=policy.freeze,model=createPolicy({globalSize:2048,candidateSize:256,encoderVersion:v4,freeze});
 assert.notEqual(model.policyId,policy.policyId);
 for(const seat of ['player1','player2']){
  const request={roomId,seatToken:credentials[seat].seatToken,expectedStateRevision:296,expectedPublicJournalSequence:head.publicJournalSequence};
  const reply=await native.room.readCombatTimeline(request);
  assert.ok(reply.ok,reply.reason);assert.deepEqual(frame(head.envelope).timeline,reply.timeline);
  const {projection}=await native.room.readRoom(request);
  const live=await readLivePpoKnowledge({native,roomId,credentials},projection,dataset,freeze.candidateVersion,v4);
  const cold=knowledgeAtEnvelope(head.envelope,projection,dataset,freeze.candidateVersion,v4,frame(head.envelope));
  assert.deepEqual(live,cold);
  verifyPpoSeatKnowledge(head.envelope,live,dataset,'closed',frame(head.envelope));
  assert.equal((await native.room.readCombatTimeline({...request,expectedPublicJournalSequence:head.publicJournalSequence-1})).ok,false);
 }
 const makeProjection=(e,seat,f)=>({room:{roomId,stateRevision:e.stateRevision,stateHash:e.stateHash,publicJournalSequence:f.publicJournalSequence},
   matchBinding:{bindingHash:e.matchBindingHash},viewer:{seatKey:seat},state:project(e.state,seat)});
 const knowledge=(e,p,v,f)=>knowledgeAtEnvelope(e,p,dataset,freeze.candidateVersion,v,f);
 const zero=frame(initialEnvelope),opening=makeProjection(initialEnvelope,'player1',zero);
 assert.deepEqual(knowledge(initialEnvelope,opening,v3).observation,knowledge(initialEnvelope,opening,v4,zero).observation);
 assert.throws(()=>createPpoCombatHistory({...historyArgs,steps:steps.map((s,i)=>i===294?{...s,publicJournalSequence:accepted[294].sequence}:s)}));
 const tamper=accepted[293].sequence-1,copied=structuredClone(publicRows[tamper]);copied.payload.payload.events.find(e=>e.type==='melee_hit_pool_rolled').hitRolls[0]=6;
 assert.throws(()=>createPpoCombatHistory({...historyArgs,publicRows:publicRows.map((r,i)=>i===tamper?copied:r)}));
 const rows=[];
 for(const rev of [294,295]){
  const e=JSON.parse(gunzipSync(await fs.readFile(path.join(archive,'envelope-'+rev+'.private.json.gz'))));
  const sample=await read(path.join(archive,'sample-'+rev+'.json')),f=frame(e);
  assert.equal(f.publicJournalSequence,accepted[rev-1].sequence);
  assert.throws(()=>frame({...e,stateHash:'stale'}));
  assert.throws(()=>frame({...e,roomId:'different'}));
  const earlier=createPpoCombatHistory({initialEnvelope,journal:journal.slice(0,rev),publicRows:publicRows.slice(0,f.publicJournalSequence),steps:steps.slice(0,rev)});
  assert.deepEqual(earlier(e),f);
  const expected=rev===294?[[1,3,5,5]]:[[1,3,5,5],[1,5,3]];
  const outlines={};
  for(const seat of ['player1','player2']){
   const p=makeProjection(e,seat,f),k=knowledge(e,p,v4,f);
   assert.throws(()=>knowledge(e,p,v4));
   assert.throws(()=>knowledge(e,p,v4,{...f,publicJournalSequence:f.publicJournalSequence+1}));
   verifyPpoSeatKnowledge(e,k,dataset,'closed',f);
   const recent=k.observation.recentMeleeRolls.filter(r=>r.stepsAgo<=rev-294);
   assert.deepEqual(recent.map(r=>r.faces),expected);
   assert.ok(recent.every(r=>r.target&&r.attacker));
   const hiddenE={...e,state:{...e.state,pendingOfficialMeleePoolChoice:{unusedSecret:[6,6,6]}}};
   assert.deepEqual(knowledge(hiddenE,p,v4,f).observation,k.observation);
   outlines[seat]=recent.map(r=>({pool:r.pool,attacker:r.attacker,target:r.target,faces:r.faces,threshold:r.threshold,successes:r.successes}));
   if(seat!==sample.toPlay)continue;
   assert.equal(sample.candidateOrder.length,1);
   const candidates=[{key:sample.actionKey,proposal:sample.proposal,semantic:sample.semantic}];
   const legalSpace={sideKey:seat,stateHash:e.stateHash,revision:rev,legalSpaceHash:sample.legalSpaceHash,parameterDomains:[],finiteActions:[]};
   const encode=k=>encodeVisibleDecision({roomProjection:p,legalSpace,candidates,freeze,knowledge:k});
   assert.deepEqual(encode(knowledge(e,p,v2)),sample.observation);
   assert.deepEqual(evaluate(policy,sample.observation).probabilities,sample.probabilities);
   const numeric=encode(k);assert.notDeepEqual(numeric.global,sample.observation.global);
   assert.deepEqual(numeric.candidates,sample.observation.candidates);
   const changed=structuredClone(f);
   changed.timeline.entries.find(z=>z.revision===294&&z.kind==='hit').dice.find(d=>d.pool==='hit').faces[0]=2;
   assert.notDeepEqual(encode(knowledge(e,p,v4,changed)).global,numeric.global);
   let actual;
   const port=createPpoDecisionPort({policy:model,freeze,random:randomStream(17),readKnowledge:()=>k,onSample:r=>{actual=r}});
   await port.decide({scope:{seatKey:seat,roomId,matchBindingHash:e.matchBindingHash},roomProjection:p,legalSpace,spatialActionSpace:{ppo:{candidates}}});
   assert.equal(actual.publicJournalSequence,f.publicJournalSequence);assert.deepEqual(actual.observation,numeric);
   assert.equal(actual.actionKey,sample.actionKey);
  }
  rows.push({revision:rev,publicJournalSequence:f.publicJournalSequence,bySeat:outlines});
 }
 const gate=assessFullMatchTraining({initialEnvelope,finalState:head.envelope.state,rollout:{steps},policy:model});
 assert.ok(gate.reasons.includes('observation_version_not_admitted'));
 const evidence={roomId,originalCheckpoint:policy.policyId,engineeringCheckpoint:model.policyId,encoderVersion:v4,
  authenticatedSeatTimelinesAtRevision:296,liveAndColdSeatInputsMatchedAtRevision:296,certifiedPublicReceiptsCompared:journal.length,positions:rows,
  frozenActorObservationsAndProbabilitiesMatched:2,newDecisionPortSamples:2,openingUnchanged:true,
  staleFrameAndFutureCursorRejected:true,tamperedPublicDiceRejected:true,futureRowsExcluded:true,
  hiddenPreallocationIgnored:true,formalAdmission:false,trainingTruth:false};
 await fs.writeFile(path.join(archive,'v4-policy-input.public.json'),JSON.stringify(evidence,null,2)+'\n');
 console.log(JSON.stringify({verified:true,positions:rows.map(r=>r.revision)}));
}finally{native.close()}