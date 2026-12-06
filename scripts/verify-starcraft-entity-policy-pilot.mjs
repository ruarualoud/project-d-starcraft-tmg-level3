import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {performance} from 'node:perf_hooks';
import {fileURLToPath} from 'node:url';
import {entityFrame,encodeEntityDecision,createEntityPolicy,entityForward,entityPpoLoss,ENTITY_PILOT} from '../packages/ppo/entity-policy-pilot.mjs';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {advantages,evaluate,randomStream} from '../packages/ppo/actor-critic-v1.mjs';
import {encodeKnowledgeDecision} from '../packages/ppo/knowledge-features-v2.mjs';
import {projectStarcraftTmgStateForViewerV3 as project} from '../packages/room-runtime/in-memory-room-v1.mjs';
import {loadPpoV31Inputs,openPpoV31Room,knowledgeAtEnvelope,enumeratePpoCandidates} from './support/starcraft-ppo-v31-host-v1.mjs';
import {atomicWrite} from './lib/development-context.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const [room,output]=process.argv.slice(2),dir=path.resolve(room),roomId=path.basename(dir);
const read=async name=>JSON.parse(await fs.readFile(path.join(dir,name),'utf8'));
const policy=createEntityPolicy(),parameterCount=Object.values(policy.layers).reduce((s,w)=>s+w.length,0);
function syntheticFrame(x){
  const vector=(size,v)=>[v,...Array(size-1).fill(0)];
  return {version:ENTITY_PILOT,global:vector(96,x),units:['self','opponent'].map((side,i)=>({side,
    features:vector(64,i?0.3:-0.7),models:[vector(32,i?0.4:x)]})),assets:[vector(48,x)],
    actions:[-1,1].map((sign,i)=>({key:String(i),features:vector(64,sign),actor:0,target:1}))};
}
function toyUpdate(){
  const rng=randomStream(611),batch=[],parent=hash(policy),candidate=structuredClone(policy);
  const heldout=p=>{let total=0;for(const x of [-0.93,-0.72,0.78,0.91])total+=entityForward(p,syntheticFrame(x)).probabilities[Number(x>0)]/4;return total;};
  for(let i=0;i<40;i++){
    const steps=[];
    for(let t=0;t<3;t++){
      const x=(rng.next()*0.5+0.5)*(rng.next()<0.5?-1:1),frame=syntheticFrame(x),out=entityForward(policy,frame);
      const index=Number(rng.next()>=out.probabilities[0]);
      steps.push({toPlay:'player1',frame,index,oldLogProb:out.logProbs[index],oldValue:out.value,reward:t===2?(index===Number(x>0)?1:-1):0,terminated:t===2,truncated:false});
    }
    for(const r of advantages(steps))batch.push({...r,target:r.returnTarget});
  }
  const loss=entityPpoLoss(policy,batch,true),tests=[];
  for(const [name,gradient] of Object.entries(loss.gradients)){
    const index=gradient.reduce((best,v,i)=>Math.abs(v)>Math.abs(gradient[best])?i:best,0),epsilon=0.00001;
    const w=candidate.layers[name],old=w[index];w[index]=old+epsilon;
    const plus=entityPpoLoss(candidate,batch).loss;w[index]=old-epsilon;
    const minus=entityPpoLoss(candidate,batch).loss;w[index]=old;
    const numeric=(plus-minus)/(2*epsilon),error=Math.abs(numeric-gradient[index]);
    assert.ok(Math.abs(gradient[index])>1e-8 && error<1e-6,name+' numerical gradient mismatch');
    tests.push({layer:name,absError:error});
  }
  const trace=[];
  // Fresh toy rollouts use the old policy; all epochs stay on this one bounded batch.
  for(let epoch=0;epoch<4;epoch++){
    const current=entityPpoLoss(candidate,batch,true);
    if(current.kl>0.03)break;
    const norm=Math.sqrt(Object.values(current.gradients).reduce((s,w)=>w.reduce((n,x)=>n+x*x,s),0));
    for(const [name,w] of Object.entries(candidate.layers))for(let j=0;j<w.length;j++)w[j]-=0.2*current.gradients[name][j]/Math.max(1,norm);
    trace.push({epoch,loss:current.loss,kl:current.kl,norm});
  }
  const after=entityPpoLoss(candidate,batch),beforeScore=heldout(policy),afterScore=heldout(candidate);
  assert.equal(hash(policy),parent);assert.notEqual(hash(candidate),parent);assert.ok(after.loss<loss.loss && after.kl<=0.03);
  assert.equal(Object.keys(policy.layers).filter(k=>hash(policy.layers[k])!==hash(candidate.layers[k])).length,7);
  const reloaded=JSON.parse(JSON.stringify(candidate));assert.deepEqual(entityForward(reloaded,batch[0].frame),entityForward(candidate,batch[0].frame));
  return {syntheticEpisodes:40,samples:batch.length,optimizer:'batch gradient descent, norm clip 1',epochs:trace.length,
    beforeLoss:loss.loss,afterLoss:after.loss,kl:after.kl,heldoutChoiceBefore:beforeScore,heldoutChoiceAfter:afterScore,
    gradients:tests,allSevenLayersUpdated:true,checkpointRoundTrip:true,trainingGameSamples:0};
}
const toy=toyUpdate();console.log(JSON.stringify({toy}));
const baseline=await read('behavior-checkpoint.json'),loaded=await loadPpoV31Inputs(root);
const host=await openPpoV31Room({loaded,directory:dir,roomId,matchId:roomId+'-chance',readOnly:true,
  sceneKind:baseline.freeze.scenario,candidateVersion:baseline.freeze.candidateVersion});
