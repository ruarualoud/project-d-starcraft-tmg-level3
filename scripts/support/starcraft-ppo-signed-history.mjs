import assert from 'node:assert/strict';
import {isDeepStrictEqual} from 'node:util';
import {
  OFFICIAL_SELECTED_ROSTER_SPATIAL_ACTION_RUNTIME_ID,
  OFFICIAL_SELECTED_ROSTER_SPATIAL_PLAN_SCHEMA,
} from '../../packages/product-composition/official-selected-roster-spatial-action-runtime-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {verifyPpoSignedProposal} from './starcraft-ppo-v31-host-v1.mjs';

// These are the value-preserving normalizations performed by spatial v1.6.1.
// The receipt and its membership in the checkpoint have already been authenticated.
function matchesCheckpointSpatialProposal(step, receipt) {
  const proposal = step.proposal;
  const {actionType, pieceId} = step.semantic ?? {};
  if (proposal?.kind !== 'parameterized' || !['deploy', 'move', 'run'].includes(actionType)
      || step.stateRevision !== receipt.preStateRevision || step.legalSpaceHash !== receipt.legalSpaceHash) return false;

  let action = receipt.action;
  while (action?.sourceAction) {
    if (action.actionType !== actionType || action.sideKey !== step.toPlay || action.pieceId !== pieceId) return false;
    action = action.sourceAction;
  }
  const plan = action?.spatialPlan;
  if (action?.executorId !== OFFICIAL_SELECTED_ROSTER_SPATIAL_ACTION_RUNTIME_ID || action.executorVersion !== '1.6.1'
      || action.actionType !== actionType || action.sideKey !== step.toPlay || action.pieceId !== pieceId
      || plan?.schemaVersion !== OFFICIAL_SELECTED_ROSTER_SPATIAL_PLAN_SCHEMA
      || plan.actionType !== actionType || plan.sideKey !== step.toPlay || plan.pieceId !== pieceId) return false;

  const signed = plan.canonicalParameters;
  if (!signed || !proposal.parameters) return false;
  const parameters = {...proposal.parameters};
  for (const key of ['elevationTransitions', 'gapMouths', 'coherencyGapMouths']) {
    if (!Object.hasOwn(parameters, key) && Array.isArray(signed[key]) && signed[key].length === 0) parameters[key] = [];
  }
  // The executor sorts followers by model ID after checking each placement.
  // Keeping every row intact binds coordinates, facing and supporting terrain.
  if (Array.isArray(parameters.placements) && parameters.placements.every(row => typeof row?.modelId === 'string')) {
    parameters.placements = parameters.placements.slice().sort((a, b) => a.modelId.localeCompare(b.modelId));
  }
  return isDeepStrictEqual(parameters, signed) && isDeepStrictEqual({...proposal, parameters}, receipt.proposal);
}

