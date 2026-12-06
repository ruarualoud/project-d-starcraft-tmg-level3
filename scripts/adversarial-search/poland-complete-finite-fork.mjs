import assert from 'node:assert/strict';
import fs from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {directory,writeJson} from './poland-budget-root.mjs';
import {originalGraph,indexedOriginalReceipt,terminalFrontiersAfter} from './poland-original-graph-replay.mjs';
import {saveOriginalChoice} from './poland-original-choice-requests.mjs';
import {terminalDecisionFrontier,terminalFrontiersByWinningSeat} from './poland-terminal-coverage.mjs';
import {terminalMenuScans} from './poland-certify-line-menus.mjs';
import {readOriginalMenu,saveOriginalMenu} from './poland-original-menu-proof.mjs';
import {finiteChoiceRequests,finiteContinuation} from './poland-finite-choice-requests.mjs';
import {endingMenu,endingOptions} from './poland-ending-menu.mjs';
import {restoreOriginalReply} from './poland-original-reply-replay.mjs';
import {restoreEquippedPolandRoom} from './poland-equipped-room.mjs';
import {studyFor} from './poland-bound-study.mjs';
import {commitOriginalSample,keepOriginalTransition,knownOriginalTransition} from './poland-original-transition.mjs';
import {readVerifiedPosition,saveVerifiedPosition} from './poland-verified-positions.mjs';
import {checkedEndingCheckpoint} from './poland-ending-live-edges.mjs';

const match=new URL('equipped-match/',directory),storage=new URL('finite-forks/',match);
const checkpoint=id=>new URL('ending-tree/positions/'+id+'.deflate',match);
const file=id=>new URL(id+'.json',storage);
const read=url=>JSON.parse(fs.readFileSync(url));
const exact=b=>Object.values(b).every(([lo,hi])=>lo===hi);

function* savedFiniteLines(graph){
  if(!fs.existsSync(storage))return;
  for(const name of fs.readdirSync(storage).filter(n=>/^[a-f0-9]{64}\.json$/.test(n)).sort()){
    const line=read(new URL(name,storage));
    assert.equal(line.binding,graph.data.binding);assert.equal(line.root,graph.data.root);
    assert.equal(name,hash([line.root,line.parent,line.action])+'.json');
    yield line;
  }
}

export function nextRequestedFiniteWork({preferContinuation=true}={}){
  const requests=finiteChoiceRequests();
  if(!requests.length)return null;
  const graph=originalGraph();
  if(!graph)return null;
  const byId=new Map(requests.map(q=>[hash([q.root,q.parent,q.action]),q]));
  let direct=false,continuation=null;
  for(const q of requests){
    assert.equal(graph.data.root,q.root);assert.equal(graph.data.binding,q.binding);
    const p=graph.rows.get(q.parent);
    if(!p?.declaredLegalActions)continue;
    assert(p.declaredLegalActions.includes(q.action));
    if(!p.actions.some(a=>a.action===q.action)&&!fs.existsSync(file(hash([q.root,q.parent,q.action]))))direct=true;
  }
  for(const line of savedFiniteLines(graph)){
    const goal=byId.get(line.sourceRequest);
    if(!goal&&!byId.has(line.id))continue;
    if(goal){
      let link=graph.parents.get(line.parent);
      while(link&&link.p.journal!==goal.parent)link=graph.parents.get(link.p.journal);
      assert.equal(link?.a.action,goal.action);
    }
    const last=line.steps.at(-1),follow=finiteContinuation(line);
    if(last&&!graph.rows.has(last.journal)||follow?.journal&&!graph.rows.has(follow.journal))return 'publish';
    if(follow&&['queued','waiting_for_budget'].includes(follow.status)){
      const steps=(follow.revision??last.hand)-last.hand;
      if(!continuation||steps<continuation.steps)continuation={task:follow.task,steps};
    }
  }
  if(direct)return 'search';
  if(preferContinuation&&continuation)return continuation;
  return nextFiniteFork(graph,{requestedOnly:true})?'search':continuation;
}

function finiteLine(graph,p,action,sourceEnding){
  return {root:graph.data.root,binding:graph.data.binding,parent:p.journal,revision:p.revision,side:p.side,action,
    id:hash([graph.data.root,p.journal,action]),...(sourceEnding?{sourceEnding}:{}),legal:p.declaredLegalActions,before:p.bounds,
    otherActions:p.actions.map(a=>({action:a.action,bounds:a.bounds})),steps:[],status:'running',trainingTruth:false};
}

function witnessedContinuation(graph,parent){
  for(const end of graph.data.endings){
    let child=end.journal,link=graph.parents.get(child);
    while(link&&link.p.revision>parent.revision){child=link.p.journal;link=graph.parents.get(child);}
    if(link?.p.journal===parent.journal)return {journal:end.journal,hand:end.revision,outcome:end.outcome,child,action:link.a.action};
  }
}

