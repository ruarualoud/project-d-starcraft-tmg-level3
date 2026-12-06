import assert from 'node:assert/strict';
import fs from 'node:fs/promises';import path from 'node:path';import {pathToFileURL} from 'node:url';
const [root,recoveredDir,out]=process.argv.slice(2),load=f=>import(pathToFileURL(path.join(root,f)));
const {readVerifiedPpoSourceTrajectory}=await load('scripts/lib/ppo-trajectory-file.mjs');
const {createStarcraftTmgPlayerViewTrajectoryCompilerV1}=await load('packages/training-data/player-view-trajectory-v1.mjs');
const {createStarcraftTmgTrainingGovernanceV1}=await load('packages/training-data/training-governance-v1.mjs');
const {createPpoTrainingDataAdapter}=await load('packages/ppo/training-data-v1.mjs');
const {hashStarcraftTmgContract:hash}=await load('packages/authoritative-engine/referee-crypto-v1.mjs');
const {verifyPolicy,seatSamplingStreams,replaySampledDecision}=await load('packages/ppo/actor-critic-v1.mjs');
const read=async file=>JSON.parse(await fs.readFile(file));
const collection=await read(path.join(recoveredDir,'collection.public.json'));
const report=await read(path.join(recoveredDir,'verification.public.json')),item=collection.results[0],cold=report.results[0];
assert.equal(hash(collection),report.sourceCollectionHash);
const room=path.join(recoveredDir,item.episodeId);assert.notEqual(room,item.directory); // Only the physical read is redirected in this proof.
const unavailable=()=>{throw Error('independent native replay was completed before archival');};
const compiler=createStarcraftTmgPlayerViewTrajectoryCompilerV1({roomStore:{loadReplayBundle:unavailable},authorityEngine:{replay:unavailable,legalSpace:unavailable}});
const {trajectory,verify}=await readVerifiedPpoSourceTrajectory({...item,directory:room},compiler.verify);
const rollout=await read(path.join(room,'rollout.json')),policy=await read(path.join(recoveredDir,'behavior-checkpoint.json'));
const {rolloutHash,...body}=rollout;assert.equal(hash(body),rolloutHash);assert.equal(rolloutHash,cold.rolloutHash);
verifyPolicy(policy);const streams=seatSamplingStreams(rollout.seed);
for (const row of rollout.steps){const chosen=replaySampledDecision(policy,row.observation,streams[row.toPlay],row);assert.deepEqual(chosen.probabilities,row.probabilities);}
const learner=createPpoTrainingDataAdapter({sourceTrajectory:trajectory,rollout,policy,sourceVerifier:verify});
assert.deepEqual(learner.trajectory,await read(path.join(room,'learner-trajectory.json')));
const governance=createStarcraftTmgTrainingGovernanceV1({trajectoryVerifier:learner.verify});
const audit=governance.auditTrajectory(learner.trajectory);
assert.deepEqual(governance.assessEligibility({trajectory:learner.trajectory,audit,infrastructureFailure:false}),cold.admission);
assert.equal(learner.trajectory.contentIdentity.hash,cold.trajectoryHash);assert.equal(trajectory.contentIdentity.hash,cold.sourceTrajectoryHash);
assert.equal(trajectory.sourceLineage.finalStateHash,cold.finalStateHash);assert.equal(rollout.truncated,true);assert.equal(rollout.terminated,false);
const proof={sourceHash:trajectory.contentIdentity.hash,rolloutHash,learnerHash:cold.trajectoryHash,
  originalColdReportHash:hash(report),finalStateHash:cold.finalStateHash,
  originalCollectionDigestMatches:true,bothSeatPositions:cold.checks.seatVisibility.positions,
  learnerRebuiltFromRestoredSource:true,restoredSeedDraws:rollout.steps.length,admissionUnchanged:true,
  naturalTerminal:false,countsAsCampaignMatch:false,trainingTruth:false};
await fs.writeFile(out,JSON.stringify(proof,null,2)+'\n',{flag:'wx'});