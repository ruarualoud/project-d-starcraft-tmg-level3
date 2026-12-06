import {commitOriginalSample} from './poland-original-transition.mjs';
import assert from 'node:assert/strict';
import {wave3EntryPlacement} from '../support/wave3-two-scale-entries.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {nearbyPosition} from './poland-nearby-positions.mjs';
import {gridPoint,placementWindow,translateEntry} from './poland-deployment-grid.mjs';
import {saveVerifiedPosition} from './poland-verified-positions.mjs';

const isDeploy=r=>r.action.actionType==='deploy';
function templates(group,space,seedJournals){
  const domains=space.parameterDomains.filter(d=>d.actionType==='deploy');
  const result=[],used=new Set(),keys=new Set();
  function add(domain,edge,base,signed){
    const key=hash(base);if(keys.has(key))return;
    keys.add(key);used.add(domain.domainId+'/'+edge.segmentId);
    result.push({domain,edge,base,signed,key});
  }
  for(const journal of seedJournals){
    const r=group.receipts.find(x=>x.journalHash===journal);assert(r&&isDeploy(r));
    const d=domains.find(x=>x.domainId===r.proposal.domainId);assert(d&&d.pieceId===r.action.pieceId);
    const edge=d.constraints.entrySegments.find(x=>x.segmentId===r.proposal.parameters.entrySegmentId);
    assert(edge);add(d,edge,r.proposal,true);
  }
  for(const domain of domains){
    const c=domain.constraints;
    if(!c?.modelProfiles?.length||c.modelProfiles.length>9)continue;
    for(const edge of c.entrySegments){
      if(!['left','right','top','bottom'].includes(edge.side)||used.has(domain.domainId+'/'+edge.segmentId))continue;
      const parameters=wave3EntryPlacement(domain,edge,.5);
      add(domain,edge,{kind:'parameterized',domainId:domain.domainId,parameters},false);
    }
  }
  return result;
}
export function spatialReplyAt(bases,ordinal){
  assert(bases.length&&Number.isSafeInteger(ordinal)&&ordinal>=0);
  const index=Math.floor(ordinal/2)%bases.length,round=Math.floor(ordinal/(2*bases.length));
  const {domain,edge,base,signed,key}=bases[index];
  let proposal,method;
  if(ordinal%2===0){
    if(!signed&&round===0){proposal=base;method='entry_formation';}
    else{
      method='nearby';const n=round===0?(base.parameters.placements.length?4:2):round+4;
      proposal=nearbyPosition(base,n);
    }
  }else if(round===0){method='translation';proposal=nearbyPosition(base,1);}
  else{
    method='rigid_grid';
    const window=placementWindow(domain,edge,base),point=gridPoint(window,(round-1)%window.total);
    proposal=translateEntry(base,domain,edge,point);
  }
  return {proposal,unit:domain.pieceId,entry:edge.segmentId,base:key,method};
}
// Native deployment receipts include the empty height-transition list for a ground entry.
function entryProposal(proposal){
  if(proposal.parameters.elevationTransitions!==undefined)return proposal;
  return {...proposal,parameters:{...proposal.parameters,elevationTransitions:[]}};
}
export function auditSpatialReplyMenu(group,space){
  const b=group.spatialWidening;if(!b)return null;
  assert.equal(space.legalSpaceHash,group.menuHash);assert.equal(space.stateHash,group.state);assert.equal(space.sideKey,group.side);
  const bases=templates(group,space,b.seeds);
  assert.equal(b.basisHash,hash(bases.map(x=>x.key)));assert.equal(b.templates,bases.length);
  for(const [i,row] of b.attempts.entries()){
    const {proposal,unit,entry,base,method}=spatialReplyAt(bases,i);
    if(row.nominated){
      assert.equal(hash(proposal),row.nominated);assert.notEqual(row.action,row.nominated);
      assert.equal(hash(entryProposal(proposal)),row.action);
    }else assert.equal(hash(proposal),row.action);
    assert.equal(row.unit,unit);assert.equal(row.entry,entry);
    assert.equal(row.base,base);assert.equal(row.method,method);assert.equal(row.ordinal,i);
  }
  return spatialReplyCoverage(group);
}
export function spatialReplyCoverage(group){
  const batch=group.spatialWidening;if(!batch)return null;
  assert.equal(batch.version,1);assert.equal(batch.parent,group.parent);assert.equal(batch.menu,group.menuHash);
  const byAction=new Map(group.receipts.map(r=>[r.proposalHash,r]));
  let added=0,rejected=0,existing=0,pendingChance=0;
  for(const [i,row] of batch.attempts.entries()){
    assert.equal(row.ordinal,i);assert(row.unit&&row.entry&&/^[a-f0-9]{64}$/.test(row.action));
    if(row.status==='rejected'){assert(row.reason);rejected++;continue;}
    if(row.status==='chance_pending'){pendingChance++;continue;}
    const r=byAction.get(row.action);assert(r&&r.journalHash===row.receipt&&isDeploy(r));
    assert.equal(r.previousJournalHash,group.parent);assert.equal(r.legalSpaceHash,group.menuHash);
    assert.equal(r.action.pieceId,row.unit);assert.equal(r.proposal.parameters.entrySegmentId,row.entry);
    if(row.status==='verified')added++;else{assert.equal(row.status,'existing');existing++;}
  }
  return {attempted:batch.attempts.length,added,rejected,existing,pendingChance,templates:batch.templates,
    sampledUnits:new Set(batch.attempts.map(row=>row.unit)).size,complete:false};
}
export function widenOriginalReplies({group,env,menu,native,cold,prior,limit,persist,positions,verify}){
  assert(Number.isSafeInteger(limit)&&limit>0);assert.equal(group.parent,env.journalHeadHash);
  assert.equal(group.menuHash,menu.space.legalSpaceHash);assert.equal(group.side,menu.side);
  const seeds=group.receipts.filter(isDeploy).sort((a,b)=>b.proposal.parameters.placements.length-a.proposal.parameters.placements.length);
  const batch=group.spatialWidening??={version:1,parent:group.parent,menu:group.menuHash,seeds:seeds.map(r=>r.journalHash),attempts:[]};
  const bases=templates(group,menu.space,batch.seeds),digest=hash(bases.map(b=>b.key));
  if(batch.basisHash){assert.equal(batch.basisHash,digest);assert.equal(batch.templates,bases.length);}
  else{batch.basisHash=digest;batch.templates=bases.length;persist();}
  spatialReplyCoverage(group);
  if(!bases.length)return;
  const known=new Map(group.receipts.map(r=>[r.proposalHash,r]));
  while(batch.attempts.length<limit){
    const ordinal=batch.attempts.length,{proposal:nomination,...source}=spatialReplyAt(bases,ordinal);
    const proposal=entryProposal(nomination),action=hash(proposal);
    const item={ordinal,...source,action,...(nomination===proposal?{}:{nominated:hash(nomination)})};
    if(known.has(action)){item.status='existing';item.receipt=known.get(action).journalHash;}
    else{
      const preview=native.engine.preview({envelope:env,seatAuthority:native.auth[menu.side],proposal});
      if(!preview.ok){
        const reason=preview.error?.code??preview.reason;
        assert(['PARAMETER_DOMAIN_VIOLATION','PARAMETER_INVALID','PROPOSAL_INVALID'].includes(reason),JSON.stringify(preview.error));
        Object.assign(item,{status:'rejected',reason});
      }else if(preview.preview.core.result.chancePending){item.status='chance_pending';}
      else{
        const core=preview.preview.core;assert.equal(core.proposalHash,action);assert.equal(core.action.actionType,'deploy');
        const r=commitOriginalSample(native,env,menu,core.proposal,'original-opening-reply-'+hash([env.journalHeadHash,core.proposal]));
        verify(r,prior);assert.equal(r.applyingSeatKey,menu.side);assert.equal(r.legalSpaceHash,group.menuHash);
        assert.equal(r.proposalHash,action);assert.equal(r.postStateHash,core.result.postStateHash);assert.equal(r.action.pieceId,item.unit);
        const check=cold.engine.replay({initialEnvelope:env,journal:[r]});assert(check.ok,JSON.stringify(check.error));
        assert.equal(check.appliedCount,1);assert.equal(check.envelope.journalHeadHash,r.journalHash);assert.equal(check.envelope.stateHash,r.postStateHash);
        saveVerifiedPosition(cold.engine,check.envelope,new URL(r.journalHash+'.deflate',positions));
        group.receipts.push(r);known.set(action,r);Object.assign(item,{status:'verified',receipt:r.journalHash});
      }
    }
    batch.attempts.push(item);persist(known.get(action));
    console.log('original reply',group.parent.slice(0,12),ordinal,item.method,item.unit,item.status,item.receipt??item.reason??'');
  }
  spatialReplyCoverage(group);
}
