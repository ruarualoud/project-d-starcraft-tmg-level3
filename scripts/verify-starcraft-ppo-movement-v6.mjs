import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {isDeepStrictEqual} from 'node:util';
import {loadPpoV31Inputs,openPpoV31Room,enumeratePpoCandidates,knowledgeAtEnvelope} from './support/starcraft-ppo-v31-host-v1.mjs';
import {MOVEMENT_CANDIDATES} from './support/starcraft-ppo-spatial-candidates-v4.mjs';
import {completeMovementDecision,createMovementRelationProjector} from '../packages/ppo/movement-relations-v1.mjs';
import {evaluate,createPolicy,randomStream} from '../packages/ppo/actor-critic-v1.mjs';
import {encodeVisibleDecision,createPpoDecisionPort} from '../packages/ppo/decision-port-v1.mjs';
import {projectStarcraftTmgStateForViewerV3} from '../packages/room-runtime/in-memory-room-v1.mjs';
import {atomicWrite} from './lib/development-context.mjs';

const root=fileURLToPath(new URL('../',import.meta.url)),directory=path.resolve(process.argv[2]);
const roomId=path.basename(directory),revision=Number(process.argv[3]??43);
const checkpoint=JSON.parse(await fs.readFile(path.join(directory,'behavior-checkpoint.json'),'utf8'));
const loaded=await loadPpoV31Inputs(root);
const host=await openPpoV31Room({loaded,directory,roomId,readOnly:true,sceneKind:checkpoint.freeze.scenario,
  candidateVersion:checkpoint.freeze.candidateVersion});
