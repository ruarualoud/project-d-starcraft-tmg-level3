import assert from 'node:assert/strict';
import fs from 'node:fs';
import {directory,writeJson} from './poland-budget-root.mjs';
import {equippedHistoryScene,verifiedEquippedStep} from './poland-equipped-history.mjs';
import {studyFor} from './poland-bound-study.mjs';
import {describe} from './poland-long-policy.mjs';
import {openQueue,register,solverVersion,unpack} from './poland-long-jobs.mjs';
import {requestContinuation} from './poland-search-receipt.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';

import {approach} from './poland-marker-move.mjs';

const [round,revision]=process.argv.slice(2).map(Number);
assert(Number.isSafeInteger(round)&&round>=1&&round<=5);
const scene=equippedHistoryScene('e'+revision);
assert(scene&&revision>0,'Expected a verified movement source');
const folder=new URL('equipped-match/',directory);
const proof=JSON.parse(fs.readFileSync(new URL('regression-round-'+round+'.public.json',folder)));
const source=verifiedEquippedStep(revision),recorded=verifiedEquippedStep(revision+1);
assert.equal(source.frame.round,round);
assert.equal(proof.binding,source.receipt.matchBindingHash);
assert.equal(proof.scoring.journal,verifiedEquippedStep(proof.scoring.revision).receipt.journalHash);
assert.equal(proof.witness.find(step=>step.revision===revision)?.journal,source.receipt.journalHash);
assert(revision<proof.scoring.revision);
const queue=openQueue();
try{
  const roots=queue.prepare('SELECT DISTINCT root FROM job WHERE room=? AND pre=? AND version=?')
    .all(scene.id,source.frame.hash,solverVersion());
  assert.equal(roots.length,1,'Prepare the movement position on the player table before searching');
  const env=unpack(queue.prepare('SELECT envelope FROM root WHERE id=?').get(roots[0].root).envelope);
  assert.equal(env.roomId,scene.id);assert.equal(env.stateRevision,0);
  assert.equal(hash(env.state),source.frame.hash);
  assert.equal(hash([env.matchBindingHash,env.stateHash,env.journalHeadHash]),roots[0].root);
  const study=studyFor(env),decision=study.menu(env),side=decision.side;
  let cold;
  assert.equal(side,recorded.receipt.applyingSeatKey);
  const goal=proof.scoring.goals[side],rows=[];
  const publish=()=>writeJson(new URL('marker-approaches-'+revision+'.public.json',folder),{
    round,revision,side,scoreJournal:proof.scoring.journal,source:env.stateHash,sourceJournal:source.receipt.journalHash,
    studyBinding:env.matchBindingHash,studyJournal:env.journalHeadHash,scene:'e'+revision,rows,
    scoringPatterns:goal.patterns,scoringExamples:goal.examples.length,
    resultantControlProved:false,optimalPlayProved:false,trainingTruth:false});
  const targets=new Map();
  for(const example of goal.examples)for(const change of example.changes){
    if(change.to!==side)continue;
    if(!targets.has(change.marker))targets.set(change.marker,[]);
    targets.get(change.marker).push(example);
  }
  for(const [number,scoringConditions] of targets){
    const marker=env.state.board.missionMarkers.find(m=>m.number===number);
    console.log('Testing movement toward marker',marker.number,'at revision',revision);
    const proposal=approach(study,env,decision,marker);
    const row={marker:marker.number,scoringConditions};
    if(goal.minimumChanges===1)row.scoreIfControlChanges=scoringConditions[0].scores;
    if(!proposal){
      rows.push({...row,status:'no_approach_found_in_budget'});publish();continue;
    }
    cold??=studyFor(env,{reuse:false});
    const applied=study.commit(env,decision,proposal,'marker-approach-'+hash([env.journalHeadHash,proposal]));
    const receipt=applied.receipt,checked=cold.engine.replay({initialEnvelope:env,journal:[receipt]});
    assert(checked.ok,JSON.stringify(checked.error));
    assert.equal(checked.envelope.stateHash,applied.envelope.stateHash);
    assert.equal(checked.envelope.journalHeadHash,receipt.journalHash);
    const desc=describe(decision,receipt.proposal),lead=receipt.proposal.parameters.leadingModelId;
    assert.equal(desc.hash,receipt.proposalHash);assert(['move','run'].includes(desc.kind));
    const position=state=>{
      const model=state.pieces.find(p=>p.id===desc.unit).models.find(m=>m.id===lead);
      assert(model.isOnField&&!model.isDestroyed);return [model.xInches,model.yInches];
    };
    const before=position(env.state),after=position(checked.envelope.state);
    const distance=([x,y])=>Math.hypot(x-marker.xInches,y-marker.yInches);
    assert(distance(after)<distance(before));assert.deepEqual(after,desc.point);
    const job=register(queue,env,receipt.proposal,desc);assert(requestContinuation(queue,job));
    rows.push({...row,status:'replayed',unit:desc.unit,kind:desc.kind,lead,before,after,
      distanceBefore:distance(before),distanceAfter:distance(after),job,action:desc.hash,receipt,
      sameAsRecordedAction:hash(receipt.action)===hash(recorded.receipt.action)});
    console.log(marker.number,desc.unit,desc.kind,after,job);
    publish();
  }
  publish();
}finally{queue.close();}
