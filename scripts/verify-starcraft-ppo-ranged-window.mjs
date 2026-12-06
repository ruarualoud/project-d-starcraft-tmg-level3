// Run against independently restored reaction and armour positions from the same signed room.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import {createInterface} from 'node:readline';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {openWave3EngineeringStoreV1} from './support/wave3-room-boundary-fixture-v1.mjs';
import {actionSummary,knowledgeAtEnvelope} from './support/starcraft-ppo-v31-host-v1.mjs';
import {verifyPpoSeatKnowledge} from './support/starcraft-ppo-seat-visibility-audit.mjs';
import {projectStarcraftTmgStateForViewerV3 as project} from '../packages/room-runtime/in-memory-room-v1.mjs';
import {createOfficialReactionFamilyAdapterV1} from '../packages/product-composition/official-reaction-family-adapter-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createPolicy,verifyPolicy,evaluate,randomStream} from '../packages/ppo/actor-critic-v1.mjs';
import {createPpoDecisionPort,encodeVisibleDecision} from '../packages/ppo/decision-port-v1.mjs';
import {PLAYER_ENCODER,RANGED_PLAYER_ENCODER} from '../packages/ppo/player-knowledge-v2.mjs';

const [reactionDir,armourDir,samplesFile,reportFile]=process.argv.slice(2);
assert.ok(reportFile,'supply two restored room directories, the signed samples covering both, and an output file');
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=async f=>JSON.parse(await fs.readFile(f,'utf8'));
const dataset=await read(path.join(root,'content/source-releases/wave4-20261127/dataset.json'));
const roomId=path.basename(reactionDir);
assert.equal(path.basename(armourDir),roomId);
const policy=await read(path.join(reactionDir,'behavior-checkpoint.json'));
verifyPolicy(policy);
assert.equal(policy.encoderVersion,PLAYER_ENCODER);
const candidatePolicy=createPolicy({globalSize:policy.critic.input,candidateSize:policy.actor.input-policy.critic.input,
  freeze:policy.freeze,encoderVersion:RANGED_PLAYER_ENCODER,seed:17});
verifyPolicy(candidatePolicy);
assert.notEqual(candidatePolicy.policyId,policy.policyId);

// Rebuild every reaction using the native card/payment adapter. The stored ordering also
// includes the outer Room domain ID. Its features must equal the original recording.
function menu(state,step) {
  if(step.candidateProposals.length===1) {
    assert.equal(step.proposal.kind,'finite');
    return [{key:step.actionKey,semantic:step.semantic,proposal:step.proposal}];
  }
  const adapter=createOfficialReactionFamilyAdapterV1(state.officialReactionFamilySourceBundle);
  const domains=adapter.legalSpace(state,{sideKey:step.toPlay}).parameterDomains;
  assert.equal(domains.length,step.candidateProposals.length);
  return step.candidateProposals.map((proposal,i)=>{
    const kind=step.candidateCoverage.find(x=>x.domainId===proposal.domainId)?.actionType;
    const options=domains.filter(x=>x.actionType===kind);
    assert.equal(options.length,1);
    const [domain]=options;
    const action=adapter.preview(state,{domain,parameters:proposal.parameters}).action;
    const semantic=actionSummary(action,proposal.parameters);
    if(domain.sourceKind==='card_feature'){
      semantic.definitionId=domain.definitionId;
      semantic.sourceCardId=domain.sourceInstanceId;
    }
    assert.equal(hash(proposal),step.candidateOrder[i]);
    return {key:step.candidateOrder[i],semantic,proposal};
  });
}

