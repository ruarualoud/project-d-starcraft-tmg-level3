import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {projectStarcraftTmgStateForViewerV3 as project} from '../packages/room-runtime/in-memory-room-v1.mjs';
import {encodeVisibleDecision} from '../packages/ppo/decision-port-v1.mjs';
import {createEntityPolicy,encodeEntityDecision,entityForward} from '../packages/ppo/entity-policy-pilot.mjs';
import {evaluate,verifyPolicy} from '../packages/ppo/actor-critic-v1.mjs';
import {enumeratePpoCandidates,knowledgeAtEnvelope,loadPpoV31Inputs,openPpoV31Room} from './support/starcraft-ppo-v31-host-v1.mjs';
import {applyAndReplayPpoBranch} from './support/starcraft-ppo-recovery-branch.mjs';
import {currentRosterJobRoom,withRosterCollectorLease} from './support/starcraft-roster-campaign-scheduler.mjs';
import {atomicWrite} from './lib/development-context.mjs';

const [source,outputArg,flag]=process.argv.slice(2);
assert.ok(source && outputArg && (flag===undefined || flag==='--queue-retry'));
const directory=path.resolve(source),roomId=path.basename(directory),output=path.resolve(outputArg);
const jobDirectory=path.dirname(directory),jobId=path.basename(jobDirectory);
const read=async name=>JSON.parse(await fs.readFile(path.join(directory,name),'utf8'));
const failure=await read('failure.public.json'),progress=await read('progress.public.json');
const gap=await read('candidate-gap-r'+failure.sampledDecisions+'.public.json');
const missing=gap.missing.find(row=>row.actionType==='deploy' && row.accepted===0);
assert.ok(missing && failure.infrastructureFailure && !failure.eligibleForTraining);
assert.equal(JSON.parse(failure.message.slice('HOST_DRIVE_REJECTED:'.length)).reason,'PPO_STANDARD_ACTION_DOMAIN_UNREPRESENTED');
const policy=await read('behavior-checkpoint.json');
verifyPolicy(policy);
const loaded=await loadPpoV31Inputs(fileURLToPath(new URL('../',import.meta.url)));
const host=await openPpoV31Room({loaded,directory,roomId,readOnly:true,matchId:roomId+'-chance',sceneKind:policy.freeze.scenario,candidateVersion:policy.freeze.candidateVersion});
const publish=async(file,value)=>{
 const old=await fs.readFile(file,'utf8').catch(e=>{if(e.code==='ENOENT')return null;throw e;});
 if(old===null)await atomicWrite(file,JSON.stringify(value,null,2)+'\n');
 else assert.deepEqual(JSON.parse(old),value);
};
try{
 const {store,engine}=host.native,aggregate=await store.loadOwnedRoom(roomId),start=aggregate.envelope;
 assert.equal(start.stateRevision,gap.revision);assert.equal(start.stateRevision,progress.revision);
 assert.equal(hash(start.state),gap.stateHash);assert.equal(start.stateHash,gap.stateHash);
 assert.equal(progress.replayMatches,true);assert.equal(start.journalHeadHash,progress.receiptHash);
 const actor=gap.seat,seats=['player1','player2'],credentials=await read(roomId+'.seats.private.json');
 for(const seat of seats){
  const auth=await host.native.room.legalSpace({roomId,seatToken:credentials[seat].seatToken});
  assert.equal(auth.ok,true,auth.reason);
  assert.equal(auth.legalSpace.parameterDomains.some(d=>d.domainId===missing.domainId),seat===actor);
 }
 const legal=engine.legalSpace(start,{internalServerAuthority:true,sideKey:actor});
 const domain=legal.parameterDomains.find(d=>d.domainId===missing.domainId), native=domain.constraints?.delegateDomain??domain;
 const c=native.constraints,[model]=c.modelProfiles;
 assert.equal(model.baseShape,'round');assert.equal(c.modelProfiles.length,1);
 const radius=Math.ceil(model.baseWidthMilliInches/2);
 const roomProjection={viewer:{seatKey:actor},room:{roomId,stateHash:start.stateHash,stateRevision:start.stateRevision},
   matchBinding:{bindingHash:start.matchBindingHash},state:project(start.state,actor)};
 const knowledge=knowledgeAtEnvelope(start,roomProjection,loaded.inputs.dataset,policy.freeze.candidateVersion);
 const menu=enumeratePpoCandidates(host.rulePort,start,legal,policy.freeze.candidateVersion);
 assert.ok(menu.coverage.length);
 const unrepresented=menu.coverage.filter(d=>d.accepted===0 || d.unsampledChoices?.length);
 assert.deepEqual(unrepresented,[],'unrepresented action domains: '+JSON.stringify(unrepresented));
 const input={roomProjection,knowledge,legalSpace:legal,candidates:menu.candidates,freeze:policy.freeze};
 const visible=[],obs=encodeVisibleDecision({...input,onVisibleChoice:choice=>visible.push(choice)});
 const baseline=evaluate(policy,obs),entity=entityForward(createEntityPolicy(),encodeEntityDecision(input));
 const options=menu.candidates.filter(row=>row.proposal.domainId===domain.domainId);
 const branches=[],edges=new Set(),choicesByLanding=new Map();
 assert.equal(new Set(options.map(row=>hash(row.proposal.parameters))).size,options.length);
 for(const option of options){
  const index=menu.candidates.indexOf(option),p=option.proposal.parameters;
  const edge=c.entrySegments.find(s=>s.segmentId===p.entrySegmentId);
  const pos=p.path.at(-1),at=p.entryAlongEdgeMilliInches;
  assert.ok(edge && at>=Math.round(edge.startInches*1000)+radius && at<=Math.round(edge.endInches*1000)-radius);
  const horizontal=['top','bottom'].includes(edge.side);
  assert.equal(horizontal?pos.xMilliInches:pos.yMilliInches,at);
  const normal=horizontal?pos.yMilliInches:pos.xMilliInches;
  const depth=edge.side==='top'?c.battlefieldHeightMilliInches-normal:edge.side==='right'?c.battlefieldWidthMilliInches-normal:normal;
  assert.equal(depth,radius);assert.ok(depth+radius<=c.maxDistanceMilliInches);
  assert.equal(visible[index].parameters.entrySegmentId,knowledge.refs.get(p.entrySegmentId));
  assert.equal(visible[index].parameters.leadingModelId,knowledge.refs.get(model.modelId));
  assert.equal(visible[index].parameters.entryAlongEdgeMilliInches,at);
  assert.deepEqual(visible[index].parameters.path,p.path);
  assert.ok(p.tokenDisplacements?.length,'this source requires a joint token choice');
  const tokens=p.tokenDisplacements.map(({tokenId,coordinate})=>({tokenId:knowledge.refs.get(tokenId),coordinate}));
  assert.ok(tokens.every(t=>t.tokenId?.startsWith('board/token/')));
  assert.deepEqual(visible[index].parameters.tokenDisplacements,tokens);
  assert.ok(baseline.probabilities[index]>0 && entity.probabilities[index]>0);
  const landing=JSON.stringify([edge.segmentId,at]);
  if(!choicesByLanding.has(landing))choicesByLanding.set(landing,new Set());
  choicesByLanding.get(landing).add(hash(tokens));
  edges.add(edge.segmentId);
  const after=applyAndReplayPpoBranch({engine,aggregate,start,actor,legal,proposal:option.proposal,purpose:'flush-entry-'+index});
  for(const seat of seats){
   const view=project(after.state,seat),unit=view.pieces.find(u=>u.id===missing.pieceId);
   assert.equal(unit.isOnField,true);assert.equal(unit.isInReserves,false);
   const m=unit.models.find(m=>m.id===p.leadingModelId);
   assert.equal(Math.round(m.xInches*1000),pos.xMilliInches);assert.equal(Math.round(m.yInches*1000),pos.yMilliInches);
   for(const {tokenId,coordinate} of p.tokenDisplacements){
    const token=view.board.tokens.find(t=>t.tokenId===tokenId);
    assert.equal(Math.round(token.coordinate.x*1000),coordinate.xMilliInches);
    assert.equal(Math.round(token.coordinate.y*1000),coordinate.yMilliInches);
   }
  }
  assert.equal(after.stateRevision,start.stateRevision+1);
  branches.push({edge:edge.segmentId,along:at,position:[pos.xMilliInches,pos.yMilliInches],tokens,stateHash:after.stateHash,receiptHash:after.journalHeadHash});
 }
 assert.ok(edges.size>=2,'two distinct native edge outcomes required for this source');
 assert.ok([...choicesByLanding.values()].some(set=>set.size>=2));
 const query=host.rulePort.bindParameterQuery(start.state,actor),p=options[0].proposal.parameters;
 const {tokenDisplacements,...withoutTokens}=p;
 assert.throws(()=>query(domain,withoutTokens),/PSIONIC_DISPLACEMENT_PLACEMENTS_REQUIRED/);
 const foreign={...p,tokenDisplacements:[{...tokenDisplacements[0],tokenId:'undisclosed-token'}]};
 assert.throws(()=>query(domain,foreign));
 const badInput={...options[0],proposal:{...options[0].proposal,parameters:foreign}};
 assert.throws(()=>encodeVisibleDecision({...input,candidates:[badInput]}),/displaced token must be visible/);
 assert.throws(()=>query(domain,{...p,entrySegmentId:'not-an-allowed-edge'}));
 assert.throws(()=>query(domain,{...p,entryAlongEdgeMilliInches:-1}));
 assert.equal(hash(start.state),gap.stateHash);
 const report={kind:'verified_single_round_base_entry',roomId,jobId,revision:gap.revision,stateHash:gap.stateHash,receiptHash:progress.receiptHash,
  previousFailureHash:hash(failure),previousGapHash:hash(gap),originalRejections:missing.rejects,originalAttempts:missing.generated,
  allDomainsRepresented:true,representedDomains:menu.coverage.length,nativeOptions:options.length,branches,bothSeatVisibilityChecked:true,
  actorAndEntityInputsChecked:true,bothSeatTokenPositionsChecked:true,displacementAlternativesChecked:true,
  invalidEdgeAndCoordinateRejected:true,incompleteDisplacementRejected:true,radiusMilliInches:radius,speedMilliInches:c.maxDistanceMilliInches,
  entries:options.map(r=>({edge:r.proposal.parameters.entrySegmentId,along:r.proposal.parameters.entryAlongEdgeMilliInches})),
  restartFromRevision:0,inheritedSamples:0,trainingTruth:false};
 if(flag==='--queue-retry'){
  assert.equal(path.dirname(output),path.dirname(path.dirname(jobDirectory)));
  assert.equal(path.basename(path.dirname(jobDirectory)),'games');
  await withRosterCollectorLease(jobDirectory,async()=>{
   await publish(output,report);
   await publish(path.join(jobDirectory,'retry-'+roomId+'.public.json'),{schema:'starcraft_verified_single_round_base_entry_retry_v1',roomId,jobId,evidenceFile:path.basename(output),evidenceHash:hash(report),trainingTruth:false});
   assert.notEqual(await currentRosterJobRoom(jobDirectory),directory);
  });
 }else await publish(output,report);
 console.log(JSON.stringify({roomId,options:options.length,branches:branches.length,queued:Boolean(flag)}));
}finally{host.native.close();}
