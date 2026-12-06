import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {projectStarcraftTmgStateForViewerV3 as project} from '../packages/room-runtime/in-memory-room-v1.mjs';
import {OFFICIAL_ROACHLING_INFESTATION_DEFINITION_ID as ability} from '../packages/source-data/official-summon-data-bundle-v1.mjs';
import {encodeVisibleDecision} from '../packages/ppo/decision-port-v1.mjs';
import {evaluate} from '../packages/ppo/actor-critic-v1.mjs';
import {enumeratePpoCandidates,knowledgeAtEnvelope,loadPpoV31Inputs,openPpoV31Room} from './support/starcraft-ppo-v31-host-v1.mjs';
import {fallbackFormationParameters} from './support/starcraft-ppo-spatial-candidates-v4.mjs';
import {applyAndReplayPpoBranch} from './support/starcraft-ppo-recovery-branch.mjs';
import {atomicWrite} from './lib/development-context.mjs';

const [roomArg,out]=process.argv.slice(2);
assert.ok(roomArg && out);
const directory=path.resolve(roomArg),roomId=path.basename(directory);
const read=async file=>JSON.parse(await fs.readFile(path.join(directory,file),'utf8'));
const failure=await read('failure.public.json'),progress=await read('progress.public.json');
const gap=await read('candidate-gap-r'+failure.sampledDecisions+'.public.json'),policy=await read('behavior-checkpoint.json');
assert.equal(JSON.parse(failure.message.slice('HOST_DRIVE_REJECTED:'.length)).reason,'PPO_STANDARD_ACTION_DOMAIN_UNREPRESENTED');
assert.equal(failure.infrastructureFailure,true);
const missing=gap.missing.find(x=>x.definitionId===ability && x.accepted===0 && x.effectKind==='summon_unit');
assert.ok(missing);
const loaded=await loadPpoV31Inputs(fileURLToPath(new URL('../',import.meta.url)));
const host=await openPpoV31Room({loaded,directory,roomId,readOnly:true,matchId:roomId+'-chance',
  sceneKind:policy.freeze.scenario,candidateVersion:policy.freeze.candidateVersion});
try {
  const {store,engine}=host.native,aggregate=await store.loadOwnedRoom(roomId),start=aggregate.envelope;
  assert.equal(progress.revision,gap.revision);assert.equal(start.stateRevision,gap.revision);
  assert.equal(start.stateHash,gap.stateHash);assert.equal(start.journalHeadHash,progress.receiptHash);
  const actor=gap.seat,legal=engine.legalSpace(start,{internalServerAuthority:true,sideKey:actor});
  const domain=legal.parameterDomains.find(row=>row.domainId===missing.domainId),native=domain.constraints?.delegateDomain??domain;
  const roomProjection={viewer:{seatKey:actor},room:{stateRevision:start.stateRevision,stateHash:start.stateHash},state:project(start.state,actor)};
  const knowledge=knowledgeAtEnvelope(start,roomProjection,loaded.inputs.dataset,policy.freeze.candidateVersion);
  const alternatives=state=>[...fallbackFormationParameters(native,state,null,policy.freeze.candidateVersion)];
  const proposed=alternatives(start.state);
  assert.ok(proposed.length);console.log(JSON.stringify({revision:gap.revision,proposed:proposed.length}));
  const hidden=start.state.pieces.find(u=>u.sideKey!==actor && u.isInReserves && u.models?.length && !knowledge.refs.has(u.models[0].id));
  assert.ok(hidden);
  const altered=structuredClone(start.state),other=altered.pieces.find(u=>u.id===hidden.id).models[0];
  other.baseRotationDegrees=(Number(other.baseRotationDegrees||0)+90)%360;
  assert.notDeepEqual(project(start.state,hidden.sideKey),project(altered,hidden.sideKey));
  assert.deepEqual(alternatives(altered),proposed);
  const menu=enumeratePpoCandidates(host.rulePort,start,legal,policy.freeze.candidateVersion);
  const omitted=menu.coverage.filter(row=>!row.accepted || row.unsampledChoices?.length);
  assert.deepEqual(omitted,[]);
  const obs=encodeVisibleDecision({roomProjection,knowledge,legalSpace:legal,candidates:menu.candidates,freeze:policy.freeze});
  const {probabilities}=evaluate(policy,obs);
  const options=menu.candidates.filter(row=>row.proposal.domainId===domain.domainId);
  assert.ok(options.length>=2);assert.equal(new Set(options.map(c=>hash(c.proposal.parameters.placementPlan))).size,options.length);
  const query=host.rulePort.bindParameterQuery(start.state,actor),bad=structuredClone(options[0].proposal.parameters);
  bad.placementPlan.placements.pop();assert.throws(()=>query(domain,bad));
  const branches=[];
  for(const option of options) {
    const parameters=option.proposal.parameters,index=menu.candidates.indexOf(option);
    assert.ok(probabilities[index]>0);
    const after=applyAndReplayPpoBranch({engine,aggregate,start,actor,legal,proposal:option.proposal,purpose:'verify-summon-'+index});
    const child=after.state.pieces.find(u=>u.id===native.constraints.summonPlacement.createdPieceId);
    assert.ok(child.isSummoned && child.isOnField && child.inCoherency);
    assert.equal(child.officialUnitRecordKey,'army_units:roachling');
    assert.equal(child.models.length,3);assert.equal(child.sideKey,actor);
    for(const seat of ['player1','player2']) {
      const unit=project(after.state,seat).pieces.find(u=>u.id===child.id);
      for(const {modelId,xMilliInches,yMilliInches} of parameters.placementPlan.placements) {
        const m=unit.models.find(m=>m.id===modelId);
        assert.deepEqual([Math.round(m.xInches*1000),Math.round(m.yInches*1000)],[xMilliInches,yMilliInches]);
      }
    }
    branches.push({parent:parameters.parentContactModelId,placements:parameters.placementPlan.placements,
      proposalHash:hash(option.proposal),postStateHash:after.stateHash,receiptHash:after.journalHeadHash});
  }
  const result={roomId,jobId:path.basename(path.dirname(directory)),revision:start.stateRevision,stateHash:start.stateHash,
    receiptHash:start.journalHeadHash,policyId:policy.policyId,previousFailureHash:hash(failure),previousGapHash:hash(gap),
    originalAttempts:missing.generated,allDomainsRepresented:true,hiddenReserveChecked:true,bothSeatPosesVerified:true,
    options:menu.candidates.length,branches,trainingTruth:false};
  await atomicWrite(path.resolve(out),JSON.stringify(result,null,2)+'\n');
  console.log(JSON.stringify({revision:result.revision,options:result.options,branches:branches.length}));
} finally {host.native.close();}
