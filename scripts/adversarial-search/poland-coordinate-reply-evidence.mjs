import fs from 'node:fs';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {directory} from './poland-budget-root.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {originalGraph,describeOriginalAction,hasOriginalValueAudit,indexedOriginalReceipt} from './poland-original-graph-replay.mjs';
import {originalChoiceRequest,originalChoiceStatus} from './poland-original-choice-requests.mjs';
import {openingReplyInput,signedEdge} from './poland-original-opening-replies.mjs';
import {coordinateReplyInputs} from './poland-coordinate-reply-inputs.mjs';
import {coordinateBudgetStatus,coordinateTrials,deploymentModelPoses} from './poland-coordinate-budget.mjs';
import {formationKeys} from './poland-original-choice-key.mjs';
import {openingReplyRoots} from './poland-original-spatial-budget.mjs';
import {availablePolandWriter} from './poland-opening-reply-requests.mjs';
import {savedDecisionSpace} from './poland-decision-space.mjs';

const folder=new URL('equipped-match/coordinate-replies/',directory);
const spaces=fileURLToPath(new URL('deployment-to-outcome/',directory));
const hex=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
const unknown={player1:['0/1','1/1'],player2:['0/1','1/1']};
// Pair successive distinct scan locations for the same card, unit and payment.
export function nextCoordinateReplyBudget(){
  let next=null;
  for(const site of openingReplyRoots()){
    const trials=coordinateTrials(site.placement);if(trials.length<2||site.prefix.length!==2)continue;
    const menu=savedDecisionSpace(spaces,site.placement);if(!menu)continue;
    const scans=new Set(menu.space.parameterDomains.filter(d=>d.effectKind==='detection_indicator'&&
      d.actionType==='resolve_battlefield_asset_ability').map(d=>d.domainId));
    const groups=new Map();
    for(const t of trials){
      const proposal=JSON.parse(t.proposal),p=proposal.parameters;if(!scans.has(proposal.domainId)||!p?.coordinate)continue;
      const key=hash([proposal.domainId,p.activeUnitId,p.paymentCardInstanceIds]),last=groups.get(key),point=hash(p.coordinate);
      if(last?.point===point)continue;
      groups.set(key,{task:t.task,point});if(!last)continue;
      const tasks=[last.task,t.task].sort(),dir=new URL(hash(tasks)+'/',folder);
      if(!availablePolandWriter(new URL('writer.sqlite',dir)))continue;
      const file=new URL('comparison.public.json',dir),q=fs.existsSync(file)?JSON.parse(fs.readFileSync(file)):null;
      if(q){assert.equal(q.root,site.root);assert.equal(q.placement,site.placement);assert.deepEqual(q.tasks,tasks);}
      const b=q?.branches[tasks[0]],replyMenu=b?savedDecisionSpace(spaces,b.parent):null;
      const expected=new Set(coordinateReplyInputs(site,replyMenu?.space).map(a=>a.input));
      const tried=tasks.reduce((n,id)=>n+new Set((q?.branches[id]?.attempts??[]).filter(r=>expected.has(r.input)).map(r=>r.input)).size,0);
      if(tried<2*expected.size&&(!next||tried>next.tried))next={tasks,tried};
    }
  }
  return next;
}
export function nextCoordinateReplyDepth(graph=originalGraph(),preferDeep=false){
  if(!graph||!fs.existsSync(folder))return null;
  const choices=[],status=new Map();
  function line(id){
    if(!status.has(id))status.set(id,originalChoiceStatus(originalChoiceRequest(id)));
    return status.get(id);
  }
  for(const id of fs.readdirSync(folder).filter(hex)){
    const file=new URL(id+'/comparison.public.json',folder);if(!fs.existsSync(file))continue;
    const q=JSON.parse(fs.readFileSync(file));assert.equal(q.root,graph.data.root);assert.equal(q.binding,graph.data.binding);assert.equal(hash(q.tasks),id);
    const [a,b]=q.tasks.map(task=>q.branches[task]);if(!a||!b)continue;
    const right=new Map(b.attempts.filter(r=>r.status==='verified').map(r=>[r.input,r]));
    for(const x of a.attempts){
      const y=right.get(x.input);if(x.status!=='verified'||!y)continue;
      const tasks=[x.task,y.task],heads=tasks.map(line);
      if(heads.some(s=>!['queued','waiting_for_budget','terminal'].includes(s.status))||heads.every(s=>s.status==='terminal'))continue;
      const open=heads.filter(s=>s.status!=='terminal');
      if(open.some(s=>s.recovery?.latestReceipt>s.recovery?.verifiedThrough))continue;
      choices.push({tasks,hand:Math.min(...open.map(s=>s.revision??a.hand)),terminalPeer:open.length===1,input:x.input});
    }
  }
  choices.sort((a,b)=>Number(b.terminalPeer)-Number(a.terminalPeer)||(preferDeep?b.hand-a.hand:a.hand-b.hand)||
    a.input.localeCompare(b.input)||a.tasks[0].localeCompare(b.tasks[0]));
  return choices[0]??null;
}
export function coordinateReplyComparisons({root,parent},graph=originalGraph()){
  if(!hex(parent)||root!==graph?.data.root||!graph.rows.has(parent))return null;
  const pairs=[];
  for(const id of fs.existsSync(folder)?fs.readdirSync(folder).filter(hex):[]){
    const file=new URL(id+'/comparison.public.json',folder);if(!fs.existsSync(file))continue;
    const q=JSON.parse(fs.readFileSync(file));
    if(q.placement!==parent||q.root!==root||Object.keys(q.branches).length!==2)continue;
    assert.equal(q.binding,graph.data.binding);assert.equal(hash(q.tasks),id);
    const inputs=new Map();let firstSpace;
    const lines=q.tasks.map((task,side)=>{
      const b=q.branches[task],start=originalChoiceRequest(task),end=originalChoiceRequest(b.handoffTask);
      assert.equal(start.root,root);assert.equal(start.receipt.previousJournalHash,parent);assert.equal(b.start,start.receipt.journalHash);
      assert.equal(start.receipt.preStateHash,graph.rows.get(parent).state);assert.equal(end.root,root);
      signedEdge(end.receipt,start.receipt);assert.equal(end.receipt.action.actionType,'finish_activation');assert.equal(end.receipt.journalHash,b.parent);
      assert.equal(end.receipt.postStateHash,b.state);assert.deepEqual(start.receipt.proposal.parameters.coordinate,b.coordinate);
      const {space}=savedDecisionSpace(spaces,b.parent);assert.equal(space.matchBindingHash,q.binding);assert.equal(space.stateHash,b.state);
      assert.equal(space.legalSpaceHash,b.menu);assert.equal(space.sideKey,b.side);assert.notEqual(space.sideKey,start.receipt.applyingSeatKey);
      firstSpace??=space;
      for(const a of b.attempts){
        if(!inputs.has(a.input))inputs.set(a.input,{input:a.input,unit:a.unit,kind:a.kind,outcomes:[null,null]});
        const input=inputs.get(a.input);
        if(a.generated){
          assert.equal(a.proposal.kind,'parameterized');assert.equal(hash(a.proposal),a.input);
          if(input.parameters)assert.deepEqual(a.proposal.parameters,input.parameters);else input.parameters=a.proposal.parameters;
        }
        assert.equal(input.kind,a.kind);assert.equal(input.unit,a.unit);assert(!input.outcomes[side]);
        if(a.status!=='verified'){input.outcomes[side]={status:a.status,reason:a.reason??null};continue;}
        const req=originalChoiceRequest(a.task),r=req.receipt;assert.equal(req.root,root);signedEdge(r,end.receipt);
        assert.equal(r.journalHash,a.receipt);assert.equal(r.postStateHash,a.state);assert.equal(r.applyingSeatKey,space.sideKey);
        assert.equal(r.legalSpaceHash,space.legalSpaceHash);assert.equal(a.generated?r.proposalHash:openingReplyInput(r),a.input);
        assert.equal(r.action.actionType,a.kind);assert.equal(r.action.pieceId??null,a.unit);
        const params=r.proposal.parameters??{};if(input.parameters)assert.deepEqual(input.parameters,params);else input.parameters=params;
        const edge=graph.rows.get(b.parent)?.actions.find(x=>x.action===r.proposalHash);
        const head=originalChoiceStatus(req);
        input.outcomes[side]={status:'verified',task:req.task,receipt:r.journalHash,bounds:edge?.bounds??unknown,
          ...(head.revision?{continuation:{hand:head.revision,journal:head.journal,status:head.status}}:{})};
      }
      return {task,point:[b.coordinate.xMilliInches/1000,b.coordinate.yMilliInches/1000],ability:describeOriginalAction(start.receipt).ability,
        hand:b.hand,side:space.sideKey,parent:b.parent,job:b.handoffTask,finite:space.finiteActions.length,domains:space.parameterDomains.length};
    });
    const rows=[...inputs.values()],common=rows.filter(r=>r.outcomes.every(o=>o?.status==='verified')).length;
    const site=openingReplyRoots().find(s=>s.placement===parent);
    assert(site);
    const candidates=coordinateReplyInputs(site,firstSpace);
    const planned=new Set(candidates.map(c=>c.input));
    const attempted=rows.filter(r=>planned.has(r.input)).reduce((n,r)=>n+r.outcomes.filter(Boolean).length,0);
    const units=[...new Set(firstSpace.parameterDomains.filter(d=>d.actionType==='deploy').map(d=>d.pieceId))].sort();
    const commonUnits=[...new Set(rows.filter(r=>r.kind==='deploy'&&r.outcomes.every(o=>o?.status==='verified')).map(r=>r.unit))].sort();
    pairs.push({id,lines,inputs:rows,common,budget:{candidates:planned.size,attempted,total:2*planned.size,units,commonUnits}});

  }
  return {root,parent,pairs};
}

