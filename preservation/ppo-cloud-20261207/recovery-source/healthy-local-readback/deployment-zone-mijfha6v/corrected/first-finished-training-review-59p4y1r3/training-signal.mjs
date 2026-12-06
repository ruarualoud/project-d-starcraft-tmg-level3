import {inspectEpisodeGradient} from './full-episode-gradient.mjs';
import {terminalCredit} from './terminal-credit-diagnostic.mjs';
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

const [root,roomDir,mode,reviewDir] = process.argv.slice(2);
const read = async path=>JSON.parse(await readFile(path,'utf8'));
const load = path=>import(pathToFileURL(join(root,path)));
const {advantages,evaluate,lossAndGradient,verifyPolicy} = await load('packages/ppo/actor-critic-v1.mjs');
const {hashStarcraftTmgContract:hash} = await load('packages/authoritative-engine/referee-crypto-v1.mjs');
const {hasCompletePpoSeatVisibility} = await load('scripts/support/starcraft-ppo-seat-visibility-audit.mjs');
const collection=await read(join(roomDir,'../collection.public.json'));
const verification=await read(join(roomDir,'../verification.public.json'));
assert.equal(verification.sourceCollectionHash,hash(collection));
assert.equal(collection.results.length,1);assert.equal(verification.results.length,1);
const [item]=collection.results,[cold]=verification.results;
const summary=await read(join(reviewDir,'first-native-terminal.public.json'));
assert.equal(item.episodeId,summary.room);
assert.equal(collection.policyId,verification.policyId);
assert.equal(summary.revision,item.decisions);
assert.equal(summary.revision,item.acceptedJournal);
assert.equal(item.acceptedJournal,cold.checks.actions);
assert.equal(cold.episodeId,item.episodeId);assert.equal(cold.rolloutHash,item.rolloutHash);
assert.equal(cold.finalStateHash,item.finalStateHash);assert.equal(cold.finalStateHash,summary.stateHash);
const technical=cold.terminal===true && item.terminated===true && item.truncated===false
    && cold.coldProcessReplay===true && cold.actorReencodingMatches===true
    && cold.admission.technicalEligibilityChecksPassed===true
    && cold.fullMatch.minerals.player1===2000 && cold.fullMatch.minerals.player2===2000
    && hasCompletePpoSeatVisibility(cold, mode==='locked'?'open':'closed')
    && cold.fullMatch.reasons.every(reason=>reason==='full_match_not_admitted');
const result={room:item.episodeId,mode,decisions:item.decisions,terminal:item.terminal,
    sourceCollectionHash:verification.sourceCollectionHash,rolloutHash:item.rolloutHash,
    learnerTrajectoryHash:cold.trajectoryHash,finalStateHash:cold.finalStateHash,
    seatVisibilityPositions:cold.checks.seatVisibility?.positions,technical,
    formalScopeEligible:cold.fullMatch.eligible,scopeReasons:cold.fullMatch.reasons,
    coldAdmission:cold.admission.technicalEligibilityChecksPassed,weightsUpdated:false,trainingTruth:false};
if(technical){
    const rollout=await read(join(roomDir,'rollout.json')), policy=await read(join(roomDir,'behavior-checkpoint.json'));
    const {rolloutHash,...payload}=rollout;
    assert.equal(rolloutHash,hash(payload));assert.equal(rolloutHash,item.rolloutHash);
    verifyPolicy(policy);assert.equal(policy.policyId,rollout.policyId);
    assert.equal(rollout.steps.length,item.decisions);
    const report=inspectEpisodeGradient({policy,steps:rollout.steps,advantages,evaluate,lossAndGradient});
    result.terminalCredit=terminalCredit(rollout.steps);
    result.readOnlyTrainingDiagnostics=report;
    result.learningSignal={recordedTerminalRewardReachesAMultiChoice:result.terminalCredit.groups.some(g=>g.maxAbsoluteContribution>0),
        fullEpisodeActorGradientNonzeroWithoutEntropy:report.actorGradientNorm>0,fullEpisodeCriticGradientNonzero:report.criticGradientNorm>0,
        independentGames:1,competitiveStrengthMeasured:false};
    verifyPolicy(policy);
}
await writeFile(join(reviewDir,'first-game-training-quality.public.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({room:result.room,decisions:result.decisions,technical:result.technical,weightsUpdated:false}));