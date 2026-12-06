import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {createReadStream} from 'node:fs';
import {createInterface} from 'node:readline';
const [w,d]=process.argv.slice(2), imp=f=>import(pathToFileURL(path.join(w,f)));
const read=f=>fs.readFile(f,'utf8').then(JSON.parse);
const {loadPpoV31Inputs,openPpoV31Room,discreteParameters,enumeratePpoCandidates,knowledgeAtEnvelope}=await imp('scripts/support/starcraft-ppo-v31-host-v1.mjs');
const {applyAndReplayPpoBranch}=await imp('scripts/support/starcraft-ppo-recovery-branch.mjs');
const {projectStarcraftTmgStateForViewerV3:project}=await imp('packages/room-runtime/in-memory-room-v1.mjs');
const {encodeVisibleDecision}=await imp('packages/ppo/decision-port-v1.mjs');
const {sample,seatSamplingStreams,replaySampledDecision,verifyPolicy}=await imp('packages/ppo/actor-critic-v1.mjs');
const {hashStarcraftTmgContract:hash}=await imp('packages/authoritative-engine/referee-crypto-v1.mjs');
const {verifyPpoSeatKnowledge}=await imp('scripts/support/starcraft-ppo-seat-visibility-audit.mjs');
const restored=await read(path.join(d,'restored.public.json')),dir=restored.restoredRoom,roomId=path.basename(dir);
const policy=await read(path.join(dir,'behavior-checkpoint.json')),fail=await read(path.join(d,'candidate-gap-r296.public.json'));
verifyPolicy(policy);
const streams=seatSamplingStreams(2102);
let total=0;
for await(const line of createInterface({input:createReadStream(path.join(dir,'samples.ndjson')),crlfDelay:Infinity})){
 const step=JSON.parse(line);assert.equal(step.stateRevision,total++); assert.equal(step.policyId,policy.policyId);
 replaySampledDecision(policy,step.observation,streams[step.toPlay],step);
}
assert.equal(total,restored.revision);console.log('signed draws checked',total);
let loaded=await loadPpoV31Inputs(w);const dataset=loaded.inputs.dataset;
const {native,rulePort}=await openPpoV31Room({loaded,directory:dir,roomId,matchId:roomId+'-chance',readOnly:true,sceneKind:policy.freeze.scenario,candidateVersion:policy.freeze.candidateVersion});
loaded=null;
try{
 const {engine,store}=native,aggregate=await store.loadOwnedRoom(roomId),start=aggregate.envelope,actor=fail.seat,other=actor==='player2'?'player1':'player2';
 assert.equal(start.stateHash,restored.stateHash);assert.equal(start.journalHeadHash,restored.receiptHash);assert.equal(start.stateHash,fail.stateHash);
 const legal=engine.legalSpace(start,{internalServerAuthority:true,sideKey:actor}),outer=legal.parameterDomains.find(r=>r.domainId===fail.missing[0].domainId),domain=outer.constraints?.delegateDomain??outer;
 const original=discreteParameters(outer);assert.deepEqual(original.rows,[]);assert.equal(original.reason,fail.missing[0].scope);
 const contract=domain.constraints.selectionContract;assert.equal(contract.orderedRemovalRequired,true);
 const opponent=engine.legalSpace(start,{internalServerAuthority:true,sideKey:other});
 assert.ok(!opponent.parameterDomains.some(r=>(r.constraints?.delegateDomain??r).parameterKind===domain.parameterKind));
 function view(seat){
  const roomProjection={viewer:{seatKey:seat},room:{roomId,stateHash:start.stateHash,stateRevision:start.stateRevision},matchBinding:{bindingHash:start.matchBindingHash},state:project(start.state,seat)};
  const knowledge=knowledgeAtEnvelope(start,roomProjection,dataset,policy.freeze.candidateVersion,policy.encoderVersion);
  verifyPpoSeatKnowledge(start,knowledge,dataset,'closed');
  return {roomProjection,knowledge};
 }
 const own=view(actor);view(other);
 const {candidates,coverage}=enumeratePpoCandidates(rulePort,start,legal,policy.freeze.candidateVersion);
 assert.ok(candidates.length>=2);assert.ok(coverage.every(r=>r.accepted>0));assert.equal(coverage.find(r=>r.domainId===outer.domainId).complete,false);
 const choices=[],input={...own,legalSpace:legal,candidates,freeze:policy.freeze};
 const obs=encodeVisibleDecision({...input,onVisibleChoice:x=>choices.push(x)});
 for(const [i,c] of candidates.entries()){
  const ids=c.proposal.parameters.casualtyModelIds;const refs=ids.map(id=>own.knowledge.refs.get(id));
  assert.ok(refs.every(ref=>ref.startsWith(own.knowledge.refs.get(domain.pieceId)+'/model/')));
  assert.deepEqual(choices[i].parameters,{casualtyRemovalOrder:refs});
 }
 const query=rulePort.bindParameterQuery(start.state,actor);
 const inspect=(await imp('packages/rule-atoms/official-multi-model-casualty-selection-v1.mjs')).inspectOfficialMultiModelCasualtySelectionV1;
 const legalFirst=inspect({targetPieceId:domain.pieceId,selectionContract:contract,complete:false}).legalNextModelIds;
 const invalidFirst=contract.candidateModelIds.find(id=>!legalFirst.includes(id));assert.ok(invalidFirst);
 const modelIds=candidates[0].proposal.parameters.casualtyModelIds;
 for(const bad of [[modelIds[0],modelIds[0],modelIds[0]],[invalidFirst,...modelIds.slice(1)],modelIds.slice(1)]){
  assert.throws(()=>query(outer,{casualtyModelIds:bad}));assert.throws(()=>encodeVisibleDecision({...input,candidates:[{...candidates[0],proposal:{...candidates[0].proposal,parameters:{casualtyModelIds:bad}},semantic:{...candidates[0].semantic,parameters:{casualtyModelIds:bad}}}]}));
 }
 const selected=sample(policy,obs,streams[actor]);const removedSet=c=>[...c.proposal.parameters.casualtyModelIds].sort().join(',');
 const alternate=candidates.findIndex(c=>removedSet(c)!==removedSet(candidates[selected.index]));assert.ok(alternate>=0);
 const branches=[];
 for(const index of [selected.index,alternate]){
  const proposal=candidates[index].proposal,ids=proposal.parameters.casualtyModelIds;
  const after=applyAndReplayPpoBranch({engine,aggregate,start,legal,actor,proposal,purpose:'r296-casualty-'+index});
  const p=after.state.pieces.find(p=>p.id===domain.pieceId);
  const destroyed=p.models.filter(m=>m.isDestroyed).map(m=>m.id),reserved=(p.officialBeforeCasualtyReservations??[]).flatMap(r=>r.modelIds);
  const bound=ids.every(id=>destroyed.includes(id))?'removed':ids.every(id=>reserved.includes(id))?'reserved':null;
  if(!bound)console.log('post status',JSON.stringify({destroyed,reserved,stage:after.state.pendingAction?.kind,pending:Object.keys(after.state).filter(k=>k.startsWith('pending')&&after.state[k]),last:after.state.log?.at(-1)?.events?.map(e=>e.type)}));
  assert.ok(bound);
  branches.push({index,ids,bound,postStateHash:after.stateHash,revision:after.stateRevision});
  console.log('signed and independently replayed',index,bound,after.stateHash);
 }
 assert.notEqual(branches[0].postStateHash,branches[1].postStateHash);
 const report={roomId,revision:start.stateRevision,stateHash:start.stateHash,receiptHash:start.journalHeadHash,actor,seed:2102,policyId:policy.policyId,previousDraws:total,sourceDomain:domain.parameterKind,candidateModelCount:contract.candidateModelIds.length,casualtyCount:contract.casualtyCount,legalFirstCount:legalFirst.length,oldReason:original.reason,coverage,visibleChoices:choices.length,bothSeatsAudited:true,opponentCannotSubmit:true,rejectedInvalidProposals:3,selectedIndex:selected.index,selectedPostStateHash:branches[0].postStateHash,branches,trainingTruth:false};
 await fs.writeFile(path.join(d,'verification.public.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
}finally{native.store.close()}
