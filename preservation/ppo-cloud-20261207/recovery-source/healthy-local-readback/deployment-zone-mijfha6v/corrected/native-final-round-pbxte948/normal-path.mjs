import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const [root,work,archive,mode]=process.argv.slice(2), load=f=>import(pathToFileURL(path.join(root,f)));
const read=f=>fs.readFile(f,'utf8').then(JSON.parse);
const {openWave3EngineeringStoreV1}=await load('scripts/support/wave3-room-boundary-fixture-v1.mjs');
const {createOfficialMissionRuntimeV2}=await load('packages/rule-atoms/official-mission-runtime-v2.mjs');
const {hashStarcraftTmgContract:hash}=await load('packages/authoritative-engine/referee-crypto-v1.mjs');
const {verifyReplayedTerminalScore}=await load('scripts/support/starcraft-ppo-terminal-score.mjs');
const {nativeTerminalReward}=await load('packages/ppo/training-data-v1.mjs');
const src=await read(path.join(archive,'restore.public.json'));
const db=openWave3EngineeringStoreV1({directory:src.restoredRoom,filename:'room.sqlite',readOnly:true});
try {
 const {envelope}=await db.loadOwnedRoom(src.room);assert.equal(envelope.stateHash,src.stateHash);assert.equal(envelope.journalHeadHash,src.receiptHash);
 const base=envelope.state;assert.equal(base.round,5);assert.equal(base.officialMissionRuntimeState.missionFamily,'hold_position');
 const missionInput={missionEffectCatalogue:base.officialMissionEffectCatalogue};
 if(missionInput.missionEffectCatalogue.wave3ArtefactHunt){
  const {loadPpoV31Inputs}=await load('scripts/support/starcraft-ppo-v31-host-v1.mjs');const {inputs}=await loadPpoV31Inputs(root);
  missionInput.wave3MissionSourceContext=inputs.context;
  missionInput.artefactHuntMissionRecordKey=base.officialArtefactHuntCustody?.binding.missionRecordKey;
 }
 const engine=createOfficialMissionRuntimeV2(missionInput);
 const {normalizeAuthorityState}=await load('packages/authoritative-engine/transition-v1.mjs');
 const cases=[];
 for(const [a,b] of [[0,0],[3,3],[3,0],[0,3]]){
  const state=structuredClone(base);state.phase='cleanup';state.scores={player1:a,player2:b};
  // Controlled input to the end check only. No installation into any Room.
  const runtime=state.officialMissionRuntimeState;runtime.roundProgressByRound[state.round].scoringApplied=true;
  const {runtimeStateHash,...fields}=runtime;runtime.runtimeStateHash=hash(fields);
  const action=engine.prepareEndGame({state}),next=engine.apply({state,action});
  const end=next.state,event=next.events.find(e=>e.type==='mission_end_game_checked');
  assert.equal(end.terminal,true);assert.equal(end.gameOver,true);assert.equal(event.round,5);assert.equal(event.terminal,true);
  assert.equal(end.terminalReason,'mission_scheduled_round_limit');assert.equal(event.result,a===b?'draw':'win');
  const winner=a===b?null:a>b?'player1':'player2';assert.equal(end.winner,winner);assert.equal(event.winnerSideKey,winner);
  const normalized=normalizeAuthorityState(end,src.revision+1);
  const summary={reason:normalized.terminalReason,winner:normalized.winner,scores:normalized.scores};
  assert.equal(summary.winner,winner??'');
  const item={terminated:true,truncated:false,terminal:summary};
  const view=verifyReplayedTerminalScore(normalized,item,item,{terminal:{terminal:true,reason:summary.reason,winnerSeat:winner,scores:summary.scores}});
  const rewards={};for(const seat of view.checkedSeats){
    const expected=winner===null?0:winner===seat?1:-1;
    assert.equal(nativeTerminalReward(normalized,seat),expected);
    assert.equal(nativeTerminalReward({...summary,terminal:true},seat),expected);rewards[seat]=expected;
  }
  cases.push({scores:normalized.scores,result:event.result,missionWinner:winner,roomWinner:normalized.winner,reason:normalized.terminalReason,
   nativeResolution:event.resolutionHash,checkedSeats:view.checkedSeats,rewards});
 }
 const referenceDir=path.join(root,'build/ppo-v31/collection-07'),collection=await read(path.join(referenceDir,'collection.public.json'));
 const item=collection.results[0],rd=path.join(referenceDir,item.episodeId),rollout=await read(path.join(rd,'rollout.json'));
 const cold=await read(path.join(referenceDir,'verification.public.json'));
 const oldStore=openWave3EngineeringStoreV1({directory:rd,filename:'room.sqlite',readOnly:true});
 let historical;
 try {
   const {envelope:original}=await oldStore.loadOwnedRoom(item.episodeId);
   assert.equal(original.stateRevision,22);assert.equal(original.stateHash,item.finalStateHash);
   assert.equal(cold.results[0].finalStateHash,original.stateHash);assert.equal(cold.results[0].coldProcessReplay,true);
   const {rolloutHash,...body}=rollout;assert.equal(hash(body),rolloutHash);assert.equal(rolloutHash,cold.results[0].rolloutHash);
   const learner=await read(path.join(rd,'learner-trajectory.json'));
   const {contentIdentity,...numeric}=learner;assert.equal(hash(numeric),contentIdentity.hash);assert.equal(contentIdentity.hash,item.trajectoryHash);
   const oldView=verifyReplayedTerminalScore(original.state,rollout,item,learner);
   assert.equal(rollout.steps.at(-1).reward,0);
   const rewards=oldView.checkedSeats.map(seat=>nativeTerminalReward(original.state,seat));assert.deepEqual(rewards,[0,0]);
   historical={room:item.episodeId,steps:original.stateRevision,finalReceipt:original.journalHeadHash,finalState:original.stateHash,
     checkedSeats:oldView.checkedSeats,winner:oldView.winner,reason:oldView.reason,scores:oldView.scores,rewards,priorColdVerified:true,
     rolloutHash,learnerHash:contentIdentity.hash,legacyEngineeringScope:true};
 }finally{oldStore.close();}
 const result={sourceRoom:src.room,sourceRevision:src.revision,sourceStateHash:src.stateHash,sourceReceipt:src.receiptHash,stage:'controlled native mission end checks followed by Room normalization; historical 22-step draw separately read from SQLite',historical,mission:base.officialMissionRuntimeState.missionRecordKey,cases,newLiveActions:0,countsAsCampaignMatch:false,trainingTruth:false};
 await fs.writeFile(path.join(work,'normal-path.public.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(cases.map(c=>[c.result,c.scores,c.rewards])));
}finally{db.close();}
