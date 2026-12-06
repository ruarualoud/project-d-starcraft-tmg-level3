import assert from 'node:assert/strict';
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import {parseArgs} from 'node:util';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {directory,writeJson} from './poland-budget-root.mjs';
import {originalGraph,hasOriginalValueAudit} from './poland-original-graph-replay.mjs';
import {saveOriginalChoice,savedChoiceProgress} from './poland-original-choice-requests.mjs';
import {knownOriginalTransition} from './poland-original-transition.mjs';
import {forcedEndingTail} from './poland-ending-subtree.mjs';
import {readOriginalMenu} from './poland-original-menu-proof.mjs';
import {checkedEndingCheckpoint} from './poland-ending-live-edges.mjs';

const match=new URL('equipped-match/',directory),folder=new URL('ending-tree/forced-choice-proofs/',match);
const hex=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
const file=id=>new URL(id+'.json',folder);
const read=url=>JSON.parse(fs.readFileSync(url));
const values=outcome=>Object.fromEntries(['player1','player2'].map(s=>{
  const value=outcome===s?'1/1':'0/1';
  return [s,[value,value]];
}));

export function verifyForcedEndingChoice(graph,parent,action){
  assert(hex(parent)&&hex(action));
  if(!hasOriginalValueAudit(graph))return {status:'awaiting_graph_audit',steps:[]};
  const start=graph.rows.get(parent);assert(start);
  const first=start.actions.find(a=>a.action===action),steps=[];
  if(first&&(first.total!==1||first.missing!==0||first.outcomes.length!==1))return {status:'open_outcomes',journal:parent,steps};
  let journal=parent,state=start.state,revision=start.revision,selected=action;
  for(;;){
    const menu=readOriginalMenu(journal);
    if(!menu)return {status:'open_menu',journal,steps};
    assert(menu.menu.covered&&menu.menu.binding===graph.data.binding);
    assert.equal(menu.menu.journal,journal);assert.equal(menu.menu.state,state);
    if(steps.length){
      if(menu.actions.length!==1)return {status:'open_choice',journal,legal:menu.actions.length,steps};
      selected=menu.actions[0];
    }else assert(menu.actions.includes(action));
    const ref='ending-tree/edge-'+hash([journal,selected])+'.json',edge=new URL(ref,match);
    if(!fs.existsSync(edge))return {status:'open_receipt',journal,steps};
    const r=read(edge);
    assert.equal(r.previousJournalHash,journal);assert.equal(r.preStateHash,state);assert.equal(r.matchBindingHash,graph.data.binding);
    assert.equal(r.proposalHash,selected);assert.equal(hash(r.proposal),selected);assert.equal(r.applyingSeatKey,menu.menu.side);
    assert.equal(r.legalSpaceHash,menu.menu.legalSpace);assert.equal(r.preStateRevision,revision);assert.equal(r.postStateRevision,revision+1);
    if(r.chanceReveal||r.action.chance||r.manualAdjudication)return {status:'open_chance_or_ruling',journal,steps};
    const post=checkedEndingCheckpoint(r);if(!post)return {status:'open_checkpoint',journal,steps};
    if(!steps.length&&first)assert(first.outcomes.some(e=>e.child===r.journalHash&&e.weight>0));
    steps.push({hand:r.postStateRevision,side:menu.menu.side,legal:menu.actions.length,action:selected,kind:r.action.actionType,
      journal:r.journalHash,menu:menu.ref,receipt:ref,checkpoint:post.checkpoint});
    if(post.terminal){
      const {outcome}=post.terminal;
      if(!['player1','player2','draw'].includes(outcome))return {status:'open_ruling',steps};
      return {status:'verified',schema:'poland-forced-ending-choice/v1',root:graph.data.root,binding:graph.data.binding,
        parent,state:start.state,action,terminal:post.terminal,steps,bounds:values(outcome)};
    }
    journal=r.journalHash;state=r.postStateHash;revision=r.postStateRevision;
  }
}

export function savedForcedEndingChoice(root,binding,parent,state,action,receipt){
  const id=hash([root,parent,action]),url=file(id);
  if(!fs.existsSync(url))return null;
  const {digest,...proof}=read(url);
  assert.equal(hash(proof),digest);assert.equal(proof.schema,'poland-forced-ending-choice/v1');assert.equal(proof.status,'verified');
  assert.equal(proof.root,root);assert.equal(proof.parent,parent);assert.equal(proof.action,action);
  assert.equal(proof.state,state);assert.equal(proof.binding,binding);assert(['player1','player2','draw'].includes(proof.terminal.outcome));assert.deepEqual(proof.bounds,values(proof.terminal.outcome));
  assert(proof.steps.length&&proof.steps[0].action===action&&proof.steps.slice(1).every(s=>s.legal===1));
  if(receipt&&proof.steps[0].journal!==receipt)return null;
  const last=proof.steps.at(-1),prior=proof.steps.at(-2)?.journal??proof.parent;
  const replayTask=savedChoiceProgress(binding,root,prior,last.action,last.journal)?.task??null;
  return {id,digest,proof,replayTask};
}