async function verifyMovement() {
  const bundle=await host.native.store.loadReplayBundle(roomId),engine=host.native.engine;
  const journal=bundle.privateJournal.filter(row=>row.payload?.type==='accepted_transition').map(row=>row.payload.payload.receipt);
  const signed=journal[revision];
  const roomState=engine.replay({initialEnvelope:bundle.initialEnvelope,journal:journal.slice(0,revision)});
  assert.ok(roomState.ok);const envelope=roomState.envelope;
  assert.equal(envelope.stateHash,signed.preStateHash);
  const seat=signed.applyingSeatKey,legal=engine.legalSpace(envelope,{internalServerAuthority:true,sideKey:seat});
  const domain=legal.parameterDomains.find(d=>d.domainId===signed.proposal.domainId);
  assert.ok(domain && ['move','run'].includes(domain.actionType));
  const projection={state:projectStarcraftTmgStateForViewerV3(envelope.state,seat),viewer:{seatKey:seat},
    room:{stateRevision:revision,stateHash:envelope.stateHash}};
  const knowledge=knowledgeAtEnvelope(envelope,projection,loaded.inputs.dataset,MOVEMENT_CANDIDATES);
  const dataset=loaded.inputs.dataset;
  const original=enumeratePpoCandidates(host.rulePort,envelope,legal,checkpoint.freeze.candidateVersion).candidates;
  const step=JSON.parse((await fs.readFile(path.join(directory,'samples.ndjson'),'utf8')).trim().split('\n')[revision]);
  assert.deepEqual(step.candidateOrder,original.map(c=>c.key));
  assert.deepEqual(step.proposal,original[step.actionIndex].proposal);
  assert.equal(step.policyId,checkpoint.policyId);
  const oldInput=encodeVisibleDecision({roomProjection:projection,legalSpace:legal,candidates:original,freeze:checkpoint.freeze,
    knowledge:knowledgeAtEnvelope(envelope,projection,dataset,checkpoint.freeze.candidateVersion)});
  const originalPolicy=evaluate(checkpoint,oldInput);
  assert.deepEqual(oldInput,step.observation);assert.deepEqual(originalPolicy.probabilities,step.probabilities);
  const originalOptions=[];
  encodeVisibleDecision({roomProjection:projection,legalSpace:legal,candidates:original,knowledge,
    freeze:{...checkpoint.freeze,candidateVersion:MOVEMENT_CANDIDATES},
    onMovementOption:o=>originalOptions.push({...o,probability:step.probabilities[o.index]})});
  const originalReplay=engine.replay({initialEnvelope:envelope,journal:[signed]});
  assert.ok(originalReplay.ok);const next=originalReplay.envelope;
  const after=knowledgeAtEnvelope(next,{viewer:{seatKey:seat},room:{stateRevision:next.stateRevision,stateHash:next.stateHash},
    state:projectStarcraftTmgStateForViewerV3(next.state,seat)},dataset,MOVEMENT_CANDIDATES);
  const recorded=checkpoint.freeze.candidateVersion===MOVEMENT_CANDIDATES;
  if(recorded)assert.deepEqual(originalOptions,step.movementOptions);
  const decision=completeMovementDecision({step,before:knowledge,after,options:originalOptions,receipt:signed,
    inputUse:recorded?'recorded_policy_input':'retrospective_reconstruction'});
  const outcome=decision.observedAfterReplay,expected=originalOptions.find(o=>o.index===step.actionIndex).relationships;
  if(process.argv.includes('--record-only')) {
    const pathToRecord=path.join(directory,'movement-relations-r'+revision+'.public.json');
    const modelsMatched=expected.models.filter(model=>isDeepStrictEqual(model.to,outcome.models.find(m=>m.ref===model.ref)?.position)).length;
    const distancesMatched=expected.distances.filter(d=>outcome.distances.some(row=>row.ref===d.ref && row.observed
      && row.gapMilliInches===d.projectedGapMilliInches)).length;
    const proof={roomId,candidateVersion:checkpoint.freeze.candidateVersion,verifiedFromNativeOpening:revision+1,
      selectedUnit:domain.pieceId,menuScope:'original_full_menu',modelsCompared:expected.models.length,modelsMatched,
      distancesCompared:expected.distances.length,distancesMatched,decision};
    await atomicWrite(pathToRecord,JSON.stringify(proof,null,2)+'\n');
    console.log(JSON.stringify({revision,modelsMatched,distancesMatched,options:originalOptions.length,
      menu:decision.menuSize,selected:decision.selected,inputUse:decision.inputUse}));
    return;
  }
  assert.ok(outcome.actorVisible);assert.equal(outcome.spreadMilliInches,expected.spreadAfterMilliInches);
  assert.ok(expected.distances.some(d=>d.kind==='mission_marker' && Number.isFinite(d.gapMilliInches)));
  for(const row of expected.distances) {
    const measured=outcome.distances.find(d=>d.ref===row.ref);assert.ok(measured.observed);
    assert.equal(measured.gapMilliInches,row.projectedGapMilliInches);
  }
  for(const model of expected.models) {
    const observed=outcome.models.find(m=>m.ref===model.ref);
    assert.deepEqual(model.to,observed.position);
    for(const goal of model.objectives)assert.equal(observed.objectives.find(d=>d.ref===goal.ref).gapMilliInches,goal.projectedGapMilliInches);
  }
  await atomicWrite(path.join(root,'docs/development/ppo/evidence/movement-relations-r'+revision+'.public.json'),
    JSON.stringify(decision,null,2)+'\n');
  const inner=domain.constraints.delegateDomain??domain,profiles=inner.constraints.modelProfiles;
  const maximum=inner.constraints.maxDistanceMilliInches,unit=envelope.state.pieces.find(p=>p.id===domain.pieceId);
  const leader=profiles.find(p=>p.modelId===unit.leadingModelId)??profiles[0],start=leader.startPoint;
  const {coverage,candidates}=enumeratePpoCandidates(host.rulePort,envelope,{...legal,finiteActions:[],parameterDomains:[domain]},MOVEMENT_CANDIDATES);
  const plans=candidates.map(c=>c.proposal.parameters);
  function travelled(p) {
    let at=profiles.find(m=>m.modelId===p.leadingModelId).startPoint,total=0;
    for(const pt of p.path){total+=Math.hypot(pt.xMilliInches-at.xMilliInches,pt.yMilliInches-at.yMilliInches);at=pt;}
    return Math.round(total);
  }
  const leaderPlans=plans.filter(p=>p.leadingModelId===leader.modelId);
  const distances=[...new Set(leaderPlans.map(travelled))].sort((a,b)=>a-b);
  assert.ok(distances.includes(maximum),'no full speed legal sample: '+JSON.stringify(coverage));
  assert.ok(distances.some(n=>n>0 && n<=maximum/2));
  const bend=leaderPlans.find(p=>p.path.length>1);
  const straight=leaderPlans.find(p=>p.path.length===1 && isDeepStrictEqual(p.path[0],bend?.path.at(-1)) && isDeepStrictEqual(p.placements,bend.placements));
  assert.ok(straight && travelled(bend)>travelled(straight) && travelled(bend)<=maximum);
  const independent=straight.placements.map((row,i)=>{
    const plan=leaderPlans.find(p=>isDeepStrictEqual(p.path,straight.path) && p.placements.length===straight.placements.length
      && !isDeepStrictEqual(p.placements[i],row) && p.placements.every((r,j)=>j===i || isDeepStrictEqual(r,straight.placements[j])));
    assert.ok(plan,'missing individual follower sample '+row.modelId);
    return {modelId:row.modelId,plan};
  });
  const alternate=plans.find(p=>p.leadingModelId!==leader.modelId);
  assert.ok(alternate,'no legal alternate leader in test position: '+JSON.stringify(coverage));
  const newOptions=[];
  const encoded=encodeVisibleDecision({roomProjection:projection,legalSpace:legal,candidates,knowledge,onMovementOption:o=>newOptions.push(o),
    freeze:{...checkpoint.freeze,candidateVersion:MOVEMENT_CANDIDATES}});
  assert.equal(new Set(encoded.candidates.map(c=>JSON.stringify(c.features))).size,plans.length);
  const testFreeze={...checkpoint.freeze,candidateVersion:MOVEMENT_CANDIDATES};
  const branchPolicy=createPolicy({freeze:testFreeze,globalSize:encoded.global.length,
    candidateSize:encoded.candidates[0].features.length,encoderVersion:encoded.encoderVersion});
  let branchStep;
  const port=createPpoDecisionPort({policy:branchPolicy,freeze:testFreeze,random:randomStream(101),
    readKnowledge:async()=>knowledge,onSample:async value=>{branchStep=value;}});
  const liveProjection={...projection,room:{...projection.room,roomId},matchBinding:{bindingHash:envelope.matchBindingHash}};
  await port.decide({roomProjection:liveProjection,legalSpace:legal,scope:{seatKey:seat,roomId,matchBindingHash:envelope.matchBindingHash},
    spatialActionSpace:{ppo:{candidates,coverage}}});
  assert.deepEqual(branchStep.observation,encoded);
  assert.deepEqual(branchStep.movementOptions,newOptions.map(o=>({...o,probability:branchStep.probabilities[o.index]})));
  const authority=Object.values(bundle.currentAggregate.grants).find(g=>g.authority.seatKey===seat).authority;
  const query=host.rulePort.bindParameterQuery(envelope.state,seat);
  const over={...straight,path:[{...start,xMilliInches:start.xMilliInches+maximum+100},...straight.path]};
  assert.throws(()=>query(domain,over),/PATH_EXCEEDS_SPEED/);
  assert.throws(()=>query(domain,{...straight,placements:straight.placements.slice(1)}));
  const overlap=structuredClone(straight);
  Object.assign(overlap.placements[0],straight.path.at(-1));
  assert.throws(()=>query(domain,overlap));
  const results=[];
  for(const [kind,p] of [['full',leaderPlans.find(p=>travelled(p)===maximum)],['short',straight],['bend',bend],['alternate_leader',alternate],
    ...independent.map(row=>['reform:'+row.modelId,row.plan]),['on_policy_move_domain_probe',branchStep.proposal.parameters]]) {
    const proposal={kind:'parameterized',domainId:domain.domainId,parameters:p};
    const checked=engine.preview({envelope,proposal,seatAuthority:authority,expectedStateRevision:revision,
      expectedStateHash:envelope.stateHash,expectedMatchBindingHash:envelope.matchBindingHash,expectedLegalSpaceHash:legal.legalSpaceHash});
    assert.ok(checked.ok,JSON.stringify(checked.rejection));
    const confirmation=engine.confirmPreview({envelope,preview:checked.preview,seatAuthority:authority});
    assert.ok(confirmation.ok);
    const applied=engine.apply({envelope,preview:checked.preview,confirmation:confirmation.confirmation,seatAuthority:authority,
      controlLease:engine.issueControlLease({seatAuthority:authority,sessionId:'ppo-movement-verify',leaseFence:1}),
      expectedStateRevision:revision,idempotencyKey:'ppo-movement-'+kind});
    assert.ok(applied.ok,JSON.stringify(applied.rejection));
    const replay=engine.replay({initialEnvelope:envelope,journal:[applied.receipt]});
    assert.ok(replay.ok);assert.equal(replay.envelope.stateHash,applied.envelope.stateHash);
    const landed=replay.envelope.state.pieces.find(piece=>piece.id===unit.id);
    for(const target of [{modelId:p.leadingModelId,...p.path.at(-1)},...p.placements]) {
      const model=landed.models.find(m=>m.id===target.modelId);
      assert.equal(Math.round(model.xInches*1000),target.xMilliInches);
      assert.equal(Math.round(model.yInches*1000),target.yMilliInches);
      assert.equal(model.baseRotationDegrees,target.rotationDegrees);
    }
    const option=newOptions.find(o=>isDeepStrictEqual(candidates[o.index].proposal.parameters,p));
    assert.ok(option);
    const post=knowledgeAtEnvelope(replay.envelope,{viewer:{seatKey:seat},
      room:{stateRevision:revision+1,stateHash:replay.envelope.stateHash},state:projectStarcraftTmgStateForViewerV3(replay.envelope.state,seat)},dataset,MOVEMENT_CANDIDATES);
    const actual=createMovementRelationProjector(post).current(domain.pieceId);
    assert.equal(actual.spreadMilliInches,option.relationships.spreadAfterMilliInches);
    for(const row of option.relationships.distances)assert.equal(actual.distances.find(d=>d.ref===row.ref).gapMilliInches,row.projectedGapMilliInches);
    const signedDecision=kind==='on_policy_move_domain_probe'?completeMovementDecision({
      step:branchStep,before:knowledge,after:post,options:branchStep.movementOptions,receipt:applied.receipt,
      inputUse:'recorded_policy_input'}):undefined;
    for(const model of option.relationships.models) {
      const observed=actual.models.find(m=>m.ref===model.ref);
      for(const objective of model.objectives)assert.equal(observed.objectives.find(d=>d.ref===objective.ref).gapMilliInches,objective.projectedGapMilliInches);
    }
    results.push({kind,...(signedDecision?{signedDecision,menuScope:'isolated single native movement domain'}:{}),relationships:option.relationships,distanceMilliInches:travelled(p),parameters:p,stateHash:replay.envelope.stateHash,receiptHash:applied.receipt.journalHash});
  }
  const output={roomId,revision,stateHash:envelope.stateHash,seat,unitId:unit.id,action:domain.actionType,
    maximumMilliInches:maximum,distances,distinctLeaders:new Set(plans.map(p=>p.leadingModelId)).size,
    distinctActionVectors:plans.length,coverage:coverage[0],results,overBudgetDetourRejected:true,missingFollowerRejected:true,
    overlappingFollowerRejected:true,branchOnly:true,trainingTruth:false};
  await atomicWrite(path.join(root,'docs/development/ppo/evidence/movement-v6.public.json'),JSON.stringify(output,null,2)+'\n');
  console.log(JSON.stringify({revision,maximum,distances,branches:results.length,distinctActionVectors:plans.length}));
}
try {await verifyMovement();} finally {host.native.close();}
