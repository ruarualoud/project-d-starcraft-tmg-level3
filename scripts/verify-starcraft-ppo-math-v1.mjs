import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createPolicy,evaluate,advantages,resolvePpoGaeLambda,lossAndGradient,ppoUpdate,ENCODER_VERSION,sealPolicy} from '../packages/ppo/actor-critic-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {nativeTerminalReward} from '../packages/ppo/training-data-v1.mjs';
import {normalizeAuthorityState} from '../packages/authoritative-engine/transition-v1.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const freeze={kind:'numerical_diagnostic_only',notStarcraftTraining:true};
const policy=createPolicy({globalSize:2,candidateSize:2,freeze,hidden:3});
const observation={encoderVersion:ENCODER_VERSION,freezeHash:hash(freeze),global:[1,0.3],
  candidates:[{key:'a',features:[1,0.7]},{key:'b',features:[1,-0.4]}]};
const old=evaluate(policy,observation);
function step(index,toPlay,reward=0){return {observation,observationHash:hash(observation),policyId:policy.policyId,
  actionIndex:index,actionKey:observation.candidates[index].key,oldLogProb:old.logProbabilities[index],oldValue:old.value,
  toPlay,reward,terminated:false,truncated:false};}
const checks=[];
assert.equal(nativeTerminalReward({terminal:true,winner:'',scores:{player1:0,player2:0}},'player1'),0);
// The mission returns a null winner; the signed Room has already normalized it.
const signedDraw=normalizeAuthorityState({round:5,phase:'cleanup',terminal:true,gameOver:true,winner:null,
  terminalReason:'mission_scheduled_round_limit',scores:{player1:3,player2:3}},22);
assert.equal(signedDraw.winner,'');
for(const seat of ['player1','player2'])assert.equal(nativeTerminalReward(signedDraw,seat),0);
assert.throws(()=>nativeTerminalReward({terminal:false,winner:'',scores:{player1:0,player2:0}},'player1'),/native terminal/);
assert.throws(()=>nativeTerminalReward({terminal:true,winner:null,scores:{player1:2,player2:0}},'player1'),/unknown terminal/);
checks.push('native draw distinguished from nonterminal or unknown outcome');
const sequence=[{...step(0,'player1'),oldValue:0},{...step(1,'player1'),oldValue:0},
  {...step(0,'player2'),oldValue:0,reward:1,terminated:true}];
assert.deepEqual(advantages(sequence,{gamma:1,lambda:1}).map(x=>x.advantage),[-1,-1,1]);
checks.push('same seat and reaction/handoff signs');
assert.throws(()=>advantages([{...step(0,'player1'),truncated:true}]),/next-seat value/);
assert.equal(advantages([{...step(0,'player1'),oldValue:0,truncated:true}],
  {gamma:1,bootstrap:{value:0.6,toPlay:'player2'}})[0].returnTarget,-0.6);
checks.push('truncation bootstraps without inventing a draw');
let maximumGradientError=0;
for(const ratioScale of [1,1.6,0.6])for(const sign of [1,-1]) {
  const batch=[{...step(0,'player1'),oldLogProb:old.logProbabilities[0]-Math.log(ratioScale),
    oldValue:old.value-0.5,advantage:sign*0.8,returnTarget:-0.7}];
  const analytic=lossAndGradient(policy,batch);
  for(const kind of ['actor','critic'])for(let i=0;i<policy[kind].weights.length;i++) {
    const plus=structuredClone(policy),minus=structuredClone(policy),epsilon=1e-5;
    plus[kind].weights[i]+=epsilon;minus[kind].weights[i]-=epsilon;
    const numeric=(lossAndGradient(plus,batch).loss-lossAndGradient(minus,batch).loss)/(2*epsilon);
    const error=Math.abs(numeric-analytic.gradients[kind][i]);maximumGradientError=Math.max(maximumGradientError,error);
    assert.ok(error<1e-7,`${kind}[${i}] numerical gradient mismatch ${error}`);
  }
}
checks.push('finite differences: both clipping signs, value clipping, entropy and tanh backprop');
const episode={steps:[step(0,'player1'),step(1,'player1'),{...step(0,'player2',1),terminated:true}]};
assert.equal(resolvePpoGaeLambda(), 0.95);
assert.equal(resolvePpoGaeLambda('1'), 1);
for (const value of ['', ' ', null, false, -0.1, 1.01, 'NaN', Infinity]) {
  assert.throws(() => resolvePpoGaeLambda(value), /GAE lambda/);
}
const longReturns = advantages(episode.steps, {lambda: 1}).map(step => step.returnTarget);
for (const [i, target] of [-(0.99 ** 2), -0.99, 1].entries()) {
  assert.ok(Math.abs(longReturns[i] - target) < 1e-12);
}
const update=ppoUpdate(policy,[episode],{epochs:8});
assert.equal(update.config.lambda, 0.95);
const longUpdate = ppoUpdate(policy, [episode], {epochs: 8, lambda: '1'});
assert.equal(longUpdate.config.lambda, 1);
assert.notDeepEqual(longUpdate.policy.critic.weights, update.policy.critic.weights);
checks.push('long terminal credit, same-seat and handoff signs, effective lambda persisted');
assert.notEqual(update.policy.policyId,policy.policyId);
assert.ok(update.optimizer.step>0&&update.stats.every(s=>Number.isFinite(s.loss)));
assert.notDeepEqual(update.policy.actor.weights,policy.actor.weights);
assert.notDeepEqual(update.policy.critic.weights,policy.critic.weights);
const reloaded=JSON.parse(JSON.stringify(update));
assert.deepEqual(evaluate(update.policy,observation),evaluate(reloaded.policy,observation));
assert.equal(sealPolicy(reloaded.policy).policyId,update.policy.policyId);
assert.throws(()=>ppoUpdate(update.policy,[episode]),/stale rollout/);
const reordered=structuredClone(episode);reordered.steps[0].observation.candidates.reverse();
assert.throws(()=>ppoUpdate(policy,[reordered]),/order\/observation changed/);
const corrupted=structuredClone(episode);corrupted.steps[0].oldLogProb+=0.1;
assert.throws(()=>ppoUpdate(policy,[corrupted]),/old log-prob/);
checks.push('real clipped PPO Adam update, checkpoint reload, stale log-prob/order rejection');
const result={status:'passed',algorithm:'PPO clipped categorical actor-critic',checks,maximumGradientError,
  updates:update.optimizer.step,stats:update.stats,diagnosticOnly:true,starcraftTrainingEvidence:false,trainingTruth:false};
const output=path.join(root,'build/ppo-v31/math');await fs.mkdir(output,{recursive:true});
await fs.writeFile(path.join(output,'result.public.json'),JSON.stringify(result,null,2)+'\n');
await fs.writeFile(path.join(output,'diagnostic-checkpoint.json'),JSON.stringify(update)+'\n');
console.log(JSON.stringify(result));
