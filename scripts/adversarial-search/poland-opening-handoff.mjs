import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {setTimeout as wait} from 'node:timers/promises';
import {openQueue,folder,solverVersion,unpack} from './poland-long-jobs.mjs';
import {studyFor} from './poland-bound-study.mjs';
import {equippedStudyId} from './poland-equipped-room.mjs';
import {requestContinuation,searchReceipt} from './poland-search-receipt.mjs';
import {verifyTreeProposal,saveTreeTransition} from './poland-tree-transition.mjs';
import {initializeOpeningJob} from './poland-initialize-opening-job.mjs';
import {coverUnits} from './poland-widen-replies.mjs';
import {saveDecisionSpace} from './poland-decision-space.mjs';
import {gridReceipt,openGrid} from './poland-opening-grid-store.mjs';
import {verifyPolandReceipt} from './poland-ending-tree-evidence.mjs';
import {directory,writeJson} from './poland-budget-root.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';

const ids=[...new Set(process.argv.slice(2))];
const once=ids.length===1&&ids[0]==='--next';
const follow=once||ids.length===1&&ids[0]==='--work';
assert(follow||ids.length&&ids.every(id=>/^[a-f0-9]{64}$/.test(id)),'Pass --work or registered first-deployment job IDs');
const queue=openQueue(),grid=openGrid(),roots=new Map();
const version=solverVersion();
const plan=JSON.parse(fs.readFileSync(new URL('equipped-match/opening-segments.public.json',directory)));
const get=id=>queue.prepare('SELECT * FROM job WHERE id=? AND version=? AND room=? AND pre=? AND root=?')
  .get(id,version,equippedStudyId,plan.source,hash([plan.binding,plan.source,plan.journal]));
