import assert from 'node:assert/strict';
import {knownOriginalTransition,commitOriginalSample} from './poland-original-transition.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {saveVerifiedPosition} from './poland-verified-positions.mjs';
import {wave3EntryPlacement} from '../support/wave3-two-scale-entries.mjs';
import {nearbyPosition} from './poland-nearby-positions.mjs';
import {gridPoint,placementWindow,translateEntry} from './poland-deployment-grid.mjs';

// Deterministic budget ordering. Only the referee decides legality or odds.
function radicalInverse(value,base){
  let fraction=0,place=1/base;
  for(let n=value;n>0;n=Math.floor(n/base)){fraction+=(n%base)*place;place/=base;}
  return fraction;
}
export function deploymentFamilies(space){
  const families=[],openDomains=[];
  for(const domain of space.parameterDomains.filter(d=>d.actionType==='deploy')){
    const c=domain.constraints;
    for(const edge of c?.entrySegments??[]){
      if(c.modelProfiles?.length>=1&&c.modelProfiles.length<=9&&['top','bottom','left','right'].includes(edge.side)&&edge.kind!=='unit_base_perimeter'){
        families.push({domain,edge});
      }else openDomains.push({domain:domain.domainId,entry:edge.segmentId});
    }
    if(!c?.entrySegments?.length)openDomains.push({domain:domain.domainId});
  }
  families.sort((a,b)=>a.domain.pieceId.localeCompare(b.domain.pieceId,'en')||
    a.edge.segmentId.localeCompare(b.edge.segmentId,'en')||a.domain.domainId.localeCompare(b.domain.domainId,'en'));
  return {families,openDomains};
}

export function automaticDeploymentAt(families,ordinal,sequence){
  if(sequence!==undefined){
    assert(families.length&&Number.isSafeInteger(sequence)&&sequence>=0);
    const family=sequence%families.length,visit=Math.floor(sequence/families.length);
    const {domain,edge}=families[family],models=domain.constraints.modelProfiles;
    const anchor=wave3EntryPlacement(domain,edge,0.5);
    const base={kind:'parameterized',domainId:domain.domainId,parameters:{...anchor,elevationTransitions:[]}};
    const window=placementWindow(domain,edge,base),rank=Math.floor(visit/2);
    if(visit%2===0&&rank<window.total){
      const point=gridPoint(window,rank);
      return {proposal:translateEntry(base,domain,edge,point),method:'fixed_formation_grid',unit:domain.pieceId,
        entry:edge.segmentId,leader:anchor.leadingModelId,grid:{ordinal:rank,total:window.total,base:hash(base),...point}};
    }
    // Each family, leader and formation mode gets its own coordinate sequence.
    const variation=visit<2*window.total?rank:visit-window.total;
    const mode=variation%4,leader=Math.floor(variation/4)%models.length;
    const n=1+Math.floor(variation/(4*models.length));
    const profiles=models.slice(leader).concat(models.slice(0,leader));
    const chosen={...domain,constraints:{...domain.constraints,modelProfiles:profiles}};
    const params=wave3EntryPlacement(chosen,edge,radicalInverse(n+family,2));
    const shape={kind:'parameterized',domainId:domain.domainId,parameters:{...params,elevationTransitions:[]}};
    const moved=translateEntry(shape,domain,edge,{along:params.entryAlongEdgeMilliInches,
      depth:Math.round(domain.constraints.maxDistanceMilliInches*radicalInverse(n+family,3))});
    const proposal=mode===0?moved:nearbyPosition(moved,4*(n-1)+[0,4,2,3][mode]);
    const method=mode&&models.length===1?'translated_leader':['placement','member_offset','formation_rotation','translated_formation'][mode];
    return {proposal,method,unit:domain.pieceId,entry:edge.segmentId,leader:proposal.parameters.leadingModelId};
  }
  // Reconstruct original budget receipts written before per-family sampling.
  assert(families.length&&Number.isSafeInteger(ordinal)&&ordinal>=0);
  const group=ordinal%families.length,visit=Math.floor(ordinal/families.length);
  const {domain,edge}=families[group],models=domain.constraints.modelProfiles;
  const leader=Math.floor(visit/4)%models.length;
  const profiles=models.slice(leader).concat(models.slice(0,leader));
  const chosen={...domain,constraints:{...domain.constraints,modelProfiles:profiles}};
  const fraction=radicalInverse(ordinal+2,2),parameters=wave3EntryPlacement(chosen,edge,fraction);
  const base={kind:'parameterized',domainId:domain.domainId,parameters:{...parameters,elevationTransitions:[]}};
  const depth=Math.round(domain.constraints.maxDistanceMilliInches*(0.15+0.70*radicalInverse(ordinal+2,3)));
  const moved=translateEntry(base,domain,edge,{along:parameters.entryAlongEdgeMilliInches,depth});
  const mode=(group+visit)%4;
  // Each successive visit changes position. Multi-model proposals also vary
  // individual offsets and rotation of the formation, then the leading model.
  const variant=mode===0?moved:nearbyPosition(moved,4*Math.floor(visit/4)+[0,4,2,3][mode]);
  const method=mode&&models.length===1?'translated_leader':['placement','member_offset','formation_rotation','translated_formation'][mode];
  return {proposal:variant,method,
    unit:domain.pieceId,entry:edge.segmentId,leader:variant.parameters.leadingModelId};
}

