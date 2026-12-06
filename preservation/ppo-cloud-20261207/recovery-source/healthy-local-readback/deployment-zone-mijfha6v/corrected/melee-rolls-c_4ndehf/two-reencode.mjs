import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const [root,directory,artifact]=process.argv.slice(2),roomId=path.basename(directory),imp=n=>import(pathToFileURL(path.join(root,n)));
const {loadPpoV31Inputs,openPpoV31Room,knowledgeAtEnvelope,enumeratePpoCandidates}=await imp('scripts/support/starcraft-ppo-v31-host-v1.mjs');
const {createPpoCombatHistory}=await imp('scripts/support/starcraft-ppo-combat-history.mjs');
const {createPpoDecisionPort}=await imp('packages/ppo/decision-port-v1.mjs');
const {sealPolicy,seatSamplingStreams}=await imp('packages/ppo/actor-critic-v1.mjs');
const {COMBAT_PLAYER_ENCODER:v4}=await imp('packages/ppo/player-knowledge-v2.mjs');
const {projectStarcraftTmgStateForViewerV3:project}=await imp('packages/room-runtime/in-memory-room-v1.mjs');
const checkpoint=path.join(directory,'behavior-checkpoint.json'),samples=path.join(directory,'samples.ndjson');
const original=JSON.parse(await fs.readFile(checkpoint)),steps=(await fs.readFile(samples,'utf8')).trim().split('\n').map(JSON.parse);
assert.equal(steps.length,2);assert.equal(original.encoderVersion,'starcraft_seat_knowledge_features_v2');
const policy=sealPolicy({...original,encoderVersion:v4}),{freeze}=policy;
const loaded=await loadPpoV31Inputs(root);
const h=await openPpoV31Room({loaded,readOnly:true,directory,roomId,matchId:roomId+'-chance',candidateVersion:freeze.candidateVersion,sceneKind:freeze.scenario});
try{
 const bundle=await h.native.store.loadOwnedReplayInputs(roomId);
 const journal=bundle.privateJournal.filter(r=>r.payload.type==='accepted_transition').map(r=>r.payload.payload.receipt);
 const publicRows=await h.native.store.readJournal(roomId,'public',0);
 assert.deepEqual(publicRows.map(r=>r.payload.type),['match_created','accepted_transition','accepted_transition']);
 const frame=createPpoCombatHistory({initialEnvelope:h.initial,journal,publicRows,steps:steps.map((row,i)=>({...row,publicJournalSequence:publicRows[i].sequence}))});
 const newRows=[],streams=seatSamplingStreams(2102);
 let e=h.initial;
 for(const [i,old] of steps.entries()){
  const seat=old.toPlay,f=frame(e),projection={room:{roomId,stateRevision:i,stateHash:e.stateHash,publicJournalSequence:f.publicJournalSequence},
   viewer:{seatKey:seat},matchBinding:{bindingHash:e.matchBindingHash},state:project(e.state,seat)};
  const legalSpace=h.native.engine.legalSpace(e,{internalServerAuthority:true,sideKey:seat});
  const ppo=enumeratePpoCandidates(h.rulePort,e,legalSpace,freeze.candidateVersion);
  const port=createPpoDecisionPort({policy,freeze,random:streams[seat],readKnowledge:()=>knowledgeAtEnvelope(e,projection,loaded.inputs.dataset,freeze.candidateVersion,v4,f),
   onSample:record=>newRows.push(record)});
  await port.decide({scope:{roomId,seatKey:seat,matchBindingHash:e.matchBindingHash},roomProjection:projection,legalSpace,spatialActionSpace:{ppo}});
  const row=newRows[i];
  assert.deepEqual(row.proposal,old.proposal);
  assert.deepEqual(row.observation.global,old.observation.global);
  assert.deepEqual(row.probabilities,old.probabilities);
  assert.equal(row.rngAfter,old.rngAfter);
  const replay=h.native.engine.replay({initialEnvelope:e,journal:[journal[i]],reuseVerifiedPrefix:false});
  assert.ok(replay.ok,replay.reason);e=replay.envelope;
 }
 assert.equal(e.stateHash,(await h.native.store.loadOwnedRoom(roomId)).envelope.stateHash);
 await fs.writeFile(samples,newRows.map(r=>JSON.stringify(r)).join('\n')+'\n');
 await fs.writeFile(checkpoint,JSON.stringify(policy)+'\n');
 await fs.writeFile(path.join(artifact,'two-reencoded.public.json'),JSON.stringify({roomId,seed:2102,checkpoint:policy.policyId,archivedCheckpoint:original.policyId,
   originalRoomState:e.stateHash,decisions:2,newActions:0,qualificationOnly:true,trainingTruth:false},null,2)+'\n');
}finally{h.native.close()}