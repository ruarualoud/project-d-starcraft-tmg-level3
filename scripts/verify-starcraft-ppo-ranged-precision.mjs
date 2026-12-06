import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {evaluate, verifyPolicy} from '../packages/ppo/actor-critic-v1.mjs';
import {encodeVisibleDecision} from '../packages/ppo/decision-port-v1.mjs';
import {createEntityPolicy,encodeEntityDecision,entityForward} from '../packages/ppo/entity-policy-pilot.mjs';
import {precisionField,readPrecisionPool} from '../packages/ppo/ranged-precision-v1.mjs';
import {projectStarcraftTmgStateForViewerV3 as project} from '../packages/room-runtime/in-memory-room-v1.mjs';
import {OFFICIAL_RANGED_CHOICE_PARENT_KEY as parentKey, officialRangedChoiceFactsHashV1,
  readOfficialRangedChoiceParentV1 as pending} from '../packages/product-composition/official-ranged-choice-context-v1.mjs';
import {applyAndReplayPpoBranch} from './support/starcraft-ppo-recovery-branch.mjs';
import {enumeratePpoCandidates,knowledgeAtEnvelope,loadPpoV31Inputs,openPpoV31Room} from './support/starcraft-ppo-v31-host-v1.mjs';
import {currentRosterJobRoom,withRosterCollectorLease} from './support/starcraft-roster-campaign-scheduler.mjs';
import {atomicWrite} from './lib/development-context.mjs';

const [sourceArg,outArg,queue] = process.argv.slice(2);
assert.ok(sourceArg && outArg && (queue === undefined || queue === '--queue-retry'));
const directory=path.resolve(sourceArg), output=path.resolve(outArg), roomId=path.basename(directory);
const jobDirectory=path.dirname(directory), jobId=path.basename(jobDirectory);
const read=async name=>JSON.parse(await fs.readFile(path.join(directory,name),'utf8'));
const failure=await read('failure.public.json'), progress=await read('progress.public.json');
const gap=await read('candidate-gap-r'+failure.sampledDecisions+'.public.json');
const action='choose_ranged_precision_hits';
assert.equal(failure.infrastructureFailure,true);
assert.equal(JSON.parse(failure.message.slice('HOST_DRIVE_REJECTED:'.length)).reason,'PPO_STANDARD_ACTION_DOMAIN_UNREPRESENTED');
assert.ok(gap.missing.some(r=>r.actionType===action && r.accepted===0));
const policy=await read('behavior-checkpoint.json'), entity=createEntityPolicy();
verifyPolicy(policy);
const loaded=await loadPpoV31Inputs(fileURLToPath(new URL('../',import.meta.url)));
const host=await openPpoV31Room({loaded,directory,roomId,matchId:roomId+'-chance',readOnly:true,
  sceneKind:policy.freeze.scenario,candidateVersion:policy.freeze.candidateVersion});
