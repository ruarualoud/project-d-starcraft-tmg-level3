import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../authoritative-engine/referee-crypto-v1.mjs';
import {evaluate,verifyPolicy} from './actor-critic-v1.mjs';

const SCHEMA='starcraft_ppo_numeric_trajectory_v1';
function seal(body) {return {...body,contentIdentity:{kind:SCHEMA,algorithm:'sha256-canonical-json-v1',hash:hash(body)}};}
export function nativeTerminalReward(state,seat) {
  assert.ok(state.terminal===true||state.gameOver===true,'terminal reward requires a native terminal state');
  if(['player1','player2'].includes(state.winner))return state.winner===seat?1:-1;
  assert.ok(['','draw','tie'].includes(state.winner)&&Number.isFinite(state.scores?.player1)
    &&state.scores.player1===state.scores.player2,'unknown terminal winner cannot be relabelled a draw');
  return 0;
}

// A separate, explicitly typed learner projection. The source compiler's raw
// trajectory is preserved byte-for-byte. Its open-roster maps are NOT model
// inputs, and are never exempted from the existing governance leak rules.
export function createPpoTrainingDataAdapter({sourceTrajectory,rollout,policy,sourceVerifier,infrastructureFailure=false}) {
  assert.equal(typeof sourceVerifier,'function');sourceVerifier(sourceTrajectory);verifyPolicy(policy);
  const {rolloutHash,...rolloutBody}=rollout;assert.equal(hash(rolloutBody),rolloutHash);
  assert.equal(rollout.trajectoryHash,sourceTrajectory.contentIdentity.hash);
  assert.equal(rollout.policyId,policy.policyId);
  assert.equal(rollout.steps.length,sourceTrajectory.steps.length);
  const steps=rollout.steps.map((sample,i)=>{
    const source=sourceTrajectory.steps[i];
    assert.equal(sample.selectionMode,'on_policy_categorical');
    assert.equal(sample.toPlay,source.toPlay);assert.equal(sample.stateHash,source.actorInput.stateHash);
    assert.equal(sample.stateRevision,source.revision.before);assert.equal(sample.legalSpaceHash,source.actorInput.legalSpaceHash);
    assert.equal(sample.receiptHash,source.outcome.journalHash);assert.equal(sample.postStateHash,source.outcome.postStateHash);
    assert.deepEqual(sample.proposal,sample.candidateProposals[sample.actionIndex]);
    assert.equal(hash(sample.signedProposal??sample.proposal),hash(source.action.proposal));assert.equal(hash(sample.observation),sample.observationHash);
    assert.deepEqual(sample.candidateOrder,sample.observation.candidates.map(c=>c.key));
    assert.equal(sample.policyId,policy.policyId);
    const predicted=evaluate(policy,sample.observation);
    assert.ok(Math.abs(predicted.logProbabilities[sample.actionIndex]-sample.oldLogProb)<1e-10);
    assert.ok(Math.abs(predicted.value-sample.oldValue)<1e-10);
    return {stepIndex:i,toPlay:sample.toPlay,revision:source.revision,
      actorInput:{informationPolicy:'acting_seat_numeric_features_and_current_candidate_keys_v1',seatKey:sample.toPlay,
        stateHash:sample.stateHash,stateRevision:sample.stateRevision,legalSpaceHash:sample.legalSpaceHash,
        observation:structuredClone(sample.observation),containsFutureOutcome:false,containsOpponentPrivateState:false},
      recurrentState:{fullFutureOutcomeIncluded:false,kind:'stateless_mlp'},
      behaviour:{policyId:sample.policyId,actionIndex:sample.actionIndex,actionKey:sample.actionKey,
        oldLogProb:sample.oldLogProb,oldValue:sample.oldValue},
      action:source.action,source:source.source,
      targets:{reward:sample.reward,terminated:sample.terminated,truncated:sample.truncated,areNotActorInput:true},
      eligibleForTraining:false,trainingTruth:false};
  });
  const projected=seal({schemaVersion:SCHEMA,episodeId:rollout.episodeId,
    sourceTrajectoryHash:sourceTrajectory.contentIdentity.hash,rolloutHash,runQuality:{infrastructureFailure},
    versions:{...structuredClone(sourceTrajectory.versions),ppo:{policyId:policy.policyId,freeze:policy.freeze}},
    sourceLineage:structuredClone(sourceTrajectory.sourceLineage),splitIdentity:sourceTrajectory.splitIdentity,
    steps,terminal:structuredClone(sourceTrajectory.terminal),eligibleForTraining:false,trainingTruth:false});
  // Callers own the returned object. Keep the canonical identity bound to its reconstruction.
  const reconstructedIdentity = { ...projected.contentIdentity };
  function verify(candidate) {
    const {contentIdentity,...body}=candidate;
    assert.equal(candidate.schemaVersion,SCHEMA);assert.equal(contentIdentity?.hash,hash(body));
    assert.deepEqual(contentIdentity,reconstructedIdentity,'numeric learner projection differs from source-bound reconstruction');
    assert.ok(candidate.steps.every(s=>s.actorInput.observation.global.every(Number.isFinite)
      &&s.actorInput.observation.candidates.every(c=>c.features.every(Number.isFinite))));
    sourceVerifier(sourceTrajectory);
    return true;
  }
  verify(projected);
  return {trajectory:projected,verify};
}
