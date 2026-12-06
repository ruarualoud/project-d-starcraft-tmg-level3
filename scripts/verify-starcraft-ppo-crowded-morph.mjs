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
import {crowdedMorphPlacements} from './support/starcraft-ppo-morph-contact.mjs';
import {applyAndReplayPpoBranch} from './support/starcraft-ppo-recovery-branch.mjs';
import {currentRosterJobRoom,withRosterCollectorLease} from './support/starcraft-roster-campaign-scheduler.mjs';
import {atomicWrite} from './lib/development-context.mjs';

const [source,outputArg,flag] = process.argv.slice(2);
assert.ok(source && outputArg && (flag===undefined || flag==='--queue-retry'));
const directory=path.resolve(source),roomId=path.basename(directory),jobDirectory=path.dirname(directory);
const jobId=path.basename(jobDirectory),output=path.resolve(outputArg);
const read=async name=>JSON.parse(await fs.readFile(path.join(directory,name),'utf8'));
const failure=await read('failure.public.json'),progress=await read('progress.public.json');
const gap=await read('candidate-gap-r'+failure.sampledDecisions+'.public.json');
assert.ok(failure.infrastructureFailure && !failure.eligibleForTraining);
assert.equal(JSON.parse(failure.message.slice('HOST_DRIVE_REJECTED:'.length)).reason,'PPO_STANDARD_ACTION_DOMAIN_UNREPRESENTED');
const missing=gap.missing.find(row=>row.definitionId==='card:cocoon/ravager-morph-any@1' && row.effectKind==='morph_model' && row.accepted===0);
assert.ok(missing);
const policy=await read('behavior-checkpoint.json');
verifyPolicy(policy);
const loaded=await loadPpoV31Inputs(fileURLToPath(new URL('../',import.meta.url)));
const host=await openPpoV31Room({loaded,directory,roomId,readOnly:true,matchId:roomId+'-chance',
  sceneKind:policy.freeze.scenario,candidateVersion:policy.freeze.candidateVersion});

async function readOptional(file){
  try {return JSON.parse(await fs.readFile(file,'utf8'));}
  catch(e){if(e.code==='ENOENT')return null;throw e;}
}
function compareBranchEvidence(first,second){
  // Fresh leases and confirmations produce new receipts for the same successor.
  const outcomes=report=>({...report,branches:report.branches.map(({receiptHash,...branch})=>{
    assert.match(receiptHash,/^[a-f0-9]{64}$/);
    return branch;
  })});
  assert.deepEqual(outcomes(first),outcomes(second));
}

