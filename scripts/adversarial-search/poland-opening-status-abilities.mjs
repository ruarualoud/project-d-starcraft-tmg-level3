import {occupiedFormationRequests} from './poland-occupied-formation-evidence.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {directory,writeJson} from './poland-budget-root.mjs';
import {saveDecisionSpace,savedDecisionSpace} from './poland-decision-space.mjs';
import {availablePolandWriter} from './poland-opening-reply-requests.mjs';
import {folder,spaces,recordFile,existing,inputs} from './poland-opening-status-budget.mjs';
import {originalGraph,indexedOriginalReceipt} from './poland-original-graph-replay.mjs';
import {restoreEquippedPolandRoom} from './poland-equipped-room.mjs';
import {restoreOriginalReply} from './poland-original-reply-replay.mjs';
import {readVerifiedPosition} from './poland-verified-positions.mjs';
import {studyFor} from './poland-bound-study.mjs';
import {verifyOpeningOption} from './poland-search-opening-reactions.mjs';
import {originalChoiceRequest,choiceParentReceipts,saveOriginalChoice} from './poland-original-choice-requests.mjs';

const match=new URL('equipped-match/',directory);

export function nextOpeningStatusAbility(graph=originalGraph()){
  if(!graph)return null;
  const candidates=[];
  for(const a of graph.rows.get(graph.data.root).actions.filter(a=>a.kind==='deploy')){
    for(const edge of a.outcomes){
      const parent=edge.child,record=existing(parent);
      if(record&&record.attempts.length===record.total)continue;
      if(!availablePolandWriter(new URL(parent+'.sqlite',folder)))continue;
      const saved=savedDecisionSpace(spaces,parent);
      if(!saved?.space.parameterDomains.some(d=>d.actionType==='resolve_characteristic_status_ability'))continue;
      const choices=inputs(saved.space);
      if(choices.length)candidates.push({parent,attempted:record?.attempts.length??0});
    }
  }
  for(const request of occupiedFormationRequests()){
    const p=request.receipt,parent=p.journalHash;
    if(request.root!==graph.data.root||p.action.actionType!=='deploy'||candidates.some(x=>x.parent===parent))continue;
    const record=existing(parent);if(record&&record.attempts.length===record.total)continue;
    if(!availablePolandWriter(new URL(parent+'.sqlite',folder)))continue;
    const saved=savedDecisionSpace(spaces,parent);
    if(saved&&inputs(saved.space).length)candidates.push({parent,task:request.task,attempted:record?.attempts.length??0});
  }
  return candidates.sort((a,b)=>a.attempted-b.attempted||a.parent.localeCompare(b.parent))[0]??null;
}

async function search(parent,budget,task){
  const graph=originalGraph(),root=graph.data.root,request=task?originalChoiceRequest(task):null;
  const prior=request?.receipt??indexedOriginalReceipt(root,parent);
  assert(prior&&prior.journalHash===parent&&prior.action.actionType==='deploy');
  if(request)assert.equal(request.root,root);else assert.equal(prior.previousJournalHash,root);
  const parents=request&&!graph.rows.has(parent)?[...choiceParentReceipts(request),prior]:[];
  fs.mkdirSync(folder,{recursive:true});
  const db=new DatabaseSync(fileURLToPath(new URL(parent+'.sqlite',folder)));
  try{
    try{db.exec('BEGIN IMMEDIATE');}catch(e){if((e.errcode&255)===5)return;throw e;}
    const room=restoreEquippedPolandRoom().room,cold=restoreEquippedPolandRoom({reuse:false}).room;
    const checkpoint=new URL('ending-tree/positions/'+parent+'.deflate',match);
    const env=readVerifiedPosition(cold.engine,cold.initial,prior,checkpoint)??
      restoreOriginalReply({branch:{job:task??root,leaf:parent,step:prior.postStateRevision-graph.rows.get(root).revision}},cold);
    assert.equal(env.journalHeadHash,parent);assert.equal(env.stateHash,prior.postStateHash);
    const study=studyFor(env,{},room),decision=study.menu(env),choices=inputs(decision.space);
    await saveDecisionSpace(spaces,env,decision);
    assert(choices.length>0);const actions=choices.map(c=>c.action);assert.equal(new Set(actions).size,actions.length);
    const key={root,parent,binding:prior.matchBindingHash,state:env.stateHash,menu:decision.space.legalSpaceHash,
      side:decision.side,hand:env.stateRevision+1,total:actions.length,orderedActions:hash(actions)};
    const record=existing(parent)??{...key,attempts:[],trainingTruth:false};
    for(const [name,value] of Object.entries(key))assert.equal(record[name],value);
    assert.deepEqual(record.attempts.map(r=>r.action),actions.slice(0,record.attempts.length));
    const end=Math.min(actions.length,record.attempts.length+budget);
    for(let i=record.attempts.length;i<end;i++){
      const {option,action}=choices[i];
      const preview=study.engine.preview({envelope:env,seatAuthority:study.auth[decision.side],proposal:option.proposal,
        expectedStateHash:env.stateHash,expectedStateRevision:env.stateRevision,expectedMatchBindingHash:env.matchBindingHash,
        expectedLegalSpaceHash:decision.space.legalSpaceHash});
      const row={action,ability:option.ability,unit:option.piece,proposal:option.proposal};
      if(!preview.ok){
        const second=cold.engine.preview({envelope:env,seatAuthority:cold.auth[decision.side],proposal:option.proposal});
        assert(!second.ok);assert.equal(second.reason,preview.reason);assert.equal(second.message,preview.message);
        assert(['PARAMETER_INVALID','PARAMETER_DOMAIN_VIOLATION','PROPOSAL_INVALID'].includes(preview.reason));
        Object.assign(row,{status:'rejected',reason:preview.reason,detail:preview.message});
      }else{
        const hit=await verifyOpeningOption(study,cold,env,decision,option,prior,preview);
        assert.equal(hit.r.proposalHash,action);assert.equal(hit.r.action.actionType,option.kind);assert.equal(hit.r.action.abilityName,option.ability);
        const task=saveOriginalChoice(graph,hit.r,null,parents).task;
        Object.assign(row,{status:'verified',receipt:hit.r.journalHash,state:hit.r.postStateHash,task});
      }
      record.attempts.push(row);writeJson(recordFile(parent),record,{flush:true});
      console.log('Opening status ability',parent,i+1,'/',actions.length,row.ability,row.task??row.reason);
    }
  }finally{db.close();}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  assert.equal(process.env.POLAND_SEARCH_RELEASE,'v2');const [parent,count,task,...extra]=process.argv.slice(2);assert(!extra.length&&(!task||/^[a-f0-9]{64}$/.test(task)));
  assert(/^[a-f0-9]{64}$/.test(parent)&&/^[1-9]\d*$/.test(count));const budget=Number(count);assert(Number.isSafeInteger(budget));
  await search(parent,budget,task);
}
