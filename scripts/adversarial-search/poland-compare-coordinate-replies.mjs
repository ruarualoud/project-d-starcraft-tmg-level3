import assert from 'node:assert/strict';
import fs from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {fileURLToPath} from 'node:url';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {directory,writeJson} from './poland-budget-root.mjs';
import {originalGraph} from './poland-original-graph-replay.mjs';
import {originalChoiceRequest,saveOriginalChoice} from './poland-original-choice-requests.mjs';
import {coordinateReplyInputs} from './poland-coordinate-reply-inputs.mjs';
import {openingReplyRoots} from './poland-original-spatial-budget.mjs';
import {openingReplyInput,signedEdge} from './poland-original-opening-replies.mjs';
import {commitOriginalSample} from './poland-original-transition.mjs';
import {restoreEquippedPolandRoom} from './poland-equipped-room.mjs';
import {studyFor} from './poland-bound-study.mjs';
import {saveDecisionSpace} from './poland-decision-space.mjs';
import {readVerifiedPosition,saveVerifiedPosition} from './poland-verified-positions.mjs';

const tasks=process.argv.slice(2,4),budget=Number(process.argv[4]);
assert.equal(process.env.POLAND_SEARCH_RELEASE,'v2');
assert(tasks.length===2&&tasks.every(id=>/^[a-f0-9]{64}$/.test(id))&&tasks[0]!==tasks[1]);
assert(process.argv.length===5&&Number.isSafeInteger(budget)&&budget>0);
const match=new URL('equipped-match/',directory),spaces=fileURLToPath(new URL('deployment-to-outcome/',directory));
const position=journal=>new URL('ending-tree/positions/'+journal+'.deflate',match);
const graph=originalGraph(),inputs=tasks.sort().map(originalChoiceRequest),[left,right]=inputs.map(q=>q.receipt);
const source=openingReplyRoots().find(s=>s.placement===left.previousJournalHash);
assert(source&&source.prefix.length===2);
for(const q of inputs){
  const r=q.receipt;assert.equal(q.root,source.root);signedEdge(r,source.prefix[0]);
  assert.equal(r.applyingSeatKey,left.applyingSeatKey);assert.equal(r.proposal.domainId,left.proposal.domainId);
  assert.deepEqual(r.proposal.parameters.paymentCardInstanceIds,left.proposal.parameters.paymentCardInstanceIds);
  assert.equal(r.proposal.parameters.activeUnitId,left.proposal.parameters.activeUnitId);
}
assert.notDeepEqual(left.proposal.parameters.coordinate,right.proposal.parameters.coordinate);
const folder=new URL('coordinate-replies/'+hash(tasks)+'/',match);fs.mkdirSync(folder,{recursive:true});
const file=new URL('comparison.public.json',folder),lock=new DatabaseSync(fileURLToPath(new URL('writer.sqlite',folder)));
const read=f=>JSON.parse(fs.readFileSync(f));
let locked=false;
try{lock.exec('BEGIN IMMEDIATE');locked=true;}catch(e){if((e.errcode&255)!==5)throw e;}
const out=locked&&fs.existsSync(file)?read(file):{root:source.root,binding:source.binding,placement:source.placement,tasks,branches:{},trainingTruth:false};
assert.deepEqual(out.tasks,tasks);assert.equal(out.placement,source.placement);assert.equal(out.root,graph.data.root);assert.equal(out.binding,graph.data.binding);

