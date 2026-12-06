import assert from 'node:assert/strict';
import fs from 'node:fs';
import {directory} from './poland-budget-root.mjs';
import {folder,solverVersion} from './poland-long-jobs.mjs';
import {gridBranchLine} from './poland-opening-grid-store.mjs';
import {searchReceipt} from './poland-search-receipt.mjs';
import {searchLineBounds} from './poland-branch-values.mjs';
import {savedDecisionSpace} from './poland-decision-space.mjs';
import {verifyPolandReceipt} from './poland-ending-tree-evidence.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';

const hex=id=>typeof id==='string'&&/^[a-f0-9]{64}$/.test(id);
export const handoffFile=id=>new URL('equipped-match/opening-handoff-'+id+'.public.json',directory);
export function openingHandoff(id){
  if(!hex(id)||!fs.existsSync(handoffFile(id)))return null;
  const record=JSON.parse(fs.readFileSync(handoffFile(id)));
  if(record.version!==solverVersion())return null;
  const original=gridBranchLine(id,record.sourceReceipt);
  if(!original)return null;
  const plan=JSON.parse(fs.readFileSync(new URL('equipped-match/opening-segments.public.json',directory)));
  assert.equal(record.root,plan.source);assert.equal(record.parent,plan.journal);assert.equal(record.binding,plan.binding);
  assert.equal(record.job,id);assert.equal(original.rootState,record.root);
  const path=record.path??[{journal:record.finish,kind:'finish_activation',action:record.finishAction,side:record.activationSide,legalSpace:record.activationMenu}];
  const steps=[],choices=[];
  for(const {journal,kind,action,side,legalSpace,trigger} of [{journal:record.deployment,kind:'deploy',action:record.action,side:record.activationSide},...path]){
    const r=searchReceipt(folder,id,journal);assert(r);
    const {journalHash,refereeSignature,audit,...body}=r;
    assert(verifyPolandReceipt(body,refereeSignature));assert.equal(hash({receipt:body,refereeSignature}),journalHash);
    assert.equal(r.action.actionType,kind);assert.equal(r.proposalHash,action);assert.equal(r.applyingSeatKey,side);
    assert.equal(r.roomId,plan.room);assert.equal(r.matchBindingHash,record.binding);
    assert.equal(r.previousJournalHash,steps.at(-1)?.journal??record.parent);
    assert.equal(r.preStateHash,steps.at(-1)?.after??record.root);assert(!r.chanceReveal&&!r.manualAdjudication);
    if(kind==='deploy'){
      assert.equal(original.steps[0].hash,action);assert.equal(r.action.pieceId,record.unit);
      const end=r.proposal.parameters.path.at(-1);assert.deepEqual([end.xMilliInches/1000,end.yMilliInches/1000],record.point);
      assert.equal(r.legalSpaceHash,plan.legalSpace);assert.equal(r.postStateHash,record.deployed);
    }else{
      assert(['finish_activation','pass_reaction_family_window'].includes(kind));
      const packet=savedDecisionSpace(folder,r.previousJournalHash);assert(packet);
      assert.equal(packet.space.sideKey,side);assert.equal(packet.state,r.preStateHash);
      assert.equal(r.legalSpaceHash,legalSpace);assert.equal(packet.space.legalSpaceHash,legalSpace);
      if(kind==='finish_activation')assert.equal(side,record.activationSide);
      choices.push({kind,side,journal,parent:r.previousJournalHash,state:r.preStateHash,legalSpace,
        trigger:trigger??null,menu:[...packet.space.finiteActions.map(a=>a.action.actionType),
          ...packet.space.parameterDomains.map(d=>d.abilityName??d.actionType)]});
    }
    steps.push({journal:journalHash,hash:action,side:r.applyingSeatKey,kind,before:r.preStateHash,after:r.postStateHash});
  }
  assert.equal(steps.at(-1).journal,record.finish);assert.equal(steps.at(-1).after,record.opponentState);
  const menu=savedDecisionSpace(folder,record.finish);assert(menu);
  assert.equal(menu.state,record.opponentState);assert.equal(menu.space.legalSpaceHash,record.opponentMenu);
  assert.equal(menu.space.sideKey,record.opponent);assert.notEqual(record.activationSide,record.opponent);
  const offered=menu.space.parameterDomains.filter(d=>d.actionType==='deploy').map(d=>({unit:d.pieceId,domain:d.domainId}));
  assert.deepEqual(offered,record.units);
  const line={job:id,sourceRoom:plan.room,binding:record.binding,rootState:record.root,rootJournal:record.parent,
    step:steps.length,journal:record.finish,state:record.opponentState,steps};
  const bounds=searchLineBounds(line);
  if(bounds.repairing||bounds.archived)return null;
  for(const [i,move] of choices.entries()){
    if(move.kind!=='pass_reaction_family_window')continue;
    const at=searchLineBounds({...line,step:i+1,journal:move.parent,state:move.state});
    assert(!at.repairing&&!at.archived);
    assert.equal(at.activationMenu?.legalSpace,move.legalSpace);
    move.replies=at.replies??[];
    move.lines=at.replyLines??[];
  }
  return {unit:record.unit,point:record.point,sourceReceipt:record.sourceReceipt,job:id,deployment:record.deployment,
    activationSide:record.activationSide,finish:record.finish,opponent:record.opponent,state:menu.state,legalSpace:menu.space.legalSpaceHash,
    path:choices,offered:offered.map(d=>d.unit),before:bounds.before,menuOpen:bounds.menuOpen,
    replies:bounds.replies??[],lines:bounds.replyLines??[],trainingTruth:false};
}

export function compareOpeningHandoffs(first,second) {
  if(first===second||![first,second].every(hex))return null;
  const a=openingHandoff(first),b=openingHandoff(second);
  if(!a||!b)return null;
  assert.equal(a.opponent,b.opponent);
  const sourceA=gridBranchLine(first,a.sourceReceipt),sourceB=gridBranchLine(second,b.sourceReceipt);
  assert.equal(sourceA.rootState,sourceB.rootState);assert.equal(sourceA.rootJournal,sourceB.rootJournal);assert.equal(sourceA.binding,sourceB.binding);
  function index(packet){
    const groups=new Map();
    for(const reply of packet.replies){
      if(reply.kind!=='deploy')continue;
      const r=searchReceipt(folder,packet.job,reply.receipt);
      assert.equal(r.previousJournalHash,packet.finish);assert.equal(r.preStateHash,packet.state);
      assert.equal(r.proposalHash,reply.action);assert.equal(r.legalSpaceHash,packet.legalSpace);
      const p=r.proposal.parameters;
      // Domain IDs can change with the position. Require the same unit, entry,
      // path, leader, member placements, rotations and every other parameter.
      const key=hash([reply.unit,p]);
      if(!groups.has(key))groups.set(key,reply);
    }
    return groups;
  }
  const left=index(a),right=index(b),common=[];
  for(const [key,ra] of left){
    const rb=right.get(key);if(!rb)continue;
    const projection=r=>({receipt:r.receipt,action:r.action,player1:r.interval,player2:r.protossInterval,
      provedBestFor:r.provedBestFor??[]});
    common.push({unit:ra.unit,point:ra.point,parameterHash:key,first:projection(ra),second:projection(rb)});
  }
  const view=p=>({job:p.job,point:p.point,unit:p.unit,deployment:p.deployment,finish:p.finish,offered:p.offered,
    opponent:p.opponent,state:p.state,legalSpace:p.legalSpace,menuOpen:p.menuOpen,before:p.before});
  return {source:sourceA.rootState,first:view(a),second:view(b),common,complete:false,trainingTruth:false};
}