export function forcedEndingLedger(graph){
  if(!fs.existsSync(folder))return [];
  const rows=new Map(graph.coverage.map(r=>[r.journal,r])),result=[];
  for(const name of fs.readdirSync(folder).filter(n=>/^[a-f0-9]{64}\.json$/.test(n)).sort()){
    const data=read(new URL(name,folder));
    if(data.root!==graph.root||data.binding!==graph.binding)continue;
    const row=rows.get(data.parent),a=row?.actions.find(opt=>opt.action===data.action);
    if(!row?.declaredLegalActions?.includes(data.action))continue;
    const saved=savedForcedEndingChoice(graph.root,graph.binding,row.journal,row.state,data.action,a?.outcomes[0]?.child);
    assert(saved&&name===saved.id+'.json');
    const {proof}=saved,exact=b=>Object.values(b).every(([lo,hi])=>lo===hi);
    result.push({parent:row.journal,action:data.action,hand:row.revision+1,receipt:proof.steps[0].journal,
      end:proof.steps.at(-1).hand,scores:proof.terminal.scores,outcome:proof.terminal.outcome,
      total:proof.steps[0].legal,graphExact:row.actions.filter(v=>exact(v.bounds)).length,
      replayTask:saved.replayTask,terminalReceipt:proof.steps.at(-1).journal,
      inGraphExact:!!a&&exact(a.bounds),file:'ending-tree/forced-choice-proofs/'+name});
  }
  return result;
}

export function publishEndingSubtreeChoices(graph,parent,subtree,checked,registered){
  const row=graph?.rows.get(parent);
  if(!row||!hasOriginalValueAudit(graph))return;
  assert.equal(subtree.menu.journal,parent);assert.equal(row.state,subtree.menu.state);
  assert.equal(subtree.menu.binding,graph.data.binding);
  for(const branch of subtree.branches??[]){
    if(checked.has(branch.action))continue;
    const recorded=row.actions.find(a=>a.action===branch.action);
    if(!forcedEndingTail(branch.child)){
      if(!recorded&&!registered.has(branch.action)){
        const receipt=knownOriginalTransition(parent,branch.action);assert(receipt);
        saveOriginalChoice(graph,receipt);registered.add(branch.action);
      }
      continue;
    }
    if(!recorded||!Object.values(recorded.bounds).every(([lo,hi])=>lo===hi)){
      const saved=savedForcedEndingChoice(graph.data.root,graph.data.binding,parent,row.state,branch.action);
      if(!saved||!saved.replayTask){
        const proof=verifyForcedEndingChoice(graph,parent,branch.action);
        if(proof.status!=='verified')continue;
        publishForcedEndingChoice(proof,graph);
      }
    }
    checked.add(branch.action);
  }
}

export function publishForcedEndingChoice(proof,graph=originalGraph()){
  assert.equal(proof.status,'verified');
  assert.equal(proof.root,graph.data.root);assert.equal(proof.binding,graph.data.binding);
  const receipts=proof.steps.map(step=>read(new URL(step.receipt,match)));
  const replay=saveOriginalChoice(graph,receipts.at(-1),null,receipts.slice(0,-1));
  fs.mkdirSync(folder,{recursive:true});
  const id=hash([proof.root,proof.parent,proof.action]),digest=hash(proof),url=file(id);
  if(fs.existsSync(url))assert.deepEqual(read(url),{...proof,digest});
  else writeJson(url,{...proof,digest},{flush:true});
  assert.equal(savedForcedEndingChoice(proof.root,proof.binding,proof.parent,proof.state,proof.action,proof.steps[0].journal).digest,digest);
  return {id,digest,replayTask:replay.task};
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const {values:args}=parseArgs({options:{parent:{type:'string'},action:{type:'string'},save:{type:'boolean'}}});
  const graph=originalGraph(),proof=verifyForcedEndingChoice(graph,args.parent,args.action);
  if(args.save&&proof.status==='verified'){
    const {id,digest,replayTask}=publishForcedEndingChoice(proof,graph);
    console.log(JSON.stringify({status:proof.status,id,digest,replayTask,steps:proof.steps.length,bounds:proof.bounds,terminal:proof.terminal}));
  }else console.log(JSON.stringify(proof));
}
