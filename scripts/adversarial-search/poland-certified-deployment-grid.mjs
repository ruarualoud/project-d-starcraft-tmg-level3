import {jointMemberInput} from './poland-joint-member-grid.mjs';
import {memberGridInput} from './poland-deployment-member-grid.mjs';
import {deploymentEndpointRegion,endpointAt,endpointGridPoint} from './poland-deployment-endpoints.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {inflateRawSync} from 'node:zlib';
import {verifiedEquippedStep} from './poland-equipped-history.mjs';
import {checkedEndingCheckpoint} from './poland-ending-live-edges.mjs';
import {formationGridRegions} from './poland-formation-grid.mjs';
import {formationKeys} from './poland-original-choice-key.mjs';
import {directory} from './poland-budget-root.mjs';
import {indexedOriginalReceipt} from './poland-original-graph-replay.mjs';
import {gridBoundary,insideGridBoundary} from './poland-grid-bound.mjs';
import {gridOrdinal,gridPoint,placementWindow,translateEntry} from './poland-deployment-grid.mjs';

const match=new URL('equipped-match/',directory),folder=new URL('original-deployment-boundaries/',match);
const read=file=>JSON.parse(fs.readFileSync(file));
export function certifiedGridBases(){
  if(!fs.existsSync(folder))return [];
  return fs.readdirSync(folder).filter(name=>/^[a-f0-9]{64}\.json$/.test(name)).sort().map(name=>name.slice(0,64));
}
export function checkedGridRootState(root,space){
  const r=verifiedEquippedStep(2).receipt,path=new URL('verified/positions/2.deflate',match);
  assert.equal(r.journalHash,root);assert.equal(r.postStateHash,space.stateHash);assert.equal(r.matchBindingHash,space.matchBindingHash);
  assert(checkedEndingCheckpoint(r,path));return JSON.parse(inflateRawSync(fs.readFileSync(path))).state;
}
export function certifiedGridLane(root,state,space,base){
  assert(/^[a-f0-9]{64}$/.test(base));
  const cert=read(new URL(base+'.json',folder)),r=indexedOriginalReceipt(root,cert.receipt);
  assert.equal(cert.root,root);assert.equal(cert.action,base);assert.equal(cert.binding,space.matchBindingHash);
  assert.equal(cert.menu,space.legalSpaceHash);assert.equal(r.preStateHash,space.stateHash);
  assert.equal(r.proposalHash,base);assert.equal(r.previousJournalHash,root);assert.equal(r.postStateHash,cert.post);
  const domain=space.parameterDomains.find(d=>d.domainId===r.proposal.domainId);
  assert.equal(domain.pieceId,cert.unit);const edge=domain.constraints.entrySegments.find(e=>e.segmentId===cert.entry);
  const window=placementWindow(domain,edge,r.proposal);
  const proof=gridBoundary(state,domain,edge,r.proposal,window,r);assert(proof);
  assert.equal(proof.digest,cert.proof);assert.equal(proof.window.total,cert.window);
  assert.equal(proof.inside.total,cert.remaining);assert.equal(proof.excluded,cert.excluded);
  assert(cert.checks.some(c=>c.inside&&c.accepted)&&cert.checks.some(c=>!c.inside));
  for(const c of cert.checks){assert.equal(insideGridBoundary(proof.inside,c),c.inside);assert(c.inside||!c.accepted);}
  return {domain,edge,base:r.proposal,proof,checks:cert.checks};
}
export function certifiedGridInput(lane,rank){
  const {domain,edge,base,proof}=lane;
  // Rank zero is the already accepted anchor. The clipped and raw ranks are both reversible.
  assert(Number.isSafeInteger(rank)&&rank>=1&&rank<proof.inside.total);
  const point=gridPoint(proof.inside,rank),raw=gridOrdinal(proof.window,point);
  assert.equal(gridOrdinal(proof.inside,point),rank);assert.deepEqual(gridPoint(proof.window,raw),point);
  const proposal=translateEntry(base,domain,edge,point);
  return {proposal,method:'certified_formation_grid',unit:domain.pieceId,entry:edge.segmentId,leader:proposal.parameters.leadingModelId,
    bounded:{base:proof.action,receipt:proof.receipt,proof:proof.digest,rank,raw,...point,total:proof.window.total,
      remaining:proof.inside.total,excluded:proof.excluded}};
}
export function nextCertifiedGrid(root,state,space,attempts){
  const used=new Map();
  for(const row of attempts.filter(r=>r.sampler===3)){
    const b=row.bounded,n=used.get(b.base)??0;assert.equal(b.rank,n+1);used.set(b.base,b.rank);
  }
  for(const base of certifiedGridBases().sort((a,b)=>(used.get(a)??0)-(used.get(b)??0)||a.localeCompare(b))){
    const lane=certifiedGridLane(root,state,space,base),rank=(used.get(base)??0)+1;
    if(rank<lane.proof.inside.total)return certifiedGridInput(lane,rank);
  }
  return null;
}
// Generate both proposals for the same leader input. A rejected probe also
// advances its own cursor so an interrupted two-shape comparison can resume.
export function pairedGridInput(lanes,index){
  assert(Number.isSafeInteger(index)&&index>=0);
  const [left,right]=lanes,keys=lanes.map(l=>formationKeys(l.base));
  assert(keys[0]&&keys[1]);assert.equal(keys[0].path,keys[1].path);assert.notEqual(keys[0].shape,keys[1].shape);
  const regions=formationGridRegions(left.proof,right.proof),sample=regions.examples[Math.floor(index/2)];
  if(!sample)return null;
  const side=index%2,{domain,edge,base,proof}=lanes[side];
  const {along,depth,region}=sample,point={along,depth};
  const proposals=lanes.map(l=>translateEntry(l.base,l.domain,l.edge,point));
  const translated=proposals.map(formationKeys);
  assert.equal(translated[0].path,translated[1].path);assert.notEqual(translated[0].shape,translated[1].shape);
  return {proposal:proposals[side],method:'paired_formation_grid',unit:domain.pieceId,entry:edge.segmentId,leader:base.parameters.leadingModelId,
    pairedGrid:{bases:lanes.map(l=>l.proof.action),proofs:lanes.map(l=>l.proof.digest),index,along,depth,region,retained:insideGridBoundary(proof.inside,point)}};
}
export function nextPairedGrid(root,state,space,attempts){
  const file=new URL('original-deployment-coverage.public.json',match);if(!fs.existsSync(file))return null;
  const catalog=read(file),done=new Set(certifiedGridBases());
  assert.equal(catalog.root,root);assert.equal(catalog.legalSpace,space.legalSpaceHash);
  const counts=new Map();
  for(const {pairedGrid:p} of attempts.filter(r=>r.sampler===5)){
    const key=p.bases.join('/'),n=counts.get(key)??0;assert.equal(p.index,n);counts.set(key,n+1);
  }
  const pairs=(catalog.formationPairs??[]).map(p=>[p.selected,p.reference].sort()).filter(ids=>ids.every(id=>done.has(id)));
  const completedInputs=ids=>counts.get(ids.join('/'))??0;
  // Complete the other formation at this point before moving to a fresh pair.
  pairs.sort((a,b)=>(completedInputs(b)%2)-(completedInputs(a)%2)||
    completedInputs(a)-completedInputs(b)||a.join('/').localeCompare(b.join('/')));
  for(const ids of pairs){
    const n=counts.get(ids.join('/'))??0;if(n>=6)continue;
    const q=pairedGridInput(ids.map(id=>certifiedGridLane(root,state,space,id)),n);
    if(q)return q;
  }
  return null;
}

