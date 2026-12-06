import assert from 'node:assert/strict';
import fs from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {directory,writeJson} from './poland-budget-root.mjs';
import {originalChoiceRequest,originalChoiceStatus,saveOriginalChoice} from './poland-original-choice-requests.mjs';
import {originalGraph,indexedOriginalReceipt} from './poland-original-graph-replay.mjs';
import {restoreEquippedPolandRoom} from './poland-equipped-room.mjs';
import {studyFor} from './poland-bound-study.mjs';
import {endingEntries,endingMenu,endingOptions} from './poland-ending-menu.mjs';
import {scoringRuns,scoringShots} from './poland-search-score-counterplay.mjs';
import {readOriginalMenu,saveOriginalMenu} from './poland-original-menu-proof.mjs';
import {originalLineIdle} from './poland-opening-reply-requests.mjs';
import {restoreOriginalReply} from './poland-original-reply-replay.mjs';
import {repairLineCheckpoint} from './poland-repair-line-checkpoint.mjs';
import {saveDecisionSpace,savedDecisionSpace} from './poland-decision-space.mjs';
import {commitOriginalSample} from './poland-original-transition.mjs';
import {readVerifiedPosition,saveVerifiedPosition} from './poland-verified-positions.mjs';
import {checkedEndingCheckpoint} from './poland-ending-live-edges.mjs';

const match=new URL('equipped-match/',directory),records=new URL('terminal-reply-trials/',match);
const file=(task,parent)=>new URL(task+'-'+parent+'.json',records);
const read=url=>JSON.parse(fs.readFileSync(url));
const exact=b=>['player1','player2'].every(side=>b[side][0]===b[side][1]);

export function terminalReplyBoundary(graph,req,progress){
  if(progress.status!=='terminal'||req.root!==graph.data.root)return null;
  const end=graph.data.endings.find(e=>e.journal===progress.journal);
  if(!end)return null;
  assert.deepEqual(end.scores,progress.scores);assert.equal(end.outcome,progress.winner);
  let journal=end.journal,boundary=null;
  while(journal!==req.receipt.journalHash){
    const link=graph.parents.get(journal);assert(link&&link.p.revision>=req.receipt.postStateRevision);
    const {p,a}=link;
    if(!boundary&&!exact(p.bounds)){
      const child=graph.rows.get(journal);assert(exact(child.bounds));
      boundary={parent:p.journal,hand:p.revision+1,side:p.side,before:p.bounds,action:a.action,child:journal,
        after:child.bounds,chosen:a.bounds,kind:exact(a.bounds)?'owner':'chance',end:end.journal,endHand:end.revision,
        winner:end.outcome,scores:end.scores};
    }
    journal=p.journal;
  }
  return boundary;
}

export function terminalReplyTrials(task,parent){
  return fs.existsSync(file(task,parent))?read(file(task,parent)):null;
}

export function replyTrialCandidates(space,state,markers){
  const entries=endingEntries(space),all=endingOptions({finite:entries.finite,domains:[]});
  for(const domain of entries.domains)all.push(...(endingOptions({finite:[],domains:[domain]})??[]));
  all.push(...scoringShots(space),...scoringRuns(state,space,{markers}));
  const unique=new Map(all.map(o=>[hash(o.proposal),o]));
  return [...unique].map(([key,o])=>({...o,key}));
}
export function readTerminalReplyTrials(){
  if(!fs.existsSync(records))return [];
  return fs.readdirSync(records).filter(n=>/^[a-f0-9]{64}-[a-f0-9]{64}\.json$/.test(n)).sort().map(name=>{
    const doc=read(new URL(name,records)),b=doc.boundary;
    assert.equal(name,doc.task+'-'+b.parent+'.json');
    const req=originalChoiceRequest(doc.task),status=originalChoiceStatus(req);
    assert.equal(doc.root,req.root);assert.equal(doc.binding,req.receipt.matchBindingHash);
    assert.equal(status.status,'terminal');assert.equal(b.end,status.journal);assert.equal(b.winner,status.winner);assert.deepEqual(b.scores,status.scores);
    const proof=doc.menuProof?readOriginalMenu(b.parent):null;
    if(doc.menuProof){
      assert(proof);assert.equal(proof.ref,doc.menuProof);assert.equal(proof.menu.legalSpace,doc.legalSpace);assert.equal(proof.actions.length,doc.declared);
      assert.equal(proof.witness.journalHash,b.child);assert.equal(proof.witness.proposalHash,b.action);
    }
    const space=!proof?savedDecisionSpace(fileURLToPath(new URL('deployment-to-outcome/',directory)),b.parent)?.space:null;
    if(!proof){assert(space);assert.equal(space.legalSpaceHash,doc.legalSpace);assert.equal(space.matchBindingHash,doc.binding);}
    const seen=new Set([b.action]);
    for(const alt of doc.alternatives){
      const child=originalChoiceRequest(alt.task),r=child.receipt;
      assert.equal(child.root,doc.root);if(proof)assert(proof.actions.includes(alt.action));
      else if(r.proposal.kind==='finite')assert(space.finiteActions.some(x=>x.actionKey===r.proposal.actionKey));
      else assert(space.parameterDomains.some(x=>x.domainId===r.proposal.domainId));
      assert(!seen.has(alt.action));seen.add(alt.action);
      assert.equal(r.previousJournalHash,b.parent);assert.equal(r.legalSpaceHash,doc.legalSpace);assert.equal(r.applyingSeatKey,b.side);
      assert.equal(r.proposalHash,alt.action);assert.equal(r.journalHash,alt.journal);assert.equal(r.postStateHash,alt.state);
      assert.equal(r.action.actionType,alt.kind);assert.deepEqual(r.proposal.parameters?.paymentCardInstanceIds??null,alt.payment);
    }
    return {...doc,ref:'terminal-reply-trials/'+name};
  });
}

