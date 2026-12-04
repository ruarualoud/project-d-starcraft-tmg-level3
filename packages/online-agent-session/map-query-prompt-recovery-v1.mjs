import {isDeepStrictEqual} from 'node:util';
import {encodeStarcraftTmgGeometryColumnReuseV2,decodeStarcraftTmgGeometryColumnReuseV2} from './exact-geometry-column-reuse-v2.mjs';
const version='lossless-map-tool-prompt-v1';
const bytes=text=>new TextEncoder().encode(text).length;
export function projectMapQueryReceiptForPromptV1(receipt){
 const result=structuredClone(receipt);
 if(receipt?.queryKind!=='map.inspect'||!Array.isArray(receipt.result?.terrain)
   ||receipt.promptPresentation?.version===version)return result;
 const terrain=encodeStarcraftTmgGeometryColumnReuseV2(receipt.result.terrain);
 if(Array.isArray(terrain))return result;
 result.result.terrain=terrain;
 result.promptPresentation={version,rawQueryReceiptHash:receipt.queryReceiptHash,
  exactTerrainRecordCount:receipt.result.terrain.length,lossless:true,
  meaning:'Only the presentation of terrain records changes. Restore each original field using the exact column paths, constants and reused columns. All records and their order remain; the durable Native receipt stays unchanged.'};
 return result;
}
export function restoreMapQueryReceiptForPromptV1(receipt){
 const result=structuredClone(receipt);
 if(receipt?.promptPresentation?.version!==version)return result;
 result.result.terrain=decodeStarcraftTmgGeometryColumnReuseV2(result.result.terrain);
 delete result.promptPresentation;return result;
}
export function planMapQueryPromptRetryV1(choice,{retryApproved,retryOnlyAttemptKey,authority}={}){
 const key=choice?.attemptKeys?.at(-1),attempt=choice?.attempts?.[key];
 if(retryApproved!==true||retryOnlyAttemptKey!==key||choice?.status!=='provider_failed_requires_explicit_retry'
  ||choice.stage!=='action'||choice.mapQueryPromptRetry||!isDeepStrictEqual(choice.authority,authority)
  ||attempt?.status!=='provider_failed_after_possible_egress'||attempt.failure!=='provider_http_rejected'
  ||attempt.providerHttpStatus!==400||!choice.attemptKeys.slice(0,-1).every(k=>choice.attempts[k]?.status==='completed'))return null;
 for(const message of choice.providerContinuationMessages||[]){
  if(message.role!=='tool'||typeof message.content!=='string')continue;
  let receipt;try{receipt=JSON.parse(message.content);}catch{continue;}
  if(receipt.queryKind!=='map.inspect'||receipt.status!=='exact'||receipt.authority?.stateHash!==authority.stateHash
    ||!choice.queryReceipts?.some(raw=>raw.queryReceiptHash===receipt.queryReceiptHash))continue;
  const projected=projectMapQueryReceiptForPromptV1(receipt),rawBytes=bytes(message.content),projectedBytes=bytes(JSON.stringify(projected));
  if(rawBytes<100000||projectedBytes>=rawBytes*0.75||attempt.promptByteLength<=rawBytes
    ||!isDeepStrictEqual(restoreMapQueryReceiptForPromptV1(projected),receipt))continue;
  return {version,sourceAttemptKey:key,queryReceiptHash:receipt.queryReceiptHash,
   originalToolBytes:rawBytes,projectedToolBytes:projectedBytes,exactTerrainRecordCount:receipt.result.terrain.length,
   originalHttpStatus:400,originalUsageUnknown:true,priorModelReplyReused:true,
   authorization:'explicit_user_single_attempt',rawNativeReceiptPreserved:true,validationCountersPreserved:true,trainingTruth:false};
 }
 return null;
}