function signed(id,child){
  const r=searchReceipt(folder,id,child);assert(r);
  const {journalHash,refereeSignature,audit,...body}=r;
  assert(verifyPolandReceipt(body,refereeSignature));assert.equal(hash({receipt:body,refereeSignature}),journalHash);
  assert(!r.chanceReveal&&!r.manualAdjudication);return r;
}
function contexts(env){
  if(!roots.has(env.matchBindingHash))roots.set(env.matchBindingHash,{study:studyFor(env),cold:studyFor(env,{reuse:false})});
  return roots.get(env.matchBindingHash);
}
async function handoff(job){
  const file=path.join(folder,job.id+'.sqlite');
  const original=grid.prepare('SELECT journal FROM probe WHERE job=? AND journal IS NOT NULL LIMIT 1').get(job.id);
  assert(original,'The source match must have a signed grid deployment');
  const source=gridReceipt(original.journal);assert.equal(source.proposalHash,job.action);
  if((!job.report||!fs.existsSync(file))&&!initializeOpeningJob(queue,job,contexts,source))return false;
  const tree=new DatabaseSync(file);
  try{
    tree.exec('PRAGMA busy_timeout=20000');
    if(!tree.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='edge'").get())return false;
    const first=tree.prepare('SELECT child FROM edge WHERE parent=? AND action=? AND weight=1 AND total=1').get(plan.journal,job.action);
    if(!first)return false;
    const deployment=signed(job.id,first.child);
    assert.equal(deployment.action.actionType,'deploy');assert.equal(deployment.preStateHash,plan.source);
    assert.equal(deployment.previousJournalHash,plan.journal);assert.equal(deployment.matchBindingHash,plan.binding);
    assert.equal(hash(source.action),hash(deployment.action));assert.equal(source.preStateHash,plan.source);
    const head=tree.prepare('SELECT * FROM node WHERE id=?').get(first.child);
    const env=unpack(head.env);assert.equal(env.stateHash,deployment.postStateHash);assert.equal(env.journalHeadHash,first.child);
    const {study,cold}=contexts(env);
    const menu=study.menu(env),path=[];
    let at=env,opposing=menu,depth=head.depth,finished=false;
    const visited=new Set();
    while(!(opposing.side!==plan.side&&opposing.space.parameterDomains.some(d=>d.actionType==='deploy'))){
      const reaction=at.state.pendingOfficialReactionWindow;
      const kind=reaction?'pass_reaction_family_window':'finish_activation';
      assert(reaction||opposing.side===plan.side&&!finished,'The next player choice requires a different continuation');
      const domain=opposing.space.parameterDomains.filter(d=>d.actionType===kind);
      assert.equal(domain.length,1,'No unique native '+kind+' in this window');
      const key=[opposing.side,kind,reaction?.windowHash??'',reaction?.priorityIndex??''].join('/');
      assert(!visited.has(key),'Repeated handoff window');visited.add(key);
      const row=tree.prepare('SELECT id,state,owner,history FROM node WHERE id=?').get(at.journalHeadHash);
      const proposal={kind:'parameterized',domainId:domain[0].domainId,parameters:{}};
      const result=verifyTreeProposal(tree,row,at,study,cold,opposing,proposal);
      assert.notEqual(result.status,'rejected');
      tree.exec('BEGIN IMMEDIATE');
      let child;try{child=saveTreeTransition(tree,row.id,depth,result);tree.exec('COMMIT');}
      catch(error){tree.exec('ROLLBACK');throw error;}
      const receipt=signed(job.id,child);assert.equal(receipt.previousJournalHash,row.id);
      assert.equal(receipt.preStateHash,at.stateHash);assert.equal(receipt.legalSpaceHash,opposing.space.legalSpaceHash);
      assert.equal(receipt.action.actionType,kind);assert.equal(receipt.applyingSeatKey,opposing.side);
      const after=cold.engine.replay({initialEnvelope:at,journal:[receipt]});assert(after.ok,JSON.stringify(after.error));
      assert.equal(after.envelope.stateHash,receipt.postStateHash);assert.equal(after.envelope.journalHeadHash,child);
      await saveDecisionSpace(folder,at,opposing);
      path.push({kind,side:opposing.side,journal:child,action:receipt.proposalHash,legalSpace:receipt.legalSpaceHash,
        trigger:reaction?.triggerKind??null});
      if(kind==='finish_activation')finished=true;
      at=after.envelope;depth++;opposing=study.menu(at);
    }
    const next=at.journalHeadHash;
    const units=opposing.space.parameterDomains.filter(d=>d.actionType==='deploy').map(d=>({unit:d.pieceId,domain:d.domainId}));
    assert(units.length&&new Set(units.map(d=>d.unit)).size===units.length);
    const owner=tree.prepare('SELECT owner FROM node WHERE id=?').get(next).owner;
    if(owner!==null)assert.equal(owner,opposing.side);
    tree.prepare('UPDATE node SET owner=? WHERE id=? AND owner IS NULL').run(opposing.side,next);
    await saveDecisionSpace(folder,at,opposing);
    assert(requestContinuation(queue,job.id,next));
    const leader=deployment.proposal.parameters.path.at(-1);
    writeJson(new URL('equipped-match/opening-handoff-'+job.id+'.public.json',directory),{
      version,job:job.id,unit:deployment.action.pieceId,root:plan.source,parent:plan.journal,binding:plan.binding,sourceReceipt:source.journalHash,
      activationSide:deployment.applyingSeatKey,path,opponent:opposing.side,point:[leader.xMilliInches/1000,leader.yMilliInches/1000],action:job.action,
      deployment:first.child,deployed:env.stateHash,activationMenu:menu.space.legalSpaceHash,
      finite:menu.space.finiteActions.length,domains:menu.space.parameterDomains.length,finish:next,finishAction:path.at(-1)?.action??job.action,
      opponentState:at.stateHash,opponentMenu:opposing.space.legalSpaceHash,units,trainingTruth:false});
    console.log(deployment.action.pieceId,job.id,next,units.length,'opponent deployment domains');return true;
  }finally{tree.close();}
}
try {
  assert.equal(plan.version,version);
  if(follow){
    const todo=grid.prepare("SELECT job FROM handoff_request WHERE version=? AND status IN ('queued','running') ORDER BY updated,job LIMIT 1");
    const update=grid.prepare('UPDATE handoff_request SET status=?,error=?,updated=? WHERE job=? AND version=?');
    for(;;){
      const task=todo.get(version);
      if(!task){if(once)break;await wait(2500);continue;}
      try{
        const job=get(task.job);assert(job&&job.status!=='error'&&job.status!=='repairing','Deployment search is unavailable');
        assert(requestContinuation(queue,job.id));update.run('running',null,Date.now(),job.id,version);
        if(!await handoff(job)){update.run('queued',null,Date.now(),job.id,version);if(once)break;await wait(1500);continue;}
        const packet=JSON.parse(fs.readFileSync(new URL('equipped-match/opening-handoff-'+job.id+'.public.json',directory)));
        await coverUnits(job.id,packet.finish,true,queue);
        update.run('sampled',null,Date.now(),job.id,version);
      }catch(error){
        if([5,6].includes((error.errcode??0)&255)){await wait(800);continue;}
        update.run('error',error.message.slice(0,400),Date.now(),task.job,version);console.error(task.job,error.stack);if(once)throw error;
      }
      if(once)break;
    }
  }
  const pending=new Set(follow?[]:ids);
  for(const id of pending){assert(get(id));assert(requestContinuation(queue,id));}
  while(pending.size){
    let advanced=false;
    for(const id of pending){
      const job=get(id);assert(!['error','repairing'].includes(job.status),'First-deployment tree '+job.status);
      if(await handoff(job)){pending.delete(id);advanced=true;}
    }
    if(!advanced)await wait(3000);
  }
}finally{grid.close();queue.close();}