export function nextTerminalReplyStep(){
  const graph=originalGraph(),folder=new URL('score-counterplay/',match);
  if(!graph||!fs.existsSync(folder))return null;
  const trials=readTerminalReplyTrials(),tasks=new Set();
  for(const n of fs.readdirSync(folder).filter(n=>/^[a-f0-9]{64}-[a-f0-9]{64}\.replies\.json$/.test(n))){
    const doc=read(new URL(n,folder));assert.equal(doc.root,graph.data.root);
    for(const a of doc.accepted)tasks.add(a.task);
  }
  for(const doc of trials)for(const a of doc.alternatives){
    tasks.add(a.task);const p=originalChoiceStatus(originalChoiceRequest(a.task));
    if(['queued','waiting_for_budget'].includes(p.status)&&originalLineIdle(a.task))
      return {script:'score-original-line',args:['--choice='+a.task,'--steps=12']};
  }
  for(const task of tasks){
    const req=originalChoiceRequest(task),b=terminalReplyBoundary(graph,req,originalChoiceStatus(req));
    if(!b||b.kind!=='owner')continue;
    const doc=trials.find(t=>t.task===task&&t.boundary.parent===b.parent);
    if(doc){
      if(doc.declared===null&&doc.candidateBudgetComplete)continue;
      const seen=new Set([...doc.alternatives.map(a=>a.action),...graph.rows.get(b.parent).actions.map(a=>a.action)]);
      if(doc.declared!==null&&seen.size>=doc.declared)continue;
      if(doc.alternatives.some(a=>!graph.rows.has(a.journal)||!originalChoiceStatus(originalChoiceRequest(a.task)).terminal))continue;
    }
    return {script:'refine-terminal-reply',args:[task]};
  }
  return null;
}

