import {COMBAT_PLAYER_ENCODER,isPlayerKnowledgeEncoder} from './player-knowledge-v2.mjs';
import {encodeKnowledgeDecision} from './knowledge-features-v2.mjs';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../authoritative-engine/referee-crypto-v1.mjs';
import {ENCODER_VERSION,evaluate,sample,verifyPolicy} from './actor-critic-v1.mjs';

const PHASES=['start_of_round','movement','assault','combat','end_of_round','cleanup'];
const aliveModels=p=>(p?.models||[]).filter(m=>!m.isDestroyed&&m.isOnField!==false);
const onField=p=>p?.isOnField&&!p.isDestroyed;
const clamp=x=>{assert.ok(Number.isFinite(x),'visible numeric feature is invalid');return Math.max(-2,Math.min(2,x));};
function pieceFeatures(p,width,height) {
  const models=aliveModels(p);
  return [models.length/10,(p?.currentSupply??0)/10,(p?.damageMarker??0)/20,
    models.length?models.reduce((n,m)=>n+(m.xInches??0),0)/models.length/width:0,
    models.length?models.reduce((n,m)=>n+(m.yInches??0),0)/models.length/height:0,p?.isDestroyed?1:0];
}
export function encodeVisibleDecision(input) {
  if(input.knowledge) return encodeKnowledgeDecision(input);
  const {roomProjection,legalSpace,candidates,freeze}=input;
  const state=roomProjection.state,seat=roomProjection.viewer.seatKey;
  assert.ok(state&&['player1','player2'].includes(seat));
  assert.equal(legalSpace.sideKey,seat);
  assert.equal(legalSpace.stateHash,roomProjection.room.stateHash);
  assert.equal(legalSpace.revision,roomProjection.room.stateRevision);
  const other=seat==='player1'?'player2':'player1';
  const pieces=(state.pieces||[]).filter(onField),own=pieces.filter(p=>p.sideKey===seat),enemy=pieces.filter(p=>p.sideKey===other);
  const width=state.board?.widthInches??60,height=state.board?.heightInches??44;
  const global=[1,(state.round??0)/5,...PHASES.map(p=>state.phase===p?1:0),
    (state.scores?.[seat]??0)/10,(state.scores?.[other]??0)/10,
    own.reduce((n,p)=>n+aliveModels(p).length,0)/20,enemy.reduce((n,p)=>n+aliveModels(p).length,0)/20,
    own.reduce((n,p)=>n+(p.damageMarker??0),0)/40,enemy.reduce((n,p)=>n+(p.damageMarker??0),0)/40,
    (state.cardResources?.[seat]||[]).filter(r=>r.readiness==='ready').length/10,
    state.firstPlayerSideKey===seat?1:0];
  const rows=candidates.map(c=>{
    const a=c.semantic,actor=pieces.find(p=>p.id===a.pieceId),target=pieces.find(p=>p.id===a.targetId);
    const type=String(a.actionType),af=pieceFeatures(actor,width,height),tf=pieceFeatures(target,width,height);
    // Semantic action categories and visible actor/target geometry. Opaque
    // action keys, Room identities and source proofs are never model features.
    const features=[1,/pass|decline|skip/.test(type)?1:0,/hold/.test(type)?1:0,
      /attack|shoot|fight|wave/.test(type)?1:0,/roll|resolve/.test(type)?1:0,
      /reaction|sacrifice|empower/.test(type)?1:0,/first_actor|initiative/.test(type)?1:0,
      c.proposal.kind==='parameterized'?1:0,a.chosenFirstActorSideKey===seat?1:0,
      actor?.sideKey===seat?1:0,target?.sideKey===other?1:0,...af,...tf,
      actor&&target?Math.hypot(af[3]-tf[3],af[4]-tf[4]):0];
    return {key:c.key,features:features.map(clamp)};
  });
  assert.ok(rows.length>0);
  return {encoderVersion:ENCODER_VERSION,freezeHash:hash(freeze),global:global.map(clamp),candidates:rows};
}

export function createPpoDecisionPort({policy,freeze,random,onSample,readKnowledge,greedy=false}) {
  verifyPolicy(policy,freeze);
  return {async decide(input) {
    const projection=input.roomProjection,space=input.legalSpace;
    assert.equal(input.scope.seatKey,projection.viewer.seatKey);
    assert.equal(input.scope.roomId,projection.room.roomId);
    assert.equal(input.scope.matchBindingHash,projection.matchBinding.bindingHash);
    let candidates=input.spatialActionSpace?.ppo?.candidates;
    if(!candidates) {
      assert.equal(space.parameterDomains.length,0,'missing Host candidate generation');
      candidates=space.finiteActions.map(f=>({key:f.actionKey,proposal:{kind:'finite',actionKey:f.actionKey},semantic:f.action}));
    }
    const knowledge=isPlayerKnowledgeEncoder(policy.encoderVersion)?await readKnowledge(projection):undefined;
    const movementOptions=[];
    const observation=encodeVisibleDecision({roomProjection:projection,legalSpace:space,candidates,freeze,knowledge,
      onMovementOption:option=>movementOptions.push(option)});
    let chosen=sample(policy,observation,random);
    if(greedy) {const out=evaluate(policy,observation),index=out.probabilities.indexOf(Math.max(...out.probabilities));
      chosen={...chosen,index,key:candidates[index].key,oldLogProb:out.logProbabilities[index]};}
    const selected=candidates[chosen.index];assert.equal(selected.key,chosen.key);
    const record={schema:'starcraft_ppo_sample_v1',stateRevision:projection.room.stateRevision,stateHash:projection.room.stateHash,
      ...(policy.behaviorSegment?{encoderVersion:policy.encoderVersion,behaviorSegmentId:policy.behaviorSegment.segmentId}:{}),
      ...(knowledge?.encoderVersion===COMBAT_PLAYER_ENCODER?{publicJournalSequence:knowledge.publicJournalSequence}:{}),
      matchBindingHash:projection.matchBinding.bindingHash,legalSpaceHash:space.legalSpaceHash,
      toPlay:projection.viewer.seatKey,policyId:policy.policyId,observation,observationHash:hash(observation),
      actionIndex:chosen.index,actionKey:chosen.key,proposal:selected.proposal,semantic:selected.semantic,
      ...(movementOptions.length?{movementOptions:movementOptions.map(option=>({...option,probability:chosen.probabilities[option.index]}))}:{}),
      oldLogProb:chosen.oldLogProb,oldValue:chosen.oldValue,probabilities:chosen.probabilities,
      candidateOrder:candidates.map(c=>c.key),candidateProposals:candidates.map(c=>c.proposal),
      candidateCoverage:input.spatialActionSpace?.ppo?.coverage??[],rngAfter:chosen.rngAfter,
      selectionMode:greedy?'greedy_evaluation':'on_policy_categorical',reward:null,terminated:false,truncated:false,trainingTruth:false};
    await onSample?.(record);
    return {proposal:selected.proposal,selectedReason:'PPO categorical policy over current Host-verified candidates',
      scoreOrPositionValue:String(chosen.oldValue),risk:'Untrained or candidate policy; limited discrete scenario',
      rejectedAlternatives:[],publicDecisionSummary:{policyId:policy.policyId,actionKey:chosen.key,value:chosen.oldValue},
      providerTrace:{agentVersion:policy.policyId,providerCalls:0},trainingTruth:false};
  }};
}
