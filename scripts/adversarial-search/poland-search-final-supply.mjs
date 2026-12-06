import assert from 'node:assert/strict';
import fs from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {fileURLToPath} from 'node:url';
import {atomicWrite} from '../lib/development-context.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {directory} from './poland-budget-root.mjs';
import {restoreEquippedPolandRoom} from './poland-equipped-room.mjs';
import {verifiedEquippedStep,createEquippedReplayReader} from './poland-equipped-history.mjs';
import {studyFor} from './poland-bound-study.mjs';
import {originalGraph,indexedOriginalReceipt} from './poland-original-graph-replay.mjs';
import {commitOriginalSample} from './poland-original-transition.mjs';
import {saveVerifiedPosition,readVerifiedPosition} from './poland-verified-positions.mjs';
import {checkedEndingCheckpoint} from './poland-ending-live-edges.mjs';
import {endingMenu} from './poland-ending-menu.mjs';
import {saveOriginalMenu} from './poland-original-menu-proof.mjs';

assert.equal(process.env.POLAND_SEARCH_RELEASE,'v2');
const markerLine=process.argv.includes('--before-marker');
const start=markerLine?233:252,lossStep=263,scoreStep=286;
const match=new URL('equipped-match/',directory);
async function runLine(){
  const hand=n=>verifiedEquippedStep(n).receipt;
  const origin=hand(start),first=hand(start+1),declared=hand(253),loss=hand(lossStep),baseline=hand(scoreStep);
  assert.equal(origin.journalHash,first.previousJournalHash);
  let markerSource=null;
  if(markerLine){
    assert.equal(first.action.actionType,'move');assert.equal(first.action.pieceId,'marauder-3');
    const control=hand(scoreStep-1);
    const marker=control.events.find(e=>e.type==='mission_marker_control_determined').markerResults.find(m=>m.markerNumber===3);
    assert.equal(marker.nextControlSideKey,'player1');
    assert.deepEqual(marker.contestingUnitsBySide.player1.map(u=>u.unitId),[first.action.pieceId]);
    markerSource={marker:marker.markerNumber,unit:first.action.pieceId,movement:first.journalHash,control:control.journalHash};
  }
  assert.equal(declared.action.actionType,'declare_ranged_attack_before_target_reaction');
  const round=baseline.preGameClock.round,side=declared.applyingSeatKey;
  const supply=loss.events.find(e=>e.type==='supply_loss_recorded'&&e.round===round);
  const hit=loss.events.find(e=>e.type==='ranged_attack'&&e.targetId===supply?.unitId);
  assert(hit&&hit.pieceId===declared.action.pieceId&&hit.sideKey===side&&supply.supplyDelta>0);
  const scoring=baseline.events.find(e=>e.type==='mission_victory_points_scored'&&e.round===round);
  assert(scoring.breakdowns[side].destroyedEnemySupplyVp>0);
  const graph=originalGraph();assert(graph.rows.get(origin.journalHash)?.state===origin.postStateHash);
  const choices={};
  for(const n of [233,252,282]){
    const r=hand(n);
    assert.equal(r.action.actionType,'choose_first_actor');assert.equal(r.preGameClock.round,round);
    choices[r.preGameClock.phase]=r.action.chosenFirstActorSideKey;
  }
  let result={root:graph.data.root,binding:origin.matchBindingHash,parent:origin.journalHash,sourceHand:start,
    baseline:{markerSource,declaration:declared.journalHash,supplyLoss:loss.journalHash,unit:supply.unitId,lost:supply.supplyDelta,score:baseline.journalHash,
      breakdowns:scoring.breakdowns,scores:scoring.resultingScores},steps:[],status:'open',terminal:null,trainingTruth:false};
  const output=new URL(markerLine?'final-marker-alternative.public.json':'final-supply-alternative.public.json',match);
  const publish=()=>atomicWrite(fileURLToPath(output),JSON.stringify(result,null,2)+'\n');
  const {room}=restoreEquippedPolandRoom(),cold=restoreEquippedPolandRoom({reuse:false}).room;
  let env=createEquippedReplayReader(cold).at(start);
  if(fs.existsSync(output)){
    const saved=JSON.parse(fs.readFileSync(output));
    assert.equal(saved.parent,result.parent);assert.equal(saved.binding,result.binding);assert.equal(saved.root,result.root);
    assert.deepEqual({...saved.baseline,markerSource:saved.baseline.markerSource??null},result.baseline);
    let last,head=origin.journalHash,state=origin.postStateHash,revision=start;
    for(const step of saved.steps){
      const r=indexedOriginalReceipt(graph.data.root,step.journal)??JSON.parse(fs.readFileSync(new URL(step.ref,match)));
      assert.equal(r.previousJournalHash,head);assert.equal(r.preStateHash,state);assert.equal(r.preStateRevision,revision);
      assert.equal(r.journalHash,step.journal);assert.equal(r.postStateHash,step.state);assert.equal(++revision,step.hand);
      const cp=checkedEndingCheckpoint(r);assert.equal(cp.checkpoint,step.checkpoint);
      last=r;head=r.journalHash;state=r.postStateHash;
    }
    if(last){
      env=readVerifiedPosition(cold.engine,cold.initial,last,new URL('ending-tree/positions/'+head+'.deflate',match));
      assert(env);
    }
    result=saved;
    if(env.state.gameOver){
      assert.equal(result.terminal.journal,head);
      const checked=checkedEndingCheckpoint(last).terminal;
      result.terminal={...checked,hand:last.postStateRevision,journal:head,state:last.postStateHash};
      result.status=checked.outcome==='unknown'?'pending_ruling':'terminal';
      await publish();return;
    }
  }
  const native=studyFor(env,{},room);
  for(let i=result.steps.length;i<16&&!env.state.gameOver;i++){
    assert.equal(env.state.round,round);
    const decision=native.menu(env),finite=decision.space.finiteActions,domains=decision.space.parameterDomains;
    const act=finite.find(a=>a.action.actionType==='pass')??
      finite.find(a=>a.action.actionType==='choose_first_actor'&&a.action.chosenFirstActorSideKey===choices[env.state.phase])??
      (finite.length===1&&domains.length===0?finite[0]:null);
    if(!act){
      result.open={parent:env.journalHeadHash,revision:env.stateRevision,side:decision.side,finite:finite.map(a=>a.action.actionType),domains:domains.map(d=>d.actionType)};
      await publish();break;
    }
    if(i===0)assert.equal(act.action.actionType,'pass');
    const p={kind:'finite',actionKey:act.actionKey};
    const r=commitOriginalSample(native,env,decision,p,'supply-score-'+hash([env.journalHeadHash,p]));
    assert(!r.manualAdjudication&&!r.chanceReveal);
    const replay=cold.engine.replay({initialEnvelope:env,journal:[r]});assert(replay.ok,JSON.stringify(replay.error));
    assert.equal(replay.appliedCount,1);assert.equal(replay.envelope.journalHeadHash,r.journalHash);assert.equal(replay.envelope.stateHash,r.postStateHash);
    saveVerifiedPosition(cold.engine,replay.envelope,new URL('ending-tree/positions/'+r.journalHash+'.deflate',match));
    const witness=checkedEndingCheckpoint(r);assert(witness);
    const justified=domains.length===0||env.state.phase==='combat'?await saveOriginalMenu(endingMenu(native,env,decision),r):null;
    const ref=graph.parents.get(r.journalHash)?.edge.ref??'ending-tree/edge-'+hash([r.previousJournalHash,r.proposalHash])+'.json';
    result.steps.push({hand:r.postStateRevision,parent:r.previousJournalHash,journal:r.journalHash,state:r.postStateHash,side:r.applyingSeatKey,
      action:r.action.actionType,finite:finite.length,domains:domains.length,menu:justified?.ref??null,checkpoint:witness.checkpoint,ref});
    for(const e of r.events){
      if(e.type==='mission_marker_control_determined')result.control={hand:r.postStateRevision,journal:r.journalHash,markers:e.markerResults.map(x=>({number:x.markerNumber,side:x.nextControlSideKey,supplies:x.supplyTotals}))};
      if(e.type==='mission_victory_points_scored')result.score={hand:r.postStateRevision,journal:r.journalHash,breakdowns:e.breakdowns,scores:e.resultingScores};
    }
    if(witness.terminal){result.terminal={...witness.terminal,hand:r.postStateRevision,journal:r.journalHash,state:r.postStateHash};result.status=witness.terminal.outcome==='unknown'?'pending_ruling':'terminal';}
    env=replay.envelope;await publish();
    console.log(r.postStateRevision,r.action.actionType,r.journalHash,result.terminal?.outcome??'open');
  }
}

const lock=new DatabaseSync(fileURLToPath(new URL(markerLine?'final-marker-writer.sqlite':'final-supply-writer.sqlite',match)));
try{
  let claimed=false;
  try{lock.exec('BEGIN IMMEDIATE');claimed=true;}catch(e){if((e.errcode&255)!==5)throw e;}
  if(claimed)await runLine();
}finally{lock.close();}
