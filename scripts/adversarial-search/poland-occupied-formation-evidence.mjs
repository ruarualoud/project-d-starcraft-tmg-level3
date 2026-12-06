import fs from 'node:fs';
import assert from 'node:assert/strict';
import {directory} from './poland-budget-root.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {originalGraph,hasOriginalValueAudit} from './poland-original-graph-replay.mjs';
import {compareOriginalReplyLines,originalLineIdle} from './poland-opening-reply-requests.mjs';
import {originalChoiceRequest,originalChoiceStatus} from './poland-original-choice-requests.mjs';

export function occupiedFormationFile(root,tasks,hand){
  const id=hash(['occupied-formation-comparison-v1',root,[...tasks].sort(),hand]);
  return new URL('equipped-match/occupied-formations/'+id+'.json',directory);
}
export function occupiedFormationEvidence(comparison){
  const diff=comparison?.difference;
  if(!diff?.comparable)return null;
  const f=occupiedFormationFile(comparison.root,comparison.tasks,diff.hand);
  if(!fs.existsSync(f))return null;
  const {digest,...s}=JSON.parse(fs.readFileSync(f));
  assert.equal(hash(s),digest);assert.equal(s.root,comparison.root);assert.equal(s.binding,comparison.binding);
  assert.equal(s.hand,diff.hand);assert.equal(s.lines.length,2);
  const lines=comparison.tasks.map((task,i)=>{
    const x=s.lines.find(l=>l.task===task),g=x.grid,{digest,...body}=g;
    const file=new URL('equipped-match/original-score-lines/'+task+'/'+s.hand+'.json',directory);
    const {receipt}=JSON.parse(fs.readFileSync(file));
    assert.equal(hash(body),digest);assert.equal(g.parent,receipt.previousJournalHash);
    assert.equal(receipt.preStateHash,diff.actions[i].before);assert.equal(receipt.journalHash,diff.actions[i].journal);
    assert.equal(g.receipt,receipt.journalHash);
    assert.equal(g.action,diff.actions[i].hash);assert.equal(g.binding,comparison.binding);
    return {task,parent:g.parent,unit:g.unit,entry:g.entry,window:g.window.total,
      boardExcluded:g.boardExcluded,collisionExcluded:g.collisionExcluded,remaining:g.remaining,slice:g.slice};
  });
  const graph=originalGraph(),audited=hasOriginalValueAudit(graph);assert.equal(graph.data.root,s.root);
  const probes=s.probes.map(p=>({along:p.along,depth:p.depth,results:lines.map((l,i)=>{
    const a=p.results.find(x=>x.source===l.task);if(!a)return null;
    if(a.status!=='verified'){assert(a.independentlyChecked&&a.status==='rejected');return a;}
    const req=originalChoiceRequest(a.task),r=req.receipt,params=r.proposal.parameters;
    assert.equal(req.root,s.root);assert.equal(r.previousJournalHash,l.parent);assert.equal(r.journalHash,a.receipt);
    assert.equal(r.proposalHash,a.action);assert.equal(r.matchBindingHash,s.binding);
    assert.equal(params.entryAlongEdgeMilliInches,p.along);assert.equal(r.postStateRevision,s.hand);
    const node=graph.rows.get(l.parent),move=node?.actions.find(x=>x.action===a.action&&x.outcomes.some(o=>o.weight>0&&o.child===a.receipt));
    return {...a,point:params.path.at(-1),members:params.placements,progress:originalChoiceStatus(req),
      before:audited&&node?node.bounds:null,originalBounds:audited?node?.actions.find(x=>x.action===diff.actions[i].hash)?.bounds??null:null,
      bounds:audited&&move?move.bounds:null,bestFor:audited&&move?move.bestFor??[]:[]};
  })}));
  return {hand:s.hand,depth:s.depth,lines,common:s.common,probes,complete:s.complete};
}

export function occupiedFormationRequests(){
  const folder=new URL('equipped-match/occupied-formations/',directory);
  if(!fs.existsSync(folder))return [];
  const byTask=new Map();
  for(const name of fs.readdirSync(folder).filter(n=>/^[a-f0-9]{64}\.json$/.test(n)).sort()){
    const file=new URL(name,folder);
    const saved=JSON.parse(fs.readFileSync(file)),tasks=saved.lines.map(l=>l.task);
    assert.equal(occupiedFormationFile(saved.root,tasks,saved.hand).href,file.href);
    const comparison=compareOriginalReplyLines({root:saved.root,tasks});
    const evidence=occupiedFormationEvidence(comparison);
    assert.equal(evidence?.hand,saved.hand);
    for(const probe of evidence.probes){
      const verified=probe.results.filter(r=>r?.status==='verified');
      if(verified.length===2)assert.equal(verified[0].action,verified[1].action);
      for(const r of verified){
        const entry=byTask.get(r.task)??{...originalChoiceRequest(r.task),formationSources:[]};
        entry.formationSources=[...new Set([...entry.formationSources,...tasks])].sort();
        byTask.set(r.task,entry);
      }
    }
  }
  return [...byTask.values()];
}

export function nextOccupiedFormationLine(requests,unavailable=new Set()){
  const ready=[];
  for(const req of requests){
    if(unavailable.has(req.task))continue;
    const progress=originalChoiceStatus(req);
    if(!['queued','waiting_for_budget'].includes(progress.status))continue;
    if(progress.recovery?.latestReceipt>progress.recovery?.verifiedThrough)continue;
    const first=req.receipt.postStateRevision;
    ready.push({task:req.task,advanced:(progress.revision??first)-first,status:progress.status});
  }
  ready.sort((a,b)=>a.advanced-b.advanced||a.task.localeCompare(b.task));
  return ready.find(r=>originalLineIdle(r.task));
}
