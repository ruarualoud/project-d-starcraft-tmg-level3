// Explicitly approved same-key isolation test: add P2, retain P1 unchanged.
// No HTTP sharing endpoint, plaintext output, ledger reset or model request.
import {readFile,writeFile,mkdir,lstat,rename} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash,randomUUID} from 'node:crypto';
import {createProductRoomCredentialStoreV1} from '../packages/secure-provider-runtime/product-room-credential-store-v1.mjs';
import {createStarcraftTmgPrivatePayloadCodec} from '../packages/room-store/room-store-v1.mjs';
import {createProductCompanionChoiceStoreV1} from '../packages/secure-provider-runtime/product-companion-provider-settings-v1.mjs';
if(!process.argv.includes('--approved-seat-key-share'))throw Error('EXPLICIT_SAME_KEY_SHARE_APPROVAL_REQUIRED');
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const plan=JSON.parse(await readFile(path.join(root,'build/playtest-web/companion-player-isolation/key-owner-share-plan.json'),'utf8'));
if(plan.operation!=='share'||plan.approval!=='approved_share_both_seats'||plan.sourceRetained!==true
  ||plan.roomId!=='product-21050d64-11bf-4211-8e08-635e35504035'||plan.sourceSeat!=='player1'||plan.targetSeat!=='player2'||plan.providerType!=='openai')throw Error('REVIEWED_SHARE_SCOPE_REQUIRED');
try{await fetch('http://127.0.0.1:5483/starcraft-tmg-level3/product/v1/rooms/'+plan.roomId+'/revision',{signal:AbortSignal.timeout(1500)});throw Error('SERVICE_MUST_BE_STOPPED_BEFORE_KEY_SHARE');}
catch(e){if(e.cause?.code!=='ECONNREFUSED')throw e;}
const room=path.join(root,'build/playtest-web/host/rooms',plan.roomId),directory=path.join(room,'companion-credentials');
const source=path.join(directory,'player1.sealed.json'),target=path.join(directory,'player2.sealed.json');
const stat=await lstat(source);if(!stat.isFile()||stat.isSymbolicLink())throw Error('REGULAR_SOURCE_REQUIRED');
try{await lstat(target);throw Error('TARGET_ALREADY_HAS_SAVED_OPENAI_KEY');}catch(e){if(e.code!=='ENOENT')throw e;}
const sourceCipher=await readFile(source),hash=bytes=>createHash('sha256').update(bytes).digest('hex');
if(hash(sourceCipher)!==plan.expectedSourceCipherSha256)throw Error('SOURCE_KEY_CHANGED_SINCE_REVIEW');
const record=JSON.parse(await readFile(path.join(room,'room.private.json'),'utf8'));
const codec=createStarcraftTmgPrivatePayloadCodec({key:record.storeKey,keyId:plan.roomId+'-store',trustLevel:'development_persistent'});
const store=createProductRoomCredentialStoreV1({directory,codec,roomId:plan.roomId,providerId:'openai-api-direct'});
const choicesDirectory=path.join(room,'companion-provider-settings'),choiceFile=path.join(choicesDirectory,'player2.json');
const priorChoice=await readFile(choiceFile).catch(e=>{if(e.code==='ENOENT')return null;throw e;});
const audit=path.join(room,'companion-credential-share-audit',randomUUID());await mkdir(audit,{recursive:true,mode:0o700});
let sourceBytes,targetBytes,wrote=false,changedChoice=false;
try{
  sourceBytes=await store.read('player1');if(!sourceBytes)throw Error('SOURCE_KEY_UNAVAILABLE');
  await store.write('player2',sourceBytes);wrote=true;
  targetBytes=await store.read('player2');if(!targetBytes?.equals(sourceBytes))throw Error('SHARED_CREDENTIAL_VERIFICATION_FAILED');
  if(hash(await readFile(source))!==plan.expectedSourceCipherSha256)throw Error('SOURCE_BINDING_CHANGED');
  await createProductCompanionChoiceStoreV1(choicesDirectory).write('player2','openai');changedChoice=true;
  const report={ok:true,roomId:plan.roomId,operation:'share',providerType:'openai',sourceSeat:'player1',targetSeat:'player2',
    sourceRetained:true,targetSaved:true,sameCredentialVerified:true,separateEncryptedSeatBindings:true,
    plaintextExported:false,chatAndUsageMoved:false,realProviderCalls:0,at:new Date().toISOString(),trainingTruth:false};
  await writeFile(path.join(audit,'receipt.public.json'),JSON.stringify(report,null,2)+'\n',{mode:0o600});
  console.log(JSON.stringify({...report,receipt:path.relative(root,path.join(audit,'receipt.public.json'))}));
}catch(e){
  try{
    if(changedChoice){if(priorChoice)await writeFile(choiceFile,priorChoice,{mode:0o600});else await rename(choiceFile,path.join(audit,'rolled-back-choice.json'));}
    if(wrote)await rename(target,path.join(audit,'rolled-back-player2.sealed.json'));
  }catch{throw Error('KEY_SHARE_FAILED_OPERATOR_RECOVERY_REQUIRED');}
  throw Error('KEY_SHARE_ROLLED_BACK:'+String(e.code||e.message));
}finally{sourceBytes?.fill(0);targetBytes?.fill(0);}
