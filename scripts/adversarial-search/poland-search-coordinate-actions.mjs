import assert from 'node:assert/strict';
import fs from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {parseArgs} from 'node:util';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {directory} from './poland-budget-root.mjs';
import {coordinateBudgetStatus,coordinateCandidate,coordinateDomains,coordinateFolder,relocationDomains,relocationCandidate,incompleteRelocationDrafts} from './poland-coordinate-budget.mjs';
import {openingReactionStarts,openingReactionView,verifyOpeningOption} from './poland-search-opening-reactions.mjs';
import {originalGraph} from './poland-original-graph-replay.mjs';
import {originalReplyReceipt,restoreOriginalReply,unpublishedChoiceParents} from './poland-original-reply-replay.mjs';
import {saveOriginalChoice} from './poland-original-choice-requests.mjs';
import {availablePolandWriter} from './poland-opening-reply-requests.mjs';
import {savedDecisionSpace,saveDecisionSpace} from './poland-decision-space.mjs';
import {restoreEquippedPolandRoom} from './poland-equipped-room.mjs';
import {readVerifiedPosition} from './poland-verified-positions.mjs';
import {studyFor} from './poland-bound-study.mjs';

const spaces=fileURLToPath(new URL('deployment-to-outcome/',directory));
export function nextCoordinatePosition(mode='coordinate'){
  const graph=originalGraph();if(!graph)return null;
  const ready=new Map();
  function consider(job,parent,piece){
    if(ready.has(parent))return;
    const saved=savedDecisionSpace(spaces,parent);
    if(!saved)return;
    const domains=mode==='relocation'?relocationDomains(saved.space,piece):coordinateDomains(saved.space);
    if(!domains.length||!availablePolandWriter(new URL('writer.sqlite',coordinateFolder(parent,mode))))return;
    ready.set(parent,{job,parent,attempted:coordinateBudgetStatus(parent,mode).attempted});
  }
  const opening=graph.rows.get(graph.data.root);
  for(const a of opening.actions.filter(a=>a.kind==='deploy'))for(const e of a.outcomes)consider(graph.data.root,e.child,a.unit);
  if(mode==='coordinate')for(const s of openingReactionStarts(graph)){
    const view=openingReactionView(graph.data.root,s.placement);
    for(const m of view?.data.menus??[]){
      if(m.scope!=='successor'||!m.domains||m.refusal)continue;
      consider(s.placement,m.parent);
    }
  }
  return [...ready.values()].sort((a,b)=>a.attempted-b.attempted||a.parent.localeCompare(b.parent))[0]??null;
}

