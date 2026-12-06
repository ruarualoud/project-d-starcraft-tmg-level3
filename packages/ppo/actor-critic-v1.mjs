import {isPlayerKnowledgeEncoder} from './player-knowledge-v2.mjs';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../authoritative-engine/referee-crypto-v1.mjs';

export const PPO_VERSION = 'starcraft_ppo_clipped_v1';
export const ENCODER_VERSION = 'starcraft_visible_candidate_mlp_v1';

export function randomStream(seed = 1) {
  let state = seed >>> 0;
  return {next() { state = (state + 0x6D2B79F5) >>> 0; let t = state;
    t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  }, get state() {return state;}, set state(value) {state = value >>> 0;}};
}

export function seatSamplingStreams(seed) {
  return {player1:randomStream(seed),player2:randomStream(seed+100003)};
}

function mlp(input, hidden, random) {
  const count = hidden * input + hidden + hidden + 1;
  return {input, hidden, weights: Array.from({length: count}, (_, i) =>
    i < hidden * input ? (random.next() - 0.5) * 2 / Math.sqrt(input)
      : i >= hidden * input + hidden && i < count - 1 ? (random.next() - 0.5) * 0.2 : 0)};
}
export function createPolicy({globalSize, candidateSize, freeze, seed = 17, hidden = 12, encoderVersion = ENCODER_VERSION}) {
  assert.ok(freeze && globalSize > 0 && candidateSize > 0);
  const random = randomStream(seed);
  const policy = {schema: PPO_VERSION, encoderVersion, freeze,
    actor: mlp(globalSize + candidateSize, hidden, random), critic: mlp(globalSize, hidden, random), updates: 0};
  return sealPolicy(policy);
}
export function sealPolicy(policy) {
  const {policyId, ...body} = structuredClone(policy);
  return {...body, policyId: hash(body)};
}
export function verifyPolicy(policy, freeze = policy.freeze) {
  assert.equal(policy.schema, PPO_VERSION); assert.ok(policy.encoderVersion===ENCODER_VERSION || isPlayerKnowledgeEncoder(policy.encoderVersion));
  assert.equal(policy.policyId, sealPolicy(policy).policyId, 'checkpoint identity mismatch');
  assert.equal(hash(policy.freeze), hash(freeze), 'frozen rules/scenario mismatch');
  for (const net of [policy.actor, policy.critic]) {
    assert.equal(net.weights.length, net.hidden * net.input + 2 * net.hidden + 1);
    assert.ok(net.weights.every(Number.isFinite));
  }
}
// Each candidate sees the same global prefix. Keep the original bias-first
// accumulation order so frozen checkpoints reproduce their exact probabilities.
function inputSums(net, values, offset=0, prefix=null) {
  for(const value of values)assert.ok(Number.isFinite(value));
  const {input,hidden,weights}=net;
  return Array.from({length:hidden},(_,j)=>{
    let sum=prefix===null ? weights[hidden*input+j] : prefix[j];
    for(let k=0;k<values.length;k++)sum+=values[k]*weights[j*input+offset+k];
    return sum;
  });
}
function outputFromSums(net,x,sums,squash=false) {
  const z=sums.map(v=>Math.tanh(v));
  const offset=net.hidden*net.input+net.hidden;
  const raw=z.reduce((v,n,j)=>v+n*net.weights[offset+j],net.weights.at(-1));
  return {x,z,y:squash?Math.tanh(raw):raw,squash};
}
function backward(net, cache, dy, gradient) {
  const {input:d, hidden:h, weights:w} = net;
  if (cache.squash) dy *= 1-cache.y*cache.y;
  gradient[gradient.length-1] += dy;
  for (let j=0;j<h;j++) {
    gradient[h*d+h+j] += dy*cache.z[j];
    const dz = dy*w[h*d+h+j]*(1-cache.z[j]*cache.z[j]);
    gradient[h*d+j] += dz;
    for (let k=0;k<d;k++) gradient[j*d+k] += dz*cache.x[k];
  }
}
function evaluateDecision(policy, observation, keepInputs) {
  assert.equal(observation.encoderVersion,policy.encoderVersion);
  const global=observation.global;
  assert.equal(global.length,policy.critic.input);
  const prefix=inputSums(policy.actor,global);
  const actor=observation.candidates.map(row=>{
    const features=Array.isArray(row.features)?row.features:[...row.features];
    assert.equal(global.length+features.length,policy.actor.input);
    const sums=inputSums(policy.actor,features,global.length,prefix);
    return outputFromSums(policy.actor,keepInputs?[...global,...features]:null,sums);
  });
  assert.ok(actor.length > 0, 'empty candidate set');
  const maximum = Math.max(...actor.map(x=>x.y));
  const exps = actor.map(x=>Math.exp(x.y-maximum)), total = exps.reduce((a,b)=>a+b,0);
  const probabilities = exps.map(x=>x/total), logProbabilities = actor.map(x=>x.y-maximum-Math.log(total));
  const critic = outputFromSums(policy.critic,global,inputSums(policy.critic,global),true);
  return {probabilities, logProbabilities, value:critic.y,
    entropy:-probabilities.reduce((v,p,i)=>v+p*logProbabilities[i],0), actor, critic};
}
export function evaluate(policy, observation) {
  return evaluateDecision(policy,observation,true);
}
export function sample(policy, observation, random) {
  const out = evaluateDecision(policy,observation,false), draw = random.next();
  let cumulative=0, index=out.probabilities.length-1;
  for (let i=0;i<out.probabilities.length;i++) { cumulative+=out.probabilities[i]; if(draw<cumulative){index=i;break;} }
  return {index, key:observation.candidates[index].key, oldLogProb:out.logProbabilities[index],
    oldValue:out.value, probabilities:out.probabilities, policyId:policy.policyId, rngAfter:random.state};
}

