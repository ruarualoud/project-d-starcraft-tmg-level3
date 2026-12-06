import {isDeepStrictEqual} from 'node:util';
import {OFFICIAL_SELECTED_ROSTER_SPATIAL_ACTION_RUNTIME_ID,OFFICIAL_SELECTED_ROSTER_SPATIAL_PLAN_SCHEMA}
  from 'file:///Volumes/Lenovo/ProjectD-Codex/starcraft-ppo-route-20261201/starcraft-tmg-level3/packages/product-composition/official-selected-roster-spatial-action-runtime-v1.mjs';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from 'file:///Volumes/Lenovo/ProjectD-Codex/starcraft-ppo-route-20261201/starcraft-tmg-level3/packages/authoritative-engine/referee-crypto-v1.mjs';
import {verifyPpoSignedProposal} from 'file:///Volumes/Lenovo/ProjectD-Codex/starcraft-ppo-route-20261201/starcraft-tmg-level3/scripts/support/starcraft-ppo-v31-host-v1.mjs';

// Only the authenticated checkpoint prefix uses this shortcut. The signed
// native plan identifies which optional fields the frozen executor defaulted.
function matchesSignedSpatialDefaults(step, receipt) {
  const {actionType,pieceId}=step.semantic??{};
  if(step.proposal.kind!=='parameterized' || !['deploy','move','run'].includes(actionType)
      || step.stateRevision!==receipt.preStateRevision || step.legalSpaceHash!==receipt.legalSpaceHash)return false;
  let action=receipt.action;
  while(action?.sourceAction) {
    if(action.actionType!==actionType || action.sideKey!==step.toPlay)return false;
    action=action.sourceAction;
  }
  const plan=action?.spatialPlan;
  if(action?.executorId!==OFFICIAL_SELECTED_ROSTER_SPATIAL_ACTION_RUNTIME_ID || action.executorVersion!=='1.6.1'
      || action.actionType!==actionType || action.sideKey!==step.toPlay
      || plan?.schemaVersion!==OFFICIAL_SELECTED_ROSTER_SPATIAL_PLAN_SCHEMA
      || plan.actionType!==actionType || plan.sideKey!==step.toPlay || plan.pieceId!==pieceId)return false;
  const signed=plan.canonicalParameters,parameters={...step.proposal.parameters};
  for(const field of ['elevationTransitions','gapMouths','coherencyGapMouths']) {
    if(!Object.hasOwn(parameters,field) && Array.isArray(signed[field]) && signed[field].length===0)parameters[field]=[];
  }
  return isDeepStrictEqual(parameters,signed) && isDeepStrictEqual({...step.proposal,parameters},receipt.proposal);
}

export function bindSampleReceipt(host,index,step,receipt,preState,legalSpace,verifiedCheckpointPrefix=false) {
  assert.equal(step.stateRevision,index);assert.equal(step.stateHash,receipt.preStateHash);
  assert.equal(step.toPlay,receipt.applyingSeatKey);
  assert.deepEqual(step.proposal,step.candidateProposals[step.actionIndex]);
  if(hash(step.proposal)!==hash(receipt.proposal)) {
    if(verifiedCheckpointPrefix && matchesSignedSpatialDefaults(step,receipt))step.signedProposal=receipt.proposal;
    else step.signedProposal=verifyPpoSignedProposal(host,preState(),step,receipt,legalSpace);
  }
  step.receiptHash=receipt.journalHash;step.postStateHash=receipt.postStateHash;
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
function bindRange(host,initialEnvelope,steps,receipts,checkpoint,end,reachEnd) {
  const start=checkpoint?.stateRevision??0;
  let envelope=checkpoint?null:initialEnvelope,cursor=start;
  function advance(until) {
    if(until===cursor && envelope)return envelope;
    const replay=host.native.engine.replay({initialEnvelope:envelope??initialEnvelope,
      checkpoint:envelope?undefined:checkpoint,journal:receipts.slice(cursor,until),reuseVerifiedPrefix:false});
    assert.ok(replay.ok,'signed replay failed between revisions '+cursor+' and '+until+': '+replay.reason);
    envelope=replay.envelope;cursor=until;return envelope;
  }
  for(let i=start;i<end;i++)bindSampleReceipt(host,i,steps[i],receipts[i],()=>advance(i),undefined,!reachEnd);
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
  const tail=bindRange(host,initialEnvelope,steps,journal,anchor,journal.length,true);
  assertHead(tail.envelope,bundle.currentAggregate.envelope);
  return {envelope:tail.envelope,journal,reexecuted:reexecuted+tail.reexecuted,checkpointRevision:end};
}
