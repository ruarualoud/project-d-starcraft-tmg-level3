import {tableOpeningReplies} from './poland-table-opening-replies.mjs';
import {replyTask,originalReplyRequest} from './poland-opening-reply-requests.mjs';
import {openingReplyInput} from './poland-original-opening-replies.mjs';
import {jointMemberRegions,jointMemberVerdict} from './poland-joint-member-grid.mjs';
import {readJointMemberProof} from './poland-audit-joint-member-grid.mjs';
import {memberBoundaryWitnesses} from './poland-audit-member-grid.mjs';
import {memberRegion,memberCounts,memberVerdict} from './poland-deployment-member-grid.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {inflateRawSync} from 'node:zlib';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {directory} from './poland-budget-root.mjs';
import {savedDecisionSpace} from './poland-decision-space.mjs';
import {placementWindow,translateEntry} from './poland-deployment-grid.mjs';
import {endpointAtlas} from './poland-audit-deployment-endpoints.mjs';
import {endpointAt} from './poland-deployment-endpoints.mjs';
import {gridBoundary} from './poland-grid-bound.mjs';
import {deepestOriginalDescendants,describeOriginalAction,indexedOriginalReceipt,originalGraph,hasOriginalValueAudit} from './poland-original-graph-replay.mjs';
import {certifiedGridBases,certifiedGridLane,checkedGridRootState} from './poland-certified-deployment-grid.mjs';
import {formationGridRegions} from './poland-formation-grid.mjs';
import {formationKeys} from './poland-original-choice-key.mjs';
import {savedChoiceProgress} from './poland-original-choice-requests.mjs';
import {verifiedEquippedStep} from './poland-equipped-history.mjs';
import {checkedEndingCheckpoint} from './poland-ending-live-edges.mjs';

const match=new URL('equipped-match/',directory);
function endpointView(atlas,unit,entry,point,domain){
  if(!atlas)return null;
  const matches=atlas.rows.filter(({region:r})=>r.unit===unit&&r.entry===entry&&(!domain||r.domain===domain));
  if(matches.length!==1)return null;
  const {region,witnesses,checks}=matches[0];
  return {region,witnesses:witnesses.length,checks,point,
    classification:endpointAt(region,...point),atlas:atlas.digest};
}
export function deploymentEndpointAt(root,unit,entry,point){
  const file=new URL('original-deployment-coverage.public.json',match);
  if(!fs.existsSync(file))return null;
  const catalog=JSON.parse(fs.readFileSync(file));if(catalog.root!==root)return null;
  return endpointView(endpointAtlas(catalog),unit,entry,point);
}

// This endpoint evaluates the displayed final model centers. Native still
// validates the complete path, elevations, terrain and remaining action input.
const memberLanes=new Map();

function matchingJointMove(node,action,receipt){
  return node?.actions.find(a=>a.action===action&&a.outcomes.some(e=>e.child===receipt&&e.weight>0));
}
function jointOpponentView(catalog,sample,auditedGraph){
  if(!sample.receipt)return null;
  const src=new URL('original-table-deployment/'+sample.action+'.json',match);
  const deploy=JSON.parse(fs.readFileSync(src));assert.equal(deploy.journalHash,sample.receipt);
  const [line]=tableOpeningReplies(catalog.binding,catalog.root,[{receipt:deploy}],{entryCoverage:true}),group=line?.group;
  if(!group)return line?.own?{own:line.own,pending:true}:null;
  const parent=auditedGraph?.rows.get(group.parent),responses=[];
  for(const m of group.replies){
    const r=m.receipt,task=replyTask(catalog.binding,catalog.root,sample.receipt,r.journalHash);
    if(!fs.existsSync(new URL('original-reply-requests/'+task+'.json',match)))continue;
    const saved=originalReplyRequest(task);assert.equal(saved.reply,r.journalHash);assert.equal(saved.placement,deploy.journalHash);
    const a=matchingJointMove(parent,r.proposalHash,r.journalHash),end=r.proposal.parameters?.path?.at(-1);
    responses.push({action:r.proposalHash,journal:r.journalHash,task,input:openingReplyInput(r),kind:r.action.actionType,
      unit:r.action.pieceId??null,point:end?[end.xMilliInches/1000,end.yMilliInches/1000]:null,bounds:a?.bounds??null,bestFor:a?.bestFor??[]});
  }
  return {hand:group.prefix.at(-1).postStateRevision+1,side:group.side,own:line.own,finish:line.finish?.journalHash??null,
    finite:group.finite,domains:group.domains,parent:group.parent,beforeStep:group.prefix.length,coverage:group.entryCoverage,responses};
}

