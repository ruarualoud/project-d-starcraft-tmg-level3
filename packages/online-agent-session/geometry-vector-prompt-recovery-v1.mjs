import {deduplicateStarcraftTmgSpatialPromptReceiptsV1} from './spatial-query-prompt-projection-v1.mjs';
import {isDeepStrictEqual} from 'node:util';
import {restoreExactGeometryVectorsV3,projectExactGeometryVectorsV3} from './exact-geometry-vectors-v3.mjs';
const size=v=>Buffer.byteLength(JSON.stringify(v));
export function planGeometryVectorPromptRetryV1(choice,{retryApproved,retryOnlyAttemptKey,authority,projectReceipt,projectReceiptWithoutVectors}={}){
 const key=choice?.attemptKeys?.at(-1),failed=choice?.attempts?.[key],priorKey=choice?.attemptKeys?.at(-2),prior=choice?.attempts?.[priorKey];
 if(retryApproved!==true||retryOnlyAttemptKey!==key||choice?.status!=='provider_failed_requires_explicit_retry'
  ||choice.stage!=='planning'||choice.geometryVectorPromptRetry||typeof projectReceipt!=='function'||typeof projectReceiptWithoutVectors!=='function'
  ||!isDeepStrictEqual(choice.authority,authority)||failed?.status!=='provider_failed_after_possible_egress'
  ||failed.failure!=='provider_http_rejected'||failed.providerHttpStatus!==400||prior?.status!=='completed'
  ||prior.stage!=='planning'||!choice.processedAttemptKeys?.includes(priorKey))return null;
 const map=choice.mapQueryPromptRetry,handoff=choice.shadeParameterExhaustionReplan;
 if(!handoff||!isDeepStrictEqual(handoff.authority,authority)||!choice.attemptKeys.slice(0,-1).every(k=>{
  const a=choice.attempts[k];return a?.status==='completed'||(k===map?.sourceAttemptKey
   &&map.authorization==='explicit_user_single_attempt'&&a?.status==='provider_failed_after_possible_egress'
   &&a.providerHttpStatus===400&&choice.attempts[handoff.attemptKey]?.status==='completed');
 }))return null;
 const tables=[];let beforeBytes=0,afterBytes=0;
 for(const message of choice.providerContinuationMessages||[]){
  if(message.role!=='tool'||typeof message.content!=='string')continue;
  let raw;try{raw=JSON.parse(message.content);}catch{continue;}
  const receiptAuthority=raw.authority||raw.result?.authority;
  if(!['roomId','matchBindingHash','seatKey','stateRevision','stateHash','legalSpaceHash','spatialObservationHash'].every(field=>receiptAuthority?.[field]===authority[field])
   ||!choice.queryReceipts?.some(q=>q.queryReceiptHash===raw.queryReceiptHash))continue;
  const after=projectReceipt(raw),before=projectReceiptWithoutVectors(raw);
  if(!isDeepStrictEqual(restoreExactGeometryVectorsV3(after),before))return null;
  const oldMessage={...message,content:JSON.stringify(before)},newMessage={...message,content:JSON.stringify(after)};
  if(size(newMessage)>=size(oldMessage))continue;
  beforeBytes+=size(oldMessage);afterBytes+=size(newMessage);
  tables.push({queryKind:raw.queryKind,queryReceiptHash:raw.queryReceiptHash});
 }
 if(!tables.some(q=>q.queryKind==='space.inspect_relationships')||beforeBytes<100000||afterBytes>beforeBytes*.75
  ||!Number.isSafeInteger(failed.promptByteLength)||failed.promptByteLength<=beforeBytes)return null;
 return {version:'lossless_geometry_vector_prompt_retry_v3',sourceAttemptKey:key,priorCompleteAttemptKey:priorKey,
  tables,originalToolMessageBytes:beforeBytes,projectedToolMessageBytes:afterBytes,
  originalPromptBytes:failed.promptByteLength,originalHttpStatus:400,originalUsageUnknown:true,
  authorization:'explicit_user_single_attempt',rawNativeReceiptsPreserved:true,validationCountersPreserved:true,
  completePriorModelRepliesReused:true,trainingTruth:false};
}

// Finish all legacy table deduplication before applying transport vector encoding.
export function projectCurrentQueryReceiptsWithGeometryVectorsV3(receipts,compactBeforeVectors){
 return projectExactGeometryVectorsV3(deduplicateStarcraftTmgSpatialPromptReceiptsV1(receipts.map(compactBeforeVectors)));
}
