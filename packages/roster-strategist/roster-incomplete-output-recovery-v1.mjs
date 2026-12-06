// A received but unusable reply is an accounting record. Never run its partial content.
import {isDeepStrictEqual} from 'node:util';
import {hashStarcraftTmgContract as hash} from '../authoritative-engine/referee-crypto-v1.mjs';

export function projectRosterIncompleteOutputRecoveryV1({work,request,event,engineeringChangeId,targetContract}){
  const pending=work?.operationState?.pending,dispatch=work?.failure?.providerDispatch;
  const previous=request?.responseFormat?.outputContractRef,record=event?.failedOutputRecord;
  const retry=work?.operationState?.retryProviderDispatch;
  const completedUnsentRetry=Boolean(retry?.explicitSingleRetry&&retry.status==='definitely_not_sent'
    &&retry.costStatus==='not_sent'&&retry.transportFailure?.requestDefinitelyNotSent===true
    &&dispatch?.requestId!==retry.requestId&&dispatch?.retryOfRequestId===retry.requestId
    &&retry.retryAuthorizationId&&dispatch.retryAuthorizationId===retry.retryAuthorizationId
    &&retry.contextHash===dispatch.contextHash&&retry.requestBodyHash===dispatch.requestBodyHash
    &&retry.sessionId===dispatch.sessionId&&retry.roundIndex===dispatch.roundIndex
    &&event?.code==='ROSTER_WORKSPACE_PROVIDER_OUTPUT_INCOMPLETE');
  if(work?.status!=='needs_repair'||!pending||(retry&&!completedUnsentRetry)||!engineeringChangeId?.trim()
    ||!previous?.id||targetContract?.id!==previous.id||!targetContract.version
    ||dispatch?.status!=='response_received'||dispatch.costStatus!=='known'
    ||event?.type!=='round_failed'||event.code!==work.failure.code||event.paidProviderCall!==true
    ||event.dispatchRequestId!==dispatch.requestId||event.receiptHash!==dispatch.providerReceiptHash
    ||!isDeepStrictEqual(event.usage,dispatch.usage)||!Number.isSafeInteger(event.usage?.totalUnits)
    ||request.contextHash!==pending.contextHash||dispatch.contextHash!==request.contextHash
    ||dispatch.roundKind!==request.roundKind||dispatch.roundIndex!==request.roundIndex
    ||dispatch.sessionId!==request.sessionId||request.roundIndex!==work.operationState.turn+1
    ||!isDeepStrictEqual(dispatch.outputContractRef,previous))return null;

  let missingCompletedText=false;
  switch(event.code){
    case 'ROSTER_WORKSPACE_PROVIDER_OUTPUT_INCOMPLETE':
      if(targetContract.version===previous.version||record?.schema!=='starcraft_tmg_roster_incomplete_provider_output_v1'
        ||record.providerStatus!=='incomplete'||record.providerIncompleteReason!=='max_output_tokens'
        ||record.eligibleForCompletedReplyRecovery!==false||typeof record.rawText!=='string'||record.rawTextHash!==hash(record.rawText)
        ||record.contextHash!==request.contextHash||record.roundKind!==request.roundKind||record.roundIndex!==request.roundIndex
        ||!isDeepStrictEqual(record.outputContractRef,previous))return null;
      break;
    case 'ROSTER_WORKSPACE_OUTPUT_MISSING':
      if(engineeringChangeId!=='bound-builder-public-output-envelope-v2'||dispatch.publicOutputEnvelopeVersion
        ||request.roundKind!=='roster_workflow_experiment_planner'||previous.id!=='roster.experiment_operation_command'
        ||previous.version!=='1.18.0'||targetContract.version!=='1.18.1')return null;
      missingCompletedText=true;
      break;
    case 'ROSTER_WORKSPACE_HIDDEN_OUTPUT_REJECTED':
      // v2 always threw before its field guard ran. Genuine rejections by the
      // v3 guard cannot reenter this recovery, even with the same contract.
      if(engineeringChangeId!=='correct-public-decoder-v3'||dispatch.publicOutputEnvelopeVersion!==2
        ||previous.version!==targetContract.version)return null;
      missingCompletedText=true;
      break;
    default:return null;
  }
  if(missingCompletedText&&(record!=null||!(event.usage.outputUnits>0)))return null;
  return {version:1,engineeringChangeId,originalRequestRef:pending.requestRef,originalContextHash:pending.contextHash,
    ...(missingCompletedText?{previousStatus:'completed_without_retained_text',paidReplyReused:false}:{}),
    ...(completedUnsentRetry?{consumedUnsentRetry:{requestId:retry.requestId,authorizationId:retry.retryAuthorizationId}}:{}),
    dispatch:structuredClone(dispatch),targetContract:structuredClone(targetContract),
    rawOutputAccepted:false,semanticCountersReset:false,nativeReplay:false};
}
