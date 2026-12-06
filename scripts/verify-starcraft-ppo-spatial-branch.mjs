import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {loadPpoV31Inputs,openPpoV31Room,enumeratePpoCandidates,knowledgeAtEnvelope} from './support/starcraft-ppo-v31-host-v1.mjs';
import {projectStarcraftTmgStateForViewerV3} from '../packages/room-runtime/in-memory-room-v1.mjs';
import {CARD_AWARE_SPATIAL_CANDIDATES} from './support/starcraft-ppo-spatial-candidates-v4.mjs';
import {encodeVisibleDecision} from '../packages/ppo/decision-port-v1.mjs';
import {atomicWrite} from './lib/development-context.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const directory=path.resolve(process.argv[2]);
const roomId=path.basename(directory),revision=Number(process.argv[3]);
assert.ok(Number.isSafeInteger(revision) && revision>=0);
const read=async name=>JSON.parse(await fs.readFile(path.join(directory,name),'utf8'));
const gap=await read('candidate-gap-r'+revision+'.public.json');
const policy=await read('behavior-checkpoint.json');
const loaded=await loadPpoV31Inputs(root);
const host=await openPpoV31Room({loaded,directory,roomId,readOnly:true,sceneKind:policy.freeze.scenario,
  candidateVersion:policy.freeze.candidateVersion});
