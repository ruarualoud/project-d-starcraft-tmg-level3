import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {automaticDeploymentAt,deploymentFamilies} from './poland-native-deployment-proposals.mjs';

export function replyMenuCoverage(space,replies,batch,parent){
  const finite=new Set(),domains=new Map(space.parameterDomains.map(d=>[d.domainId,{domain:d,signed:0,
    edges:new Map((d.actionType==='deploy'?d.constraints?.entrySegments??[]:[]).map(e=>[e.segmentId,
      {entry:e.segmentId,side:e.side,signed:0,attempted:0,rejected:0,chancePending:0}]))}]));
  const signed=new Map();
  for(const {receipt:r} of replies){
    assert.equal(r.legalSpaceHash,space.legalSpaceHash);assert.equal(r.preStateHash,space.stateHash);
    assert.equal(r.applyingSeatKey,space.sideKey);assert.equal(r.matchBindingHash,space.matchBindingHash);
    assert(!signed.has(r.proposalHash));signed.set(r.proposalHash,r.journalHash);
    const p=r.proposal;
    if(p.kind==='finite'){assert(space.finiteActions.some(x=>x.actionKey===p.actionKey));finite.add(p.actionKey);continue;}
    const d=domains.get(p.domainId);assert(d);d.signed++;
    if(d.edges.size){const e=d.edges.get(p.parameters.entrySegmentId);assert(e);e.signed++;}
  }
  const {families}=deploymentFamilies(space);
  if(batch){
    assert.equal(batch.parent,parent);
    assert.equal(batch.menu,space.legalSpaceHash);
    assert.equal(batch.familiesHash,hash(families.map(f=>[f.domain.domainId,f.edge.segmentId])));
    let sequence=0;
    for(const [i,r] of batch.attempts.entries()){
      assert.equal(r.ordinal,i);if(r.sampler!==undefined){assert.equal(r.sampler,2);assert.equal(r.sequence,sequence++);}
      const q=automaticDeploymentAt(families,i,r.sequence);
      assert.equal(hash(q.proposal),r.action);assert.equal(q.unit,r.unit);assert.equal(q.entry,r.entry);
      const e=domains.get(q.proposal.domainId).edges.get(q.entry);e.attempted++;
      if(r.status==='rejected'){assert(r.reason);e.rejected++;}
      else if(r.status==='chance_pending')e.chancePending++;
      else{assert(['new','already_signed'].includes(r.status));assert.equal(signed.get(r.action),r.receipt);}
    }
  }
  const rows=[...domains.values()].map(({domain:d,signed,edges})=>({id:d.domainId,kind:d.actionType,unit:d.pieceId??null,
    ability:d.abilityName??null,signed,edges:[...edges.values()]}));
  const entries=rows.flatMap(d=>d.edges);
  return {finite:space.finiteActions.map(a=>({kind:a.action.actionType,unit:a.action.pieceId??null,signed:finite.has(a.actionKey)})),
    domains:rows,totalEntries:entries.length,witnessedEntries:entries.filter(e=>e.signed).length,
    totalDeployDomains:rows.filter(d=>d.kind==='deploy').length,witnessedDeployDomains:rows.filter(d=>d.kind==='deploy'&&d.signed).length,
    generatedEntries:families.length,attempts:batch?.attempts.length??0,positionCoverageComplete:false};
}