export async function searchCoordinateActions(job,parent,budget,mode='coordinate',rooms={}){
  assert(['coordinate','relocation'].includes(mode));
  const graph=originalGraph(),root=graph.data.root,prior=originalReplyReceipt(job,parent);
  assert(prior&&prior.matchBindingHash===graph.data.binding);
  const parents=unpublishedChoiceParents(root,job,parent);assert(parents);
  if(mode==='relocation')assert(prior.previousJournalHash===root&&prior.action.actionType==='deploy');
  const dir=coordinateFolder(parent,mode);fs.mkdirSync(dir,{recursive:true});
  const lock=new DatabaseSync(fileURLToPath(new URL('writer.sqlite',dir)));
  let db;
  try{
    try{lock.exec('BEGIN IMMEDIATE');}catch(e){if((e.errcode&255)===5)return;throw e;}
    const room=rooms.native??=restoreEquippedPolandRoom().room;
    const cold=rooms.replay??=restoreEquippedPolandRoom({reuse:false}).room;
    const checkpoint=new URL('equipped-match/ending-tree/positions/'+parent+'.deflate',directory);
    const step=prior.postStateRevision-graph.rows.get(root).revision;
    const env=readVerifiedPosition(cold.engine,cold.initial,prior,checkpoint)??restoreOriginalReply({branch:{job,leaf:parent,step}},cold);
    assert.equal(env.journalHeadHash,parent);assert.equal(env.stateHash,prior.postStateHash);
    const study=studyFor(env,{},room),d=study.menu(env);
    const domains=mode==='relocation'?relocationDomains(d.space,prior.action.pieceId):coordinateDomains(d.space);
    assert(domains.length,'This signed native menu has no supported coordinate proposals');await saveDecisionSpace(spaces,env,d);
    db=new DatabaseSync(fileURLToPath(new URL('attempts.sqlite',dir)));
    db.exec('PRAGMA synchronous=FULL; CREATE TABLE IF NOT EXISTS attempt(ordinal INTEGER PRIMARY KEY, binding TEXT NOT NULL, state TEXT NOT NULL, menu TEXT NOT NULL, domain TEXT NOT NULL, proposal TEXT NOT NULL, receipt TEXT, task TEXT, reason TEXT, detail TEXT)');
    const history=db.prepare('SELECT count(*) AS n, max(ordinal) AS last FROM attempt').get();
    assert.equal(history.n,(history.last??-1)+1);
    assert(!db.prepare('SELECT 1 FROM attempt WHERE binding<>? OR state<>? OR menu<>? LIMIT 1').get(graph.data.binding,env.stateHash,d.space.legalSpaceHash));
    // Archived drafts which omitted the leader were rejected before geometry was evaluated.
    const incomplete=mode==='relocation'?incompleteRelocationDrafts(db):0;
    let secondStudy;
    const insert=db.prepare('INSERT INTO attempt VALUES (?,?,?,?,?,?,?,?,?,?)');
    for(let i=history.n;i<history.n+budget;i++){
      const {domain,proposal}=mode==='relocation'?relocationCandidate(prior,domains,i-incomplete):coordinateCandidate(env.state,domains,i);
      const args={envelope:env,seatAuthority:study.auth[d.side],proposal,
        expectedStateHash:env.stateHash,expectedStateRevision:env.stateRevision,expectedLegalSpaceHash:d.space.legalSpaceHash,expectedMatchBindingHash:env.matchBindingHash};
      const v=study.engine.preview(args);let receipt=null,task=null,reason=null,detail=null;
      if(v.ok){
        const hit=await verifyOpeningOption(study,cold,env,d,{proposal},prior,v);
        assert.deepEqual(hit.r.proposal.parameters,proposal.parameters);assert.equal(hit.r.proposalHash,hash(proposal));
        assert.equal(hit.r.action.actionType,domain.actionType);assert.equal(hit.r.action.pieceId,domain.pieceId);
        receipt=hit.r.journalHash;task=saveOriginalChoice(graph,hit.r,null,parents).task;assert(task);
      }else{
        reason=v.error?.code??v.reason;assert(['PARAMETER_INVALID','PARAMETER_DOMAIN_VIOLATION','PROPOSAL_INVALID'].includes(reason),JSON.stringify(v));
        detail=v.message??v.error?.message??null;
        if(mode==='relocation'){
          secondStudy??=studyFor(env,{},cold);
          const repeat=secondStudy.engine.preview({...args,seatAuthority:secondStudy.auth[d.side]});
          assert.equal(repeat.ok,false);assert.equal(repeat.error?.code??repeat.reason,reason);
          assert.equal(repeat.message??repeat.error?.message??null,detail);
        }
      }
      insert.run(i,graph.data.binding,env.stateHash,d.space.legalSpaceHash,domain.domainId,JSON.stringify(proposal),receipt,task,reason,detail);
      console.log(mode,i,domain.abilityName,JSON.stringify(proposal.parameters.coordinate??proposal.parameters.path),task??reason);
    }
  }finally{db?.close();lock.close();}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  assert.equal(process.env.POLAND_SEARCH_RELEASE,'v2');
  const {values}=parseArgs({options:{mode:{type:'string',default:'coordinate'},job:{type:'string'},parent:{type:'string',multiple:true},budget:{type:'string',default:'8'}}});
  assert(/^[1-9]\d*$/.test(values.budget));const budget=Number(values.budget);assert(Number.isSafeInteger(budget));
  assert.equal(!!values.job,!!values.parent);
  assert(['coordinate','relocation'].includes(values.mode));
  const parents=values.parent??[];
  assert.equal(new Set(parents).size,parents.length);assert(parents.every(id=>/^[a-f0-9]{64}$/.test(id)));
  const targets=values.job?parents.map(parent=>({job:values.job,parent,attempted:coordinateBudgetStatus(parent,values.mode).attempted}))
    :[nextCoordinatePosition(values.mode)].filter(Boolean);
  targets.sort((a,b)=>a.attempted-b.attempted);
  const rooms={};
  for(const [i,target] of targets.entries()){
    const slice=Math.floor(budget/targets.length)+(i<budget%targets.length?1:0);
    if(slice)await searchCoordinateActions(target.job,target.parent,slice,values.mode,rooms);
  }
}
