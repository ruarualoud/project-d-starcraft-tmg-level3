import {fileURLToPath,pathToFileURL} from 'node:url';
import {scoreReplyEvidence} from './poland-score-reply-evidence.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';

import {directory,writeJson} from './poland-budget-root.mjs';
import {verifiedEquippedStep} from './poland-equipped-history.mjs';
import {verifyPolandReceipt} from './poland-ending-tree-evidence.mjs';
import {folder,openQueue,solverVersion,unpack} from './poland-long-jobs.mjs';
import {initializeWitnessedJob} from './poland-initialize-opening-job.mjs';
import {studyFor} from './poland-bound-study.mjs';
import {saveDecisionSpace} from './poland-decision-space.mjs';
import {certifyOnlyAction} from './poland-only-action.mjs';
import {verifyTreeProposal,saveTreeTransition} from './poland-tree-transition.mjs';
import {searchReceipt,requestContinuation} from './poland-search-receipt.mjs';
import {valueReport} from './poland-long-value.mjs';
import {trialFile} from './poland-score-tasks.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';

const match=new URL('equipped-match/',directory);
function signed(receipt,binding,previous){
  const {journalHash,refereeSignature,audit,...body}=receipt;
  assert(verifyPolandReceipt(body,refereeSignature));
  assert.equal(hash({receipt:body,refereeSignature}),journalHash);
  assert.equal(body.matchBindingHash,binding);assert.equal(body.previousJournalHash,previous);
  assert.equal(hash(body.proposal),body.proposalHash);
  return receipt;
}
function matchingMove(decision,record){
  if(record.proposal.kind!=='parameterized')return null;
  const options=decision.space.parameterDomains.filter(d=>d.actionType===record.action.actionType&&d.pieceId===record.action.pieceId);
  const same=options.length===1?options:options.filter(d=>record.action.definitionId&&d.definitionId===record.action.definitionId);
  if(same.length!==1)return null;
  return {kind:'parameterized',domainId:same[0].domainId,parameters:record.proposal.parameters};
}
export async function searchScoreReplies(id){
  const trial=JSON.parse(fs.readFileSync(trialFile(id),'utf8')),queue=openQueue();
  const packetFile=new URL('score-replies-'+id+'.public.json',match);
  let tree;
  try{
    assert.equal(trial.task,id);assert.equal(trial.version,solverVersion());assert.equal(trial.status,'signed_and_queued');
    const job=queue.prepare("SELECT * FROM job WHERE id=? AND version=? AND room=? AND status NOT IN ('repairing','error')").get(trial.job,trial.version,'poland-r1-equipped-'+trial.scene);
    assert(job);assert.equal(job.action,trial.studyAction);assert.equal(job.pre,trial.source);
    const source=signed(trial.receipt,trial.binding,trial.sourceJournal);
    const observed=signed(verifiedEquippedStep(trial.sourceRevision+1).receipt,trial.binding,trial.sourceJournal);
    assert.equal(observed.journalHash,trial.actualNextReceipt);assert.equal(source.preStateHash,job.pre);
    assert.notEqual(hash(source.action),hash(observed.action));assert.equal(source.postStateHash,trial.replayedState);
    const prior=fs.existsSync(packetFile)?JSON.parse(fs.readFileSync(packetFile)):null;
    if(prior?.version===trial.version&&prior.goalJournal===trial.goalJournal&&prior.completeProbe){
      assert(scoreReplyEvidence(fileURLToPath(match),folder,trial));return prior;
    }
    let rooms;
    const contexts=env=>rooms??={study:studyFor(env),cold:studyFor(env,{reuse:false})};
    console.log('Opening registered study job',job.id);
    assert(initializeWitnessedJob(queue,job,contexts,source,'move'));
    tree=new DatabaseSync(path.join(folder,job.id+'.sqlite'));tree.exec('PRAGMA busy_timeout=20000');
    const root=tree.prepare('SELECT id,state FROM node WHERE parent IS NULL').get();
    assert.equal(root.id,trial.studyJournal);assert.equal(root.state,trial.source);
    const first=tree.prepare('SELECT child FROM edge WHERE parent=? AND action=? AND weight=1 AND total=1').all(root.id,job.action);
    assert.equal(first.length,1);
    const move=signed(searchReceipt(folder,job.id,first[0].child),trial.studyBinding,root.id);
    assert.equal(hash(move.action),hash(source.action));
    const packet={version:trial.version,task:id,job:job.id,sourceRevision:trial.sourceRevision,goalJournal:trial.goalJournal,
      originalBinding:trial.binding,originalAlternative:source.journalHash,studyBinding:trial.studyBinding,studyMove:move.journalHash,
      handoff:[],menus:[],replies:[],completeProbe:false,trainingTruth:false};
    const work=p=>p.handoff.length+p.replies.length+p.menus.length;
    const record=()=>{
      const existing=fs.existsSync(packetFile)?JSON.parse(fs.readFileSync(packetFile)):null;
      if(existing?.version===packet.version&&existing.goalJournal===packet.goalJournal&&
        (existing.completeProbe||(!packet.completeProbe&&work(existing)>work(packet))))return;
      writeJson(packetFile,packet);
    };
    record();
    async function menu(parent){
      const row=tree.prepare('SELECT * FROM node WHERE id=?').get(parent);assert(row&&!row.terminal);
      const env=unpack(row.env);assert.equal(env.stateHash,row.state);assert.equal(hash(env.state),row.state);assert.equal(env.journalHeadHash,parent);
      const {study,cold}=contexts(env),decision=study.menu(env);
      await saveDecisionSpace(folder,env,decision);
      if(row.owner)assert.equal(row.owner,decision.side);
      tree.prepare('UPDATE node SET owner=? WHERE id=? AND owner IS NULL').run(decision.side,parent);
      const {space}=decision;
      packet.menus.push({parent,state:row.state,side:decision.side,legalSpace:space.legalSpaceHash,
        finite:space.finiteActions.map(a=>({key:a.actionKey,kind:a.action.actionType,unit:a.action.pieceId??null})),
        domains:space.parameterDomains.map(d=>({domain:d.domainId,kind:d.actionType,unit:d.pieceId??null,ability:d.abilityName??null}))});
      record();return {row,env,decision,study,cold};
    }
    function branch(ctx,proposal,label,reference){
      const {row,env,study,cold,decision}=ctx;
      if(!proposal)return {label,status:'no_unique_matching_option',reference:reference?.journalHash};
      const result=verifyTreeProposal(tree,row,env,study,cold,decision,proposal);
      if(result.status==='rejected')return {label,status:result.status,reason:result.reason,proposal,reference:reference?.journalHash};
      const forced=certifyOnlyAction(study,env,decision,result.core);
      tree.exec('BEGIN IMMEDIATE');
      let child;
      try{
        child=saveTreeTransition(tree,row.id,row.depth,result);
        if(forced)tree.prepare("UPDATE node SET plan=?,count=1,cursor=1,complete=1,gaps='[]' WHERE id=? AND plan IS NULL")
          .run(JSON.stringify([result.core.proposal]),row.id);
        tree.exec('COMMIT');
      }catch(error){tree.exec('ROLLBACK');throw error;}
      const r=signed(searchReceipt(folder,job.id,child),trial.studyBinding,row.id);
      assert.equal(r.legalSpaceHash,decision.space.legalSpaceHash);assert.equal(r.preStateHash,row.state);
      assert.equal(r.proposalHash,result.action);assert.equal(r.applyingSeatKey,decision.side);
      if(reference){assert.deepEqual(r.proposal.parameters,reference.proposal.parameters);assert.equal(r.action.actionType,reference.action.actionType);assert.equal(r.action.pieceId,reference.action.pieceId);}
      assert(requestContinuation(queue,job.id,child));
      return {label,status:'verified',parent:row.id,receipt:child,action:r.proposalHash,kind:r.action.actionType,unit:r.action.pieceId??null,
        side:r.applyingSeatKey,after:r.postStateHash,reference:reference?.journalHash,parameters:r.proposal.parameters,forced};
    }
    let parent=move.journalHash,previous=observed.journalHash;
    let ctx=await menu(parent);
    for(let i=0;i<3&&ctx.decision.side===trial.side;i++){
      const original=verifiedEquippedStep(trial.sourceRevision+2+i);
      if(!original)break;
      const r=signed(original.receipt,trial.binding,previous);
      if(r.applyingSeatKey!==trial.side||!['finish_activation','pass_reaction_family_window'].includes(r.action.actionType))break;
      const step=branch(ctx,matchingMove(ctx.decision,r),'recorded_handoff',r);
      packet.handoff.push(step);record();
      if(step.status!=='verified')break;
      previous=r.journalHash;parent=step.receipt;ctx=await menu(parent);
    }
    if(ctx.decision.side!==trial.side){
      const side=ctx.decision.side;
      const original=verifiedEquippedStep(trial.sourceRevision+2+packet.handoff.length);
      if(original){
        const r=signed(original.receipt,trial.binding,previous);
        if(r.applyingSeatKey===side&&r.action.actionType==='move'){
          packet.replies.push(branch(ctx,matchingMove(ctx.decision,r),'recorded_move_parameters',r));record();
        }
      }
      const pass=ctx.decision.space.finiteActions.find(a=>a.action.actionType==='pass');
      if(pass){packet.replies.push(branch(ctx,{kind:'finite',actionKey:pass.actionKey},'pass'));record();}
      packet.opponent=side;packet.opponentState=ctx.env.stateHash;packet.opponentJournal=parent;
    }
    tree.exec('BEGIN');
    let report;
    try{report=valueReport(tree,root.id,JSON.parse(job.description));}finally{tree.exec('COMMIT');}
    queue.prepare("UPDATE job SET report=?,updated=? WHERE id=? AND version=? AND status NOT IN ('repairing','error')").run(JSON.stringify(report),Date.now(),job.id,trial.version);
    packet.bounds={player1:report.interval,player2:report.protossInterval};packet.gaps=report.gaps;
    packet.completeProbe=true;record();return packet;
  }finally{tree?.close();queue.close();}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const p=await searchScoreReplies(process.argv[2]);
  const {writeFixedPairProgress}=await import('./poland-fixed-pair-progress.mjs');
  await writeFixedPairProgress();
  const {publishRecordedValues}=await import('./poland-recorded-values.mjs');
  await publishRecordedValues();
  console.log('Verified',p.handoff.length,'handoff steps and',p.replies.filter(r=>r.status==='verified').length,'opponent responses',p.bounds);
}
