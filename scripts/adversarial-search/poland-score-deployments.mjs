import assert from 'node:assert/strict';
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {writeJson} from './poland-budget-root.mjs';
import {studyFor} from './poland-bound-study.mjs';
import {entryCandidates,preflightEntry} from './poland-entry-candidates.mjs';
import {placementWindow,translateEntry} from './poland-deployment-grid.mjs';
import {verifyPolandReceipt} from './poland-ending-tree-evidence.mjs';
import {restoreEquippedPolandRoom} from './poland-equipped-room.mjs';
import {createEquippedReplayReader,equippedHistoryScene,verifiedEquippedStep} from './poland-equipped-history.mjs';
import {readVerifiedPosition,saveVerifiedPosition} from './poland-verified-positions.mjs';
import {previewRecordedChoice} from './poland-recorded-choice.mjs';
import {openQueue,register,solverVersion} from './poland-long-jobs.mjs';
import {requestContinuation} from './poland-search-receipt.mjs';

const folder=new URL('../../build/fixed-match-budget-v2/equipped-match/',import.meta.url);
const json=file=>JSON.parse(fs.readFileSync(file));
const fileFor=(plan,s)=>new URL('score-deployment-'+hash([plan.binding,plan.scoreJournal,s.journal])+'.public.json',folder);
const point=p=>{const t=p.parameters.path.at(-1);return [t.xMilliInches/1000,t.yMilliInches/1000];};
const distance=(p,m)=>Math.hypot(p[0]-m.x,p[1]-m.y);
function verify(r,s,plan){
  const {journalHash,refereeSignature,audit,...body}=r;
  assert(verifyPolandReceipt(body,refereeSignature));assert.equal(hash({receipt:body,refereeSignature}),journalHash);
  assert.equal(r.proposalHash,hash(r.proposal));assert.equal(r.previousJournalHash,s.journal);
  assert.equal(r.preStateHash,s.state);assert.equal(r.matchBindingHash,plan.binding);assert.equal(r.preStateRevision,s.revision);
  assert.equal(r.action.actionType,'deploy');assert.equal(r.action.pieceId,s.unit);assert.equal(r.applyingSeatKey,s.side);
  assert(!r.chanceReveal&&!r.manualAdjudication);
}
function optionList(d,original,plan,s,frame){
  const base=original.proposal,edge=d.constraints.entrySegments.find(e=>e.segmentId===base.parameters.entrySegmentId);
  const window=placementWindow(d,edge,base);
  const distinct=new Map();
  function add(p){
    const k=hash(p);
    if(k!==original.proposalHash&&p.parameters.leadingModelId===base.parameters.leadingModelId)distinct.set(k,p);
  }
  for(const p of entryCandidates(d,{varyEntryFormation:true}))add(p);
  for(const shift of [-4000,-2000,-500,500,2000,4000]){
    const along=window.anchorAlong+shift,depth=window.anchorDepth+shift;
    if(along>=window.start&&along<=window.end)add(translateEntry(base,d,edge,{along,depth:window.anchorDepth}));
    if(depth>=0&&depth<=window.maximumDepth)add(translateEntry(base,d,edge,{along:window.anchorAlong,depth}));
  }
  const ranked=[];
  for(const [id,p] of distinct){
    let best;
    for(const pattern of plan.goals[s.side].patterns)for(const c of pattern.changes.filter(c=>c.to===s.side)){
      const marker=frame.markers.find(m=>m.id==='mission-marker-'+c.marker);assert(marker);
      const gain=distance(point(base),marker)-distance(point(p),marker);
      if(gain>0&&(!best||gain>best.gain))best={id,p,gain,marker:c.marker,pattern};
    }
    if(best)ranked.push(best);
  }
  return ranked.sort((a,b)=>b.gain-a.gain||a.id.localeCompare(b.id));
}
export function deploymentWork(plan,s,verified,version,isFirst){
  const file=isFirst?new URL('score-opening-comparison.public.json',folder):fileFor(plan,s);
  const row=fs.existsSync(file)?json(file):null;
  const current=row?.version===version&&(row.goal??row.goalJournal)===plan.goalJournal;
  const pending=current&&['signed_pending_replay','no_accepted_candidate'].includes(row.status)?row.status:'pending';
  return {actionRevision:s.actionRevision,sourceRevision:s.revision,unit:s.unit,side:s.side,sourceJournal:s.journal,
    observedReceipt:s.recordedReceipt,status:verified?'signed_and_queued':pending,
    ...(verified?{task:verified.task,alternativeReceipt:verified.alternative.receipt,job:verified.job}:{}),
    ...(current?{evidence:file.pathname.split('/').at(-1)}:{}),trainingTruth:false};
}
export function deploymentComparison(plan,s,queue,version){
  const file=fileFor(plan,s);if(!fs.existsSync(file))return null;
  const saved=json(file);if(saved.version!==version||saved.status!=='signed_and_queued')return null;
  assert.equal(saved.goal,plan.goalJournal);assert.equal(saved.score,plan.scoreJournal);assert.equal(saved.control,plan.controlJournal);
  const actual=json(new URL('steps/'+s.actionRevision+'.json',folder)).receipt,r=saved.receipt;
  verify(actual,s,plan);verify(r,s,plan);assert.notEqual(hash(r.action),s.recordedAction);
  assert.equal(actual.journalHash,s.recordedReceipt);assert.equal(hash(actual.action),s.recordedAction);
  assert.equal(actual.legalSpaceHash,r.legalSpaceHash);assert.equal(saved.replayed,r.postStateHash);
  assert.equal(saved.afterJournal,r.journalHash);assert.equal(r.postGameClock.transition,s.actionRevision);
  const pattern=plan.goals[s.side].patterns.find(p=>hash(p)===saved.pattern);
  assert(pattern?.changes.some(c=>c.marker===saved.marker&&c.to===s.side));
  const task=hash([plan.binding,plan.scoreJournal,s.journal,pattern,saved.marker,r.proposalHash]);
  assert.equal(task,saved.task);
  const job=queue.prepare("SELECT j.root,j.description,j.room,j.pre,j.action,l.status FROM job j JOIN line_request l ON l.job=j.id AND l.start='' WHERE j.id=? AND j.version=?").get(saved.job,version);
  assert.equal(job?.pre,s.state);assert.equal(job.room,'poland-r1-equipped-e'+s.revision);
  assert.equal(job.root,hash([saved.studyBinding,s.state,saved.studyJournal]));assert.equal(job.action,saved.studyAction);
  assert.equal(JSON.parse(job.description).ruleActionHash,hash(r.action));
  const marker=json(new URL('steps/'+s.revision+'.json',folder)).frame.markers.find(m=>m.id==='mission-marker-'+saved.marker);
  const pose=x=>({point:point(x.proposal),distance:distance(point(x.proposal),marker),receipt:x.journalHash,lead:x.proposal.parameters.leadingModelId});
  const observed=pose(actual),alternative=pose(r);assert.equal(observed.lead,alternative.lead);assert(alternative.distance<observed.distance);
  return {task,revision:s.actionRevision,side:s.side,unit:s.unit,marker:saved.marker,scoreIf:pattern.scores,requiredControlChanges:pattern.changes,
    job:saved.job,observed,alternative,queue:job.status,controlProved:false,optimalPlayProved:false,trainingTruth:false};
}
async function run(all,round){
  assert.equal(process.env.POLAND_SEARCH_RELEASE,'v2');
  const plan=json(new URL('score-tasks-round-'+round+'.public.json',folder)),version=solverVersion(),queue=openQueue();
  assert.equal(plan.round,round);
  try{
    const pending=plan.deploymentSources.slice(round===2?1:0).filter(s=>{
      const f=fileFor(plan,s);if(!fs.existsSync(f))return true;
      const row=json(f);
      return row.version!==version||row.goal!==plan.goalJournal||!['signed_and_queued','no_accepted_candidate'].includes(row.status);
    });
    if(!pending.length)return;
    const {room,authority}=restoreEquippedPolandRoom(),cold=restoreEquippedPolandRoom({reuse:false}).room;
    const reader=createEquippedReplayReader(room);
    for(const s of all?pending:pending.slice(0,1)){
      const file=fileFor(plan,s),anchor=reader.at(s.revision),source=studyFor(anchor,{},room),menu=source.menu(anchor);
      assert.equal(anchor.journalHeadHash,s.journal);assert.equal(anchor.stateHash,s.state);assert.equal(menu.side,s.side);
      const actual=verifiedEquippedStep(s.actionRevision).receipt;verify(actual,s,plan);
      const d=menu.space.parameterDomains.find(x=>x.domainId===actual.proposal.domainId);assert.equal(d?.pieceId,s.unit);
      const base={version,goal:plan.goalJournal,score:plan.scoreJournal,control:plan.controlJournal,source:s.journal,trainingTruth:false};
      const prior=fs.existsSync(file)?json(file):null;
      let saved=prior?.version===version&&prior.goal===plan.goalJournal&&prior.status==='signed_pending_replay'?prior:null;
      if(!saved){
        const options=optionList(d,actual,plan,s,verifiedEquippedStep(s.revision).frame);
        const rejected=[];
        for(const c of options){
          if(!preflightEntry(source,anchor,d,c.p)){rejected.push(c.id);continue;}
          const preview=source.engine.preview({envelope:anchor,seatAuthority:source.auth[s.side],proposal:c.p,
            expectedLegalSpaceHash:menu.space.legalSpaceHash,expectedStateHash:s.state,expectedStateRevision:s.revision,expectedMatchBindingHash:plan.binding});
          if(!preview.ok){
            assert(['PROPOSAL_INVALID','PARAMETER_INVALID','PARAMETER_DOMAIN_VIOLATION'].includes(preview.error?.code??preview.reason),JSON.stringify(preview.error));
            rejected.push(c.id);continue;
          }
          const proposal=preview.preview.core.proposal,task=hash([plan.binding,plan.scoreJournal,s.journal,c.pattern,c.marker,hash(proposal)]);
          const r=source.commit(anchor,menu,proposal,'score-deployment-'+task).receipt;verify(r,s,plan);
          saved={...base,task,marker:c.marker,pattern:hash(c.pattern),candidates:options.length,rejected,receipt:r,status:'signed_pending_replay'};
          writeJson(file,saved);break;
        }
        if(!saved){writeJson(file,{...base,status:'no_accepted_candidate',candidates:options.length,rejected,domainOpen:true});continue;}
      }
      const r=saved.receipt;verify(r,s,plan);const checkpoint=new URL('score-trial-checkpoints/'+saved.task+'.deflate',folder);
      let checked=readVerifiedPosition(cold.engine,anchor,r,checkpoint);
      if(!checked){
        const result=cold.engine.replay({initialEnvelope:anchor,journal:[r]});assert(result.ok,JSON.stringify(result.error));
        checked=result.envelope;assert.equal(result.appliedCount,1);assert.equal(checked.journalHeadHash,r.journalHash);
        assert.equal(checked.stateHash,r.postStateHash);saveVerifiedPosition(cold.engine,checked,checkpoint);
      }
      const piece=checked.state.pieces.find(v=>v.id===s.unit);
      const params=r.proposal.parameters,poses=[{...params.path.at(-1),modelId:params.leadingModelId},...params.placements];
      assert.equal(poses.length,piece.models.filter(m=>!m.isDestroyed).length);
      assert.equal(new Set(poses.map(p=>p.modelId)).size,poses.length);
      for(const pose of poses){
        const model=piece.models.find(m=>m.id===pose.modelId);assert(model?.isOnField&&!model.isDestroyed);
        assert.equal(Math.round(1000*model.xInches),pose.xMilliInches);assert.equal(Math.round(1000*model.yInches),pose.yMilliInches);
        assert.equal(model.baseRotationDegrees??0,pose.rotationDegrees??0);
      }
      const id=equippedHistoryScene('e'+s.revision).id;
      const env=room.engine.createEnvelope({gameId:anchor.gameId,roomId:id,matchId:id,state:anchor.state,dataVersion:authority.dataVersion,
        dependencies:authority.dependencies,rulesDisplay:authority.rulesDisplay,rngSchemeId:authority.rngSchemeId,productionReady:false});
      const choice=previewRecordedChoice({source,study:studyFor(env,{},room),original:anchor,current:env,choice:r.proposalHash,
        menu:{root:{journal:s.journal,binding:plan.binding,legalSpace:menu.space.legalSpaceHash,side:s.side},moves:[{action:r.proposalHash,proposal:r.proposal}]}});
      assert.equal(choice.description.ruleActionHash,hash(r.action));
      const job=register(queue,env,choice.core.proposal,choice.description);assert(requestContinuation(queue,job));
      writeJson(file,{...saved,status:'signed_and_queued',replayed:checked.stateHash,afterJournal:checked.journalHeadHash,
        studyBinding:env.matchBindingHash,studyJournal:env.journalHeadHash,studyAction:choice.core.proposalHash,job});
      const ok=deploymentComparison(plan,s,queue,version);
      console.log('verified and queued',ok.revision,ok.unit,ok.marker,JSON.stringify(ok.alternative.point),ok.job);
    }
  }finally{queue.close();}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [mode,roundArg]=process.argv.slice(2);
  assert(['--next','--remaining'].includes(mode));assert(process.argv.length<=4);
  assert(roundArg===undefined||/^--round=[2-5]$/.test(roundArg));
  await run(mode==='--remaining',roundArg?Number(roundArg.slice(8)):2);
}
