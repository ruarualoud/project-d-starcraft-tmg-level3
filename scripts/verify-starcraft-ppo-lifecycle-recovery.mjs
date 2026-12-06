import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {loadPpoV31Inputs, openPpoV31Room, enumeratePpoCandidates, knowledgeAtEnvelope, verifyPpoSignedProposal} from './support/starcraft-ppo-v31-host-v1.mjs';
import {encodeVisibleDecision} from '../packages/ppo/decision-port-v1.mjs';
import {evaluate,replaySampledDecision,seatSamplingStreams} from '../packages/ppo/actor-critic-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {projectStarcraftTmgStateForViewerV3} from '../packages/room-runtime/in-memory-room-v1.mjs';
import {atomicWrite} from './lib/development-context.mjs';
import {projectOfficialFriendlyLostSupplyV1} from '../packages/rule-atoms/official-friendly-lost-supply-threshold-v1.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const [roomArg,outputArg]=process.argv.slice(2);
const directory=path.resolve(roomArg),roomId=path.basename(directory),jobId=path.basename(path.dirname(directory));
const campaign=path.dirname(path.dirname(path.dirname(directory)));
const read=async p=>JSON.parse(await fs.readFile(p,'utf8'));
const job=(await read(path.join(campaign,'explore.json'))).find(j=>j.id===jobId);
assert.equal(job.mode,'faction_pool');
const failure=await read(path.join(directory,'failure.public.json')),revision=failure.sampledDecisions;
const gap=await read(path.join(directory,'candidate-gap-r'+revision+'.public.json'));
const policy=await read(path.join(directory,'behavior-checkpoint.json'));
assert.equal(policy.freeze.rosterPairHash,job.pairHash);
const steps=(await fs.readFile(path.join(directory,'samples.ndjson'),'utf8')).trimEnd().split('\n').map(JSON.parse);
const loaded=await loadPpoV31Inputs(root);
const host=await openPpoV31Room({loaded,directory,roomId,matchId:roomId+'-chance',readOnly:true,
  sceneKind:policy.freeze.scenario,candidateVersion:policy.freeze.candidateVersion});
const streams=seatSamplingStreams(job.seed);
function inputAt(envelope,legalSpace,candidates) {
  const seat=legalSpace.sideKey;
  const roomProjection={viewer:{seatKey:seat},room:{stateHash:envelope.stateHash,stateRevision:envelope.stateRevision},
    state:projectStarcraftTmgStateForViewerV3(envelope.state,seat)};
  const knowledge=knowledgeAtEnvelope(envelope,roomProjection,loaded.inputs.dataset,policy.freeze.candidateVersion);
  return {roomProjection,knowledge,freeze:policy.freeze,legalSpace,candidates};
}
function checkEffect(host,head,domain,option) {
  const n=domain.constraints?.delegateDomain??domain;
  const p=option.proposal.parameters,state=head.state;
  const instantiated=host.rulePort.instantiate(state,domain,p,{matchBinding:head.matchBinding});
  const result=host.rulePort.apply(state,instantiated.action,{postRevision:head.stateRevision+1,
    parameterDomain:domain,matchBinding:head.matchBinding});
  assert.equal(result.ok,true);
  const beforeIds=new Set(state.pieces.map(unit=>unit.id));
  const created=result.state.pieces.filter(unit=>!beforeIds.has(unit.id));
  assert.equal(created.length,1);
  const unit=created[0],actor=result.state.pieces.find(unit=>unit.id===n.pieceId);
  const previous=state.pieces.find(unit=>unit.id===n.pieceId);
  assert.equal(unit.sideKey,n.sideKey);assert.equal(unit.officialUnitRecordKey,n.constraints.createdUnitRecordKey);
  if(n.effectKind==='summon_unit') {
    assert.equal(unit.isSummoned,true);assert.equal(unit.inCoherency,true);
    assert.equal(unit.models.length,3);assert.equal(actor.currentModels,previous.currentModels);
    for(const row of p.placementPlan.placements){
      const model=unit.models.find(m=>m.id===row.modelId);
      assert.equal(Math.round(model.xInches*1000),row.xMilliInches);
      assert.equal(Math.round(model.yInches*1000),row.yMilliInches);
    }
  } else {
    assert.equal(unit.models.length,1);assert.equal(actor.currentModels,previous.currentModels-1);
    assert.equal(actor.models.find(m=>m.id===p.sourceModelId).removalCause,'morph');
    assert.equal(unit.officialMorphActivationLock.round,state.round);
    const birth=projectOfficialFriendlyLostSupplyV1({state:result.state,sideKey:n.sideKey}).units.find(row=>row.pieceId===unit.id);
    assert.equal(birth.initialSupply,unit.currentSupply);assert.equal(birth.lostSupply,0);
    for(const seat of ['player1','player2']) {
      const after={state:result.state,stateRevision:head.stateRevision+1,stateHash:hash(result.state)};
      const projection={viewer:{seatKey:seat},room:{stateRevision:after.stateRevision,stateHash:after.stateHash},
        state:projectStarcraftTmgStateForViewerV3(after.state,seat)};
      const view=knowledgeAtEnvelope(after,projection,loaded.inputs.dataset,policy.freeze.candidateVersion);
      assert.ok(view.refs.has(unit.id) && unit.models.every(model=>view.refs.has(model.id)));
    }
    assert.equal(Math.round(unit.models[0].xInches*1000),p.coordinate.xMilliInches);
    assert.equal(Math.round(unit.models[0].yInches*1000),p.coordinate.yMilliInches);
  }
  return {createdModels:unit.models.length,parentModelsBefore:previous.currentModels,parentModelsAfter:actor.currentModels,
    events:result.events.map(event=>event.type),postStateHash:hash(result.state)};
}