export function nextGridCertificate({groupsOnly=false,coverage}={}){
  if(!coverage){
    const file=new URL('original-deployment-coverage.public.json',match);
    if(!fs.existsSync(file))return null;
    coverage=read(file);
  }
  const done=new Set(certifiedGridBases());
  const pending=a=>!done.has(a.action)&&a.proof?.excluded>0&&a.proof?.models?.length;
  const rows=coverage.rows.flatMap(g=>g.actions).filter(pending),ids=new Set(rows.map(a=>a.action));
  const pair=(coverage.formationPairs??[]).flatMap(p=>{
    if(done.has(p.selected)&&ids.has(p.reference))return [p.reference];
    if(done.has(p.reference)&&ids.has(p.selected))return [p.selected];
    return [];
  })[0];
  const groups=coverage.rows.filter(g=>!g.actions.some(a=>done.has(a.action))&&g.actions.some(pending));
  if(groupsOnly){
    const group=groups.find(g=>g.side==='left'||g.side==='right')??groups[0];
    return group?.actions.find(pending)?.action??null;
  }
  const fresh=groups[0]?.actions.find(pending)?.action;
  return (done.size%2===0?pair??fresh:fresh??pair)??rows[0]?.action??null;
}

export function endpointBudgetInput(lane,index){
  const {base,domain,edge,proof}=lane,r=deploymentEndpointRegion(domain,edge,proof);
  if(!r)return null;
  assert(Number.isSafeInteger(index)&&index>=0);
  const src=base.parameters,anchor=src.path.at(-1),ids=r.leaders;
  const rank=index<2?null:Math.floor((index-2)/ids.length);
  if(rank!==null&&rank>=r.retained)return null;
  const dest=rank===null?anchor:endpointGridPoint(r,rank);
  const horizontal=edge.side==='top'||edge.side==='bottom',along=horizontal?dest.xMilliInches:dest.yMilliInches;
  const entryAlong=rank===null?src.entryAlongEdgeMilliInches:Math.max(r.entryAlong[0],Math.min(r.entryAlong[1],along));
  const dx=dest.xMilliInches-anchor.xMilliInches,dy=dest.yMilliInches-anchor.yMilliInches;
  const tip={...anchor,xMilliInches:dest.xMilliInches,yMilliInches:dest.yMilliInches};
  const leader=ids[(ids.indexOf(src.leadingModelId)+(index<2?index:(index-2)%ids.length))%ids.length];
  const placements=src.placements.map(m=>({...m,modelId:m.modelId===leader?src.leadingModelId:m.modelId,
    xMilliInches:m.xMilliInches+dx,yMilliInches:m.yMilliInches+dy}));
  const path=[tip];
  if(rank===null){
    const tangent=index===0?160:-160,back=400;
    const mid={...tip,xMilliInches:tip.xMilliInches+(horizontal?tangent:edge.side==='left'?-back:back),
      yMilliInches:tip.yMilliInches+(horizontal?(edge.side==='bottom'?-back:back):tangent)};
    path.unshift(mid);
  }
  assert.equal(endpointAt(r,tip.xMilliInches,tip.yMilliInches),'needs_referee');
  const proposal={...base,parameters:{...src,leadingModelId:leader,entryAlongEdgeMilliInches:entryAlong,path,placements}};
  return {proposal,method:'all_formation_endpoint_grid',unit:r.unit,entry:r.entry,leader,
    endpointGrid:{base:proof.action,region:r.digest,index,rank,retained:r.retained,total:r.total}};
}

