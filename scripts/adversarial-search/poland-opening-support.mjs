import assert from 'node:assert/strict';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {atomicWrite} from '../lib/development-context.mjs';
import {directory} from './poland-budget-root.mjs';
import {openQueue,register,solverVersion,unpack} from './poland-long-jobs.mjs';
import {describe} from './poland-long-policy.mjs';
import {studyFor} from './poland-bound-study.mjs';
import {verifiedEquippedStep} from './poland-equipped-history.mjs';
import {requestContinuation} from './poland-search-receipt.mjs';

const queue=openQueue(),roomId='poland-r1-equipped-study',source=verifiedEquippedStep(3).receipt;
try {
  const entries=queue.prepare('select * from job where room=? and pre=? and version=?').all(roomId,source.preStateHash,solverVersion());
  const recorded=entries.find(j=>JSON.parse(j.description).unit==='jim_raynor-9'&&
    hash(JSON.parse(j.proposal).parameters)===hash(source.proposal.parameters));
  assert(recorded,'Recorded opening deployment is missing');
  const env=unpack(queue.prepare('select envelope from root where id=?').get(recorded.root).envelope);
  assert.equal(env.stateHash,source.preStateHash);assert.equal(env.stateRevision,0);assert.equal(hash(env.state),env.stateHash);
  const study=studyFor(env),cold=studyFor(env,{reuse:false}),d=study.menu(env);
  const original=JSON.parse(recorded.proposal);
  const across=entries.map(j=>JSON.parse(j.proposal)).find(p=>p.parameters.entrySegmentId!==original.parameters.entrySegmentId&&
    p.parameters.path.at(-1).xMilliInches===42000&&p.parameters.path.at(-1).yMilliInches===2500);
  assert(across);
  const opposite={...original,parameters:{...original.parameters,entrySegmentId:across.parameters.entrySegmentId,
    entryAlongEdgeMilliInches:across.parameters.entryAlongEdgeMilliInches,path:across.parameters.path}};
  const options=[],receipts=[];
  function confirm(current,decision,proposal){
    const preview=study.engine.preview({envelope:current,seatAuthority:study.auth[decision.side],proposal});
    assert(preview.ok,JSON.stringify(preview.error));
    const p=preview.preview.core.proposal,applied=study.commit(current,decision,p,'full-match-'+hash([current.journalHeadHash,p]));
    const checked=cold.engine.replay({initialEnvelope:current,journal:[applied.receipt]});
    assert(checked.ok,JSON.stringify(checked.error));assert.equal(checked.envelope.stateHash,applied.receipt.postStateHash);
    assert.equal(checked.envelope.journalHeadHash,applied.receipt.journalHash);assert.equal(applied.receipt.matchBindingHash,env.matchBindingHash);
    receipts.push(applied.receipt);
    return {receipt:applied.receipt,after:checked.envelope};
  }
  for(const p of [original,opposite]){
    const {receipt,after}=confirm(env,d,p),description=describe(d,receipt.proposal);
    if(p===original)assert.equal(hash(receipt.action),hash(source.action));
    const actor=after.state.pieces.find(piece=>piece.id==='jim_raynor-9');
    assert(actor.isOnField);assert.equal(after.state.pieces.filter(piece=>piece.isOnField&&!piece.isDestroyed).length,1);
    assert.deepEqual(description.point,[actor.models[0].xInches,actor.models[0].yInches]);
    const job=register(queue,env,receipt.proposal,description);assert(requestContinuation(queue,job));
    const decision=study.menu(after);
    assert.equal(decision.side,'player1');
    const ability=decision.space.parameterDomains.find(row=>row.definitionId==='card:nova_covert_ops/griffin-support-any@1'&&row.pieceId===actor.id);
    assert(ability);console.log('Raynor',description.point,job);
    options.push({job,receipt,after,description,decision,ability});
  }
  const rows=[];
  for(const here of options){
    const elsewhere=options.find(other=>other!==here),[x,y]=here.description.point;
    const ds=y>18?-1:1;
    let pair;
    for(const [dx,dy] of [[0,5],[4,5],[-4,5],[0,8],[4,0],[-4,0]]){
      const coordinate={xMilliInches:Math.round(1000*(x+dx)),yMilliInches:Math.round(1000*(y+ds*dy))};
      function offer(at){
        return {kind:'parameterized',domainId:at.ability.domainId,parameters:{activeUnitId:at.ability.pieceId,paymentCardInstanceIds:[],coordinate}};
      }
      const proposed=offer(here);
      const preflight=study.engine.preview({envelope:here.after,seatAuthority:study.auth.player1,proposal:proposed});
      if(!preflight.ok)continue;
      const otherProposal=offer(elsewhere);
      const rejected=study.engine.preview({envelope:elsewhere.after,seatAuthority:study.auth.player1,proposal:otherProposal});
      if(rejected.ok)continue;
      let reason;
      try{study.preflight(elsewhere.after.state,elsewhere.ability,otherProposal.parameters);}
      catch(error){reason=String(error.message);}
      if(!reason?.includes('UNIT_LIFECYCLE_FRIENDLY_ANCHOR_RANGE_REQUIRED'))continue;
      const applied=confirm(here.after,here.decision,proposed);
      const deployed=applied.after.state.pieces.find(piece=>piece.specialDeploymentSourceDefinitionId===here.ability.definitionId&&piece.isOnField);
      assert(deployed,'Expected the native generated drone');
      const desc={...describe(here.decision,applied.receipt.proposal),ability:here.ability.abilityName,supportPoint:[coordinate.xMilliInches/1000,coordinate.yMilliInches/1000]};
      const job=register(queue,here.after,applied.receipt.proposal,desc);assert(requestContinuation(queue,job));
      pair={point:here.description.point,openingJob:here.job,openingAction:here.receipt.proposalHash,
        openingReceipt:here.receipt.journalHash,otherOpening:elsewhere.receipt.journalHash,supportPoint:desc.supportPoint,
        castJob:job,castAction:applied.receipt.proposalHash,castReceipt:applied.receipt.journalHash,generatedUnit:deployed.id,
        otherRejection:{state:elsewhere.after.stateHash,journal:elsewhere.after.journalHeadHash,proposal:otherProposal,code:rejected.error?.code??rejected.reason,reason}};
      break;
    }
    assert(pair,'Could not verify a contrasting legal support position');
    rows.push(pair);console.log('Support',pair.point,pair.supportPoint,pair.generatedUnit,pair.otherRejection.reason);
  }
  await atomicWrite(fileURLToPath(new URL('equipped-match/opening-support.public.json',directory)),JSON.stringify({
    revision:2,source:env.stateHash,sourceJournal:source.previousJournalHash,sourceBinding:source.matchBindingHash,
    studyRoom:env.roomId,studyBinding:env.matchBindingHash,studyJournal:env.journalHeadHash,rows,receipts,
    interval:['0/1','1/1'],optimalPlayProved:false,trainingTruth:false}));
}finally{queue.close();}