try {
  const bundle=await host.native.store.loadReplayBundle(roomId);
  const journal=bundle.privateJournal.filter(e=>e.payload.type==='accepted_transition').map(e=>e.payload.payload.receipt);
  assert.equal(journal.length,revision);assert.equal(steps.length,revision);
  const head=bundle.currentAggregate.envelope;
  assert.equal(head.stateHash,gap.stateHash);
  const legal=host.native.engine.legalSpace(head,{internalServerAuthority:true,sideKey:gap.seat});
  const menu=enumeratePpoCandidates(host.rulePort,head,legal,policy.freeze.candidateVersion);
  assert.ok(menu.coverage.every(c=>c.accepted>0 && !c.unsampledChoices?.length),'some native domains still lack choices');
  const input=inputAt(head,legal,menu.candidates);
  const observation=encodeVisibleDecision(input),decision=evaluate(policy,observation);
  const query=host.rulePort.bindParameterQuery(head.state,gap.seat),recovered=[];
  const hidden=head.state.pieces.find(p=>p.sideKey!==gap.seat && p.isInReserves && p.models.length);
  assert.ok(hidden && !input.knowledge.refs.has(hidden.models[0].id));
  for(const missing of gap.missing) {
    const domain=legal.parameterDomains.find(d=>d.domainId===missing.domainId),n=domain.constraints?.delegateDomain??domain;
    const selected=menu.candidates.filter(c=>c.proposal.domainId===missing.domainId);
    assert.ok(selected.length>0);
    const anchorKey=n.effectKind==='summon_unit'?'parentContactModelId':'sourceModelId';
    assert.ok(['summon_unit','morph_model'].includes(n.effectKind));
    const effectByOption=new Map();
    assert.ok(new Set(selected.map(c=>c.proposal.parameters[anchorKey])).size>=2,'expected distinct selectable parent models at this fixture');
    for(const option of selected) {
      const p=option.proposal.parameters;
      const native=query(domain,p);
      assert.ok(native.action);effectByOption.set(option.key,checkEffect(host,head,domain,option));
      assert.ok(input.knowledge.refs.get(p[anchorKey]).startsWith(input.knowledge.refs.get(n.pieceId)+'/model/'));
      const values=c=>encodeVisibleDecision({...input,candidates:[c]}).candidates[0].features;
      const bad=structuredClone(option);bad.proposal.parameters[anchorKey]=hidden.models[0].id;
      assert.throws(()=>values(bad),/eligible visible model/);
      if(n.effectKind==='summon_unit') {
        const ids=n.constraints.summonPlacement.modelIds;
        assert.deepEqual(p.placementPlan.placements.map(x=>x.modelId).sort(),[...ids].sort());
        for(const id of ids)assert.equal(input.knowledge.refs.has(id),false);
        const foreign=structuredClone(option);foreign.proposal.parameters.placementPlan.placements[0].modelId=hidden.models[0].id;
        assert.throws(()=>values(foreign));
        const masked=structuredClone(option),renamedDomain=structuredClone(domain);
        const renamed=renamedDomain.constraints?.delegateDomain??renamedDomain;
        const labels=ids.map((_,i)=>'fresh-test-slot-'+i);
        renamed.constraints.summonPlacement.modelIds=labels;
        const plan=masked.proposal.parameters.placementPlan;
        plan.leadingModelId=labels[ids.indexOf(plan.leadingModelId)];
        for(const row of plan.placements)row.modelId=labels[ids.indexOf(row.modelId)];
        const fresh=encodeVisibleDecision({...input,candidates:[masked],
          legalSpace:{...legal,parameterDomains:[renamedDomain]}});
        assert.deepEqual(fresh.candidates[0].features,values(option));
        const invalid=structuredClone(p);invalid.placementPlan.placements.pop();assert.throws(()=>query(domain,invalid));
      } else {
        const invalid=structuredClone(p);invalid.sourceModelId=hidden.models[0].id;assert.throws(()=>query(domain,invalid));
      }
    }
    recovered.push({definitionId:n.definitionId,effectKind:n.effectKind,previousAccepted:missing.accepted,accepted:selected.length,
      candidates:selected.map(c=>({anchor:input.knowledge.refs.get(c.proposal.parameters[anchorKey]),
        placementCount:c.proposal.parameters.placementPlan?.placements.length??1,
        effect:effectByOption.get(c.key),paymentCards:c.proposal.parameters.paymentCardInstanceIds.length,probability:decision.probabilities[menu.candidates.indexOf(c)]}))});
  }
  assert.deepEqual(recovered.map(r=>r.effectKind).sort(),['morph_model','summon_unit']);
  assert.equal(hash(head.state),head.stateHash);
  // Counterfactual in memory: both players receive their ordinary native projection.
  const altered=structuredClone(head.state),model=altered.pieces.find(p=>p.id===hidden.id).models[0];
  model.baseRotationDegrees=(Number(model.baseRotationDegrees||0)+90)%360;
  const changed={...head,state:altered,stateHash:hash(altered)};
  assert.notEqual(changed.stateHash,head.stateHash);
  const changedLegal=host.native.engine.legalSpace(changed,{internalServerAuthority:true,sideKey:gap.seat});
  const changedMenu=enumeratePpoCandidates(host.rulePort,changed,changedLegal,policy.freeze.candidateVersion);
  const alteredObservation=encodeVisibleDecision(inputAt(changed,changedLegal,changedMenu.candidates));
  assert.deepEqual(alteredObservation.global,observation.global);
  assert.deepEqual(alteredObservation.candidates.map(row=>row.features),observation.candidates.map(row=>row.features));
  const alteredDecision=evaluate(policy,alteredObservation);
  assert.deepEqual(alteredDecision.probabilities,decision.probabilities);
  assert.equal(alteredDecision.value,decision.value);
  const originalOwner=inputAt(head,{...legal,sideKey:hidden.sideKey},[]).knowledge.observation;
  const changedOwner=inputAt(changed,{...changedLegal,sideKey:hidden.sideKey},[]).knowledge.observation;
  assert.notDeepEqual(changedOwner,originalOwner);
  console.log(JSON.stringify({revision,coverage:menu.coverage.length,recovered}));
  let envelope=bundle.initialEnvelope;const prefix=[];
  for(const [i,step] of steps.entries()) {
    const receipt=journal[i],space=host.native.engine.legalSpace(envelope,{internalServerAuthority:true,sideKey:step.toPlay});
    assert.equal(receipt.applyingSeatKey,step.toPlay);assert.equal(step.policyId,policy.policyId);
    assert.equal(step.legalSpaceHash,space.legalSpaceHash);
    verifyPpoSignedProposal(host,envelope,step,receipt,space);
    const {candidates}=enumeratePpoCandidates(host.rulePort,envelope,space,policy.freeze.candidateVersion);
    assert.deepEqual(candidates.map(c=>c.proposal),step.candidateProposals);
    const obs=encodeVisibleDecision(inputAt(envelope,space,candidates));
    assert.deepEqual(obs,step.observation);assert.equal(hash(obs),step.observationHash);
    replaySampledDecision(policy,obs,streams[step.toPlay],step);
    const replay=host.native.engine.replay({initialEnvelope:envelope,journal:[receipt]});
    assert.equal(replay.ok,true,replay.reason);envelope=replay.envelope;
    prefix.push({revision:i+1,seat:step.toPlay,action:step.semantic.actionType,observationHash:hash(obs)});
    console.log(JSON.stringify({verifiedPrefix:i+1}));
  }
  assert.equal(envelope.stateHash,head.stateHash);assert.equal(envelope.journalHeadHash,head.journalHeadHash);
  const evidence={jobId,roomId,revision,stateHash:head.stateHash,seed:job.seed,policyId:policy.policyId,
    previousFailureHash:hash(failure),originalGapHash:hash(gap),allDomainsRepresented:true,
    domainCount:menu.coverage.length,candidateCount:menu.candidates.length,menuHash:hash(menu.candidates),
    hiddenReservePerturbationInvisibleToOpponent:true,changedForOwner:true,foreignAnchorsRejected:true,
    allPrefixActionsProbabilitiesObservationsAndReceiptsMatch:true,recovered,prefix,trainingTruth:false};
  await atomicWrite(path.resolve(outputArg),JSON.stringify(evidence,null,2)+'\n');
} finally {host.native.close();}
