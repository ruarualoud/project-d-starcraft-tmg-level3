import assert from 'node:assert/strict';
import fs from 'node:fs';
import {parentPort,workerData} from 'node:worker_threads';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {directory} from './poland-budget-root.mjs';
import {compareOriginalReplyLines,originalReplyRequest,rememberCrossedReply} from './poland-opening-reply-requests.mjs';
import {originalGraph,hasOriginalValueAudit} from './poland-original-graph-replay.mjs';
import {directOriginalPosition,restoreOriginalReply} from './poland-original-reply-replay.mjs';
import {restoreEquippedPolandRoom} from './poland-equipped-room.mjs';
import {studyFor} from './poland-bound-study.mjs';
import {signedLineEdge} from './poland-original-opening-replies.mjs';
import {mapChoiceToMenu} from './poland-recorded-choice.mjs';
import {commitOriginalSample} from './poland-original-transition.mjs';
import {saveVerifiedPosition} from './poland-verified-positions.mjs';
import {checkedEndingCheckpoint} from './poland-ending-live-edges.mjs';
import {requestOriginalChoice,saveOriginalChoice} from './poland-original-choice-requests.mjs';

const folder=new URL('equipped-match/',directory);
const step=(task,hand)=>JSON.parse(fs.readFileSync(new URL('original-score-lines/'+task+'/'+hand+'.json',folder))).receipt;

// Describe overlapping round bases at their final ground positions. The native referee supplies the ruling.
export function overlappingDeploymentBases(state,action,proposal){
  if(action.actionType!=='deploy')return [];
  const p=proposal.parameters,unit=state.pieces.find(u=>u.id===action.pieceId);
  if(!p?.path?.length||!Array.isArray(p.placements)||!unit)return [];
  const wanted=[{...p.path.at(-1),modelId:p.leadingModelId},...p.placements];
  const field=state.pieces.filter(u=>u.id!==unit.id&&u.isOnField&&!u.isDestroyed)
    .flatMap(u=>u.models.filter(m=>m.isOnField&&!m.isDestroyed));
  const circles=[];
  for(const point of wanted){
    const model=unit.models.find(m=>m.id===point.modelId);
    if(point.elevation!=='ground'||model?.baseShape!=='round'||model.baseDepthInches!==model.baseWidthInches)continue;
    const x=point.xMilliInches/1000,y=point.yMilliInches/1000;
    for(const at of field){
      if(at.elevation!=='ground'||at.baseShape!=='round'||at.baseDepthInches!==at.baseWidthInches)continue;
      const distance=Math.hypot(x-at.xInches,y-at.yInches),radii=(at.baseWidthInches+model.baseWidthInches)/2;
      if(distance<radii)circles.push({model:model.id,point:[x,y],other:at.id,otherPoint:[at.xInches,at.yInches],distance,radii});
    }
  }
  return circles;
}