function nextCertifiedAncestor(graph){
  const scans=[...terminalMenuScans()].filter(s=>s.scope==='terminal_ancestor'&&s.status==='certified'&&s.legal>1);
  scans.sort((a,b)=>a.legal-b.legal||a.hand-b.hand||a.parent.localeCompare(b.parent));
  for(const s of scans){
    assert.equal(s.root,graph.data.root);assert.equal(s.binding,graph.data.binding);
    const p=graph.rows.get(s.parent);
    if(!p||exact(p.bounds)||p.untriedLegalActions===0)continue;
    assert.equal(p.state,s.state);assert.equal(p.revision+1,s.hand);assert.equal(p.side,s.side);
    const proof=readOriginalMenu(p.journal);
    assert.equal(proof.menu.legalSpace,s.legalSpace);assert.equal(proof.menu.state,p.state);
    assert.equal(proof.ref,s.proof);assert.equal(proof.actions.length,s.legal);
    const known=new Set(p.actions.map(a=>a.action));
    assert(p.actions.every(a=>proof.actions.includes(a.action)));
    for(const action of proof.actions){
      if(known.has(action)||fs.existsSync(file(hash([graph.data.root,p.journal,action]))))continue;
      const end=graph.data.endings.find(e=>e.journal===s.sourceEnding);assert(end);
      let child=end.journal;
      while(child!==s.sourceChild){const link=graph.parents.get(child);assert(link);child=link.p.journal;}
      const source=graph.parents.get(child);assert.equal(source.p.journal,p.journal);assert.equal(source.a.action,s.sourceAction);
      const witness={journal:end.journal,hand:end.revision,outcome:end.outcome,child:s.sourceChild,action:s.sourceAction};
      return {...finiteLine(graph,{...p,declaredLegalActions:proof.actions},action,witness),scope:'terminal_ancestor'};
    }
  }
  return null;
}

export function nextFiniteFork(graph=originalGraph(),{requestedOnly=false,ancestorOnly=false,parent}={}){
  if(!graph)return null;
  const requests=finiteChoiceRequests(),requestedIds=new Set(requests.map(q=>hash([q.root,q.parent,q.action])));
  if(parent&&!graph.rows.get(parent)?.declaredLegalActions?.length)return null;
  for(const line of savedFiniteLines(graph)){
    if(parent&&line.parent!==parent)continue;
    if(ancestorOnly&&line.scope!=='terminal_ancestor')continue;
    if(requestedOnly&&!requestedIds.has(line.id)&&!requestedIds.has(line.sourceRequest))continue;
    if(line.status==='running'||line.status==='open_depth'||line.status==='waiting_for_budget')return line;
    if(['open_chance','open_menu'].includes(line.status)&&!line.continuationTask){
      const last=line.steps.at(-1);
      if(!last||graph.rows.has(last.parent))return line;
    }
  }
  if(ancestorOnly)return nextCertifiedAncestor(graph);
  const {rows,outcomeCounts}=terminalDecisionFrontier(graph.data);
  const endings=new Map(rows.map(row=>[row.parent,row.witnesses[0]]));
  for(const q of requests){
    if(parent&&q.parent!==parent)continue;
    assert.equal(q.root,graph.data.root);assert.equal(q.binding,graph.data.binding);
    const p=graph.rows.get(q.parent);if(!p?.declaredLegalActions)continue;assert(p.declaredLegalActions.includes(q.action));
    if(p.actions.some(a=>a.action===q.action)||fs.existsSync(file(hash([q.root,q.parent,q.action]))))continue;
    return finiteLine(graph,p,q.action,endings.get(p.journal)??witnessedContinuation(graph,p));
  }
  if(parent&&requestedOnly)return null;
  const focused=new Map();
  for(const q of requests){
    const a=graph.rows.get(q.parent)?.actions.find(a=>a.action===q.action);
    if(a&&!exact(a.bounds))for(const f of terminalFrontiersAfter(graph,q.parent,q.action)){
      if(!focused.has(f.parent))focused.set(f.parent,hash([q.root,q.parent,q.action]));
    }
  }
  if(requestedOnly&&!focused.size)return null;
  const ancestors=new Map(terminalDecisionFrontier(graph.data,{includeAncestors:true}).rows.map(row=>[row.parent,row.witnesses[0]]));
  const candidates=parent?[graph.rows.get(parent)]:graph.data.coverage.filter(p=>(!requestedOnly||focused.has(p.journal))&&
    p.untriedLegalActions>0&&(p.actions.length||p.declaredLegalActions?.length===1)&&!exact(p.bounds)&&
    (ancestors.has(p.journal)||p.untriedLegalActions===1&&p.actions.every(a=>exact(a.bounds))));
  // A seat can have a proven value while the other seat still has an open decision closer to the terminal.
  const remaining=new Map();
  if(!parent)for(const frontier of Object.values(terminalFrontiersByWinningSeat(graph.data))){
    for(const row of frontier.rows){
      if(row.legal==null)continue;
      const gap=row.legal-row.exactActions;
      remaining.set(row.parent,Math.min(gap,remaining.get(row.parent)??Infinity));
    }
  }
  const outstanding=p=>remaining.get(p.journal)??Infinity;
  const rarity=p=>outcomeCounts[endings.get(p.journal)?.outcome]??Infinity;
  candidates.sort((a,b)=>Number(b.untriedLegalActions===1)-Number(a.untriedLegalActions===1)||
    Number(focused.has(b.journal))-Number(focused.has(a.journal))||
    Number(remaining.has(b.journal))-Number(remaining.has(a.journal))||
    (outstanding(a)===outstanding(b)?0:outstanding(a)-outstanding(b))||
    Number(endings.has(b.journal))-Number(endings.has(a.journal))||rarity(a)-rarity(b)||a.actions.length-b.actions.length||a.untriedLegalActions-b.untriedLegalActions||a.journal.localeCompare(b.journal));
  for(const p of candidates){
    const incoming=indexedOriginalReceipt(graph.data.root,p.journal);
    const witness=ancestors.get(p.journal);
    if(!parent&&!witness&&incoming?.postGameClock.round!==5)continue;
    const proof=readOriginalMenu(p.journal);
    const known=new Set(p.actions.map(a=>a.action));
    if(proof)assert.deepEqual([...proof.actions].sort(),[...p.declaredLegalActions].sort());
    // Starting with more cards spent reduces the next menu for some payment families.
    // The exact value always comes from the descendant menus and terminal rulings.
    const options=proof?endingOptions(proof.menu).map(o=>({action:hash(o.proposal),cost:o.proposal.parameters?.paymentCardInstanceIds?.length??0})):
      p.declaredLegalActions.map(action=>({action,cost:0}));
    const open=options.filter(x=>!known.has(x.action)).sort((a,b)=>b.cost-a.cost||a.action.localeCompare(b.action));
    for(const {action} of open){
      const id=hash([graph.data.root,p.journal,action]);
      if(fs.existsSync(file(id)))continue;
      const line=finiteLine(graph,p,action,witness);
      if(focused.has(p.journal))line.sourceRequest=focused.get(p.journal);
      return line;
    }
  }
  return null;
}