export function deploymentMemberAt(request){
  if(!request||!Array.isArray(request.placements)||request.placements.length<1||request.placements.length>8)return null;
  const file=new URL('original-deployment-coverage.public.json',match);
  if(!fs.existsSync(file))return null;
  const catalog=JSON.parse(fs.readFileSync(file));
  if(catalog.root!==request.root)return null;
  const group=catalog.rows.find(g=>g.unit===request.unit&&g.entry===request.entry);
  const openingIndex=new URL('original-table-deployment/index.public.json',match);
  let sampled=null;
  if(request.partner&&request.action&&fs.existsSync(openingIndex)){
    const index=JSON.parse(fs.readFileSync(openingIndex));assert.equal(index.parent,catalog.root);assert.equal(index.binding,catalog.binding);
    const members=[request.member,request.partner].sort();
    sampled=index.autonomous?.attempts.find(s=>s.receipt&&s.action===request.action&&s.jointGrid?.members.every((m,i)=>m===members[i]));
  }
  const selectedBase=sampled?.jointGrid.base??request.action;
  const source=group?.actions.find(a=>a.action===selectedBase&&a.boundaryChecks)??group?.actions.find(a=>a.boundaryChecks);if(!source)return null;
  const key=[catalog.root,catalog.state,catalog.legalSpace,source.proof.digest].join('/');
  let lane=memberLanes.get(key);
  if(!lane){
    const saved=savedDecisionSpace(fileURLToPath(new URL('deployment-to-outcome/',directory)),catalog.root);
    assert.equal(saved.space.legalSpaceHash,catalog.legalSpace);assert.equal(saved.space.stateHash,catalog.state);
    lane=certifiedGridLane(catalog.root,checkedGridRootState(catalog.root,saved.space),saved.space,source.action);
    assert.equal(lane.proof.digest,source.proof.digest);
    if(memberLanes.size>=64)memberLanes.clear();
    memberLanes.set(key,lane);
  }
  const {center,leader,placements,member}=request,ids=lane.domain.constraints.modelProfiles.map(m=>m.modelId);
  const pointOK=pt=>Array.isArray(pt)&&pt.length===2&&pt.every(v=>Number.isSafeInteger(v)&&Math.abs(v)<=100000);
  if(!pointOK(center)||!ids.includes(leader)||!ids.includes(member)||member===leader||
    placements.length!==ids.length-1||placements.some(m=>!m||!ids.includes(m.model)||!pointOK(m.point))||
    new Set([leader,...placements.map(m=>m.model)]).size!==ids.length)return null;
  const proposal={domainId:lane.domain.domainId,parameters:{entrySegmentId:request.entry,leadingModelId:leader,
    path:[{xMilliInches:center[0],yMilliInches:center[1]}],placements:placements.map(m=>({modelId:m.model,xMilliInches:m.point[0],yMilliInches:m.point[1]}))}};
  if(request.partner!=null){
    if(!ids.includes(request.partner)||request.partner===member||request.partner===leader)return null;
    const members=[member,request.partner].sort();
    const joint=jointMemberRegions({...lane,base:proposal},members);if(!joint)return null;
    const points=joint.regions.map(r=>[r.moving.x,r.moving.y]);
    let signedLayout=source.action===request.action?lane.base.parameters:null;
    if(sampled&&sampled.jointGrid.base===source.action){
      const r=JSON.parse(fs.readFileSync(new URL('original-table-deployment/'+sampled.action+'.json',match)));
      assert.equal(r.journalHash,sampled.receipt);assert.equal(hash(r.proposal),sampled.action);assert.equal(r.previousJournalHash,catalog.root);
      signedLayout=r.proposal.parameters;
    }
    const last=signedLayout?.path.at(-1);
    const referenceMatches=signedLayout&&leader===signedLayout.leadingModelId&&center[0]===last.xMilliInches&&center[1]===last.yMilliInches&&
      signedLayout.placements.every(m=>placements.some(s=>s.model===m.modelId&&s.point[0]===m.xMilliInches&&s.point[1]===m.yMilliInches));
    const record=referenceMatches?readJointMemberProof(source.action,members,catalog.root,catalog.binding,catalog.legalSpace):null;
    const g=originalGraph(),audited=g?.data.root===catalog.root&&g.data.binding===catalog.binding&&hasOriginalValueAudit(g);
    const opening=audited?g.rows.get(catalog.root):null,possible={player1:['0/1','1/1'],player2:['0/1','1/1']};
    const ref=matchingJointMove(opening,source.action,source.receipt);
    const samples=(record?.samples??[]).map(s=>({
      base:source.action,action:s.action,points:s.points,status:s.accepted?'verified':'rejected',task:s.task,receipt:s.receipt,
      bounds:matchingJointMove(opening,s.action,s.receipt)?.bounds??null,opponent:jointOpponentView(catalog,s,audited?g:null)
    }));
    return {root:catalog.root,unit:request.unit,members,leader,points,verdict:jointMemberVerdict(joint.regions,points),
      fixed:joint.regions[0].fixed.length,side:catalog.side,before:opening?.bounds??possible,reference:{action:source.action,bounds:ref?.bounds??null},
      total:joint.total.toString(),beforeMutualOverlap:joint.product.toString(),excluded:(joint.total-joint.product).toString(),
      nativeChecks:record?.checks??[],samples,trainingTruth:false};
  }
  let region=memberRegion(lane,proposal,member);if(!region)return null;
  const point=request.point??[region.moving.x,region.moving.y];if(!pointOK(point))return null;
  const samples=[];
  if(request.action===source.action){
    // An action id alone does not bind player-supplied draft positions.
    const reference=memberRegion(lane,lane.base,member);
    if(reference&&hash(reference.fixed)===hash(region.fixed)&&hash(reference.moving)===hash(region.moving)){
      region=reference;
      const verified=new URL('autonomous-openings.public.json',match);
      if(fs.existsSync(verified)){
        const summary=JSON.parse(fs.readFileSync(verified));
        assert.equal(summary.root,catalog.root);assert.equal(summary.binding,catalog.binding);assert.equal(summary.menu,catalog.legalSpace);
        for(const row of summary.rows.filter(s=>s.memberGrid?.region===region.digest&&s.memberGrid.member===member)){
          const seen=group.actions.find(a=>a.action===row.action&&a.receipt===row.receipt);
          const replies=summary.replies.find(m=>m.placement===row.receipt);
          samples.push({base:source.action,action:row.action,point:row.memberGrid.point,status:row.status,receipt:row.receipt??null,
            task:row.line??null,bounds:seen?.bounds??null,opponent:replies?{hand:replies.hand,side:replies.side,
              finish:replies.finish,finite:replies.finite,domains:replies.domains,responses:replies.continuations}:null});
        }
      }
    }
  }
  return {root:catalog.root,unit:request.unit,member,leader,point,verdict:memberVerdict(region,...point),range:region.range,
    side:catalog.side,before:catalog.before,reference:{action:source.action,bounds:source.bounds},
    fixed:region.fixed.length,...memberCounts(region),digest:region.digest,nativeChecks:memberBoundaryWitnesses(region)?.checks??[],samples,trainingTruth:false};
}