// tasks[0] supplies the position. tasks[1] supplies the complete signed input.
export function crossOriginalReplyInput({root,tasks,hand},rooms={}){
  const comparison=compareOriginalReplyLines({root,tasks}),diff=comparison?.difference;
  if(!diff?.comparable||diff.hand!==hand)return null;
  const cached=diff.crossed[0];
  if(cached&&(cached.status!=='rejected'||Array.isArray(cached.overlaps)))return cached;
  const receipts=tasks.map((task,i)=>{
    const r=step(task,hand);assert.equal(r.journalHash,diff.actions[i].journal);return r;
  });
  const [own,donor]=receipts;
  if(own.applyingSeatKey!==donor.applyingSeatKey||hash(own.preGameClock)!==hash(donor.preGameClock))return null;
  const graph=originalGraph();assert.equal(graph.data.root,root);assert.equal(graph.data.binding,comparison.binding);
  const parent=graph.rows.get(own.previousJournalHash);
  const result={root,hand,parent:own.previousJournalHash,original:own.journalHash,source:donor.journalHash,sourceAction:donor.proposalHash};
  if(!parent)return {...result,status:'awaiting_graph'};
  assert.equal(parent.state,own.preStateHash);assert.equal(parent.revision,hand-1);
  const audited=hasOriginalValueAudit(graph);
  result.before=audited?parent.bounds:null;
  result.originalBounds=audited?parent.actions.find(a=>a.action===own.proposalHash)?.bounds??null:null;
  const room=rooms.room??=restoreEquippedPolandRoom().room;
  const rootRevision=graph.rows.get(root).revision;
  function position(i){
    const r=receipts[i],env=directOriginalPosition(root,r.previousJournalHash,room)??
      restoreOriginalReply({branch:{job:tasks[i],leaf:r.journalHash,step:r.preStateRevision-rootRevision}},room);
    assert(env&&env.journalHeadHash===r.previousJournalHash&&env.stateHash===r.preStateHash);
    assert.equal(env.matchBindingHash,graph.data.binding);assert.equal(env.stateRevision,hand-1);return env;
  }
  const env=position(0),study=studyFor(env,{},room),target=study.menu(env);
  assert.equal(target.side,own.applyingSeatKey);assert.equal(target.space.legalSpaceHash,own.legalSpaceHash);
  result.menu=target.space.legalSpaceHash;
  let proposal=donor.proposal;
  if(proposal.kind==='finite'){
    const matches=target.space.finiteActions.filter(f=>hash(f.action)===hash(donor.action));
    if(matches.length!==1)return {...result,status:'unmapped'};
    proposal={kind:'finite',actionKey:matches[0].actionKey};
  }else if(!target.space.parameterDomains.some(d=>d.domainId===proposal.domainId&&d.actionType===donor.action.actionType&&d.pieceId===donor.action.pieceId)){
    const source=study.menu(position(1));
    assert.equal(source.space.legalSpaceHash,donor.legalSpaceHash);
    try{proposal=mapChoiceToMenu(source.space,donor.proposal,target.space);}
    catch(error){if(error.code!=='ERR_ASSERTION')throw error;return {...result,status:'unmapped'};}
  }
  assert.deepEqual(proposal.parameters,donor.proposal.parameters);
  const previewAt=(referee,position)=>referee.engine.preview({envelope:position,seatAuthority:referee.auth[target.side],proposal,
    expectedStateHash:position.stateHash,expectedStateRevision:position.stateRevision,expectedMatchBindingHash:position.matchBindingHash,expectedLegalSpaceHash:target.space.legalSpaceHash});
  const preview=previewAt(study,env);
  if(!preview.ok){
    const reason=preview.error?.code??preview.reason;
    if(!['PARAMETER_DOMAIN_VIOLATION','PARAMETER_INVALID','PROPOSAL_INVALID'].includes(reason))throw Error(JSON.stringify(preview.error??reason));
    const cold=rooms.cold??=restoreEquippedPolandRoom({reuse:false}).room,again=studyFor(env,{},cold);
    assert.equal(again.menu(env).space.legalSpaceHash,target.space.legalSpaceHash);
    const second=previewAt(again,env);assert(!second.ok);assert.deepEqual(second.error??second.reason,preview.error??preview.reason);
    const domain=target.space.parameterDomains.find(d=>d.domainId===proposal.domainId);
    const diagnose=referee=>{if(!domain)return null;try{referee.preflight(env.state,domain,proposal.parameters);return null;}catch(e){return e.message;}};
    const detail=diagnose(study);assert.equal(diagnose(again),detail);
    const refusal={...result,status:'rejected',reason,detail,overlaps:overlappingDeploymentBases(env.state,donor.action,proposal),refereeFailure:preview.error??preview.reason,proposal,state:env.stateHash,binding:env.matchBindingHash,independentlyChecked:true};
    rememberCrossedReply(refusal);return refusal;
  }
  const p=preview.preview.core.proposal,action=hash(p);
  assert.equal(preview.preview.core.proposalHash,action);assert.deepEqual(p.parameters,donor.proposal.parameters);
  if(action===own.proposalHash)return {...result,status:'same_local_input'};
  const resolved=preview.preview.core.action;
  if(resolved.actionType!==donor.action.actionType||resolved.pieceId!==donor.action.pieceId)return {...result,status:'unmapped'};
  const r=commitOriginalSample(study,env,target,p,'cross-reply-'+hash([result.parent,action]),preview.preview);
  const prior=hand-1===comparison.first?originalReplyRequest(tasks[0]).seed.at(-1):step(tasks[0],hand-1);
  signedLineEdge(r,prior);assert.equal(r.legalSpaceHash,result.menu);assert.equal(r.proposalHash,action);
  assert.deepEqual(r.preGameClock,own.preGameClock);
  if(!preview.preview.core.result.chancePending)assert.equal(r.postStateHash,preview.preview.core.result.postStateHash);
  const cold=rooms.cold??=restoreEquippedPolandRoom({reuse:false}).room;
  const replay=cold.engine.replay({initialEnvelope:env,journal:[r]});assert(replay.ok,JSON.stringify(replay.error));
  assert.equal(replay.appliedCount,1);assert.equal(replay.envelope.stateHash,r.postStateHash);assert.equal(replay.envelope.journalHeadHash,r.journalHash);
  saveVerifiedPosition(cold.engine,replay.envelope,new URL('ending-tree/positions/'+r.journalHash+'.deflate',folder));
  const proof=checkedEndingCheckpoint(r);assert(proof);
  const line=graph.rows.has(r.journalHash)?requestOriginalChoice({root,parent:result.parent,action,receipt:r.journalHash}):saveOriginalChoice(graph,r);
  assert(line);
  const resultWithReceipt={...result,status:'verified',action,journal:r.journalHash,checkpoint:proof.checkpoint,line,
    bounds:audited?parent.actions.find(a=>a.action===action)?.bounds??null:null,sampledChance:Boolean(r.chanceReveal)};
  rememberCrossedReply(resultWithReceipt);return resultWithReceipt;
}

if(parentPort&&workerData?.kind==='cross_reply_input'){
  parentPort.postMessage(crossOriginalReplyInput(workerData.input));
}
