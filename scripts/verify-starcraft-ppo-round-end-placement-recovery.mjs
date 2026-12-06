import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {projectStarcraftTmgStateForViewerV3 as project} from '../packages/room-runtime/in-memory-room-v1.mjs';
import {encodeVisibleDecision} from '../packages/ppo/decision-port-v1.mjs';
import {loadPpoV31Inputs, openPpoV31Room, enumeratePpoCandidates, knowledgeAtEnvelope} from './support/starcraft-ppo-v31-host-v1.mjs';
import {applyAndReplayPpoBranch} from './support/starcraft-ppo-recovery-branch.mjs';
import {proveBlockedBurrowOrigin} from './support/starcraft-ppo-token-formation-repair.mjs';
import {createOfficialBattlefieldTokenPhysicalFootprintV1, createOfficialCoherencyLinkEvaluatorV1,
  createOfficialModelBaseFootprintV1} from '../packages/rule-atoms/official-model-base-geometry-rules-kernel-v1.mjs';
import {atomicWrite} from './lib/development-context.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [directoryArg, outputArg]=process.argv.slice(2);
assert.ok(directoryArg && outputArg);
const directory=path.resolve(directoryArg), roomId=path.basename(directory);
const read=async file=>JSON.parse(await fs.readFile(path.join(directory,file),'utf8'));
const failure=await read('failure.public.json'), gap=await read('candidate-gap-r'+failure.sampledDecisions+'.public.json');
const missing=gap.missing.find(row=>row.actionType==='choose_psionic_transfer_round_end');
assert.ok(failure.infrastructureFailure && missing?.unsampledChoices.includes('place'));
const policy=await read('behavior-checkpoint.json'), progress=await read('progress.public.json');
const loaded=await loadPpoV31Inputs(root);
const host=await openPpoV31Room({loaded,directory,roomId,matchId:roomId+'-chance',readOnly:true,
  sceneKind:policy.freeze.scenario,candidateVersion:policy.freeze.candidateVersion});