async function check(directory) {
  const store=openWave3EngineeringStoreV1({directory,filename:'room.sqlite',readOnly:true});
  let envelope;
  try { ({envelope}=await store.loadOwnedRoom(roomId)); } finally {store.close();}
  const revision=envelope.stateRevision;
  const records=createInterface({input:createReadStream(samplesFile),crlfDelay:Infinity});
  let step;
  for await(const line of records){const row=JSON.parse(line);if(row.stateRevision===revision){step=row;break;}}
  assert.equal(step?.stateHash,envelope.stateHash);
  const state=envelope.state,parent=state.pendingOfficialRangedPrecisionChoice;
  const reaction=directory===reactionDir;
  assert.equal(parent.stage,reaction?'reaction':'evade');
  const candidates=menu(state,step);
  function input(source,version,seat=step.toPlay) {
    const stateHash=source===state?envelope.stateHash:hash(source);
    const projection={state:project(source,seat),viewer:{seatKey:seat},room:{roomId,stateRevision:revision,stateHash},
      matchBinding:{bindingHash:step.matchBindingHash}};
    const knowledge=knowledgeAtEnvelope({...envelope,state:source,stateHash},projection,dataset,policy.freeze.candidateVersion,version);
    const legalSpace={sideKey:seat,revision,stateHash,legalSpaceHash:step.legalSpaceHash,parameterDomains:[]};
    return {roomProjection:projection,knowledge,legalSpace,candidates,freeze:policy.freeze};
  }
  const baseline=encodeVisibleDecision(input(state,PLAYER_ENCODER));
  assert.deepEqual(baseline,step.observation);
  assert.deepEqual(evaluate(policy,baseline).probabilities,step.probabilities);
  const enriched=input(state,RANGED_PLAYER_ENCODER),observation=encodeVisibleDecision(enriched);
  assert.deepEqual(observation.candidates,baseline.candidates);
  assert.notDeepEqual(observation.global,baseline.global);
  const changed=structuredClone(state),hidden=structuredClone(state);
  const modified=changed.pendingOfficialRangedPrecisionChoice,hiddenPool=hidden.pendingOfficialRangedPrecisionChoice;
  if(reaction){
    assert.equal(state.pendingOfficialReactionWindow.triggerKind,'before_armour_roll');
    const index=parent.failedHitDieIndices.find(i=>parent.hitRolls[i]<=2);
    assert.ok(Number.isInteger(index));
    modified.hitRolls[index]=parent.hitRolls[index]===1?2:1;
    hiddenPool.defenceChance={...hiddenPool.defenceChance,unrevealedTestFaces:[6,6,6]};
  }else{
    const armour=modified.armourFacts.armour;
    assert.equal(armour.rolls.length,armour.dice);
    armour.rolls[0]=armour.rolls[0]===1?2:1;
    assert.ok(hiddenPool.armourFacts.armour.unusedPreallocatedRolls.length>0);
    const spare=hiddenPool.armourFacts.armour.unusedPreallocatedRolls.map(x=>x===6?1:x+1);
    hiddenPool.armourFacts.armour.unusedPreallocatedRolls=spare;
    hiddenPool.armourRolls=[...hiddenPool.armourFacts.armour.rolls,...spare];
  }
  const bySeat={};
  for(const seat of ['player1','player2']){
    const {knowledge}=input(state,RANGED_PLAYER_ENCODER,seat);
    verifyPpoSeatKnowledge(envelope,knowledge,dataset,knowledge.observation.mode);
    const poisoned=structuredClone(knowledge);
    poisoned.observation.rangedAttack.unusedPreallocatedRolls=[6];
    assert.throws(()=>verifyPpoSeatKnowledge(envelope,poisoned,dataset,knowledge.observation.mode),
      /ranged observation differs/);
    const facts=source=>input(source,RANGED_PLAYER_ENCODER,seat).knowledge.observation.rangedAttack;
    const original=facts(state);
    assert.deepEqual(original.hitRolls,parent.hitRolls);
    assert.deepEqual(facts(hidden),original);
    assert.notDeepEqual(facts(changed),original);
    if(reaction)assert.equal(original.reaction.priority,seat===step.toPlay?'self':'opponent');
    else assert.deepEqual(original.armour.rolls,parent.armourFacts.armour.rolls);
    assert.ok(!JSON.stringify(original).includes('unusedPreallocatedRolls'));
    bySeat[seat]=original;
  }
  const alternative=encodeVisibleDecision(input(changed,RANGED_PLAYER_ENCODER));
  assert.notDeepEqual(alternative.global,observation.global);
  assert.deepEqual(encodeVisibleDecision(input(hidden,RANGED_PLAYER_ENCODER)),observation);
  assert.deepEqual(encodeVisibleDecision(input(changed,PLAYER_ENCODER)),baseline);
  let sample;
  const port=createPpoDecisionPort({policy:candidatePolicy,freeze:policy.freeze,random:randomStream(71),
    readKnowledge:()=>enriched.knowledge,onSample:row=>{sample=row;}});
  await port.decide({...enriched,scope:{roomId,seatKey:step.toPlay,matchBindingHash:step.matchBindingHash},
    spatialActionSpace:{ppo:{candidates,coverage:step.candidateCoverage}}});
  assert.deepEqual(sample.observation,observation);
  assert.deepEqual(sample.probabilities,evaluate(candidatePolicy,observation).probabilities);
  assert.throws(()=>evaluate(policy,observation));
  return {revision,stateHash:envelope.stateHash,actor:step.toPlay,options:candidates.length,bySeat,
    changedNumericChannels:alternative.global.filter((v,i)=>v!==observation.global[i]).length,
    originalObservation:step.observationHash,newObservation:hash(observation),allOriginalCandidatesMatched:true,
    hiddenInterference:false,portSampleVerified:true,bothSeatAuditVerified:true,spareFieldRejected:true};
}
const positions=[];
for(const directory of [reactionDir,armourDir])positions.push(await check(directory));
await fs.writeFile(reportFile,JSON.stringify({room:roomId,originalPolicy:policy.policyId,
  engineeringPolicy:candidatePolicy.policyId,encoder:RANGED_PLAYER_ENCODER,positions,
  fullMatchVerified:false,trainingTruth:false},null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify(positions.map(p=>({revision:p.revision,options:p.options,changed:p.changedNumericChannels}))));