function replay(cold,env,r){
  const checked=cold.engine.replay({initialEnvelope:env,journal:[r]});
  assert(checked.ok,JSON.stringify(checked.error));assert.equal(checked.appliedCount,1);
  assert.equal(checked.envelope.stateHash,r.postStateHash);assert.equal(checked.envelope.journalHeadHash,r.journalHash);
  saveVerifiedPosition(cold.engine,checked.envelope,position(r.journalHash));return checked.envelope;
}
async function expand(){
  const room=restoreEquippedPolandRoom().room,cold=restoreEquippedPolandRoom({reuse:false}).room;
  const branches=[];
  for(const req of inputs){
    const r=req.receipt,env=readVerifiedPosition(cold.engine,cold.initial,r,position(r.journalHash));assert(env);
    const study=studyFor(env,{},room),d=study.menu(env);
    const originalFinish=source.prefix[1];
    const finish=d.space.parameterDomains.filter(x=>x.actionType==='finish_activation'&&x.pieceId===originalFinish.action.pieceId);
    assert.equal(finish.length,1);
    const proposal={kind:'parameterized',domainId:finish[0].domainId,parameters:{}};
    const saved=new URL('original-score-lines/'+req.task+'/'+(r.postStateRevision+1)+'.json',match);
    const fromLine=fs.existsSync(saved)?read(saved).receipt:null;
    const stored=out.branches[req.task];
    const turn=stored?originalChoiceRequest(stored.handoffTask).receipt:
      fromLine?.proposalHash===hash(proposal)?fromLine:commitOriginalSample(study,env,d,proposal,'coordinate-handoff-'+r.journalHash);
    signedEdge(turn,r);assert.equal(turn.proposalHash,hash(proposal));assert.equal(turn.legalSpaceHash,d.space.legalSpaceHash);
    const after=replay(cold,env,turn),menu=study.menu(after);
    assert.equal(menu.side,source.group.side);assert.notEqual(menu.side,r.applyingSeatKey);
    const handoffTask=saveOriginalChoice(graph,turn,null,[r]).task;
    await saveDecisionSpace(spaces,after,menu);
    const row=out.branches[req.task]??={coordinate:r.proposal.parameters.coordinate,start:r.journalHash,handoff:turn.journalHash,handoffTask,
      parent:turn.journalHash,state:after.stateHash,menu:menu.space.legalSpaceHash,side:menu.side,hand:turn.postStateRevision+1,
      finite:menu.space.finiteActions.length,domains:menu.space.parameterDomains.map(d=>({kind:d.actionType,piece:d.pieceId})),attempts:[]};
    assert.equal(row.menu,menu.space.legalSpaceHash);assert.equal(row.parent,turn.journalHash);assert.equal(row.handoffTask,handoffTask);
    branches.push({r,turn,after,study,menu,row});writeJson(file,out,{flush:true});
  }
  let count=0;
  const candidates=coordinateReplyInputs(source,branches[0].menu.space);
  for(const candidate of candidates)for(const {r,turn,after,study,menu,row} of branches){
    const {ref,input,kind,unit}=candidate;if(ref)signedEdge(ref,source.prefix[1]);
    if(row.attempts.some(a=>a.input===input))continue;
    if(count>=budget)return;
    const attempt={input,kind,unit,...(ref?{source:ref.journalHash}:{generated:true,proposal:candidate.proposal})};
    const fixed=ref?.proposal.kind==='finite'&&menu.space.finiteActions.find(f=>hash(f.action)===hash(ref.action));
    const proposal=fixed?{kind:'finite',actionKey:fixed.actionKey}:candidate.proposal;
    const available=proposal.kind==='finite'?Boolean(fixed):
      menu.space.parameterDomains.some(d=>d.domainId===proposal.domainId&&d.pieceId===unit&&d.actionType===kind);
    if(!available)attempt.status='source_input_absent';
    else{
      const preview=study.engine.preview({envelope:after,seatAuthority:study.auth[menu.side],proposal});
      if(!preview.ok){
        const reason=preview.error?.code??preview.reason;
        assert(['PROPOSAL_INVALID','PARAMETER_INVALID','PARAMETER_DOMAIN_VIOLATION'].includes(reason),JSON.stringify(preview));
        Object.assign(attempt,{status:'rejected',reason,detail:preview.error?.message??preview.message??null});
      }else if(preview.preview.core.result.chancePending)attempt.status='chance_pending';
      else{
        const next=commitOriginalSample(study,after,menu,proposal,'coordinate-reply-'+turn.journalHash+'-'+input,preview.preview);
        signedEdge(next,turn);assert.equal(next.legalSpaceHash,menu.space.legalSpaceHash);assert.equal(ref?openingReplyInput(next):next.proposalHash,input);assert.deepEqual(next.proposal,proposal);
        assert.equal(next.postStateHash,preview.preview.core.result.postStateHash);replay(cold,after,next);
        const task=saveOriginalChoice(graph,next,null,[r,turn]).task;
        Object.assign(attempt,{status:'verified',receipt:next.journalHash,task,state:next.postStateHash});
      }
    }
    row.attempts.push(attempt);writeJson(file,out,{flush:true});count++;
    console.log(JSON.stringify([row.coordinate,attempt.kind,attempt.unit,attempt.status,attempt.receipt]));
  }
}
try{if(locked)await expand();}finally{lock.close();}