export function replaySampledDecision(policy, observation, stream, step) {
  const draw=sample(policy,observation,stream);
  assert.equal(draw.rngAfter,step.rngAfter,'seat sampling stream does not match the recorded draw');
  assert.equal(draw.index,step.actionIndex);
  assert.equal(draw.key,step.actionKey);
  assert.equal(draw.oldLogProb,step.oldLogProb);
  assert.equal(draw.oldValue,step.oldValue);
  return draw;
}

export function resolvePpoGaeLambda(value = 0.95) {
  assert.ok(typeof value === 'number' || (typeof value === 'string' && value.trim().length > 0),
    'GAE lambda must be a number in [0, 1]');
  const lambda = Number(value);
  assert.ok(Number.isFinite(lambda) && lambda >= 0 && lambda <= 1, 'GAE lambda must be a number in [0, 1]');
  return lambda;
}

// V and rewards use the current acting seat's perspective. Same-seat actions
// keep the sign; an actual handoff (including a reaction) reverses it.
export function advantages(steps, {gamma=0.99, lambda: configuredLambda, bootstrap} = {}) {
  const lambda = resolvePpoGaeLambda(configuredLambda);
  assert.ok(steps.length>0);
  const last=steps.at(-1);
  assert.ok(last.terminated || last.truncated, 'explicit rollout boundary required');
  assert.ok(!(last.terminated && last.truncated));
  if(last.truncated) assert.ok(bootstrap && Number.isFinite(bootstrap.value) && bootstrap.toPlay,
    'truncation requires a next-seat value, never a draw');
  const results=new Array(steps.length); let following=0;
  for(let i=steps.length-1;i>=0;i--) {
    const step=steps[i], next=steps[i+1];
    assert.ok(Number.isFinite(step.reward) && Number.isFinite(step.oldValue));
    assert.ok(i===steps.length-1 || !step.terminated && !step.truncated, 'split episodes before GAE');
    const nextValue=step.terminated?0:next?.oldValue??bootstrap.value;
    const nextSeat=next?.toPlay??bootstrap?.toPlay;
    const sign=step.terminated?0:step.toPlay===nextSeat?1:-1;
    const delta=step.reward+gamma*sign*nextValue-step.oldValue;
    following=delta+gamma*lambda*sign*following;
    results[i]={...step, advantage:following, returnTarget:following+step.oldValue};
  }
  return results;
}