// Check only normalizations attested by the native action inside an authenticated
// checkpoint. Unknown executors and other parameter changes still take the replay path.
function matchesCheckpointNativeProposal(step, receipt) {
  const {proposal,semantic,toPlay}=step;
  if(proposal?.kind!=='parameterized' || !proposal.parameters || !semantic
      || step.stateRevision!==receipt.preStateRevision || step.legalSpaceHash!==receipt.legalSpaceHash
      || !['resolve_relocation_ability','ranged_attack','roll_ranged_attack_hit_pool'].includes(semantic.actionType))return false;
  let action=receipt.action;
  while(action){
    if(action.actionType!==semantic.actionType || action.sideKey!==toPlay || action.pieceId!==semantic.pieceId)return false;
    if(!action.sourceAction)break;
    action=action.sourceAction;
  }
  if(!action)return false;
  const parameters={...proposal.parameters};
  let signed;
  if(action.actionType==='resolve_relocation_ability'){
    const plan=action.relocationPlan;
    if(action.executorId!=='official-relocation-family-adapter-v1' || action.executorVersion!=='1.2.0'
        || plan?.schema!=='starcraft_tmg_official_relocation_ability_plan_v1' || plan.effectKind!=='extra_move'
        || plan.sideKey!==toPlay || plan.pieceId!==action.pieceId || plan.definitionId!==action.definitionId)return false;
    signed=plan.canonicalParameters;
    if(!Array.isArray(parameters.path) || parameters.path.length!==1 || !parameters.path[0]
        || !Array.isArray(signed?.path) || signed.path.length!==2 || !Array.isArray(signed.placements))return false;
    const leader=signed.placements.find(row=>row.modelId===parameters.leadingModelId);
    const {rotationDegrees,...endpoint}=parameters.path[0];
    // Relocation 1.2 prepends the leader's native origin and reads rotation at placement.
    if(!leader || !Number.isFinite(rotationDegrees) || rotationDegrees!==leader.rotationDegrees
        || endpoint.xMilliInches!==leader.xMilliInches || endpoint.yMilliInches!==leader.yMilliInches
        || !isDeepStrictEqual(endpoint,signed.path[1]))return false;
    parameters.path=[signed.path[0],endpoint];
    if(!Object.hasOwn(parameters,'elevationTransitions'))parameters.elevationTransitions=[];
  }else{
    if(action.actionType==='roll_ranged_attack_hit_pool'){
      if(action.executorId!=='starcraft-tmg-ranged-precision-choice-v1' || action.executorVersion!=='3.2.0'
          || !action.attackAction || action.attackActionHash!==hash(action.attackAction))return false;
      action=action.attackAction;
    }
    const plan=action.rangedPlan;
    if(action.actionType!=='ranged_attack' || action.sideKey!==toPlay || action.pieceId!==semantic.pieceId
        || action.executorId!=='starcraft-tmg-official-selected-roster-ranged-action-runtime-v1' || action.executorVersion!=='1.9.0'
        || plan?.schemaVersion!=='starcraft_tmg_official_selected_roster_ranged_plan_v1' || plan.sideKey!==toPlay
        || plan.pieceId!==action.pieceId || plan.targetUnitId!==parameters.targetUnitId)return false;
    signed=plan.canonicalParameters;
    for(const key of ['pointDefenseRemovedDieIds','pointDefenseSourcePieceIds']){
      if(!Object.hasOwn(parameters,key))parameters[key]=[];
    }
  }
  return isDeepStrictEqual(parameters,signed) && isDeepStrictEqual({...proposal,parameters},receipt.proposal);
}

function bindReceipt(host,index,step,receipt,preState,legalSpace,checkpointHistoryVerified) {
  assert.equal(step.stateRevision,index);assert.equal(step.stateHash,receipt.preStateHash);
  assert.equal(step.toPlay,receipt.applyingSeatKey);
  assert.deepEqual(step.proposal,step.candidateProposals[step.actionIndex]);
  if(hash(step.proposal)!==hash(receipt.proposal)) {
    step.signedProposal = checkpointHistoryVerified && (matchesCheckpointSpatialProposal(step, receipt) || matchesCheckpointNativeProposal(step, receipt))
      ? receipt.proposal : verifyPpoSignedProposal(host,preState(),step,receipt,legalSpace);
  }
  step.receiptHash=receipt.journalHash;step.postStateHash=receipt.postStateHash;
}

export function bindSampleReceipt(host,index,step,receipt,preState,legalSpace) {
  bindReceipt(host,index,step,receipt,preState,legalSpace,false);
}

function signedActions(bundle,steps) {
  const receipts=bundle.privateJournal.filter(row=>row.payload?.type==='accepted_transition').map(row=>row.payload.payload.receipt);
  assert.equal(steps.length,receipts.length,'every sample requires one signed action');
  return receipts;
}

function assertHead(envelope,head) {
  assert.equal(envelope.stateHash,head.stateHash);
  assert.equal(envelope.journalHeadHash,head.journalHeadHash);
  assert.equal(envelope.stateRevision,head.stateRevision);
}