export function nextDeploymentSequence(attempts){
  const last=attempts.findLast(row=>row.sampler===2);
  return last?last.sequence+1:0;
}
export function evaluateAutomaticPlacement({families,ordinal,sequence,native,cold,env,menu,checkpoints}){
  assert(Number.isSafeInteger(sequence)&&sequence>=0);
  return evaluateDeploymentInput(automaticDeploymentAt(families,ordinal,sequence),{ordinal,sampler:2,sequence},{native,cold,env,menu,checkpoints});
}
export function evaluateDeploymentInput(input,source,{native,cold,env,menu,checkpoints}){
  const {proposal,...origin}=input,action=hash(proposal);
  const row={...source,...origin,action};
  const trial=native.engine.preview({envelope:env,seatAuthority:native.auth[menu.side],proposal});
  if(!trial.ok){
    const reason=trial.error?.code??trial.reason;
    assert(['PROPOSAL_INVALID','PARAMETER_INVALID','PARAMETER_DOMAIN_VIOLATION'].includes(reason),JSON.stringify(trial.error));
    return {row:{...row,status:'rejected',reason}};
  }
  const core=trial.preview.core;
  assert.equal(core.proposalHash,action);assert.equal(core.action.actionType,'deploy');assert.equal(core.action.pieceId,row.unit);
  if(core.result.chancePending)return {row:{...row,status:'chance_pending'}};
  const prior=knownOriginalTransition(env.journalHeadHash,action);
  const r=commitOriginalSample(native,env,menu,proposal,'autonomous-placement-'+hash([env.journalHeadHash,action]),trial.preview);
  if(prior)assert.equal(r.journalHash,prior.journalHash);
  assert.equal(r.postStateHash,core.result.postStateHash);assert(!r.chanceReveal&&!r.manualAdjudication);
  const replay=cold.engine.replay({initialEnvelope:env,journal:[r]});
  assert(replay.ok,JSON.stringify(replay.error));assert.equal(replay.appliedCount,1);
  assert.equal(replay.envelope.journalHeadHash,r.journalHash);assert.equal(replay.envelope.stateHash,r.postStateHash);
  saveVerifiedPosition(cold.engine,replay.envelope,new URL(r.journalHash+'.deflate',checkpoints));
  return {row:{...row,status:prior?'already_signed':'new',receipt:r.journalHash},receipt:r};
}