try{
  const {envelope:head}=await host.native.store.loadRoom(roomId),gap=await read('candidate-gap-r13.public.json');
  assert.equal(head.stateHash,gap.stateHash);const seat=gap.seat;
  function active(env){
    const legalSpace=host.native.engine.legalSpace(env,{internalServerAuthority:true,sideKey:seat});
    const {candidates}=enumeratePpoCandidates(host.rulePort,env,legalSpace,baseline.freeze.candidateVersion);
    return {legalSpace,candidates};
  }
  function input(env,menu,mutate){
    const projection=structuredClone(project(env.state,seat));mutate?.(projection);
    const roomProjection={viewer:{seatKey:seat},room:{stateHash:env.stateHash,stateRevision:env.stateRevision},state:projection};
    return {roomProjection,...menu,freeze:baseline.freeze,knowledge:knowledgeAtEnvelope(env,roomProjection,loaded.inputs.dataset,baseline.freeze.candidateVersion)};
  }
  const menu=active(head),normal=input(head,menu),real=encodeEntityDecision(normal),before=entityForward(policy,real);
  const swapped=input(head,menu,projection=>{projection.pieces.reverse();for(const p of projection.pieces)p.models?.reverse();});
  const after=encodeEntityDecision(swapped);
  assert.deepEqual(after,real,'unsorted visible units, model equipment or references changed the new input');
  const baseBefore=encodeKnowledgeDecision(normal),baseAfter=encodeKnowledgeDecision(swapped);
  const changedLegacyChannels=baseBefore.global.filter((value,index)=>value!==baseAfter.global[index]).length;
  const menuBackwards={...real,actions:[...real.actions].reverse()},reversed=entityForward(policy,menuBackwards);
  const permuteDelta=Math.max(...before.probabilities.map((p,i)=>Math.abs(p-reversed.probabilities.at(-1-i))));
  assert.ok(permuteDelta<1e-13);assert.equal(reversed.value,before.value);
  const hiddenState=structuredClone(head.state),hidden=hiddenState.pieces.find(p=>p.sideKey!==seat && p.isInReserves && p.models.length);
  const m=hidden.models[0];m.baseRotationDegrees=(Number(m.baseRotationDegrees??0)+90)%360;
  const changed={...head,state:hiddenState,stateHash:hash(hiddenState)},other=encodeEntityDecision(input(changed,active(changed)));
  assert.deepEqual(real.global,other.global);assert.deepEqual(real.units,other.units);assert.deepEqual(real.assets,other.assets);
  assert.deepEqual(other.actions.map(a=>a.features),real.actions.map(a=>a.features));
  assert.deepEqual(entityForward(policy,other),before);
  const choices=[];let facts;encodeKnowledgeDecision({...normal,onVisibleChoice:(value,key)=>choices.push({value,key}),onVisibleContext:v=>{facts=v;}});
  const idx=choices.findIndex(c=>c.value.parameters.placementPlan?.placements?.length===3);assert.ok(idx>=0);
  const direction=structuredClone(choices);direction[idx].value.parameters.placementPlan.placements[2].xMilliInches+=250;
  const shifted=entityFrame(normal.knowledge.observation,facts,direction),pred=entityForward(policy,shifted);
  assert.notDeepEqual(shifted.actions[idx].features,real.actions[idx].features);
  const followerProbabilityDelta=pred.probabilities[idx]-before.probabilities[idx];assert.ok(Math.abs(followerProbabilityDelta)>1e-10);
  function medianMs(fn){fn();const times=[];for(let i=0;i<11;i++){const start=performance.now();fn();times.push(performance.now()-start);}return times.sort((a,b)=>a-b)[5];}
  const timingsMs={baselineEncoding:medianMs(()=>encodeKnowledgeDecision(normal)),entityEncoding:medianMs(()=>encodeEntityDecision(normal)),
    baselineForward:medianMs(()=>evaluate(baseline,baseBefore)),entityForward:medianMs(()=>entityForward(policy,real))};
  const report={schema:ENTITY_PILOT,roomId,revision:head.stateRevision,seat,candidates:real.actions.length,entities:real.units.length,
    parameterCount,changedLegacyChannels,permutationDelta:permuteDelta,hiddenRebuiltMenuIdentical:true,visibleFollowerShiftMilliInches:250,
    followerProbabilityDelta,timingsMs,toy,eligibleForFormalTraining:false};
  await atomicWrite(path.resolve(output),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
}finally{host.native.close();}