try {
  const {store,engine}=host.native, aggregate=await store.loadOwnedRoom(roomId), start=aggregate.envelope;
  assert.equal(start.stateHash,gap.stateHash);assert.equal(hash(start.state),gap.stateHash);
  assert.equal(start.stateRevision,gap.revision);assert.equal(start.journalHeadHash,progress.receiptHash);
  const actor=gap.seat, legal=engine.legalSpace(start,{internalServerAuthority:true,sideKey:actor});
  const menu=enumeratePpoCandidates(host.rulePort,start,legal,policy.freeze.candidateVersion);
  assert.ok(menu.coverage.every(c=>c.accepted>0 && !c.unsampledChoices?.length));
  const roomProjection={viewer:{seatKey:actor},room:{roomId,stateHash:gap.stateHash,stateRevision:gap.revision},
    matchBinding:{bindingHash:start.matchBindingHash},state:project(start.state,actor)};
  const knowledge=knowledgeAtEnvelope(start,roomProjection,loaded.inputs.dataset,policy.freeze.candidateVersion), choices=[];
  encodeVisibleDecision({roomProjection,knowledge,legalSpace:legal,candidates:menu.candidates,freeze:policy.freeze,
    onVisibleChoice:v=>choices.push(v)});
  const unit=e=>e.state.pieces.find(p=>p.id===missing.pieceId);
  const pose=e=>unit(e).models.filter(m=>m.isOnField && !m.isDestroyed).map(m=>({modelId:m.id,
    xMilliInches:Math.round(m.xInches*1000),yMilliInches:Math.round(m.yInches*1000)})).sort((a,b)=>a.modelId.localeCompare(b.modelId));
  const detail=menu.coverage.find(c=>c.domainId===missing.domainId);
  const blocked=detail.provenUnavailableChoices?.find(row=>row.choice==='place');
  let blockedOriginVerification;
  if(blocked){
    const domain=legal.parameterDomains.find(d=>d.domainId===missing.domainId);
    assert.equal(missing.definitionId,'unit:ravager/deep-tunnel-movement-phase@1');
    assert.deepEqual(menu.candidates.filter(c=>c.proposal.domainId===domain.domainId)
      .map(c=>c.proposal.parameters.choice),['skip']);
    const state=start.state, dataBundle=state.officialModelBaseGeometryDataBundle, caster=unit(start);
    const friend=state.pieces.find(piece=>piece.models?.some(m=>m.id===blocked.blockingModelId));
    assert.equal(friend.sideKey,caster.sideKey);
    const model=friend.models.find(m=>m.id===blocked.blockingModelId);
    const token=state.board.tokens.find(t=>t.tokenId===blocked.tokenId);
    const leader=createOfficialBattlefieldTokenPhysicalFootprintV1(token);
    const isolated={...state,board:{...state.board,terrain:[]},pieces:[caster,{...friend,models:[model],currentModels:1}]};
    const links=world=>createOfficialCoherencyLinkEvaluatorV1({state:world,actor:caster,dataBundle});
    const withBlocker=links(isolated), withoutBlocker=links({...isolated,pieces:[caster]});
    for(const [dx,dy] of [[0,0],[3000,0],[-3000,0],[0,3000],[0,-3000]]){
      const target=createOfficialModelBaseFootprintV1({piece:caster,model:caster.models[0],dataBundle,
        position:{xMilliInches:leader.center.xMilliInches+dx,yMilliInches:leader.center.yMilliInches+dy}});
      assert.equal(withBlocker(leader,target),false);
      assert.equal(withoutBlocker(leader,target),true);
    }
    const plan={choice:'place',placementPlan:{leadingModelId:pose(start)[0].modelId,placements:pose(start)}};
    const query=host.rulePort.bindParameterQuery(state,actor);
    assert.throws(()=>query(domain,plan),/MODEL_BASE_GEOMETRY_COHERENCY_LINK_INVALID/);
    assert.deepEqual(proveBlockedBurrowOrigin(domain.constraints?.delegateDomain??domain,
      {...isolated,pieces:[caster]}),null);
    blockedOriginVerification={...blocked,nativeBlockedAndClearControls:true,originalPoseRejected:true};
  }
  const branches=[];
  for(const choice of (blocked?['skip']:['skip','place'])){
    const row=menu.candidates.find(c=>c.proposal.domainId===missing.domainId && c.proposal.parameters.choice===choice);
    assert.ok(row);const parameters=row.proposal.parameters, visible=choices[menu.candidates.indexOf(row)];
    assert.equal(visible.parameters.choice,choice);
    let expected=pose(start);
    if(choice==='place'){
      expected=[...parameters.placementPlan.placements].sort((a,b)=>a.modelId.localeCompare(b.modelId));
      assert.notDeepEqual(expected,pose(start));
      assert.deepEqual(visible.parameters.placementPlan.placements,parameters.placementPlan.placements.map(m=>({...m,modelId:knowledge.refs.get(m.modelId)})));
      assert.equal(visible.parameters.placementPlan.leadingModelId,knowledge.refs.get(parameters.placementPlan.leadingModelId));
    }
    const after=applyAndReplayPpoBranch({engine,aggregate,start,legal,proposal:row.proposal,actor,purpose:'verify-shade-'+choice});
    assert.deepEqual(pose(after),expected);
    assert.equal(after.state.resolvedPsionicTransferRoundEnd.at(-1).choice,choice);
    branches.push({choice,models:expected.length,postStateHash:after.stateHash});
  }
  if(!blocked)assert.notEqual(branches[0].postStateHash,branches[1].postStateHash);
  const report={roomId,jobId:path.basename(path.dirname(directory)),revision:gap.revision,stateHash:gap.stateHash,
    previousFailureHash:hash(failure),previousGapHash:hash(gap),allDomainsRepresented:true,branches,
    ...(blocked?{blockedOriginVerification}:{}),trainingTruth:false};
  await atomicWrite(path.resolve(outputArg),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify(report));
}finally{host.native.close();}