const {engine,store}=host.native;
const seat=gap.seat, other=seat==='player1'?'player2':'player1';
function view(e,side) {
  const roomProjection={viewer:{seatKey:side},room:{roomId,stateHash:e.stateHash,stateRevision:e.stateRevision},
    matchBinding:{bindingHash:e.matchBindingHash},state:project(e.state,side)};
  return {roomProjection,knowledge:knowledgeAtEnvelope(e,roomProjection,loaded.inputs.dataset,policy.freeze.candidateVersion)};
}
function inspect(e) {
  const legalSpace=engine.legalSpace(e,{internalServerAuthority:true,sideKey:seat});
  const menu=enumeratePpoCandidates(host.rulePort,e,legalSpace,policy.freeze.candidateVersion);
  assert.ok(menu.coverage.length && menu.coverage.every(r=>r.accepted>0 && !r.unsampledChoices?.length));
  const outer=legalSpace.parameterDomains.find(d=>d.actionType===action);
  const pool=readPrecisionPool(outer.constraints?.delegateDomain??outer,seat);
  const input={...view(e,seat),legalSpace,candidates:menu.candidates,freeze:policy.freeze};
  const choices=[];let facts;
  const observation=encodeVisibleDecision({...input,onVisibleContext:value=>{facts=value;},onVisibleChoice:value=>choices.push(value)});
  assert.deepEqual(facts.rolledPrecision,{actor:input.knowledge.refs.get(outer.pieceId),...pool});
  const current=evaluate(policy,observation), challenger=entityForward(entity,encodeEntityDecision(input));
  return {input,outer,pool,choices,menu,network:{choices,features:observation.candidates.map(r=>r.features),
    global:observation.global,probabilities:current.probabilities,value:current.value,
    entityProbabilities:challenger.probabilities,entityValue:challenger.value}};
}
async function publish(file,value) {
  const previous=await fs.readFile(file,'utf8').catch(e=>{if(e.code==='ENOENT')return null;throw e;});
  if(previous===null)await atomicWrite(file,JSON.stringify(value,null,2)+'\n');
  else assert.deepEqual(JSON.parse(previous),value);
}
try {
  const aggregate=await store.loadOwnedRoom(roomId), e=aggregate.envelope;
  assert.equal(e.stateHash,hash(e.state));assert.equal(e.stateHash,gap.stateHash);
  assert.equal(e.stateRevision,gap.revision);assert.equal(e.stateRevision,progress.revision);
  assert.equal(progress.replayMatches,true);assert.equal(e.journalHeadHash,progress.receiptHash);
  const credentials=await read(roomId+'.seats.private.json');
  for(const side of [seat,other]){
    const result=await host.native.room.legalSpace({roomId,seatToken:credentials[side].seatToken});
    assert.equal(result.ok,true,result.reason);
    assert.equal(result.legalSpace.parameterDomains.some(d=>d.actionType===action),side===seat);
  }
  const observed=inspect(e), {pool,input,outer}=observed;
  // Independent reference for the actual missed finite domain.
  assert.ok(pool.failed.length<=12);
  const expected=[];
  for(let mask=0;mask<2**pool.failed.length;mask++){
    const indices=pool.failed.filter((_,i)=>mask & (1<<i));
    if(indices.length<=pool.maximumConversions)expected.push(indices.join(','));
  }
  const options=input.candidates.filter(c=>c.proposal.domainId===outer.domainId);
  assert.deepEqual(options.map(c=>c.proposal.parameters[precisionField].join(',')).sort(),expected.sort());
  assert.ok(observed.menu.coverage.find(r=>r.domainId===outer.domainId)?.complete);
  for(const c of options)assert.deepEqual(observed.choices[input.candidates.indexOf(c)].parameters,c.proposal.parameters);
  const hidden=e.state.pieces.find(p=>p.sideKey===other && p.isInReserves && p.models?.length && !input.knowledge.refs.has(p.models[0].id));
  let hiddenReserveTested=false;
  if(hidden){
    const state=structuredClone(e.state), model=state.pieces.find(p=>p.id===hidden.id).models[0];
    model.baseRotationDegrees=(Number(model.baseRotationDegrees||0)+90)%360;
    const {parentHash,...body}=pending(e.state);
    assert.equal(hash(body),parentHash);
    body.factsHash=officialRangedChoiceFactsHashV1(state,seat);
    state[parentKey]={...body,parentHash:hash(body)};
    const changed={...e,state,stateHash:hash(state)}, rebuilt=inspect(changed);
    assert.notEqual(observed.outer.domainId,rebuilt.outer.domainId);
    assert.deepEqual(observed.network,rebuilt.network);
    assert.notDeepEqual(view(e,other).knowledge.observation,view(changed,other).knowledge.observation);
    hiddenReserveTested=true;
  }
  const branches=[];
  for(let count=0;count<=pool.maximumConversions;count++){
    const option=options.find(c=>c.proposal.parameters[precisionField].length===count);
    const after=applyAndReplayPpoBranch({engine,aggregate,start:e,actor:seat,legal:input.legalSpace,proposal:option.proposal,purpose:'precision-proof-'+count});
    const parent=pending(after.state);
    assert.ok(['reaction','defence'].includes(parent.stage));
    assert.deepEqual(parent.hitRolls,pool.rolls);
    assert.deepEqual(parent.convertedFailedHitDieIndices,option.proposal.parameters[precisionField]);
    assert.equal(after.stateRevision,e.stateRevision+1);
    branches.push({count,indices:option.proposal.parameters[precisionField],stage:parent.stage,postStateHash:after.stateHash});
  }
  const report={kind:'verified_rolled_ranged_precision',jobId,roomId,revision:e.stateRevision,stateHash:e.stateHash,
    receiptHash:e.journalHeadHash,previousFailureHash:hash(failure),previousGapHash:hash(gap),allDomainsRepresented:true,
    bothSeatVisibilityChecked:true,hiddenReserveTested,behaviorAndEntityPoliciesChecked:true,rolled:pool.rolls.length,
    failed:pool.failed.length,maximumConversions:pool.maximumConversions,legalChoices:options.length,branches,
    inheritedSamples:0,restartFromRevision:0,trainingTruth:false};
  if(queue){
    assert.equal(path.dirname(output),path.dirname(path.dirname(jobDirectory)));
    assert.equal(path.basename(path.dirname(jobDirectory)),'games');
    await withRosterCollectorLease(jobDirectory,async()=>{
      await publish(output,report);
      await publish(path.join(jobDirectory,'retry-'+roomId+'.public.json'),{schema:'starcraft_verified_ranged_precision_retry_v1',
        roomId,jobId,evidenceFile:path.basename(output),evidenceHash:hash(report),trainingTruth:false});
      assert.notEqual(await currentRosterJobRoom(jobDirectory),directory);
    });
  }else await publish(output,report);
  console.log(JSON.stringify({roomId,legalChoices:options.length,hiddenReserveTested,branches:branches.length,queued:Boolean(queue)}));
}finally{host.native.close();}
