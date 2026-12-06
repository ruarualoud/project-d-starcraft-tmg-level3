import fs from 'node:fs';
import assert from 'node:assert/strict';
import {directory,writeJson} from './poland-budget-root.mjs';
import {folder,openQueue,solverVersion,register,unpack} from './poland-long-jobs.mjs';
import {studyFor} from './poland-bound-study.mjs';
import {describe} from './poland-long-policy.mjs';
import {equippedStudyId} from './poland-equipped-room.mjs';
import {entryCandidates,preflightEntry} from './poland-entry-candidates.mjs';
import {saveDecisionSpace} from './poland-decision-space.mjs';
import {requestContinuation} from './poland-search-receipt.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';

const args=process.argv.slice(2),bySegment=args[0]==='--entry-segments';
assert(args.length===0||(args.length===1&&bySegment));
const queue=openQueue(),version=solverVersion();
try{
  const opening=JSON.parse(fs.readFileSync(new URL('equipped-release/first-deployment.public.json',directory)));
  const roots=queue.prepare('SELECT DISTINCT root FROM job WHERE room=? AND version=? AND pre=?').all(equippedStudyId,version,opening.root);
  assert.equal(roots.length,1,'Open the equipped first-deployment table before seeding');
  const root=roots[0].root;
  const env=unpack(queue.prepare('SELECT envelope FROM root WHERE id=?').get(root).envelope);
  assert.equal(hash([env.matchBindingHash,env.stateHash,env.journalHeadHash]),root);
  assert.equal(env.stateHash,opening.root);assert.equal(env.roomId,equippedStudyId);assert.equal(env.stateRevision,0);
  const study=studyFor(env),decision=study.menu(env);
  await saveDecisionSpace(folder,env,decision);
  const domains=decision.space.parameterDomains.filter(d=>d.actionType==='deploy');
  const known=queue.prepare('SELECT id,action,proposal FROM job WHERE root=? AND version=? ORDER BY rowid').all(root,version)
    .map(row=>{const proposal=JSON.parse(row.proposal);assert.equal(hash(proposal),row.action);return {id:row.id,proposal};});
  const rows=[],report=new URL('equipped-match/'+(bySegment?'opening-segments':'opening-unit-search')+'.public.json',directory);
  const offered=domains.map(d=>d.pieceId);
  const offeredSegments=domains.flatMap(d=>d.constraints.entrySegments.map(edge=>({
    unit:d.pieceId,domain:d.domainId,entry:edge.segmentId,side:edge.side
  })));
  const publish=()=>writeJson(report,{room:env.roomId,source:env.stateHash,journal:env.journalHeadHash,
    binding:env.matchBindingHash,legalSpace:decision.space.legalSpaceHash,side:decision.side,offered,
    ...(bySegment?{offeredSegments}:{}),rows,processed:rows.length,version,trainingTruth:false});

  function seed(domain,segment){
    const matches=p=>p.domainId===domain.domainId&&(!segment||p.parameters.entrySegmentId===segment.segmentId);
    const prior=known.filter(x=>matches(x.proposal));
    const row={unit:domain.pieceId,domain:domain.domainId,status:'no_accepted_sample',attempts:0};
    if(segment)row.entry=segment.segmentId;
    if(prior.length)return {...row,status:'registered',jobs:prior.map(x=>x.id)};
    for(const proposal of entryCandidates(domain,{varyEntryFormation:bySegment})){
      if(!matches(proposal))continue;
      row.attempts++;
      if(!preflightEntry(study,env,domain,proposal))continue;
      const checked=study.engine.preview({envelope:env,seatAuthority:study.auth[decision.side],proposal});
      if(!checked.ok){
        if(['PROPOSAL_INVALID','PARAMETER_INVALID','PARAMETER_DOMAIN_VIOLATION'].includes(checked.error?.code??checked.reason))continue;
        throw Error(JSON.stringify(checked.error??checked.reason));
      }
      const canonical=checked.preview.core.proposal,description=describe(decision,canonical);
      assert(matches(canonical));assert.equal(description.hash,checked.preview.core.proposalHash);assert.equal(description.unit,domain.pieceId);
      const id=register(queue,env,canonical,description);
      known.push({id,proposal:canonical});
      return {...row,status:'registered',jobs:[id],point:description.point,proposal:canonical};
    }
    return row;
  }
  for(const domain of domains){
    for(const segment of bySegment?domain.constraints.entrySegments:[null]){
      const row=seed(domain,segment);
      if(bySegment)for(const job of row.jobs??[])assert(requestContinuation(queue,job));
      rows.push(row);publish();
      console.log(row.unit,row.entry??'',row.status,row.attempts);
    }
  }
}finally{queue.close();}
