import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {loadPpoV31Inputs,openPpoV31Room,CANDIDATE_VERSION,STANDARD_SCENARIO,enumeratePpoCandidates} from './support/starcraft-ppo-v31-host-v1.mjs';
import {SPATIAL_CANDIDATES} from './support/starcraft-ppo-spatial-candidates-v4.mjs';
import {atomicWrite} from './lib/development-context.mjs';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const directory=path.resolve(process.argv[2]);
const roomId=path.basename(directory);
const policy=JSON.parse(await fs.readFile(path.join(directory,'behavior-checkpoint.json'),'utf8'));
assert.equal(policy.freeze.candidateVersion,CANDIDATE_VERSION);
const loaded=await loadPpoV31Inputs(root);
const host=await openPpoV31Room({loaded,directory,roomId,matchId:roomId+'-chance',sceneKind:STANDARD_SCENARIO,candidateVersion:CANDIDATE_VERSION});
try {
  const aggregate=await host.native.store.loadRoom(roomId);
  const {envelope}=aggregate;
  assert.equal(envelope.stateRevision,2);
  const legal=host.native.engine.legalSpace(envelope,{internalServerAuthority:true,sideKey:envelope.state.activeSideKey});
  const bundle=await host.native.store.loadReplayBundle(roomId);
  const prefix=bundle.privateJournal.filter(r=>r.payload?.type==='accepted_transition').map(r=>r.payload.payload.receipt);
  assert.equal(prefix.length,2);
  const engine=host.native.engine;
  const seatAuthority=aggregate.grants[host.credentials[legal.sideKey].grantId].authority;
  const results=[];
  for(const family of ['deploy','resolve_relocation_ability']) {
    const domain=legal.parameterDomains.find(d=>d.actionType===family && d.pieceId==='infested-marine-1');
    assert.ok(domain);
    const {candidates,coverage}=enumeratePpoCandidates(host.rulePort,envelope,{...legal,finiteActions:[],parameterDomains:[domain]},SPATIAL_CANDIDATES);
    assert.ok(candidates.length>=2,JSON.stringify(coverage));
    const examples=[];
    const query=host.rulePort.bindParameterQuery(envelope.state,domain.sideKey);
    for(const row of candidates) {
      const p=row.proposal.parameters;
      const unit=envelope.state.pieces.find(piece=>piece.id===domain.pieceId);
      const placements=family==='deploy'?[{modelId:p.leadingModelId,...p.path.at(-1)},...p.placements]:p.placements;
      assert.deepEqual(placements.map(m=>m.modelId).sort(),unit.models.map(m=>m.id).sort());
      assert.ok(placements.every(m=>Number.isInteger(m.xMilliInches)&&Number.isInteger(m.yMilliInches)));
      const original=host.rulePort.instantiate(envelope.state,domain,p,{matchBinding:envelope.matchBinding});
      assert.deepEqual(query(domain,p),original);
      assert.throws(()=>query({...domain,pieceId:'unrelated'},p),/DOMAIN_STALE/);
      const badEdge={...p,entrySegmentId:'foreign-or-missing-edge'};
      assert.throws(()=>query(domain,badEdge));
      const broken={...p,placements:p.placements.slice(1)};
      assert.throws(()=>host.rulePort.instantiate(envelope.state,domain,broken,{matchBinding:envelope.matchBinding}));
      examples.push({edge:p.entrySegmentId,leadingModel:p.leadingModelId,placements});
    }
    assert.equal(new Set(examples.map(e=>hash(e.placements))).size,examples.length);
    // Branch in memory from the same signed opening. The saved Room itself stays at revision two.
    const proposal=candidates[0].proposal;
    const preview=engine.preview({envelope,proposal,seatAuthority,expectedStateRevision:envelope.stateRevision,
      expectedStateHash:envelope.stateHash,expectedMatchBindingHash:envelope.matchBindingHash,expectedLegalSpaceHash:legal.legalSpaceHash});
    assert.ok(preview.ok,JSON.stringify(preview.rejection??preview.error));
    const confirmation=engine.confirmPreview({envelope,preview:preview.preview,seatAuthority});
    assert.ok(confirmation.ok);
    const controlLease=engine.issueControlLease({seatAuthority,sessionId:'ppo-spatial-projection-test',leaseFence:1});
    const applied=engine.apply({envelope,preview:preview.preview,confirmation:confirmation.confirmation,seatAuthority,controlLease,
      expectedStateRevision:envelope.stateRevision,idempotencyKey:'ppo-spatial-proof-'+family});
    assert.ok(applied.ok,JSON.stringify(applied.rejection??applied.error));
    const replay=engine.replay({initialEnvelope:bundle.initialEnvelope,journal:[...prefix,applied.receipt]});
    assert.ok(replay.ok,JSON.stringify(replay.rejection??replay.error));
    assert.equal(replay.envelope.stateHash,applied.envelope.stateHash);
    const landed=replay.envelope.state.pieces.find(p=>p.id===domain.pieceId);
    assert.ok(landed.isOnField && !landed.isInReserves);
    for(const position of examples[0].placements) {
      const model=landed.models.find(m=>m.id===position.modelId);
      assert.ok(model.isOnField);
      assert.equal(Math.round(model.xInches*1000),position.xMilliInches);
      assert.equal(Math.round(model.yInches*1000),position.yMilliInches);
      assert.equal(model.baseRotationDegrees,position.rotationDegrees);
    }
    results.push({family,unit:domain.pieceId,coverage:coverage[0],examples,openingReplayActions:prefix.length+1,
      signedJournalHash:applied.receipt.journalHash,postStateHash:replay.envelope.stateHash,allModelLandingsVerified:true,missingFollowerRejected:true,invalidEdgeRejected:true,snapshotQueryMatchesOriginal:true});
    console.log(JSON.stringify({family,accepted:examples.length,models:examples[0].placements.length}));
  }
  const report={roomId,revision:envelope.stateRevision,stateHash:envelope.stateHash,results,trainingTruth:false};
  await atomicWrite(path.join(root,'docs/development/ppo/evidence/edge-deploy-v4.public.json'),JSON.stringify(report,null,2)+'\n');
} finally {host.native.close();}