try {
  const aggregate=await host.native.store.loadRoom(roomId),engine=host.native.engine;
  let envelope=aggregate.envelope;
  if(envelope.stateRevision!==revision) {
    const bundle=await host.native.store.loadReplayBundle(roomId);
    const journal=bundle.privateJournal.filter(row=>row.payload?.type==='accepted_transition').map(row=>row.payload.payload.receipt);
    const replay=engine.replay({initialEnvelope:bundle.initialEnvelope,journal:journal.slice(0,revision)});
    assert.ok(replay.ok);envelope=replay.envelope;
  }
  assert.equal(envelope.stateRevision,revision);assert.equal(envelope.stateHash,gap.stateHash);
  const legal=engine.legalSpace(envelope,{internalServerAuthority:true,sideKey:gap.seat});
  const grant=Object.values(aggregate.grants).find(g=>g.authority?.seatKey===gap.seat);
  const seatAuthority=grant.authority;
  const preview=proposal=>engine.preview({envelope,proposal,seatAuthority,expectedStateRevision:revision,
    expectedStateHash:envelope.stateHash,expectedMatchBindingHash:envelope.matchBindingHash,expectedLegalSpaceHash:legal.legalSpaceHash});
  const results=[];
  for(const missing of gap.missing) {
    const domain=legal.parameterDomains.find(d=>d.domainId===missing.domainId);
    assert.ok(domain);
    const {candidates,coverage}=enumeratePpoCandidates(host.rulePort,envelope,{...legal,parameterDomains:[domain],finiteActions:[]},
      policy.freeze.candidateVersion);
    assert.ok(candidates.length,JSON.stringify(coverage));
    const proposal=candidates[0].proposal;
    const checked=preview(proposal);assert.ok(checked.ok,JSON.stringify(checked.rejection));
    const confirmed=engine.confirmPreview({envelope,preview:checked.preview,seatAuthority});assert.ok(confirmed.ok);
    const controlLease=engine.issueControlLease({seatAuthority,sessionId:'ppo-local-branch',leaseFence:1});
    const applied=engine.apply({envelope,preview:checked.preview,confirmation:confirmed.confirmation,seatAuthority,controlLease,
      expectedStateRevision:revision,idempotencyKey:'ppo-branch-'+domain.domainId});
    assert.ok(applied.ok,JSON.stringify(applied.rejection));
    const replay=engine.replay({initialEnvelope:envelope,journal:[applied.receipt]});
    assert.ok(replay.ok);assert.equal(replay.envelope.stateHash,applied.envelope.stateHash);
    const state=replay.envelope.state,p=proposal.parameters;
    let shadeViews,resourceCost,charge,formation;
    const native=domain.constraints?.delegateDomain??domain;
    if(['move','run'].includes(native.actionType) || native.effectKind==='direct_place') {
      const rows=p.path?[{...p.path.at(-1),modelId:p.leadingModelId},...p.placements]:p.placements;
      const landed=state.pieces.find(piece=>piece.id===domain.pieceId);
      for(const row of rows) {
        const model=landed.models.find(m=>m.id===row.modelId);
        assert.equal(Math.round(model.xInches*1000),row.xMilliInches);
        assert.equal(Math.round(model.yInches*1000),row.yMilliInches);
        assert.equal(model.baseRotationDegrees??0,row.rotationDegrees??0);
      }
      const projection={state:projectStarcraftTmgStateForViewerV3(envelope.state,gap.seat),viewer:{seatKey:gap.seat},
        room:{stateRevision:revision,stateHash:envelope.stateHash}};
      const knowledge=knowledgeAtEnvelope(envelope,projection,loaded.inputs.dataset,policy.freeze.candidateVersion);
      const input=encodeVisibleDecision({roomProjection:projection,legalSpace:legal,candidates,knowledge,freeze:policy.freeze});
      assert.equal(new Set(input.candidates.map(c=>JSON.stringify(c.features))).size,candidates.length);
      const invalid=preview({...proposal,parameters:{...p,placements:p.placements.slice(1)}});
      assert.equal(invalid.ok,false);
      formation={modelsMatched:rows.length,distinctActionVectors:candidates.length,missingModelRejected:true};
    }
    if(domain.actionType==='charge') {
      const source=domain.constraints?.delegateDomain??domain;
      const eligible=source.constraints.eligibleTargetModelIdsByUnitId;
      assert.ok(Object.keys(eligible).every(id=>candidates.some(c=>c.proposal.parameters.targets.some(t=>t.unitId===id))));
      for(const c of candidates)for(const target of c.proposal.parameters.targets)
        assert.ok(eligible[target.unitId].includes(target.modelId));
      assert.equal(preview({...proposal,parameters:{...p,targets:[{unitId:domain.pieceId,modelId:p.leadingModelId}]}}).ok,false);
      assert.equal(preview({...proposal,parameters:{...p,targets:[p.targets[0],p.targets[0]]}}).ok,false);
      const projection={state:projectStarcraftTmgStateForViewerV3(envelope.state,gap.seat),viewer:{seatKey:gap.seat},
        room:{stateRevision:revision,stateHash:envelope.stateHash}};
      const knowledge=knowledgeAtEnvelope(envelope,projection,loaded.inputs.dataset,CARD_AWARE_SPATIAL_CANDIDATES);
      const inputs=encodeVisibleDecision({roomProjection:projection,legalSpace:legal,candidates,knowledge,
        freeze:{...host.freeze,candidateVersion:CARD_AWARE_SPATIAL_CANDIDATES}});
      assert.equal(new Set(inputs.candidates.map(c=>JSON.stringify(c.features))).size,candidates.length);
      const rolled=applied.receipt.events.find(e=>e.type==='charge_declared_and_rolled');
      assert.ok(rolled?.chargeRolls?.length && rolled.chargeRolls.every(v=>v>=1 && v<=6));
      const nextLegal=engine.legalSpace(replay.envelope,{internalServerAuthority:true,sideKey:gap.seat});
      const resolution=nextLegal.parameterDomains.find(d=>d.actionType==='resolve_charge');
      let postRoll;
      if(resolution) {
        const native=resolution.constraints?.delegateDomain??resolution;
        assert.equal(native.constraints.chargeRoll,rolled.chargeRoll);
        assert.equal(native.constraints.maxDistanceMilliInches,rolled.maxDistanceMilliInches);
        const {candidates:after}=enumeratePpoCandidates(host.rulePort,replay.envelope,
          {...nextLegal,parameterDomains:[resolution],finiteActions:[]},CARD_AWARE_SPATIAL_CANDIDATES);
        assert.ok(after.length,'charge resolution has no verified successor');
        const projection={state:projectStarcraftTmgStateForViewerV3(state,gap.seat),viewer:{seatKey:gap.seat},
          room:{stateRevision:revision+1,stateHash:replay.envelope.stateHash}};
        const knowledge=knowledgeAtEnvelope(replay.envelope,projection,loaded.inputs.dataset,CARD_AWARE_SPATIAL_CANDIDATES);
        const encode=space=>encodeVisibleDecision({roomProjection:projection,legalSpace:space,candidates:after,knowledge,
          freeze:{...host.freeze,candidateVersion:CARD_AWARE_SPATIAL_CANDIDATES}});
        const baseline=encode(nextLegal), changed=structuredClone(nextLegal);
        const altered=changed.parameterDomains.find(d=>d.domainId===resolution.domainId);
        (altered.constraints.delegateDomain??altered).constraints.chargeRoll=rolled.chargeRoll%6+1;
        const differences=encode(changed).global.filter((x,i)=>x!==baseline.global[i]).length;
        assert.ok(differences);
        postRoll={outcomes:after.map(c=>c.proposal.parameters.outcome),rolledDieChannels:differences};
      }
      charge={postRoll,eligibleTargetUnits:Object.keys(eligible).length,distinctActionVectors:inputs.candidates.length,
        invalidTargetRejected:true,duplicateTargetRejected:true,rolled:rolled.chargeRolls,reachMilliInches:rolled.maxDistanceMilliInches};
    }
    if(domain.actionType==='set_psionic_transfer_shade') {
      const setEvent=applied.receipt.events.find(e=>e.type==='psionic_transfer_shade_set');
      resourceCost=setEvent.resourceCost;
      assert.ok(Number.isFinite(resourceCost) && Array.isArray(p.paymentCardInstanceIds));
      if(resourceCost>0)assert.ok(p.paymentCardInstanceIds.length);
      assert.equal(preview({...proposal,parameters:{...p,paymentCardInstanceIds:['unrelated-card']}}).ok,false);
      for(const id of p.paymentCardInstanceIds)assert.equal(state.cardResources[gap.seat].find(c=>c.cardInstanceId===id)?.readiness,'exhausted');
      shadeViews=['player1','player2'].map(seat=>{
        const projection={state:projectStarcraftTmgStateForViewerV3(state,seat),viewer:{seatKey:seat},
          room:{stateRevision:revision+1,stateHash:replay.envelope.stateHash}};
        const {observation}=knowledgeAtEnvelope(replay.envelope,projection,loaded.inputs.dataset,CARD_AWARE_SPATIAL_CANDIDATES);
        const token=observation.board.tokens.find(t=>t.tokenKind==='shade' && t.position.x===p.coordinate.xMilliInches/1000
          && t.position.y===p.coordinate.yMilliInches/1000);
        assert.equal(token.owner,seat===gap.seat?'self':'opponent');
        assert.ok(token.transfer.displacement && token.transfer.roundEndChoice);
        return {seat,owner:token.owner,position:token.position,transfer:token.transfer};
      });
    }
    results.push({domain:domain.domainId,actionType:domain.actionType,definition:domain.definitionId,
      accepted:candidates.length,submitted:p,postStateHash:replay.envelope.stateHash,signedReceiptHash:applied.receipt.journalHash,
      events:applied.receipt.events.map(e=>e.type),resourceCost,shadeViews,charge,formation});
  }
  await atomicWrite(path.join(root,'docs/development/ppo/evidence/repaired-r'+revision+'.public.json'),
    JSON.stringify({roomId,revision,stateHash:envelope.stateHash,results,branch:'read_only_room_in_memory_apply_and_replay',
      eligibleForTraining:false,trainingTruth:false},null,2)+'\n');
  console.log(JSON.stringify({revision,domains:results.length,verifiedBranches:results.map(r=>r.actionType)}));
} finally {host.native.close();}