// Restore a historical pre-state only when the policy proposal must be
// instantiated again. The terminal/evaluation path also executes the full tail.
function bindRange(host,initialEnvelope,steps,receipts,checkpoint,end,reachEnd,warmNextRoomReplay=false) {
  const start=checkpoint?.stateRevision??0;
  let envelope=checkpoint?null:initialEnvelope,cursor=start;
  function advance(until) {
    if(until===cursor && envelope)return envelope;
    const replay=host.native.engine.replay({initialEnvelope:envelope??initialEnvelope,
      checkpoint:envelope?undefined:checkpoint,journal:receipts.slice(cursor,until),
      // A complete, freshly verified checkpoint tail has the same replay basis as the next live room step.
      reuseVerifiedPrefix:warmNextRoomReplay && envelope===null && until===end});
    assert.ok(replay.ok,'signed replay failed between revisions '+cursor+' and '+until+': '+replay.reason);
    envelope=replay.envelope;cursor=until;return envelope;
  }
  for(let i=start;i<end;i++)bindReceipt(host,i,steps[i],receipts[i],()=>advance(i),undefined,!reachEnd);
  if(reachEnd)advance(end);
  return {envelope,reexecuted:cursor-start};
}

export function replaySampleReceipts(host,bundle,steps) {
  const journal=signedActions(bundle,steps);
  const result=bindRange(host,bundle.initialEnvelope,steps,journal,null,journal.length,true);
  assertHead(result.envelope,bundle.currentAggregate.envelope);
  return {...result,journal};
}

export async function resumeSampleReceipts(host,bundle,steps,onProgress) {
  const {engine,store}=host.native,latest=bundle.latestCheckpoint;
  if(!latest || latest.stateRevision===0 || typeof engine.verifyCheckpointHistory!=='function'
      || typeof store?.listCheckpointRevisions!=='function' || typeof store.loadCheckpointAtRevision!=='function')
    return replaySampleReceipts(host,bundle,steps);

  const {initialEnvelope}=bundle,journal=signedActions(bundle,steps);
  const end=latest.stateRevision,room=initialEnvelope.roomId;
  assert.ok(Number.isSafeInteger(end) && end>0 && end<=journal.length);
  const verified=engine.verifyCheckpointHistory({initialEnvelope,checkpoint:latest,journal:journal.slice(0,end)});
  assert.ok(verified.ok,'signed history does not match the resume checkpoint: '+verified.reason);
  for(let i=0;i<end;i++)assert.equal(steps[i].legalSpaceHash,journal[i].legalSpaceHash);
  onProgress?.({checkpointRevision:end,samplesBound:0,totalSamples:steps.length,reexecuted:0});

  // The native store may use any checkpoint interval. Check each candidate
  // anchor against the signed history; the referee validates its state and
  // signature before using it to instantiate a sample or execute the tail.
  const revisions=await store.listCheckpointRevisions(room,end);
  assert.equal(revisions.at(-1),end);
  let anchor=null,reexecuted=0;
  for(const revision of revisions) {
    assert.ok(Number.isSafeInteger(revision) && revision>(anchor?.stateRevision??0) && revision<=end);
    reexecuted+=bindRange(host,initialEnvelope,steps,journal,anchor,revision,false).reexecuted;
    anchor=revision===end?latest:await store.loadCheckpointAtRevision(room,revision);
    assert.ok(anchor && anchor.roomId===room && anchor.gameId===initialEnvelope.gameId);
    const receipt=journal[revision-1];
    assert.equal(anchor.stateRevision,revision);
    assert.equal(anchor.matchBindingHash,initialEnvelope.matchBindingHash);
    assert.equal(anchor.stateHash,receipt.postStateHash);
    assert.equal(anchor.journalHeadHash,receipt.journalHash);
    assert.equal(anchor.privateJournalSequence,receipt.privateJournalSequence);
    onProgress?.({checkpointRevision:end,samplesBound:revision,totalSamples:steps.length,reexecuted});
  }
  const tail=bindRange(host,initialEnvelope,steps,journal,anchor,journal.length,true,true);
  assertHead(tail.envelope,bundle.currentAggregate.envelope);
  return {envelope:tail.envelope,journal,reexecuted:reexecuted+tail.reexecuted,checkpointRevision:end};
}
