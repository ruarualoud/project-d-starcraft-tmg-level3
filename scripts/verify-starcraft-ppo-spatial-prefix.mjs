import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {loadPpoV31Inputs,openPpoV31Room,verifyPpoSignedProposal,enumeratePpoCandidates,knowledgeAtEnvelope} from './support/starcraft-ppo-v31-host-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {CARD_AWARE_SPATIAL_CANDIDATES} from './support/starcraft-ppo-spatial-candidates-v4.mjs';
import {evaluate} from '../packages/ppo/actor-critic-v1.mjs';
import {encodeVisibleDecision} from '../packages/ppo/decision-port-v1.mjs';
import {projectStarcraftTmgStateForViewerV3} from '../packages/room-runtime/in-memory-room-v1.mjs';
import {atomicWrite} from './lib/development-context.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const directory=path.resolve(process.argv[2]);
const roomId=path.basename(directory);
const checkpoint=JSON.parse(await fs.readFile(path.join(directory,'behavior-checkpoint.json'),'utf8'));
const loaded=await loadPpoV31Inputs(root);
const host=await openPpoV31Room({loaded,directory,roomId,readOnly:true,sceneKind:checkpoint.freeze.scenario,
  candidateVersion:checkpoint.freeze.candidateVersion});
try {
  assert.deepEqual(host.freeze,checkpoint.freeze);
  const bundle=await host.native.store.loadReplayBundle(roomId);
  const receipts=bundle.privateJournal.filter(row=>row.payload?.type==='accepted_transition').map(row=>row.payload.payload.receipt);
  assert.equal(receipts.length,bundle.currentAggregate.stateRevision);
  const samples=(await fs.readFile(path.join(directory,'samples.ndjson'),'utf8')).trim().split('\n').map(JSON.parse);
  let envelope=bundle.initialEnvelope;
  const minerals=Object.fromEntries(['player1','player2'].map(seat=>{
    const budget=envelope.state.armyCompositionUpgradeAuditsBySide[seat].armyResourceBudgetResult;
    assert.equal(budget.mineralBudget,2000);assert.equal(budget.mineralSpent,2000);assert.equal(budget.mineralUnspent,0);
    return [seat,budget.mineralSpent];
  }));
  assert.equal(envelope.stateRevision,0);
  assert.ok(envelope.state.pieces.every(p=>p.isInReserves&&!p.isOnField));
  function viewAt(envelope,seat) {
    const projection={state:projectStarcraftTmgStateForViewerV3(envelope.state,seat),viewer:{seatKey:seat},
      room:{stateHash:envelope.stateHash,stateRevision:envelope.stateRevision}};
    const knowledge=knowledgeAtEnvelope(envelope,projection,loaded.inputs.dataset,CARD_AWARE_SPATIAL_CANDIDATES);
    return {projection,knowledge};
  }
  const reencode=process.argv.includes('--verify-actor');
  const actorReencodings={player1:0,player2:0};
  const actions=[],entryLandings=[],movements=[],chargeRolls=[],shadePlacements=[],numericVisibility={};
  let cardComparison,formationComparison,spawnObservation,scannerObservation,phaseLanding,reserveExchange;
  for(const [revision,receipt] of receipts.entries()) {
    const step=samples[revision];
    assert.equal(step.stateRevision,revision);assert.equal(step.policyId,checkpoint.policyId);
    assert.equal(step.observationHash,hash(step.observation));
    assert.equal(step.actionKey,step.candidateOrder[step.actionIndex]);
    assert.deepEqual(verifyPpoSignedProposal(host,envelope,step,receipt),receipt.proposal);
    if(reencode) {
      const seat=step.toPlay;
      const projection={state:projectStarcraftTmgStateForViewerV3(envelope.state,seat),viewer:{seatKey:seat},
        room:{stateHash:envelope.stateHash,stateRevision:revision}};
      const legal=host.native.engine.legalSpace(envelope,{internalServerAuthority:true,sideKey:seat});
      const {candidates,coverage}=enumeratePpoCandidates(host.rulePort,envelope,legal,checkpoint.freeze.candidateVersion);
      assert.ok(coverage.every(d=>d.accepted>0 && !d.unsampledChoices?.length));
      const knowledge=knowledgeAtEnvelope(envelope,projection,loaded.inputs.dataset,checkpoint.freeze.candidateVersion);
      const input=encodeVisibleDecision({roomProjection:projection,legalSpace:legal,candidates,freeze:checkpoint.freeze,knowledge});
      assert.equal(hash(input),step.observationHash,'acting seat input changed at r'+revision);
      assert.deepEqual(candidates.map(c=>c.key),step.candidateOrder);
      const prediction=evaluate(checkpoint,input);
      assert.equal(prediction.value,step.oldValue);
      assert.equal(prediction.logProbabilities[step.actionIndex],step.oldLogProb);
      actorReencodings[seat]++;
    }
    let changedEndpointRejected,definition=step.semantic.definitionId;
    if(!numericVisibility[step.toPlay] && envelope.state.board.markers?.some(m=>m.markerRole==='detection_aura')) {
      const {projection,knowledge}=viewAt(envelope,step.toPlay);
      const legal=host.native.engine.legalSpace(envelope,{internalServerAuthority:true,sideKey:step.toPlay});
      const candidate={key:step.actionKey,proposal:step.proposal,semantic:{...step.semantic}};
      const domain=legal.parameterDomains.find(d=>d.domainId===step.proposal.domainId);
      if(domain?.sourceKind==='card_feature')Object.assign(candidate.semantic,{definitionId:domain.definitionId,sourceCardId:domain.sourceInstanceId});
      const encode=observation=>encodeVisibleDecision({roomProjection:projection,legalSpace:legal,
        freeze:{...host.freeze,candidateVersion:CARD_AWARE_SPATIAL_CANDIDATES},knowledge:{...knowledge,observation},
        candidates:[candidate]}).global;
      const baseline=encode(knowledge.observation);
      const changes=modify=>{
        const altered=structuredClone(knowledge.observation);modify(altered);
        const other=encode(altered);return baseline.filter((x,i)=>x!==other[i]).length;
      };
      const markerChannels=changes(o=>{o.board.tableMarkers=o.board.tableMarkers.filter(m=>m.markerRole!=='detection_aura');});
      const abilityLockChannels=changes(o=>{
        const unit=[...o.sides.self.units,...o.sides.opponent.units].find(u=>u.type==='army_units:infested_missile_turret' && u.spawnRoundAbilityLimit);
        unit.spawnRoundAbilityLimit.active=!unit.spawnRoundAbilityLimit.active;
      });
      assert.ok(markerChannels>0 && abilityLockChannels>0);
      numericVisibility[step.toPlay]={revision,globalWidth:baseline.length,markerChannels,abilityLockChannels};
    }
    if(['resolve_unit_lifecycle_ability','resolve_relocation_ability'].includes(step.semantic.actionType)) {
      const legal=host.native.engine.legalSpace(envelope,{internalServerAuthority:true,sideKey:step.toPlay});
      definition=legal.parameterDomains.find(d=>d.domainId===step.proposal.domainId)?.definitionId;
    }
    if(!formationComparison && step.semantic.actionType==='deploy') {
      const legal=host.native.engine.legalSpace(envelope,{internalServerAuthority:true,sideKey:step.toPlay});
      const domain=legal.parameterDomains.find(d=>d.actionType==='deploy' && d.constraints.modelProfiles?.length===6);
      if(domain) {
        const rows=enumeratePpoCandidates(host.rulePort,envelope,{...legal,finiteActions:[],parameterDomains:[domain]},CARD_AWARE_SPATIAL_CANDIDATES);
        const plans=rows.candidates.map(c=>c.proposal.parameters);
        const independent=plans.some((a,i)=>plans.slice(i+1).some(b=>a.entrySegmentId===b.entrySegmentId
          && hash(a.path)===hash(b.path) && a.placements.filter((p,j)=>hash(p)!==hash(b.placements[j])).length===1));
        const along=new Map();
        for(const plan of plans) {
          if(!along.has(plan.entrySegmentId))along.set(plan.entrySegmentId,new Set());
          along.get(plan.entrySegmentId).add(plan.entryAlongEdgeMilliInches);
        }
        assert.ok(independent && [...along.values()].some(values=>values.size>=2));
        formationComparison={unit:domain.pieceId,accepted:plans.length,sameEdgeDifferentPositions:true,singleFollowerChange:true};
      }
    }
    if(step.semantic.actionType==='resolve_battlefield_asset_ability') {
      const legal=host.native.engine.legalSpace(envelope,{internalServerAuthority:true,sideKey:step.toPlay});
      const selected=legal.parameterDomains.find(d=>d.domainId===step.proposal.domainId);
      definition=selected.definitionId;
      if(!cardComparison) {
        const reviewed=legal.parameterDomains.filter(d=>d.sourceKind==='card_feature' && d.actionType===selected.actionType);
        const {candidates}=enumeratePpoCandidates(host.rulePort,envelope,{...legal,finiteActions:[],parameterDomains:reviewed},CARD_AWARE_SPATIAL_CANDIDATES);
        const {projection,knowledge}=viewAt(envelope,step.toPlay);
        const observation=encodeVisibleDecision({roomProjection:projection,legalSpace:legal,candidates,knowledge,
          freeze:{...host.freeze,candidateVersion:CARD_AWARE_SPATIAL_CANDIDATES}});
        const groups=new Map();
        for(const [i,c] of candidates.entries()) {
          assert.ok(knowledge.refs.has(c.semantic.sourceCardId));
          const key=hash(c.proposal.parameters);
          if(!groups.has(key))groups.set(key,new Map());
          groups.get(key).set(c.semantic.sourceCardId,hash(observation.candidates[i].features));
        }
        const shared=[...groups.values()].find(g=>g.size>=2);
        assert.ok(shared && new Set(shared.values()).size===shared.size,'same coordinate hid card source');
        cardComparison={atRevision:revision,distinctSourceCardsAtSameCoordinate:shared.size,
          distinctActionFeatureVectors:new Set(shared.values()).size,abilities:reviewed.map(d=>d.definitionId)};
      }
    }
    if(step.semantic.actionType==='deploy') {
      const changed=structuredClone(step);
      changed.proposal.parameters.path.at(-1).xMilliInches+=100;
      changed.candidateProposals[changed.actionIndex]=changed.proposal;
      assert.throws(()=>verifyPpoSignedProposal(host,envelope,changed,receipt));
      changedEndpointRejected=true;
    }
    const replay=host.native.engine.replay({initialEnvelope:envelope,journal:[receipt]});
    assert.ok(replay.ok,'signed action failed original replay at '+revision);
    envelope=replay.envelope;
    assert.equal(envelope.stateHash,receipt.postStateHash);
    const submitted=step.proposal.parameters;
    const ordinaryMove=['move','run','disengage'].includes(step.semantic.actionType)
      && submitted?.path?.length && Array.isArray(submitted.placements);
    if((submitted?.entrySegmentId || ordinaryMove) && submitted.leadingModelId) {
      const unit=envelope.state.pieces.find(u=>u.id===step.semantic.pieceId);
      assert.ok(unit.isOnField && !unit.isInReserves);
      const positions=step.semantic.actionType==='deploy' || ordinaryMove
        ? [{modelId:submitted.leadingModelId,...submitted.path.at(-1)},...submitted.placements] : submitted.placements;
      assert.deepEqual(positions.map(m=>m.modelId).sort(),unit.models.filter(m=>m.isOnField && !m.isDestroyed).map(m=>m.id).sort());
      for(const row of positions) {
        const model=unit.models.find(m=>m.id===row.modelId);
        assert.equal(Math.round(model.xInches*1000),row.xMilliInches);
        assert.equal(Math.round(model.yInches*1000),row.yMilliInches);
        assert.equal(model.baseRotationDegrees,row.rotationDegrees);
      }
      const landing={revision:revision+1,seat:step.toPlay,action:step.semantic.actionType,unit:unit.id,matchedModels:positions.length};
      if(submitted.entrySegmentId)entryLandings.push({...landing,entrySegment:submitted.entrySegmentId});
      else movements.push({...landing,leadingPath:submitted.path});
    }
    if(step.semantic.actionType==='charge') {
      const roll=receipt.events.find(e=>e.type==='charge_declared_and_rolled');
      assert.ok(roll && Number.isFinite(roll.chargeRoll) && Number.isFinite(roll.maxDistanceMilliInches));
      chargeRolls.push({revision:revision+1,seat:step.toPlay,unit:step.semantic.pieceId,
        leader:submitted.leadingModelId,targets:submitted.targets,roll:roll.chargeRoll,reachMilliInches:roll.maxDistanceMilliInches});
    }
    if(step.semantic.actionType==='resolve_charge') {
      const declaration=chargeRolls.findLast(row=>row.unit===step.semantic.pieceId && !row.resolution);
      assert.ok(declaration);
      const outcome=submitted.outcome;
      if(outcome==='failure')assert.ok(receipt.events.some(e=>e.type==='charge_failed'));
      declaration.resolution={revision:revision+1,outcome,...(submitted.failureProof?{proof:submitted.failureProof.kind}:{})};
    }
    if(step.semantic.actionType==='set_psionic_transfer_shade') {
      const event=receipt.events.find(e=>e.type==='psionic_transfer_shade_set');
      assert.ok(event && Number.isFinite(event.resourceCost));
      const cards=submitted.paymentCardInstanceIds;
      for(const id of cards)assert.equal(envelope.state.cardResources[step.toPlay].find(c=>c.cardInstanceId===id)?.readiness,'exhausted');
      const views=['player1','player2'].map(seat=>{
        const {knowledge}=viewAt(envelope,seat);
        const token=knowledge.observation.board.tokens.find(t=>t.tokenKind==='shade' && t.position.x===submitted.coordinate.xMilliInches/1000
          && t.position.y===submitted.coordinate.yMilliInches/1000);
        assert.equal(token?.owner,seat===step.toPlay?'self':'opponent');
        assert.ok(token.transfer.displacement && token.transfer.roundEndChoice);
        return {seat,owner:token.owner,position:token.position,transfer:token.transfer};
      });
      shadePlacements.push({revision:revision+1,unit:step.semantic.pieceId,resourceCost:event.resourceCost,
        paymentCardCount:cards.length,cardReadiness:'exhausted',views});
    }
    if(definition==='unit:artanis/phase-prism-movement-phase@1') {
      const p=step.proposal.parameters;
      const arriving=envelope.state.pieces.find(u=>u.id===p.activeUnitId);
      const leaving=envelope.state.pieces.find(u=>u.id===p.targetUnitId);
      assert.ok(arriving.isOnField && !arriving.isInReserves && leaving.isInReserves && !leaving.isOnField);
      assert.ok(leaving.models.every(m=>m.isOnField===false));
      const manifest=envelope.state.reserveManifestBySide[step.toPlay];
      assert.equal(manifest.find(r=>r.pieceId===arriving.id).deploymentStatus,'deployed');
      assert.equal(manifest.find(r=>r.pieceId===leaving.id).deploymentStatus,'in_reserves');
      for(const target of p.placementPlan.placements) {
        const model=arriving.models.find(m=>m.id===target.modelId);
        assert.equal(Math.round(model.xInches*1000),target.xMilliInches);
        assert.equal(Math.round(model.yInches*1000),target.yMilliInches);
      }
      reserveExchange={revision:envelope.stateRevision,arriving:arriving.id,returning:leaving.id,
        returnedModels:leaving.models.length,reserveManifestMatches:true};
    }
    if(definition==='card:warp_prism/phase-any@1') {
      const piece=envelope.state.pieces.find(p=>p.id===step.semantic.pieceId);
      const positions=step.proposal.parameters.placements;
      for(const target of positions) {
        const model=piece.models.find(m=>m.id===target.modelId);
        assert.equal(Math.round(model.xInches*1000),target.xMilliInches);
        assert.equal(Math.round(model.yInches*1000),target.yMilliInches);
        assert.equal(model.baseRotationDegrees,target.rotationDegrees);
      }
      phaseLanding={revision:envelope.stateRevision,piece:piece.id,matchedModelPositions:positions.length};
    }
    if(definition==='card:infested_command_center/scanner-sweep-any@1') {
      scannerObservation=['player1','player2'].map(seat=>{
        const {observation}=viewAt(envelope,seat).knowledge;
        const mark=observation.board.tableMarkers.find(m=>m.markerRole==='detection_aura');
        assert.equal(mark.owner,seat===step.toPlay?'self':'opponent');
        assert.deepEqual(mark.detection,{rangeInches:6,removesHidden:true});
        assert.equal(mark.position.x,step.proposal.parameters.coordinate.xMilliInches/1000);
        assert.equal(mark.position.y,step.proposal.parameters.coordinate.yMilliInches/1000);
        const tumors=observation.board.tokens.filter(t=>t.tokenKind==='creep_tumor');
        assert.ok(tumors.length && tumors.every(t=>t.owner===mark.owner));
        return {seat,owner:mark.owner,position:[mark.position.x,mark.position.y],detection:mark.detection,
          cleanup:mark.cleanupDisposition,physicalPresence:mark.physicalPresence,creepTokens:tumors.length};
      });
    }
    if(definition==='card:stukov_s_forces/hostile-incubation-any@1') {
      spawnObservation=['player1','player2'].map(seat=>{
        const {observation}=viewAt(envelope,seat).knowledge;
        const relation=seat===step.toPlay?'self':'opponent';
        const unit=observation.sides[relation].units.find(u=>u.type==='army_units:infested_missile_turret' && u.isOnField);
        assert.deepEqual(unit?.spawnRoundAbilityLimit,{spawnedInRound:envelope.state.round,exceptAbility:'Structure',active:true});
        assert.ok(observation.board.entryEdges.length>=2);
        const card=observation.sides[relation].cards.find(c=>c.recordKey==='tactical_cards:stukov_s_forces');
        assert.equal(card?.readiness,'exhausted');
        return {seat,relation,abilityLimit:unit.spawnRoundAbilityLimit,publicFactionCard:card.readiness,
          tableEdgeSegments:observation.board.entryEdges.length};
      });
    }
    actions.push({revision:revision+1,seat:step.toPlay,action:step.semantic.actionType,definition,
      candidateCount:step.candidateOrder.length,piece:step.semantic.pieceId,entry:step.proposal.parameters?.entrySegmentId,
      coordinate:step.proposal.parameters?.coordinate,changedEndpointRejected,
      submittedProposalHash:hash(step.proposal),signedProposalHash:hash(receipt.proposal),postStateHash:envelope.stateHash});
  }
  assert.equal(envelope.stateHash,bundle.currentAggregate.envelope.stateHash);
  const state=envelope.state;
  const result={roomId,minerals,initialStateHash:bundle.initialEnvelope.stateHash,verifiedReceipts:actions.length,
    finalStateHash:envelope.stateHash,round:state.round,phase:state.phase,terminal:state.terminal===true||state.gameOver===true,
    scores:state.scores,actions,formationComparison,cardComparison,spawnObservation,scannerObservation,phaseLanding,reserveExchange,entryLandings,movements,chargeRolls,shadePlacements,numericVisibility,...(reencode?{actorReencodings}:{}),eligibleForTraining:false,trainingTruth:false};
  await atomicWrite(path.join(root,'docs/development/ppo/evidence/standard-spatial-prefix.public.json'),JSON.stringify(result,null,2)+'\n');
  console.log(JSON.stringify({verifiedReceipts:actions.length,finalStateHash:envelope.stateHash,round:state.round,terminal:result.terminal}));
} finally {host.native.close();}
