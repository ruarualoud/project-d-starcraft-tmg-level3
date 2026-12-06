import {createStarcraftTmgRefereeCrypto,hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createPostgamePairedRandomnessV1,POSTGAME_PAIRED_RNG_V1} from '../../packages/strategy-skills/postgame-paired-randomness-v1.mjs';
export function normalizeWave4OfflineNativeRandomnessV1(value){
 if(value==null)return null;
 if(value.scope!=='postgame_paired_branches'||value.scheme!==POSTGAME_PAIRED_RNG_V1||typeof value.seed!=='string'||!value.seed.trim()||value.seed.length>256)throw Error('WAVE4_OFFLINE_RANDOMNESS_DECLARATION_INVALID');
 return Object.freeze({scope:value.scope,scheme:value.scheme,seed:value.seed});
}
export function declareWave4OfflineInitialAuthorityV1(authority,randomness){
 const declared=normalizeWave4OfflineNativeRandomnessV1(randomness);if(!declared)return authority;
 const {receiptHash,...original}=authority;
 if(authority.source!=='server_factory'||hash(original)!==receiptHash)throw Error('WAVE4_OFFLINE_ORIGINAL_FACTORY_AUTHORITY_INVALID');
 const body={...original,rngSchemeId:declared.scheme,offlineRandomnessDeclaration:{scope:declared.scope,scheme:declared.scheme,seedHash:hash(declared.seed),originalAuthorityHash:receiptHash}};
 return {...body,receiptHash:hash(body)};
}
export function createWave4OfflineNativeRefereeCryptoV1(record){
 if(!record.postgameRandomness)return null;
 const random=normalizeWave4OfflineNativeRandomnessV1(record.postgameRandomness);
 const crypto=createStarcraftTmgRefereeCrypto({privateKey:record.privateKey,hmacSecret:record.hmacSecret,keyId:record.roomId+'-referee',trustLevel:'development_persistent'});
 return createPostgamePairedRandomnessV1(crypto,random.seed);
}