export function formationRelocations({root,placements},graph=originalGraph()){
  if(root!==graph?.data.root||!Array.isArray(placements)||placements.length!==2||
     !placements.every(hex)||placements[0]===placements[1])return null;
  const seeds=placements.map(id=>indexedOriginalReceipt(root,id));
  if(seeds.some(r=>r?.previousJournalHash!==root||r.action.actionType!=='deploy'))return null;
  const shapes=seeds.map(r=>formationKeys(r.proposal));
  if(!shapes[0]||!shapes[1]||shapes[0].path!==shapes[1].path||shapes[0].shape===shapes[1].shape)return null;
  const verified=hasOriginalValueAudit(graph);
  const moves=new Map();
  const counts=seeds.map((seed,i)=>{
    const parent=seed.journalHash,start=seed.proposal.parameters;
    const positions=deploymentModelPoses(start);
    const samples=coordinateTrials(parent,'relocation'),menu=samples.length?savedDecisionSpace(spaces,parent).space:null;
    for(const t of samples){
      const q=originalChoiceRequest(t.task),r=q.receipt;assert.equal(q.root,root);signedEdge(r,seed);
      assert.equal(r.legalSpaceHash,menu.legalSpaceHash);assert.equal(menu.stateHash,seed.postStateHash);
      assert.equal(r.action.pieceId,seed.action.pieceId);assert.deepEqual(r.proposal,JSON.parse(t.proposal));
      const d=menu.parameterDomains.find(d=>d.domainId===r.proposal.domainId);assert(d?.effectKind==='extra_move');
      const {placements:poses,...path}=r.proposal.parameters;
      assert.deepEqual(poses.map(m=>m.modelId).sort(),[...positions.keys()].sort());
      const offsets=poses.map(m=>{
        const {xMilliInches:x,yMilliInches:y,...to}=m;
        const {xMilliInches:px,yMilliInches:py,modelId,...from}=positions.get(m.modelId);
        return {from,to,dx:x-px,dy:y-py};
      }).sort((a,b)=>a.to.modelId.localeCompare(b.to.modelId));
      const rule=[d.definitionId,d.sourceInstanceId,d.sourceFeatureHash,d.constraints?.sourceRouteHash??null,d.actionType,d.parameterKind,d.effectKind,r.action.executorId,r.action.executorVersion];
      const key=hash([r.matchBindingHash,r.preGameClock,r.applyingSeatKey,r.action.pieceId,rule,path,offsets]);
      const row=moves.get(key)??{ability:d.abilityName,source:d.sourceInstanceId,path:path.path,options:[null,null]};
      const edge=graph.rows.get(parent)?.actions.find(a=>a.action===r.proposalHash);
      const option={task:t.task,receipt:r.journalHash,bounds:verified&&edge?edge.bounds:unknown};
      if(row.options[i])assert.deepEqual(row.options[i],option);else row.options[i]=option;
      moves.set(key,row);
    }
    return coordinateBudgetStatus(parent,'relocation');
  });
  return {root,binding:graph.data.binding,placements,counts,matches:[...moves.values()].filter(m=>m.options.every(Boolean))};
}
