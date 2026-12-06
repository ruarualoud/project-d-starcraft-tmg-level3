import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {savedDecisionSpace} from './poland-decision-space.mjs';
import {searchReceipt} from './poland-search-receipt.mjs';
import {verifyPolandReceipt} from './poland-ending-tree-evidence.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';

export function scoreReplyEvidence(match,trees,trial){
  const file=path.join(match,'score-replies-'+trial.task+'.public.json');
  if(!fs.existsSync(file))return null;
  const p=JSON.parse(fs.readFileSync(file));
  if(p.version!==trial.version)return null;
  assert.equal(p.task,trial.task);assert.equal(p.job,trial.job);
  assert.equal(p.goalJournal,trial.goalJournal);assert.equal(p.originalBinding,trial.binding);
  assert.equal(p.originalAlternative,trial.receipt.journalHash);assert.equal(p.studyBinding,trial.studyBinding);
  function edge(id,parent,state){
    const r=searchReceipt(trees,trial.job,id);assert(r);
    const {journalHash,refereeSignature,audit,...body}=r;assert(verifyPolandReceipt(body,refereeSignature));
    assert.equal(hash({receipt:body,refereeSignature}),id);assert.equal(journalHash,id);
    assert.equal(r.matchBindingHash,trial.studyBinding);assert.equal(r.previousJournalHash,parent);assert.equal(r.preStateHash,state);
    assert.equal(hash(r.proposal),r.proposalHash);return r;
  }
  const first=edge(p.studyMove,trial.studyJournal,trial.source);
  assert.equal(first.proposalHash,trial.studyAction);assert.equal(hash(first.action),hash(trial.receipt.action));
  let head=first;
  const handoff=[],replies=[];
  function menu(r,includeActions=false){
    const cached=savedDecisionSpace(trees,r.journalHash);if(!cached)return null;
    const space=cached.space;assert.equal(cached.state,r.postStateHash);assert.equal(space.matchBindingHash,trial.studyBinding);
    return {side:space.sideKey,journal:cached.parent,finite:space.finiteActions.length,parameterDomains:space.parameterDomains.length,
      legalSpace:space.legalSpaceHash,...(includeActions?{actions:[
        ...space.finiteActions.map(a=>({kind:a.action.actionType,ability:a.action.abilityName??null,unit:a.action.pieceId??null})),
        ...space.parameterDomains.map(d=>({kind:d.actionType,ability:d.abilityName??null,unit:d.pieceId??null}))]}:{})};
  }
  for(const step of p.handoff){
    if(step.status!=='verified')break;
    const options=menu(head);assert(options);
    const r=edge(step.receipt,head.journalHash,head.postStateHash);assert.equal(r.legalSpaceHash,options.legalSpace);
    assert.equal(r.applyingSeatKey,trial.side);assert.equal(r.applyingSeatKey,options.side);
    handoff.push({kind:r.action.actionType,unit:r.action.pieceId,side:r.applyingSeatKey,receipt:r.journalHash});head=r;
  }
  const options=menu(head),opponent=options&&options.side!==trial.side?options:null;
  for(const step of p.replies.filter(s=>s.status==='verified')){
    assert(opponent);
    const r=edge(step.receipt,head.journalHash,head.postStateHash);
    assert.equal(r.legalSpaceHash,opponent.legalSpace);assert.equal(r.applyingSeatKey,opponent.side);
    const point=r.proposal.parameters?.path?.at(-1);
    const entry={receipt:r.journalHash,action:r.proposalHash,side:r.applyingSeatKey,unit:r.action.pieceId??null,kind:r.action.actionType,
      point:point?[point.xMilliInches/1000,point.yMilliInches/1000]:null};
    if(step.reference){
      const revision=trial.sourceRevision+handoff.length+2;
      const reference=JSON.parse(fs.readFileSync(path.join(match,'steps',revision+'.json'))).receipt;
      const {journalHash,refereeSignature,audit,...body}=reference;assert(verifyPolandReceipt(body,refereeSignature));assert.equal(hash({receipt:body,refereeSignature}),journalHash);
      assert.equal(reference.matchBindingHash,trial.binding);assert.equal(reference.journalHash,step.reference);
      assert.equal(reference.applyingSeatKey,entry.side);assert.equal(reference.action.actionType,entry.kind);assert.equal(reference.action.pieceId,entry.unit);
      assert.deepEqual(reference.proposal.parameters,r.proposal.parameters);entry.recordedRevision=revision;entry.recordedReceipt=step.reference;
    }
    replies.push(entry);
  }
  assert.equal(new Set(replies.map(s=>s.action)).size,replies.length);
  return {move:first.journalHash,afterMove:menu(first,true),handoff,opponent,replies};
}
