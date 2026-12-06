import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {pathToFileURL} from 'node:url';
import {search} from '../../../portable-search-kit/lib/search.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {read} from './poland-runtime.mjs';
import {writeJson,directory} from './poland-budget-root.mjs';
import {jobFolder} from './poland-budget.mjs';
import {readJob} from './fixed-budget-job.mjs';
import {goalOperators,rollKernel} from './poland-regress.mjs';

function baseline(rev,depth){
  const edges=[];
  for(let i=rev+1;i<=Math.min(240,rev+depth);i++)edges.push(read('steps/'+i+'.json').receipt);
  for(const mode of ['deployment','attack','late'])edges.push(...read(mode+'-branch-journal.json'));
  return edges;
}
function evaluate(binding,receipts,menus,ends,side,assumption,positions){
  const graph=new Map(),nodes=new Set([binding.root]);
  const goal=side+'-outright-win',cert=read('kit-late.public.json');
  const exact=side==='player1'?cert.interval:cert.opposingInterval;
  if(exact[0]===exact[1])ends.set(cert.root,exact[0]==='1/1'?side:(side==='player1'?'player2':'player1'));
  for(const r of receipts){
    nodes.add(r.postStateHash);
    if(!graph.has(r.preStateHash))graph.set(r.preStateHash,new Map());
    const actions=graph.get(r.preStateHash);
    if(!actions.has(r.proposalHash))actions.set(r.proposalHash,new Map());
    const outcomes=actions.get(r.proposalHash),roll=rollKernel(r),id=roll.outcomes[0]?.id;
    if(!id)continue;
    if(outcomes.has(id))assert.equal(outcomes.get(id).postStateHash,r.postStateHash);
    outcomes.set(id,r);
  }
  const targets=new Set([...ends].filter(([,v])=>v===side).map(([id])=>id));
  const host={goal,perspective:side,opponent:side==='player1'?'player2':'player1',version:hash([binding,side,receipts.map(r=>r.journalHash)]),
    openings:()=>[{id:'job-root',state:{ref:binding.root}}],
    terminal:s=>assumption?.state===s.ref?assumption.value:ends.has(s.ref)?Number(ends.get(s.ref)===side):null,
    owner:s=>menus.get(s.ref)?.side??graph.get(s.ref)?.values().next().value?.values().next().value?.applyingSeatKey??side,
    menu:s=>{const actions=[...(graph.get(s.ref)?.keys()??[])],menu=menus.get(s.ref);
      return {actions,complete:!!menu?.complete&&menu.expected.every(id=>actions.includes(id))};},
    chance:(s,a)=>{const seen=[...graph.get(s.ref).get(a).values()].map(rollKernel);
      return {total:seen[0]?.total??1,outcomes:seen.flatMap(k=>k.outcomes)};},
    apply:(s,a,o)=>{const r=graph.get(s.ref).get(a).get(o);return {state:{ref:r.postStateHash},event:r.eventsHash};},
    ...goalOperators(goal,targets,receipts)};
  const result=search(()=>({...host}),{depth:binding.request.depth,edgeBudget:Math.max(1,receipts.length*4),reverseBudget:Math.max(1,receipts.length*2)});
  const owner=host.owner({ref:binding.root}),choices=result.rootChoices;
  const fraction=s=>s.split('/').map(BigInt);
  const le=(x,y)=>{const [a,b]=fraction(x),[c,d]=fraction(y);return a*d<=c*b;};
  function bestKnown(ref,owner,actions){
    return actions.filter(c=>c.action!=='@unlisted'&&actions.every(other=>other===c||
      (owner===side?le(other.interval[1],c.interval[0]):le(c.interval[1],other.interval[0]))))
      .map(c=>{const r=graph.get(ref)?.get(c.action)?.values().next().value;
        const parameters=r?.proposal?.parameters,point=parameters?.path?.at(-1);
        return {action:c.action,type:r?.action.actionType,actor:r?.action.pieceId??null,first:r?.action.chosenFirstActorSideKey??null,
          target:parameters?.targetUnitId??null,point:point?[point.xMilliInches/1000,point.yMilliInches/1000]:null};});
  }
  const best=bestKnown(binding.root,owner,choices);
  if(positions){
    const native=new Map([...nodes].map(ref=>[hash({ref}),ref]));
    const refs=new Map([[result.root,binding.root]]);
    for(const t of result.transitions){
      assert.ok(native.has(t.beforeHash)&&native.has(t.afterHash),'Search transition lacks a native state');
      refs.set(t.from,native.get(t.beforeHash));
      if(t.to!=='@unknown')refs.set(t.to,native.get(t.afterHash));
    }
    function put(ref,value){
      if(Object.hasOwn(positions,ref))assert.deepEqual(positions[ref],value,'Inconsistent state bound');
      else positions[ref]=value;
    }
    for(const row of result.policy){
      const ref=refs.get(row.state);assert.ok(ref,'Unbound policy value');
      const maximize=row.owner===side;
      const interval=[0,1].map(i=>row.actions.map(a=>a.interval[i]).reduce((a,b)=>(maximize?le(b,a):le(a,b))?a:b));
      put(ref,{interval,owner:row.owner,best:bestKnown(ref,row.owner,row.actions),actions:row.actions});
    }
    for(const ref of refs.values())if(ends.has(ref)){
      const value=ends.get(ref)===side?'1/1':'0/1';
      put(ref,{interval:[value,value],owner:null,best:[]});
    }
    assert.deepEqual(positions[binding.root]?.interval??['0/1','1/1'],result.interval);
  }
  return {interval:result.interval,exact:result.knownValue,expanded:result.transitions.length,
    gaps:Object.fromEntries([...new Set(result.unresolved.map(g=>g.reason))].map(k=>[k,result.unresolved.filter(g=>g.reason===k).length])),
    rootChoices:result.rootChoices,provedRootChoices:best,rootOwner:owner,reverseLinks:result.reverse.links.length,witnessSteps:result.verifiedWitness?.length??null};
}
function report(id){
  const {binding,edges,lanes}=readJob(jobFolder(id)),{request}=binding;
  const probeFile=path.join(jobFolder(id),'challenges.sqlite');
  let probes=[];
  if(fs.existsSync(probeFile)){
    const db=new DatabaseSync(probeFile,{readOnly:true});try{
      const meta=db.prepare('SELECT binding FROM meta').get();assert.equal(meta.binding,JSON.stringify(binding));
      probes=db.prepare('SELECT receipt,summary FROM probe ORDER BY id').all().map(x=>({receipt:JSON.parse(x.receipt),summary:JSON.parse(x.summary)}));
    }finally{db.close();}
  }
  const prior=baseline(request.rootRevision,request.depth),priorSignatures=new Set(prior.map(r=>r.journalHash));
  const semantic=r=>[r.preStateHash,r.proposalHash,r.postStateHash].join('/');
  const priorEdges=new Set(prior.map(semantic)),seen=new Set(edges.map(e=>semantic(e.receipt)));
  const journals=[...edges.map(e=>e.receipt),...probes.map(p=>p.receipt)];
  for(const p of probes)seen.add(semantic(p.receipt));
  const menus=new Map(edges.map(e=>[e.receipt.preStateHash,e.menu]));
  const main=read('match.public.json'),priorEnds=new Map([[main.finalHash,main.winner]]);
  const ends=new Map(priorEnds),byId=new Map(edges.map(e=>[e.id,e]));
  for(const {receipt:r,summary:s} of probes){
    assert.equal(r.postStateHash,s.hash);assert.equal(r.preStateHash,s.from);
    assert.equal(hash(r.events),r.eventsHash);
    if(s.terminal)ends.set(s.hash,s.winner??'draw');
  }
  for(const lane of lanes){
    let parent=binding.rootJournal,ref=binding.root;
    for(const step of lane.trace){
      const {receipt:r}=byId.get(step.edge);
      assert.equal(r.previousJournalHash,parent);assert.equal(r.preStateHash,ref);assert.equal(r.postStateHash,step.hash);
      assert.equal(r.applyingSeatKey,step.side);assert.equal(hash(r.events),r.eventsHash);
      parent=r.journalHash;ref=r.postStateHash;
      if(step.terminal)ends.set(ref,step.winner??'draw');
    }
  }
  const positions={},before={},after={},combined=[...prior,...journals.filter(r=>!priorSignatures.has(r.journalHash))];
  for(const side of ['player1','player2']){
    before[side]=evaluate(binding,prior,new Map(),new Map(priorEnds),side);
    after[side]=evaluate(binding,combined,menus,new Map(ends),side,undefined,side==='player1'?positions:null);
  }
  const byState=new Map();
  for(const r of journals){
    if(!byState.has(r.preStateHash))byState.set(r.preStateHash,new Set());
    byState.get(r.preStateHash).add(r.proposalHash);}
  const decisions=[...menus].map(([state,m])=>({state,seat:m.side,finite:m.finite,parameterDomains:m.domains,
    tried:byState.get(state).size,remaining:!m.complete||!m.expected.every(a=>byState.get(state).has(a))}));
  const width=pair=>{const [lo,hi]=pair.map(f=>{const [n,d]=f.split('/').map(Number);return n/d;});return hi-lo;};
  const parentByState=new Map(edges.map(e=>[e.receipt.preStateHash,e.receipt]));
  const baseWidth=width(after[request.goal].interval);
  const priority=decisions.filter(d=>d.remaining).map(d=>{
    const parent=parentByState.get(d.state);
    const possible=[0,1].map(value=>evaluate(binding,combined,menus,new Map(ends),request.goal,{state:d.state,value}).interval);
    return {state:d.state,parentJournal:parent.previousJournalHash,rev:parent.preStateRevision,seat:d.seat,possible,
      potential:Math.max(0,...possible.map(v=>baseWidth-width(v)))};
  }).sort((a,b)=>b.potential-a.potential||a.rev-b.rev||a.state.localeCompare(b.state));
  const completed=lanes.filter(l=>l.status==='terminal');
  const rounds=fs.readdirSync(jobFolder(id)).filter(f=>/^run-\d+\.json$/.test(f))
    .map(f=>JSON.parse(fs.readFileSync(path.join(jobFolder(id),f)))).sort((a,b)=>a.edgeLimit-b.edgeLimit);
  const coverage={receipts:journals.length,portfolioReceipts:edges.length,challengeReceipts:probes.length,distinctTransitions:seen.size,newComparedToBaseline:[...seen].filter(k=>!priorEdges.has(k)).length,
    laneSteps:lanes.reduce((n,l)=>n+l.depth,0),finished:completed.length,decisions:decisions.length,openMenus:decisions.filter(d=>d.remaining).length};
  const publicLanes=lanes.map(l=>({...l,trace:l.trace.map(({point,...step})=>{
    const selection=byId.get(step.edge).receipt.proposal.parameters?.casualtySelectionHash;
    const type=selection&&step.events.includes('ranged_defender_casualty_selection_resolved')?'choose_defender_casualties':step.type;
    return {...step,type,point:point?[point.xMilliInches/1000,point.yMilliInches/1000]:null};
  })}));
  const report={schema:'fixed-budget-result/v1',id,binding,rounds,before,after,coverage,decisions,priority,positions,
    probes:probes.map(p=>p.summary),lanes:publicLanes,trainingTruth:false};
  writeJson(pathToFileURL(path.join(jobFolder(id),'report.public.json')),report);
  // These references locate a future acting-seat projection. They contain neither the board nor training labels.
  const refs=journals.map(r=>({match:binding.matchBinding,root:binding.root,actingSeat:r.applyingSeatKey,
    before:r.preStateHash,action:r.proposalHash,receipt:r.journalHash,reviewStatus:'raw',trainingTruth:false}));
  writeJson(pathToFileURL(path.join(jobFolder(id),'candidate-refs.json')),refs);
  return report;
}
const jobs=process.argv.slice(2);assert.ok(jobs.length&&new Set(jobs).size===jobs.length);
const reports=jobs.map(report);
const chance=new URL('chance-57.public.json',directory);
const data={schema:'fixed-budget-board/v1',opening:read('match.public.json').initialHash,reports,
  dice:fs.existsSync(chance)?JSON.parse(fs.readFileSync(chance)):null};
const target=new URL('../../apps/starcraft-tmg-battle-lab/search-budget-data.js',import.meta.url);
const temp=new URL(target.href+'.'+process.pid+'.tmp');
fs.writeFileSync(temp,'globalThis.fixedBudgetResults='+JSON.stringify(data).replaceAll('<','\\u003c')+';\n');
fs.renameSync(temp,target);
console.log(reports.map(r=>[r.id,r.coverage,r.after.player1.interval]));
