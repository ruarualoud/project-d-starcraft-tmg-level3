// Operator-only correction of the user's mis-bound key. Never an HTTP route.
// Requires a reviewed plan, explicit approval flag and a stopped 5483 service.
import {readFile,writeFile,mkdir,rename,lstat} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash,randomUUID} from 'node:crypto';
import {createProductRoomCredentialStoreV1} from '../packages/secure-provider-runtime/product-room-credential-store-v1.mjs';
import {createStarcraftTmgPrivatePayloadCodec} from '../packages/room-store/room-store-v1.mjs';
import {createProductCompanionChoiceStoreV1} from '../packages/secure-provider-runtime/product-companion-provider-settings-v1.mjs';
if(!process.argv.includes('--approved-seat-key-move'))throw Error('EXPLICIT_SEAT_KEY_MOVE_APPROVAL_REQUIRED');
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const arg=name=>process.argv.find(a=>a.startsWith('--'+name+'='))?.slice(name.length+3);
const planPath=path.resolve(root,arg('plan')||'build/playtest-web/companion-player-isolation/key-owner-move-plan.json');
if(!planPath.startsWith(root+path.sep))throw Error('WORKSPACE_PLAN_REQUIRED');
const plan=JSON.parse(await readFile(planPath,'utf8'));
if(plan.operation!=='move'||plan.approval!=='approved_move'||plan.roomId!=='product-21050d64-11bf-4211-8e08-635e35504035'||plan.sourceSeat!=='player1'||plan.targetSeat!=='player2'||plan.providerType!=='openai')throw Error('REVIEWED_KEY_MOVE_SCOPE_REQUIRED');
try{await fetch('http://127.0.0.1:5483/starcraft-tmg-level3/product/v1/rooms/'+plan.roomId+'/revision',{signal:AbortSignal.timeout(1500)});throw Error('SERVICE_MUST_BE_STOPPED_BEFORE_KEY_MOVE');}
catch(e){if(e.cause?.code!=='ECONNREFUSED')throw e;}
const roomDirectory=path.join(root,'build/playtest-web/host/rooms',plan.roomId);
const directory=path.join(roomDirectory,'companion-credentials');
const source=path.join(directory,'player1.sealed.json'),target=path.join(directory,'player2.sealed.json');
const sourceStat=await lstat(source);if(!sourceStat.isFile()||sourceStat.isSymbolicLink())throw Error('REGULAR_SOURCE_CREDENTIAL_REQUIRED');
try{await lstat(target);throw Error('TARGET_OPENAI_CREDENTIAL_ALREADY_EXISTS');}catch(e){if(e.code!=='ENOENT')throw e;}
const cipher=await readFile(source);
if(createHash('sha256').update(cipher).digest('hex')!==plan.expectedSourceCipherSha256)throw Error('SOURCE_KEY_CHANGED_SINCE_REVIEW');
const record=JSON.parse(await readFile(path.join(roomDirectory,'room.private.json'),'utf8'));
if(record.roomId!==plan.roomId)throw Error('ROOM_BINDING_CHANGED');
const codec=createStarcraftTmgPrivatePayloadCodec({key:record.storeKey,keyId:plan.roomId+'-store',trustLevel:'development_persistent'});
const store=createProductRoomCredentialStoreV1({directory,codec,roomId:plan.roomId,providerId:'openai-api-direct'});
const choiceDirectory=path.join(roomDirectory,'companion-provider-settings'),choiceFile=path.join(choiceDirectory,'player2.json');
const previousChoice=await readFile(choiceFile).catch(e=>{if(e.code==='ENOENT')return null;throw e;});
const archive=path.join(roomDirectory,'companion-credential-transfer-audit',randomUUID());
await mkdir(archive,{recursive:true,mode:0o700});
let bytes,verified,wrote=false,archived=false,choiceChanged=false;
try{
  bytes=await store.read('player1');if(!bytes)throw Error('SOURCE_KEY_UNAVAILABLE');
  await store.write('player2',bytes);wrote=true;
  verified=await store.read('player2');if(!verified?.equals(bytes))throw Error('TARGET_CREDENTIAL_VERIFICATION_FAILED');
  await rename(source,path.join(archive,'player1.sealed.json'));archived=true;
  await createProductCompanionChoiceStoreV1(choiceDirectory).write('player2','openai');choiceChanged=true;
  const report={ok:true,roomId:plan.roomId,sourceSeat:'player1',targetSeat:'player2',providerType:'openai',sourceDisabled:true,targetSaved:true,
    oldCiphertextArchived:true,plaintextExported:false,chatAndUsageMoved:false,realProviderCalls:0,at:new Date().toISOString(),trainingTruth:false};
  await writeFile(path.join(archive,'receipt.public.json'),JSON.stringify(report,null,2)+'\n',{mode:0o600});
  console.log(JSON.stringify({...report,receipt:path.relative(root,path.join(archive,'receipt.public.json'))}));
}catch(e){
  try{
    if(choiceChanged){if(previousChoice)await writeFile(choiceFile,previousChoice,{mode:0o600});else await rename(choiceFile,path.join(archive,'rolled-back-choice.json'));}
    if(archived)await rename(path.join(archive,'player1.sealed.json'),source);
    if(wrote)await rename(target,path.join(archive,'rolled-back-player2.sealed.json'));
  }catch{throw Error('KEY_MOVE_FAILED_OPERATOR_RECOVERY_REQUIRED');}
  throw Error('KEY_MOVE_ROLLED_BACK:'+String(e.code||e.message));
}finally{bytes?.fill(0);verified?.fill(0);}