try {
  const {store,engine}=host.native,aggregate=await store.loadOwnedRoom(roomId),start=aggregate.envelope;
  assert.equal(start.stateRevision,gap.revision);assert.equal(progress.revision,start.stateRevision);
  assert.equal(hash(start.state),gap.stateHash);assert.equal(start.stateHash,gap.stateHash);
  assert.equal(progress.replayMatches,true);assert.equal(start.journalHeadHash,progress.receiptHash);
  const actor=gap.seat,seats=['player1','player2'],credentials=await read(roomId+'.seats.private.json');
  for(const seat of seats){
    const result=await host.native.room.legalSpace({roomId,seatToken:credentials[seat].seatToken});
    assert.ok(result.ok,result.reason);
    assert.equal(result.legalSpace.parameterDomains.some(d=>d.domainId===missing.domainId),seat===actor);
  }
  const legal=engine.legalSpace(start,{internalServerAuthority:true,sideKey:actor});
  const domain=legal.parameterDomains.find(d=>d.domainId===missing.domainId),native=domain.constraints?.delegateDomain??domain;
  const roomProjection={viewer:{seatKey:actor},room:{roomId,stateHash:start.stateHash,stateRevision:start.stateRevision},
    matchBinding:{bindingHash:start.matchBindingHash},state:project(start.state,actor)};
  const knowledge=knowledgeAtEnvelope(start,roomProjection,loaded.inputs.dataset,policy.freeze.candidateVersion);
  const hidden=start.state.pieces.find(unit=>unit.sideKey!==actor && unit.isInReserves && unit.models?.length
    && !knowledge.refs.has(unit.models[0].id));
  assert.ok(hidden);
  const altered=structuredClone(start.state),alteredUnit=altered.pieces.find(u=>u.id===hidden.id);
  alteredUnit.models[0].baseRotationDegrees=(Number(alteredUnit.models[0].baseRotationDegrees||0)+90)%360;
  assert.notDeepEqual(project(start.state,hidden.sideKey),project(altered,hidden.sideKey));
  assert.deepEqual([...crowdedMorphPlacements(native,start.state)],[...crowdedMorphPlacements(native,altered)]);
  const menu=enumeratePpoCandidates(host.rulePort,start,legal,policy.freeze.candidateVersion);
  assert.ok(menu.coverage.length);
  assert.deepEqual(menu.coverage.filter(row=>!row.accepted||row.unsampledChoices?.length),[]);
  const input={roomProjection,knowledge,legalSpace:legal,candidates:menu.candidates,freeze:policy.freeze};
  const visible=[],obs=encodeVisibleDecision({...input,onVisibleChoice:row=>visible.push(row)});
  const behavior=evaluate(policy,obs),entity=entityForward(createEntityPolicy(),encodeEntityDecision(input));
  const options=menu.candidates.filter(row=>row.proposal.domainId===domain.domainId);
  assert.ok(options.length>=2);
  assert.equal(new Set(options.map(row=>hash(row.proposal.parameters.coordinate))).size,options.length);
  const query=host.rulePort.bindParameterQuery(start.state,actor);
  const first=options[0],p0=first.proposal.parameters;
  assert.throws(()=>query(domain,{...p0,coordinate:{xMilliInches:0,yMilliInches:0}}));
  const foreign={...p0,sourceModelId:hidden.models[0].id};
  assert.throws(()=>query(domain,foreign));
  assert.throws(()=>encodeVisibleDecision({...input,candidates:[{...first,proposal:{...first.proposal,parameters:foreign}}]}),/eligible visible model/);
  const original=start.state.pieces.find(unit=>unit.id===native.pieceId),branches=[];
  for(const option of options){
    const p=option.proposal.parameters,index=menu.candidates.indexOf(option);
    assert.equal(visible[index].parameters.sourceModelId,knowledge.refs.get(p.sourceModelId));
    assert.deepEqual(visible[index].parameters.coordinate,p.coordinate);
    assert.ok(behavior.probabilities[index]>0 && entity.probabilities[index]>0);
    const after=applyAndReplayPpoBranch({engine,aggregate,start,actor,legal,proposal:option.proposal,purpose:'crowded-morph-'+index});
    assert.equal(after.stateRevision,start.stateRevision+1);
    const parent=after.state.pieces.find(u=>u.id===native.pieceId);
    const created=after.state.pieces.filter(u=>!start.state.pieces.some(old=>old.id===u.id));
    assert.equal(created.length,1);
    const [ravager]=created;
    assert.equal(ravager.officialUnitRecordKey,'army_units:ravager');assert.equal(ravager.sideKey,actor);
    assert.equal(ravager.morphSourceModelId,p.sourceModelId);assert.equal(ravager.officialMorphActivationLock.round,start.state.round);
    assert.equal(parent.models.find(m=>m.id===p.sourceModelId).removalCause,'morph');
    assert.equal(parent.currentModels,original.currentModels-1);
    for(const seat of seats){
      const view=project(after.state,seat),unit=view.pieces.find(u=>u.id===ravager.id),[model]=unit.models;
      assert.equal(view.pieces.find(u=>u.id===parent.id).currentModels,parent.currentModels);
      assert.equal(unit.models.length,1);assert.equal(unit.isOnField,true);
      assert.equal(Math.round(model.xInches*1000),p.coordinate.xMilliInches);
      assert.equal(Math.round(model.yInches*1000),p.coordinate.yMilliInches);
    }
    branches.push({coordinate:p.coordinate,sourceModelId:p.sourceModelId,parentCountBefore:original.currentModels,
      parentCountAfter:parent.currentModels,stateHash:after.stateHash,receiptHash:after.journalHeadHash});
  }
  assert.equal(hash(start.state),gap.stateHash);
  const report={kind:'verified_crowded_morph',roomId,jobId,revision:gap.revision,stateHash:gap.stateHash,receiptHash:progress.receiptHash,
    previousFailureHash:hash(failure),previousGapHash:hash(gap),domainId:missing.domainId,originalAttempts:missing.generated,
    originalRejections:missing.rejects,allDomainsRepresented:true,representedDomains:menu.coverage.length,branches,bothSeatViews:true,
    hiddenReserveControl:true,bothPolicies:true,restartFromRevision:0,inheritedSamples:0,trainingTruth:false};
  if(flag==='--queue-retry'){
    assert.equal(path.dirname(output),path.dirname(path.dirname(jobDirectory)));
    assert.equal(path.basename(path.dirname(jobDirectory)),'games');
    await withRosterCollectorLease(jobDirectory,async()=>{
      const previous=await readOptional(output),markerFile=path.join(jobDirectory,'retry-'+roomId+'.public.json');
      const marker=await readOptional(markerFile);
      const retryIdentity={schema:'starcraft_verified_crowded_morph_retry_v1',roomId,jobId,
        evidenceFile:path.basename(output),trainingTruth:false};
      if(previous)compareBranchEvidence(previous,report);
      if(marker){
        assert.ok(previous);
        assert.deepEqual(marker,{...retryIdentity,evidenceHash:hash(previous)});
      }else{
        await atomicWrite(output,JSON.stringify(report,null,2)+'\n');
        const retry={...retryIdentity,evidenceHash:hash(report)};
        await atomicWrite(markerFile,JSON.stringify(retry,null,2)+'\n');
      }
      assert.notEqual(await currentRosterJobRoom(jobDirectory),directory);
    });
  }else{
    const previous=await readOptional(output);
    if(previous)compareBranchEvidence(previous,report);
    else await atomicWrite(output,JSON.stringify(report,null,2)+'\n');
  }
  console.log(JSON.stringify({roomId,representedDomains:menu.coverage.length,branches,queued:Boolean(flag)}));
} finally {host.native.close();}