// Return world coordinates for the original table. The inner rectangle retains candidates for native adjudication.
export function deploymentBoundaryAt(root,action){
  if(![root,action].every(v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v)))return null;
  const file=new URL('original-deployment-coverage.public.json',match);
  if(!fs.existsSync(file))return null;
  const catalog=JSON.parse(fs.readFileSync(file));if(catalog.root!==root)return null;
  let group=catalog.rows.find(g=>g.actions.some(a=>a.action===action)),move=group?.actions.find(a=>a.action===action);
  let receipt=move?indexedOriginalReceipt(root,move.receipt):null;
  const indexFile=new URL('original-table-deployment/index.public.json',match);
  const index=fs.existsSync(indexFile)?JSON.parse(fs.readFileSync(indexFile)):null;
  if(index){assert.equal(index.parent,root);assert.equal(index.binding,catalog.binding);}
  if(!receipt){
    const meta=index?.actions[action];if(!meta)return null;
    const r=JSON.parse(fs.readFileSync(new URL('original-table-deployment/'+action+'.json',match)));
    assert.equal(r.journalHash,meta.journal);assert.equal(r.proposalHash,action);assert.equal(r.previousJournalHash,root);
    assert.equal(r.matchBindingHash,catalog.binding);assert.equal(r.preStateHash,catalog.state);assert.equal(r.legalSpaceHash,catalog.legalSpace);
    if(!checkedEndingCheckpoint(r))return null;
    group=catalog.rows.find(g=>g.unit===r.action.pieceId&&g.entry===r.proposal.parameters.entrySegmentId);if(!group)return null;
    receipt=r;move={receipt:r.journalHash};
  }
  const sample=index?.autonomous?.attempts.find(r=>r.action===action&&r.receipt===receipt.journalHash&&r.jointGrid);
  assert.equal(receipt.proposalHash,action);assert.equal(receipt.previousJournalHash,root);
  const end=receipt.proposal.parameters.path.at(-1);
  const allFormations=endpointView(endpointAtlas(catalog),group.unit,group.entry,[end.xMilliInches,end.yMilliInches],receipt.proposal.domainId);
  const result={root,binding:catalog.binding,action,receipt:move.receipt,unit:group.unit,verified:false,allFormations,
    memberLayout:{root,action,...(sample?{changedMembers:sample.jointGrid.members}:{}),unit:group.unit,entry:group.entry,leader:receipt.proposal.parameters.leadingModelId,
      center:[end.xMilliInches,end.yMilliInches],placements:receipt.proposal.parameters.placements.map(m=>({model:m.modelId,point:[m.xMilliInches,m.yMilliInches]}))}};
  if(!move.proof||!fs.existsSync(new URL('original-deployment-boundaries/'+action+'.json',match)))return result;
  const saved=savedDecisionSpace(fileURLToPath(new URL('deployment-to-outcome/',directory)),root);
  assert.equal(saved.space.legalSpaceHash,catalog.legalSpace);assert.equal(saved.space.stateHash,catalog.state);
  const state=checkedGridRootState(root,saved.space),lane=certifiedGridLane(root,state,saved.space,action),p=lane.proof;
  assert.equal(p.digest,move.proof.digest);assert.equal(p.receipt,move.receipt);assert.equal(p.binding,catalog.binding);
  function point(along,depth){
    const tip=translateEntry(lane.base,lane.domain,lane.edge,{along,depth}).parameters.path.at(-1);
    return [tip.xMilliInches/1000,tip.yMilliInches/1000];
  }
  const a=point(p.inside.start,p.inside.minimumDepth),b=point(p.inside.end,p.inside.maximumDepth);
  return {...result,verified:true,proof:p.digest,entry:p.entry,total:p.window.total,excluded:p.excluded,remaining:p.inside.total,
    x:[Math.min(a[0],b[0]),Math.max(a[0],b[0])],y:[Math.min(a[1],b[1]),Math.max(a[1],b[1])],
    checks:lane.checks.map(c=>({...c,point:point(c.along,c.depth)}))};
}
export function originalDeploymentCoverage(graph){
  const parent=verifiedEquippedStep(2)?.receipt;
  if(!parent)return null;
  assert.equal(parent.journalHash,graph.root);assert.equal(parent.postStateHash,graph.rootState);
  assert.equal(parent.matchBindingHash,graph.binding);
  const raw=savedDecisionSpace(fileURLToPath(new URL('deployment-to-outcome/',directory)),graph.root);
  if(!raw)return null;
  const {space}=raw,root=graph.coverage.find(p=>p.journal===graph.root);
  assert.equal(space.roomId,parent.roomId);assert.equal(space.matchBindingHash,graph.binding);
  assert.equal(raw.state,root.state);assert.equal(root.side,space.sideKey);
  assert.equal(root.revision,parent.postStateRevision);
  const checkpoint=new URL('verified/positions/'+root.revision+'.deflate',match);
  const signed=checkedEndingCheckpoint(parent,checkpoint);
  const state=signed?JSON.parse(inflateRawSync(fs.readFileSync(checkpoint))).state:null;
  if(state)assert.equal(hash(state),root.state);
  const domains=new Map(space.parameterDomains.filter(d=>d.actionType==='deploy').map(d=>[d.domainId,d]));
  const groups=new Map(),key=(unit,entry)=>unit+'/'+entry;
  for(const domain of domains.values())for(const edge of domain.constraints.entrySegments){
    const k=key(domain.pieceId,edge.segmentId);
    if(groups.has(k)){assert.equal(groups.get(k).side,edge.side);continue;}
    groups.set(k,{unit:domain.pieceId,entry:edge.segmentId,side:edge.side,actions:[]});
  }
  const sameRoute=new Map(),certified=new Set(certifiedGridBases()),proofs=new Map();
  for(const a of root.actions.filter(a=>a.kind==='deploy')){
    assert.equal(a.outcomes.length,1);
    const edgeReceipt=a.outcomes[0],r=indexedOriginalReceipt(graph.root,edgeReceipt.child);
    assert(r);assert.equal(r.previousJournalHash,graph.root);assert.equal(r.preStateHash,root.state);
    assert.equal(r.proposalHash,a.action);assert.equal(r.legalSpaceHash,space.legalSpaceHash);
    assert.equal(r.applyingSeatKey,root.side);assert(!r.chanceReveal&&!r.manualAdjudication);
    const base=r.proposal,domain=domains.get(base.domainId);assert.equal(domain.pieceId,a.unit);
    const edge=domain.constraints.entrySegments.find(e=>e.segmentId===base.parameters.entrySegmentId);assert(edge);
    const info=describeOriginalAction(r),group=groups.get(key(a.unit,edge.segmentId));
    const supported=state&&['left','right','top','bottom'].includes(edge.side)&&edge.kind!=='unit_base_perimeter';
    const audited=supported&&certified.has(a.action)?certifiedGridLane(graph.root,state,space,a.action):null;
    const proof=audited?.proof??(supported?gridBoundary(state,domain,edge,base,placementWindow(domain,edge,base),r):null);
    if(audited)proofs.set(a.action,proof);
    const form=formationKeys(base);
    if(form){
      if(!sameRoute.has(form.path))sameRoute.set(form.path,[]);
      sameRoute.get(form.path).push({unit:a.unit,entry:edge.segmentId,point:info.point,action:a.action,receipt:r.journalHash,shape:form.shape});
    }
    group.actions.push({action:a.action,receipt:r.journalHash,ref:edgeReceipt.ref,point:info.point,formation:info.formation,
      leader:base.parameters.leadingModelId,parameters:base.parameters,bounds:a.bounds,
      ...(audited?{boundaryChecks:audited.checks.length}:{}),
      line:savedChoiceProgress(graph.binding,graph.root,graph.root,a.action,r.journalHash),proof});
  }
  const formationPairs=[],heads=deepestOriginalDescendants(graph);
  for(const siblings of sameRoute.values())for(const [i,a] of siblings.entries())for(const b of siblings.slice(i+1)){
    if(a.shape===b.shape)continue;
    const sharedReplies=[];
    const evidence=(menu,r)=>({parent:menu.parent,receipt:r.receipt,player1:r.player1,player2:r.player2,
      task:r.continuation?.task??null,through:r.line?.hand??menu.hand,terminal:r.line?.terminal??false,deepest:heads.get(r.receipt)});
    for(const left of graph.openingReplyMenus?.[a.action]??[])for(const right of graph.openingReplyMenus?.[b.action]??[]){
      if(left.side!==right.side||left.hand!==right.hand||Boolean(left.finish)!==Boolean(right.finish))continue;
      const others=new Map(right.replies.map(r=>[r.input,r]));
      for(const r of left.replies){
        const peer=others.get(r.input);if(!peer)continue;
        sharedReplies.push({input:r.input,kind:r.kind,unit:r.unit,point:r.point,selected:evidence(left,r),reference:evidence(right,peer)});
      }
    }
    const bases=[a.action,b.action].sort();
    let grid;
    if(state&&bases.every(id=>certified.has(id))){
      const bounds=bases.map(id=>proofs.get(id));assert(bounds.every(Boolean));
      grid={bases,proofs:bounds.map(p=>p.digest),...formationGridRegions(...bounds),attempts:[]};
    }
    formationPairs.push({...(grid?{grid}:{}),unit:a.unit,entry:a.entry,point:a.point,selected:a.action,reference:b.action,
      receipt:a.receipt,referenceReceipt:b.receipt,sharedInputCount:new Set(sharedReplies.map(r=>r.input)).size,sharedReplies});
  }
  const rows=[...groups.values()],witnessed=rows.filter(g=>g.actions.length);
  assert.equal(rows.reduce((n,g)=>n+g.actions.length,0),root.actions.filter(a=>a.kind==='deploy').length);
  return {asOf:new Date().toISOString(),root:graph.root,state:root.state,binding:graph.binding,revision:root.revision,
    legalSpace:space.legalSpaceHash,checkpoint:signed?.checkpoint??null,side:root.side,before:root.bounds,
    units:new Set(rows.map(g=>g.unit)).size,witnessedUnits:new Set(witnessed.map(g=>g.unit)).size,
    certifiedGroups:rows.filter(group=>group.actions.some(a=>a.boundaryChecks>0)).length,
    groups:rows.length,witnessed:witnessed.length,actions:rows.flatMap(g=>g.actions).length,
    rows,formationPairs,positionCoverageComplete:false,optimalityProved:false,trainingTruth:false};
}