export function nextEndpointBudget(root,state,space,attempts){
  const coverage=read(new URL('original-deployment-coverage.public.json',match));assert.equal(coverage.root,root);
  assert.equal(coverage.legalSpace,space.legalSpaceHash);
  const past=new Map();
  for(const a of attempts.filter(t=>t.sampler===6)){
    const key=a.unit+'/'+a.entry,row=past.get(key)??{index:0,base:a.endpointGrid.base};
    assert.equal(row.base,a.endpointGrid.base);assert.equal(a.endpointGrid.index,row.index++);past.set(key,row);
  }
  const groups=coverage.rows.filter(g=>g.actions.some(a=>a.boundaryChecks)).map(g=>{
    const previous=past.get(g.unit+'/'+g.entry),first=g.actions.find(a=>a.boundaryChecks);
    return {base:previous?.base??first.action,index:previous?.index??0,leaders:1+first.formation.length,unit:g.unit,entry:g.entry};
  });
  groups.sort((a,b)=>Number(b.index===1||b.index===2)-Number(a.index===1||a.index===2)||a.index-b.index||b.leaders-a.leaders||a.unit.localeCompare(b.unit)||a.entry.localeCompare(b.entry));
  for(const g of groups){
    const q=endpointBudgetInput(certifiedGridLane(root,state,space,g.base),g.index);if(q)return q;
  }
  return null;
}

export function nextMemberGrid(root,state,space,attempts){
  const catalog=read(new URL('original-deployment-coverage.public.json',match));assert.equal(catalog.root,root);
  assert.equal(catalog.legalSpace,space.legalSpaceHash);
  const counts=new Map();
  for(const row of attempts.filter(row=>row.memberGrid)){
    const {base,member,rank}=row.memberGrid,key=base+'/'+member;
    assert.equal(rank,counts.get(key)??0);counts.set(key,rank+1);
  }
  const options=[];
  for(const group of catalog.rows){
    const action=group.actions.find(a=>a.boundaryChecks);
    if(!action?.formation?.length)continue;
    for(const pose of action.formation){
      const count=counts.get(action.action+'/'+pose.model)??0;
      options.push({base:action.action,member:pose.model,count,size:action.formation.length,entry:group.entry});
    }
  }
  options.sort((a,b)=>Number(b.count===1)-Number(a.count===1)||a.count-b.count||b.size-a.size||
    a.member.localeCompare(b.member)||a.entry.localeCompare(b.entry));
  const lanes=new Map();
  for(const o of options){
    if(!lanes.has(o.base))lanes.set(o.base,certifiedGridLane(root,state,space,o.base));
    const input=memberGridInput(lanes.get(o.base),o.member,o.count);if(input)return input;
  }
  return null;
}

export function nextJointMemberGrid(root,state,space,attempts){
  const catalog=read(new URL('original-deployment-coverage.public.json',match));
  assert.equal(catalog.root,root);assert.equal(catalog.legalSpace,space.legalSpaceHash);
  const counts=new Map(),key=(base,ids)=>JSON.stringify([base,...ids]);
  for(const {jointGrid:sample} of attempts.filter(a=>a.jointGrid)){
    const id=key(sample.base,sample.members),count=counts.get(id)??0;
    assert.equal(sample.index,count);counts.set(id,count+1);
  }
  const options=[];
  for(const group of catalog.rows)for(const base of group.actions.filter(a=>a.boundaryChecks)){
    const ids=base.formation.map(p=>p.model).sort();
    for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){
      const members=[ids[i],ids[j]],count=counts.get(key(base.action,members))??0;
      options.push({base:base.action,members,count,size:ids.length});
    }
  }
  // Follow an exchange with an independently ranked layout, then rotate pairs.
  options.sort((a,b)=>Number(b.count===1)-Number(a.count===1)||a.count-b.count||
    b.size-a.size||a.members.join('/').localeCompare(b.members.join('/'))||a.base.localeCompare(b.base));
  const lanes=new Map();
  for(const o of options){
    if(!lanes.has(o.base))lanes.set(o.base,certifiedGridLane(root,state,space,o.base));
    const input=jointMemberInput(lanes.get(o.base),o.members,o.count);if(input)return input;
  }
  return null;
}
