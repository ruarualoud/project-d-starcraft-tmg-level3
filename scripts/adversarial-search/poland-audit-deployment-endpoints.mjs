import assert from 'node:assert/strict';
import fs from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {writeJson,directory} from './poland-budget-root.mjs';
import {savedDecisionSpace} from './poland-decision-space.mjs';
import {certifiedGridLane,checkedGridRootState,endpointBudgetInput} from './poland-certified-deployment-grid.mjs';
import {auditEndpointRegion,deploymentEndpointRegion,endpointAt} from './poland-deployment-endpoints.mjs';
import {indexedOriginalReceipt} from './poland-original-graph-replay.mjs';
import {restoreEquippedPolandRoom} from './poland-equipped-room.mjs';
import {readVerifiedPosition} from './poland-verified-positions.mjs';
import {verifiedEquippedStep} from './poland-equipped-history.mjs';
import {studyFor} from './poland-bound-study.mjs';

const match=new URL('equipped-match/',directory),file=new URL('original-deployment-endpoints.public.json',match);
const read=url=>JSON.parse(fs.readFileSync(url));

export function endpointAtlas(catalog){
  if(!fs.existsSync(file))return null;
  const {digest,...v}=read(file);
  if(v.root!==catalog.root||v.state!==catalog.state||v.binding!==catalog.binding||v.legalSpace!==catalog.legalSpace)return null;
  assert.equal(hash(v),digest);
  return {...v,digest};
}

function nativeChecks(room,env,lane,region){
  const study=studyFor(env,{},room),menu=study.menu(env);assert.equal(menu.space.legalSpaceHash,region.menu);
  const probes=[];
  for(const index of [0,1]){
    const inside=endpointBudgetInput(lane,index).proposal,ps=inside.parameters;
    const far=region.startDepth+region.speed+region.tolerance+1,pt={...ps.path.at(-1)};
    const [width,height]=region.board;
    if(region.side==='top')pt.yMilliInches=height-far;
    else if(region.side==='bottom')pt.yMilliInches=far;
    else if(region.side==='right')pt.xMilliInches=width-far;
    else pt.xMilliInches=far;
    const outside={...inside,parameters:{...ps,path:[...ps.path.slice(0,-1),pt]}};
    for(const [where,proposal] of [['inside',inside],['outside',outside]]){
      const point=proposal.parameters.path.at(-1),classification=endpointAt(region,point.xMilliInches,point.yMilliInches);
      const v=study.engine.preview({envelope:env,seatAuthority:study.auth[menu.side],proposal});
      const reason=v.ok?null:v.error?.message??v.message??v.reason;
      if(where==='outside'){assert.equal(classification,'out_of_range');assert(!v.ok);assert.match(reason,/SELECTED_SPATIAL_PATH_EXCEEDS_SPEED/);}
      else assert.equal(classification,'needs_referee');
      if(v.ok){assert.equal(v.preview.core.proposalHash,hash(proposal));assert.equal(v.preview.core.preStateHash,env.stateHash);}
      probes.push({leader:ps.leadingModelId,path:proposal.parameters.path,action:hash(proposal),classification,accepted:v.ok,
        reason,after:v.ok?v.preview.core.result.postStateHash:null});
    }
  }
  return probes;
}

function audit(){
  const catalog=read(new URL('original-deployment-coverage.public.json',match)),{root,state,binding,legalSpace}=catalog;
  const saved=savedDecisionSpace(fileURLToPath(new URL('deployment-to-outcome/',directory)),root);
  assert.equal(saved.space.legalSpaceHash,legalSpace);const position=checkedGridRootState(root,saved.space);
  const rows=[],open=[],examples=[];
  for(const domain of saved.space.parameterDomains.filter(d=>d.actionType==='deploy'))for(const edge of domain.constraints.entrySegments){
    const g=catalog.rows.find(row=>row.unit===domain.pieceId&&row.entry===edge.segmentId);
    const source=g?.actions.find(a=>a.boundaryChecks&&a.proof?.legalSpace===legalSpace);
    if(!source){open.push([domain.domainId,edge.segmentId]);continue;}
    const lane=certifiedGridLane(root,position,saved.space,source.action);
    const region=lane.domain.domainId===domain.domainId?deploymentEndpointRegion(domain,edge,lane.proof):null;
    if(!region){open.push([domain.domainId,edge.segmentId]);continue;}
    auditEndpointRegion(region);
    const witnesses=[];
    for(const a of g.actions){
      const receipt=indexedOriginalReceipt(root,a.receipt);assert.equal(receipt.proposalHash,a.action);
      if(receipt.proposal.domainId!==domain.domainId)continue;
      assert.equal(receipt.previousJournalHash,root);assert.equal(receipt.preStateHash,state);
      assert.equal(receipt.matchBindingHash,binding);assert.equal(receipt.legalSpaceHash,legalSpace);
      const plan=receipt.action.sourceAction.sourceAction.spatialPlan,pt=plan.canonicalPath.points.at(-1);
      assert.equal(endpointAt(region,pt.xMilliInches,pt.yMilliInches),'needs_referee');assert(region.leaders.includes(plan.leadingModelId));
      witnesses.push(receipt.journalHash);
    }
    const row={region,base:source.action,boundary:lane.proof.digest,witnesses,checks:[]};rows.push(row);
    if((region.leaders.length>1||region.unit==='raven-8')&&!examples.some(e=>e.multi===(region.leaders.length>1)))
      examples.push({multi:region.leaders.length>1,lane,row});
  }
  const report={scope:'on_board_canonical_leader_centers',root,state,binding,legalSpace,rows,open,trainingTruth:false};
  console.log('column and row counts agree',rows.length,'groups',rows.reduce((n,r)=>n+r.region.leaders.length,0),'leader/entry choices',rows.reduce((n,r)=>n+r.witnesses.length,0),'signed deployments');
  const {room}=restoreEquippedPolandRoom({reuse:false}),r=verifiedEquippedStep(2).receipt,env=readVerifiedPosition(room.engine,room.initial,r);
  assert.equal(env.journalHeadHash,root);assert.equal(env.stateHash,state);
  for(const {row,lane} of examples){
    row.checks=nativeChecks(room,env,lane,row.region);
    console.log(row.region.unit,row.region.entry,row.checks.map(c=>[c.leader,c.classification,c.accepted,c.reason]));
  }
  writeJson(file,{...report,digest:hash(report)},{flush:true});
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)audit();
