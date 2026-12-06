import assert from 'node:assert/strict';
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import {directory,writeJson} from './poland-budget-root.mjs';
import {createEquippedReplayReader,verifiedEquippedStep,equippedHistoryScene} from './poland-equipped-history.mjs';
import {restoreEquippedPolandRoom} from './poland-equipped-room.mjs';
import {readVerifiedPosition,saveVerifiedPosition} from './poland-verified-positions.mjs';
import {studyFor} from './poland-bound-study.mjs';
import {approach} from './poland-marker-move.mjs';
import {previewRecordedChoice} from './poland-recorded-choice.mjs';
import {openQueue,register,solverVersion} from './poland-long-jobs.mjs';
import {requestContinuation} from './poland-search-receipt.mjs';
import {buildScoreTasks,latestScorePlan,trialFile} from './poland-score-tasks.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';

const read=url=>JSON.parse(fs.readFileSync(url,'utf8'));
const folder=new URL('equipped-match/',directory);
function progress(plan){
  const version=solverVersion(),completed=[],missed=[],pending=[];
  for(const t of plan.tasks){
    const file=trialFile(t.id);
    if(!fs.existsSync(file))continue;
    const saved=read(file);
    if(saved.version!==version)continue;
    assert.equal(saved.task,t.id);assert.equal(saved.goalJournal,plan.goalJournal);
    if(saved.status==='signed_and_queued')completed.push({task:t.id,sourceRevision:t.sourceRevision,job:saved.job,receipt:saved.receipt.journalHash});
    else if(saved.status==='no_move_in_probe')missed.push(t.id);
    else{assert(['signed_pending_replay','replayed_pending_registration'].includes(saved.status));pending.push({task:t.id,status:saved.status});}
  }
  const done=new Set([...completed.map(c=>c.task),...missed]);
  const tried=new Set(plan.tasks.filter(t=>done.has(t.id)).map(t=>[t.unit,t.sourceRevision,t.change.marker].join('/')));
  const remaining=plan.tasks.filter(t=>!done.has(t.id));
  const next=remaining.find(t=>pending.some(p=>p.task===t.id))??remaining.find(t=>!tried.has([t.unit,t.sourceRevision,t.change.marker].join('/')))??remaining[0];
  return {packet:{version,round:plan.round,terminalGoal:plan.terminalScoreGoal,goalJournal:plan.goalJournal,total:plan.tasks.length,
    completed,missed,pending,remaining:remaining.length,trialActionKinds:['move','run'],
    priorDeploymentSources:plan.deploymentSources?.length??0,unexaminedPositionsOpen:true,winningLineProved:false},next};
}
export async function runScoreTrial({round,coldRoom}={}){
  const plan=round?buildScoreTasks(round):await latestScorePlan();
  if(!plan)return null;
  const file=new URL('score-trials-round-'+plan.round+'.public.json',folder);
  const {packet,next:t}=progress(plan);
  writeJson(file,packet);
  if(!t)return packet;
  const src=plan.sources.find(s=>s.revision===t.sourceRevision),pattern=plan.goals[t.target].patterns[t.pattern];
  assert.equal(src.round,plan.round-1);assert.equal(src.unit,t.unit);
  assert.equal(t.id,hash([plan.binding,plan.goalJournal,plan.scoreJournal,t.target,pattern,t.change,src.journal,src.unit]));
  console.log('Score trial',t.id,'R'+src.round,'revision',src.revision,'marker',t.change.marker);
  const {room,authority}=restoreEquippedPolandRoom();
  const anchor=createEquippedReplayReader(room).at(src.revision);
  assert.equal(anchor.matchBindingHash,plan.binding);assert.equal(anchor.stateHash,src.state);assert.equal(anchor.journalHeadHash,src.journal);
  const recorded=verifiedEquippedStep(src.revision+1).receipt;
  assert.equal(recorded.journalHash,src.recordedReceipt);assert.equal(recorded.previousJournalHash,src.journal);
  assert.equal(hash(recorded.action),src.recordedAction);assert.equal(recorded.applyingSeatKey,src.side);
  const source=studyFor(anchor,{},room),decision=source.menu(anchor);
  assert.equal(decision.side,src.side);
  const marker=anchor.state.board.missionMarkers.find(m=>m.number===t.change.marker);
  const saved=fs.existsSync(trialFile(t.id))?read(trialFile(t.id)):null;
  const resume=saved?.version===solverVersion()&&['signed_pending_replay','replayed_pending_registration'].includes(saved.status)?saved:null;
  const attempts=resume?.attempts??[];
  const proposal=resume?.receipt.proposal??approach(source,anchor,decision,marker,{unit:t.unit,excludeAction:src.recordedAction,attempts});
  const base={version:solverVersion(),task:t.id,binding:plan.binding,goalJournal:plan.goalJournal,scoreJournal:plan.scoreJournal,
    goalRound:plan.round,terminalGoal:plan.terminalScoreGoal,sourceRound:src.round,sourceRevision:src.revision,source:src.state,sourceJournal:src.journal,
    actualNextReceipt:src.recordedReceipt,actualAction:src.recordedAction,side:src.side,unit:t.unit,marker:t.change.marker,
    attempts,target:t.target,requiredControlChanges:pattern.changes,conditionalScores:pattern.scores,controlProved:false,winningLineProved:false,trainingTruth:false};
  if(!proposal){
    writeJson(trialFile(t.id),{...base,status:'no_move_in_probe'});
  }else{
    const action=hash(proposal);
    let shared=resume?.receipt;
    if(!shared)for(const sibling of plan.tasks){
      if(sibling.id===t.id||sibling.sourceRevision!==src.revision||!fs.existsSync(trialFile(sibling.id)))continue;
      const prior=read(trialFile(sibling.id));
      if(prior.binding===plan.binding&&prior.sourceJournal===src.journal&&prior.receipt?.proposalHash===action){
        shared=prior.receipt;break;
      }
    }
    const r=shared??source.commit(anchor,decision,proposal,'conditional-score-'+hash([src.journal,action])).receipt;
    assert.equal(r.proposalHash,hash(proposal));assert.equal(r.matchBindingHash,plan.binding);
    assert.equal(r.previousJournalHash,src.journal);assert.equal(r.preStateHash,src.state);
    assert.notEqual(hash(r.action),src.recordedAction);assert.equal(r.action.pieceId,t.unit);
    assert.equal(r.chanceReveal?.reveals?.length??0,0);
    if(!resume)writeJson(trialFile(t.id),{...base,status:'signed_pending_replay',receipt:r});
    console.log('Original alternative signed',r.journalHash);
    const cold=coldRoom??restoreEquippedPolandRoom({reuse:false}).room;
    const checkpoint=new URL('score-trial-checkpoints/'+t.id+'.deflate',folder);
    let checked=readVerifiedPosition(cold.engine,anchor,r,checkpoint);
    if(!checked){
      const replay=cold.engine.replay({initialEnvelope:anchor,journal:[r]});
      assert(replay.ok,JSON.stringify(replay.error));assert.equal(replay.appliedCount,1);checked=replay.envelope;
      assert.equal(checked.stateHash,r.postStateHash);assert.equal(checked.journalHeadHash,r.journalHash);
      saveVerifiedPosition(cold.engine,checked,checkpoint);
    }
    const lead=proposal.parameters.leadingModelId;
    const point=env=>{
      const model=env.state.pieces.find(p=>p.id===t.unit).models.find(m=>m.id===lead);
      assert(model.isOnField&&!model.isDestroyed);return [model.xInches,model.yInches];
    };
    const distance=p=>Math.hypot(p[0]-marker.xInches,p[1]-marker.yInches);
    const before=point(anchor),after=point(checked);assert(distance(after)<distance(before));
    writeJson(trialFile(t.id),{...base,status:'replayed_pending_registration',receipt:r,replayedState:checked.stateHash,before,after});
    // Rebuild the same revision-zero study as the player table. Confirm equivalence at the source rules clock.
    const scene=equippedHistoryScene('e'+src.revision);
    const env=room.engine.createEnvelope({gameId:anchor.gameId,roomId:scene.id,matchId:scene.id,state:anchor.state,
      dataVersion:authority.dataVersion,dependencies:authority.dependencies,rulesDisplay:authority.rulesDisplay,
      rngSchemeId:authority.rngSchemeId,productionReady:false});
    assert.equal(env.stateHash,anchor.stateHash);
    console.log('Alternative independently replayed',checked.stateHash);
    const study=studyFor(env,{},room);
    const choice=previewRecordedChoice({source,study,original:anchor,current:env,choice:r.proposalHash,
      menu:{root:{journal:src.journal,binding:plan.binding,legalSpace:decision.space.legalSpaceHash,side:src.side},
        moves:[{action:r.proposalHash,proposal:r.proposal}]}});
    assert.equal(choice.description.ruleActionHash,hash(r.action));
    const queue=openQueue();
    try{
      const job=register(queue,env,choice.core.proposal,choice.description);
      const line=requestContinuation(queue,job);assert(line);
      writeJson(trialFile(t.id),{...base,status:'signed_and_queued',before,after,distanceBefore:distance(before),distanceAfter:distance(after),
        receipt:r,replayedState:checked.stateHash,scene:'e'+src.revision,studyBinding:env.matchBindingHash,studyJournal:env.journalHeadHash,
        studyAction:choice.core.proposalHash,job});
    }finally{queue.close();}
  }
  const current=progress(plan).packet;writeJson(file,current);return current;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const arg=process.argv[2];assert(!arg||/^--round=[2-5]$/.test(arg),'Expected --round=2..5');
  const p=await runScoreTrial(arg?{round:Number(arg.slice(8))}:{});
  console.log(p&&{round:p.round,terminalGoal:p.terminalGoal,signed:p.completed.length,missed:p.missed.length,remaining:p.remaining});
}
