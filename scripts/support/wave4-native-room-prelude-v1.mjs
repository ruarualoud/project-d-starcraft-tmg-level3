import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
const need=(ok,code)=>{if(!ok)throw Error(code)};
// Trusted offline Host port. Recreate a registered non-chance prefix through the
// real Room API, never assign a state. Source verification is an independent
// Native replay port; a model cannot select a source, branch or proposal here.
export function createWave4NativeRoomPreludePortV1({source,verifySource,sourceUnchanged}){
 need(source&&Array.isArray(source.steps)&&source.steps.length>0&&typeof verifySource==='function'&&typeof sourceUnchanged==='function','WAVE4_PRELUDE_SOURCE_PORTS_REQUIRED');
 const frozen=structuredClone(source),sourceHash=hash(frozen);
 return async({native,roomId,credentials,identity})=>{
  need(identity?.preludeHash===sourceHash&&identity.sourceStateHash===frozen.sourceStateHash,'WAVE4_PRELUDE_IDENTITY_MISMATCH');
  const verified=await verifySource();need(verified?.ok&&verified.fromRevisionZero===true&&verified.stateHash===frozen.sourceStateHash&&verified.runtimeHash===frozen.runtimeHash,'WAVE4_PRELUDE_SOURCE_NATIVE_REPLAY_REQUIRED');
  need(await sourceUnchanged(),'WAVE4_PRELUDE_SOURCE_CHANGED');
  const initial=await native.store.loadRoom(roomId);need(initial.stateRevision===0&&initial.envelope.stateHash===frozen.initialStateHash&&initial.envelope.matchBinding.rulesRuntimeBinding.runtimeHash===frozen.runtimeHash,'WAVE4_PRELUDE_INITIAL_NATIVE_CONTEXT_CHANGED');
  for(const [index,step]of frozen.steps.entries()){
   const head=await native.store.loadRoom(roomId),receipt=step.receipt;
   need(receipt.preStateRevision===index&&receipt.postStateRevision===index+1&&head.stateRevision===index&&head.envelope.stateHash===receipt.preStateHash,'WAVE4_PRELUDE_SOURCE_PREFIX_DISCONTINUOUS');
   const seat=receipt.action.sideKey,token=credentials[seat]?.seatToken;need(token,'WAVE4_PRELUDE_SEAT_MISSING');
   const legal=await native.room.legalSpace({roomId,seatToken:token});need(legal.ok,legal.reason||'WAVE4_PRELUDE_LEGAL_SPACE_FAILED');
   let proposal=structuredClone(step.proposal),finite;
   if(proposal?.kind==='finite'){
    const matches=legal.legalSpace.finiteActions.filter(c=>hash(c.action)===hash(receipt.action));need(matches.length===1,'WAVE4_PRELUDE_FINITE_ACTION_NOT_IDENTICAL');finite=matches[0].actionKey;
   }else need(proposal?.kind==='parameterized'&&legal.legalSpace.parameterDomains.some(d=>d.domainId===proposal.domainId),'WAVE4_PRELUDE_PARAMETER_DOMAIN_NOT_IDENTICAL');
   const preview=await native.room.previewAction({roomId,seatToken:token,...(finite?{candidateId:finite}:{proposal}),expectedMatchBindingHash:head.envelope.matchBinding.bindingHash,expectedLegalSpaceHash:legal.legalSpace.legalSpaceHash,expectedStateRevision:index,expectedStateHash:head.envelope.stateHash});need(preview.ok,preview.reason||'WAVE4_PRELUDE_PREVIEW_FAILED');
   need(!preview.preview.core.chanceTicket&&preview.preview.core.result.postStateHash===receipt.postStateHash&&preview.preview.core.result.eventsHash===receipt.eventsHash,'WAVE4_PRELUDE_NATIVE_RESULT_DIFFERS_OR_CHANCE_PREFIX');
   let confirmationId=null;if(preview.confirmationRequired){const confirmed=await native.room.confirmPreview({roomId,seatToken:token,previewId:preview.preview.previewId,previewToken:preview.preview.previewToken,previewContentHash:preview.preview.previewSeal.contentHash});need(confirmed.ok,confirmed.reason||'WAVE4_PRELUDE_CONFIRM_FAILED');confirmationId=confirmed.confirmation.confirmationId;}
   const control=await native.room.claimControl({roomId,seatToken:token,sessionId:'native-postgame-prelude:'+sourceHash});need(control.ok,control.reason||'WAVE4_PRELUDE_CONTROL_FAILED');
   const applied=await native.room.applyAction({roomId,seatToken:token,previewId:preview.preview.previewId,confirmationId,leaseId:control.controlLease.leaseId,leaseFence:control.controlLease.leaseFence,expectedStateRevision:index,idempotencyKey:'native-prelude:'+sourceHash+':'+index});need(applied.ok,applied.reason||'WAVE4_PRELUDE_APPLY_FAILED');need(applied.receipt.postStateHash===receipt.postStateHash,'WAVE4_PRELUDE_COMMITTED_HASH_DIFFERS');
  }
  const final=await native.store.loadRoom(roomId);need(final.envelope.stateHash===frozen.sourceStateHash,'WAVE4_PRELUDE_FINAL_SOURCE_HASH_DIFFERS');
  for(const seat of ['player1','player2']){const replay=await native.room.replayRoom({roomId,seatToken:credentials[seat].seatToken});need(replay.ok&&replay.matchesCurrent,'WAVE4_PRELUDE_NEW_ROOM_REPLAY_FAILED');}
  need(await sourceUnchanged(),'WAVE4_PRELUDE_SOURCE_CHANGED');
  return{preludeHash:sourceHash,stateHash:final.envelope.stateHash,stateRevision:final.stateRevision,runtimeHash:frozen.runtimeHash,nativeOnly:true,bothSeatsReplayed:true,sourceUnchanged:true,modelCalls:0,trainingTruth:false};
 };
}