async function search(graph,line,rooms){
  assert.equal(line.id,hash([line.root,line.parent,line.action]));
  const publish=()=>writeJson(file(line.id),line);
  if(['open_chance','open_menu'].includes(line.status)&&line.steps.length){
    const last=line.steps.at(-1),r=knownOriginalTransition(last.parent,last.action);
    assert.equal(r.journalHash,last.journal);assert.equal(r.postStateHash,last.state);
    line.continuationTask=saveOriginalChoice(graph,r).task;publish();return;
  }
  line.status='running';
  const stopAt=line.steps.length+10;
  rooms.room??=restoreEquippedPolandRoom().room;
  rooms.cold??=restoreEquippedPolandRoom({reuse:false}).room;
  const {room,cold}=rooms;
  const prior=indexedOriginalReceipt(line.root,line.parent);
  assert.equal(prior.matchBindingHash,line.binding);
  let env=readVerifiedPosition(cold.engine,cold.initial,prior,checkpoint(line.parent));
  const ref=graph.parents.get(line.parent)?.edge.ref.split('#')[0];
  if(!env&&/^original-score-lines\/[a-f0-9]{64}\/[1-9]\d*\.json$/.test(ref??'')){
    env=readVerifiedPosition(cold.engine,cold.initial,prior,new URL(ref.replace(/\.json$/,'.deflate'),match));
  }
  env??=restoreOriginalReply({branch:{job:line.root,leaf:line.parent,step:prior.postStateRevision-graph.rows.get(line.root).revision}},cold);
  assert.equal(env.journalHeadHash,line.parent);assert.equal(env.stateHash,prior.postStateHash);
  const native=studyFor(env,{},room);
  for(const step of line.steps){
    const r=knownOriginalTransition(env.journalHeadHash,step.action);assert.equal(r.journalHash,step.journal);
    const checked=cold.engine.replay({initialEnvelope:env,journal:[r]});
    assert(checked.ok);assert.equal(checked.appliedCount,1);
    assert.equal(checked.envelope.journalHeadHash,step.journal);assert.equal(checked.envelope.stateHash,step.state);
    env=checked.envelope;
  }
  publish();
  while(line.steps.length<stopAt&&!env.state.gameOver){
    const cached=readOriginalMenu(env.journalHeadHash);
    let menu,plan;
    if(cached){
      assert.equal(cached.menu.state,env.stateHash);assert.equal(cached.menu.binding,env.matchBindingHash);
      menu={side:cached.menu.side,space:{legalSpaceHash:cached.menu.legalSpace}};
      plan={menu:cached.menu,proposals:endingOptions(cached.menu)};
    }else{
      menu=native.menu(env);plan=endingMenu(native,env,menu);
    }
    let proposal;
    if(!line.steps.length){
      assert.equal(menu.side,line.side);assert(plan.menu.covered&&plan.proposals);
      assert.deepEqual(plan.proposals.map(o=>hash(o.proposal)).sort(),[...line.legal].sort());
      proposal=plan.proposals.find(o=>hash(o.proposal)===line.action).proposal;
    }else{
      const pass=env.state.round===5&&plan.menu.finite.find(f=>f.kind==='pass');
      proposal=pass?{kind:'finite',actionKey:pass.actionKey}:plan.proposals?.length===1?plan.proposals[0].proposal:null;
    }
    if(!proposal){line.status='open_menu';break;}
    const action=hash(proposal);
    const preview=native.engine.preview({envelope:env,seatAuthority:native.auth[menu.side],proposal});
    assert(preview.ok,JSON.stringify(preview.error));assert.equal(preview.preview.core.proposalHash,action);
    const r=commitOriginalSample(native,env,menu,proposal,'finite-fork-'+hash([env.journalHeadHash,action]),preview.preview);
    assert(!r.manualAdjudication);assert.equal(keepOriginalTransition(r).journalHash,r.journalHash);
    const next=cold.engine.replay({initialEnvelope:env,journal:[r]});
    assert(next.ok,JSON.stringify(next.error));assert.equal(next.appliedCount,1);
    assert.equal(next.envelope.stateHash,r.postStateHash);assert.equal(next.envelope.journalHeadHash,r.journalHash);
    const proof=cached??await saveOriginalMenu(plan,r);
    if(proof){assert.equal(proof.menu.legalSpace,r.legalSpaceHash);assert(proof.actions.includes(action));}
    if(!line.steps.length)assert.deepEqual([...proof.actions].sort(),[...line.legal].sort());
    saveVerifiedPosition(cold.engine,next.envelope,checkpoint(r.journalHash));
    const seen=checkedEndingCheckpoint(r);assert(seen);
    line.steps.push({hand:r.postStateRevision,parent:env.journalHeadHash,action,kind:r.action.actionType,side:menu.side,
      unit:r.action.pieceId??null,ability:r.action.abilityName??null,payment:r.proposal.parameters?.paymentCardInstanceIds??null,
      chosenFirstActor:r.action.chosenFirstActorSideKey??null,legal:proof?.actions.length??null,menu:proof?.ref??null,
      journal:r.journalHash,state:r.postStateHash,checkpoint:seen.checkpoint});
    if(r.chanceReveal)line.status='open_chance';
    if(seen.terminal){line.terminal=seen.terminal;line.status='terminal_witness';}
    env=next.envelope;publish();
    console.log(r.postStateRevision,menu.side,r.action.actionType,proof?.actions.length??'open',seen.terminal?.outcome??'open');
    if(line.status==='open_chance')break;
  }
  if(line.status==='running')line.status='waiting_for_budget';
  publish();
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  assert.equal(process.env.POLAND_SEARCH_RELEASE,'v2');
  const input=process.argv.slice(2),requestedOnly=input.includes('--requested'),ancestorOnly=input.includes('--ancestors');
  const parents=input.filter(a=>a.startsWith('--parent=')),parent=parents[0]?.slice('--parent='.length);
  assert(parents.length<=1&&(!parents.length||/^[a-f0-9]{64}$/.test(parent)));
  assert(!(requestedOnly&&ancestorOnly)&&!(parent&&ancestorOnly));
  const args=input.filter(a=>a!=='--requested'&&a!=='--ancestors'&&!a.startsWith('--parent='));assert(args.length===0||args.length===1&&/^--batches=[1-9]\d*$/.test(args[0]));
  const budget=Number(args[0]?.slice('--batches='.length)??1);assert(Number.isSafeInteger(budget)&&budget>0);
  fs.mkdirSync(storage,{recursive:true});
  const lock=new DatabaseSync(fileURLToPath(new URL('writer.sqlite',storage)));
  try{
    let ready=true;try{lock.exec('BEGIN IMMEDIATE');}catch(e){if((e.errcode&255)!==5)throw e;ready=false;}
    if(ready){
      const rooms={};
      for(let n=0;n<budget;n++){
        const graph=originalGraph(),line=nextFiniteFork(graph,{requestedOnly,ancestorOnly,parent});if(!line)break;
        await search(graph,line,rooms);
      }
    }
  }finally{lock.close();}
}
