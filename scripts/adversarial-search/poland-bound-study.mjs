import {isPhotonSourceRoom} from './poland-release-profile.mjs';
import {context} from './poland-runtime.mjs';
import {restoreEquippedPolandRoom,isEquippedStudy,photonRevisionRoom} from './poland-equipped-room.mjs';

const equippedReferees=new Map();
function refereeFor(envelope,options){
  const revised=isPhotonSourceRoom(envelope.roomId);
  if(!revised&&!isEquippedStudy(envelope.roomId))return context(options);
  const reuse=options?.reuse!==false,key=(revised?'photon:':'equipped:')+reuse;
  if(!equippedReferees.has(key))equippedReferees.set(key,revised?photonRevisionRoom(reuse).room:restoreEquippedPolandRoom({reuse}).room);
  return equippedReferees.get(key);
}

function requireOk(result) {
  if (!result.ok) throw Error(JSON.stringify(result.error ?? result.reason ?? 'Native referee rejected the request'));
  return result;
}

export function studyFor(envelope, options, configuredRoom) {
  const ctx = configuredRoom ?? refereeFor(envelope,options);
  if(envelope.matchBinding.rulesArtifactHash!==ctx.initial.matchBinding.rulesArtifactHash
    ||envelope.matchBinding.executorArtifactHash!==ctx.initial.matchBinding.executorArtifactHash
    ||envelope.matchBinding.sourceSnapshotHash!==ctx.initial.matchBinding.sourceSnapshotHash)
    throw Error('Study and source referee must bind the same rules, executor and source');
  const auth = {}, leases = {};
  for (const side of ['player1','player2']) {
    auth[side] = ctx.engine.issueSeatAuthority({roomId:envelope.roomId, matchBindingHash:envelope.matchBindingHash,
      seatKey:side, grantId:'analysis-'+side, roleMode:'player', principalType:'human',
      capabilities:['read_legal_space','preview','confirm','apply']});
    leases[side] = ctx.engine.issueControlLease({seatAuthority:auth[side],sessionId:'analysis',leaseId:'analysis-'+side,leaseFence:1});
  }
  return {...ctx,auth,menu(e) {
    const s=e.state, reaction=s.pendingOfficialReactionWindow, activation=s.selectedRosterActivationWindow;
    const preferred=reaction?.prioritySideKeys[reaction.priorityIndex] ??
      (activation?.stage==='after_action' ? activation.sideKey : null) ?? s.activeSideKey ?? s.firstPlayerSideKey;
    for (const side of new Set([preferred,'player1','player2'].filter(Boolean))) {
      const space=ctx.engine.legalSpace(e,{seatAuthority:auth[side]});
      if (space.finiteActions?.length || space.parameterDomains?.length) return {space,side};
    }
    throw Error('No enabled decision at '+e.stateRevision);
  },commit(e,d,proposal,idempotencyKey) {
    const seatAuthority=auth[d.side];
    const {preview}=requireOk(ctx.engine.preview({envelope:e,seatAuthority,proposal,
      expectedStateHash:e.stateHash,expectedStateRevision:e.stateRevision,
      expectedMatchBindingHash:e.matchBindingHash,expectedLegalSpaceHash:d.space.legalSpaceHash}));
    const {confirmation}=requireOk(ctx.engine.confirmPreview({envelope:e,seatAuthority,preview}));
    return requireOk(ctx.engine.apply({envelope:e,seatAuthority,controlLease:leases[d.side],preview,
      confirmation,expectedStateRevision:e.stateRevision,idempotencyKey}));
  }};
}