export async function refineTerminalReply(task){
  assert.equal(process.env.POLAND_SEARCH_RELEASE,'v2');
  const graph=originalGraph(),req=originalChoiceRequest(task),progress=originalChoiceStatus(req);
  const boundary=terminalReplyBoundary(graph,req,progress);
  if(!boundary||boundary.kind!=='owner')return;
  const parent=boundary.parent,dir=new URL('original-score-lines/'+task+'/',match);
  fs.mkdirSync(records,{recursive:true});
  const lock=new DatabaseSync(fileURLToPath(new URL('writer.sqlite',records)));
  try{
    try{lock.exec('BEGIN IMMEDIATE');}catch(e){if((e.errcode&255)!==5)throw e;return;}
    const old=terminalReplyTrials(task,parent);
    if(old){assert.equal(old.root,graph.data.root);assert.equal(old.binding,graph.data.binding);assert.equal(old.task,task);}
    const r=indexedOriginalReceipt(req.root,parent),witness=indexedOriginalReceipt(req.root,boundary.child);
    assert.equal(witness.previousJournalHash,parent);assert.equal(witness.proposalHash,boundary.action);
    const room=restoreEquippedPolandRoom().room,cold=restoreEquippedPolandRoom({reuse:false}).room;
    const cp=new URL(r.postStateRevision+'.deflate',dir);
    let env;
    try{env=readVerifiedPosition(cold.engine,cold.initial,r,cp);}
    catch(error){
      if(!['Z_DATA_ERROR','Z_BUF_ERROR','ERR_ASSERTION'].includes(error.code)&&!(error instanceof SyntaxError))throw error;
      const first=req.receipt,source=restoreOriginalReply({branch:{job:task,leaf:first.journalHash,step:first.preStateRevision-req.rootRevision}},cold);
      await repairLineCheckpoint(task,r.postStateRevision,cold,source);
      env=readVerifiedPosition(cold.engine,cold.initial,r,cp);
    }
    env??=restoreOriginalReply({branch:{job:task,leaf:witness.journalHash,step:r.postStateRevision-req.rootRevision}},cold);
    assert.equal(env.journalHeadHash,parent);assert.equal(env.stateHash,r.postStateHash);
    const study=studyFor(env,{},room),decision=study.menu(env);assert.equal(decision.side,boundary.side);
    assert.equal(decision.space.legalSpaceHash,witness.legalSpaceHash);
    const plan=endingMenu(study,env,decision),proof=await saveOriginalMenu(plan,witness);
    await saveDecisionSpace(fileURLToPath(new URL('deployment-to-outcome/',directory)),env,decision);
    const doc=old??{root:req.root,binding:graph.data.binding,task,boundary,legalSpace:witness.legalSpaceHash,
      finite:plan.menu.finite.length,domains:plan.menu.domains.length,declared:proof?.actions.length??null,
      menuProof:proof?.ref??null,alternatives:[],trainingTruth:false};
    assert.equal(doc.legalSpace,decision.space.legalSpaceHash);assert.equal(doc.declared,proof?.actions.length??null);
    const seen=new Set([...graph.rows.get(parent).actions.map(a=>a.action),...doc.alternatives.map(a=>a.action),
      ...doc.alternatives.map(a=>a.input??a.action),...(doc.aliases??[]).map(a=>a.input),...(doc.rejected??[]).map(a=>a.key)]);
    let candidates;
    if(proof)candidates=plan.proposals.map(o=>({...o,key:hash(o.proposal)}));
    else{
      const s=read(new URL('status.public.json',dir)),id=s.goal?.control?.journal;
      const control=id?indexedOriginalReceipt(req.root,id)?.events.find(e=>e.type==='mission_marker_control_determined'):null;
      const markers=control?control.markerResults.filter(m=>m.isActivated&&m.nextControlSideKey!==decision.side).map(m=>({number:m.markerNumber})):
        (env.state.officialMissionMarkerPlacement?.missionMarkers??[]).map(m=>({number:m.number}));
      candidates=replyTrialCandidates(decision.space,env.state,markers);
    }
    doc.generatedCandidates=candidates.length;
    const choices=candidates.filter(o=>!seen.has(o.key));
    // More spent cards can leave fewer later choices. This orders the budget only.
    choices.sort((a,b)=>(b.proposal.parameters?.paymentCardInstanceIds?.length??0)-(a.proposal.parameters?.paymentCardInstanceIds?.length??0)||a.key.localeCompare(b.key));
    for(const pick of choices.slice(0,8)){
      const v=study.engine.preview({envelope:env,seatAuthority:study.auth[decision.side],proposal:pick.proposal,
        expectedStateHash:env.stateHash,expectedStateRevision:env.stateRevision,expectedMatchBindingHash:doc.binding,expectedLegalSpaceHash:doc.legalSpace});
      if(!v.ok){
        const reason=v.error?.code??v.reason;
        assert(!proof&&['PARAMETER_INVALID','PARAMETER_DOMAIN_VIOLATION','PROPOSAL_INVALID'].includes(reason),JSON.stringify(v.error));
        (doc.rejected??=[]).push({key:pick.key,reason});seen.add(pick.key);continue;
      }
      const canonical=v.preview.core.proposal,action=v.preview.core.proposalHash;
      assert.equal(hash(canonical),action);
      if(proof)assert.equal(action,pick.key);
      if(seen.has(action)){
        (doc.aliases??=[]).push({input:pick.key,action});seen.add(pick.key);continue;
      }
      const receipt=commitOriginalSample(study,env,decision,canonical,'ending-tree-'+hash([parent,action]),v.preview);
      assert.equal(receipt.proposalHash,action);
      const replay=cold.engine.replay({initialEnvelope:env,journal:[receipt]});assert(replay.ok,JSON.stringify(replay.error));
      assert.equal(replay.appliedCount,1);assert.equal(replay.envelope.stateHash,receipt.postStateHash);
      assert.equal(replay.envelope.journalHeadHash,receipt.journalHash);
      saveVerifiedPosition(cold.engine,replay.envelope,new URL('ending-tree/positions/'+receipt.journalHash+'.deflate',match));
      const verified=checkedEndingCheckpoint(receipt);assert(verified);
      const next=saveOriginalChoice(graph,receipt);
      doc.alternatives.push({task:next.task,input:pick.key,action,kind:receipt.action.actionType,unit:receipt.action.pieceId??null,
        ability:receipt.action.abilityName??null,payment:receipt.proposal.parameters?.paymentCardInstanceIds??null,
        journal:receipt.journalHash,state:receipt.postStateHash,checkpoint:verified.checkpoint});
      seen.add(pick.key);seen.add(action);break;
    }
    doc.candidateBudgetComplete=candidates.every(o=>seen.has(o.key));
    writeJson(file(task,parent),doc);return doc;
  }finally{lock.close();}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const result=await refineTerminalReply(process.argv[2]);
  if(result)console.log(JSON.stringify({boundary:result.boundary.hand,menu:result.declared,alternatives:result.alternatives}));
}