export function lossAndGradient(policy, batch, {clip=0.2, valueClip=0.2, valueWeight=0.5, entropyWeight=0.01}={}) {
  const gradients={actor:policy.actor.weights.map(()=>0),critic:policy.critic.weights.map(()=>0)};
  let loss=0, policyLoss=0, valueLoss=0, entropy=0, kl=0, clipped=0;
  for(const step of batch) {
    const out=evaluate(policy,step.observation), index=step.actionIndex;
    assert.equal(step.observation.candidates[index].key,step.actionKey);
    const ratio=Math.exp(out.logProbabilities[index]-step.oldLogProb), a=step.advantage;
    const bounded=Math.max(1-clip,Math.min(1+clip,ratio));
    policyLoss-=Math.min(ratio*a,bounded*a)/batch.length;
    const active=a>=0?ratio<=1+clip:ratio>=1-clip;
    if(!active)clipped++;
    const derivative=active?-a*ratio:0;
    out.probabilities.forEach((p,i)=>backward(policy.actor,out.actor[i],
      (derivative*((i===index?1:0)-p)+entropyWeight*p*(out.logProbabilities[i]+out.entropy))/batch.length,gradients.actor));
    const v=out.value, target=step.returnTarget;
    const vClipped=step.oldValue+Math.max(-valueClip,Math.min(valueClip,v-step.oldValue));
    const error=(v-target)**2, clippedError=(vClipped-target)**2;
    valueLoss+=0.5*Math.max(error,clippedError)/batch.length;
    const dv=error>=clippedError?v-target:Math.abs(v-step.oldValue)<=valueClip?vClipped-target:0;
    backward(policy.critic,out.critic,valueWeight*dv/batch.length,gradients.critic);
    entropy+=out.entropy/batch.length;
    kl+=(ratio-1-Math.log(ratio))/batch.length;
  }
  loss=policyLoss+valueWeight*valueLoss-entropyWeight*entropy;
  return {loss,policyLoss,valueLoss,entropy,kl,clipFraction:clipped/batch.length,gradients};
}

export function ppoUpdate(oldPolicy, episodes, {epochs=4, learningRate=0.002, targetKl=0.03, optimizer, lambda: configuredLambda, ...options}={}) {
  const lambda = resolvePpoGaeLambda(configuredLambda);
  verifyPolicy(oldPolicy);
  let batch=episodes.flatMap(episode=>advantages(episode.steps, {bootstrap:episode.bootstrap,...options,lambda}));
  assert.ok(batch.length>1);
  for(const step of batch) {
    assert.equal(step.policyId,oldPolicy.policyId,'off-policy or stale rollout');
    assert.equal(step.observation.encoderVersion,oldPolicy.encoderVersion);
    assert.equal(step.observation.freezeHash,hash(oldPolicy.freeze));
    assert.equal(step.observationHash,hash(step.observation),'candidate order/observation changed');
    const out=evaluate(oldPolicy,step.observation);
    assert.ok(Math.abs(out.logProbabilities[step.actionIndex]-step.oldLogProb)<1e-10,'old log-prob mismatch');
    assert.ok(Math.abs(out.value-step.oldValue)<1e-10,'old value mismatch');
  }
  const mean=batch.reduce((v,s)=>v+s.advantage,0)/batch.length;
  const sd=Math.sqrt(batch.reduce((v,s)=>v+(s.advantage-mean)**2,0)/batch.length);
  batch=batch.map(s=>({...s,advantage:(s.advantage-mean)/(sd+1e-8)}));
  const current=structuredClone(oldPolicy), stats=[];
  const opt=structuredClone(optimizer??{step:0,actor:{m:current.actor.weights.map(()=>0),v:current.actor.weights.map(()=>0)},
    critic:{m:current.critic.weights.map(()=>0),v:current.critic.weights.map(()=>0)}});
  for(let epoch=0;epoch<epochs;epoch++) {
    const result=lossAndGradient(current,batch,options); const {gradients,...metrics}=result;
    stats.push({epoch,...metrics}); if(result.kl>targetKl)break;
    const norm=Math.hypot(...gradients.actor,...gradients.critic), scale=Math.min(1,1/(norm+1e-12)); opt.step++;
    for(const kind of ['actor','critic'])current[kind].weights.forEach((w,i)=>{
      const g=gradients[kind][i]*scale; opt[kind].m[i]=0.9*opt[kind].m[i]+0.1*g;
      opt[kind].v[i]=0.999*opt[kind].v[i]+0.001*g*g;
      current[kind].weights[i]=w-learningRate*(opt[kind].m[i]/(1-0.9**opt.step))/(Math.sqrt(opt[kind].v[i]/(1-0.999**opt.step))+1e-8);
    });
  }
  current.updates++; const candidate=sealPolicy(current); verifyPolicy(candidate);
  return {policy:candidate,optimizer:opt,stats,samples:batch.length,config:{gamma:0.99,lambda,clip:0.2,valueClip:0.2,
    valueWeight:0.5,entropyWeight:0.01,gradientNormClip:1,adamBeta1:0.9,adamBeta2:0.999,adamEpsilon:1e-8,
    epochs,learningRate,targetKl,...options}};
}
