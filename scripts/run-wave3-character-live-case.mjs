// Explicit, single-case production-service check. No automatic inference/retry.
import {readFile,writeFile,mkdir,access} from 'node:fs/promises';
import path from 'node:path';
import {COMPANION_CATALOGUE_V1} from '../content/characters/companion-catalogue-v1.mjs';
const arg=name=>process.argv.find(value=>value.startsWith('--'+name+'='))?.slice(name.length+3);
if(!process.argv.includes('--allow-real-provider'))throw Error('EXPLICIT_REAL_PROVIDER_FLAG_REQUIRED');
const caseId=arg('case'),beforeExpected=Number(arg('expect-before'));
if(!/^[a-z0-9.-]+$/.test(caseId||'')||!Number.isSafeInteger(beforeExpected)||beforeExpected<37)throw Error('CASE_AND_EXACT_DISPATCH_BASELINE_REQUIRED');
const roomId='product-21050d64-11bf-4211-8e08-635e35504035';
const hostRoot=path.resolve('build/playtest-web/host/rooms',roomId);
const suite=arg('suite')||'live-evaluation';
if(!['live-evaluation','game-roleplay-evaluation'].includes(suite))throw Error('LOCAL_EVALUATION_SUITE_REQUIRED');
const output=path.resolve('build/playtest-web/character-knowledge',suite);
const planFile=arg('plan')||'plan-revision-10.frozen.json';
if(!/^plan-revision-\d+\.frozen\.json$/.test(planFile))throw Error('LOCAL_FROZEN_PLAN_FILENAME_REQUIRED');
const plan=JSON.parse(await readFile(path.join(output,planFile),'utf8'));
const test=plan.cases.find(row=>row.id===caseId);if(!test)throw Error('CASE_NOT_IN_FROZEN_PLAN');
const resultFile=path.join(output,caseId+'.public.json');
try{await access(resultFile);throw Error('CASE_ALREADY_RECORDED');}catch(error){if(error.code!=='ENOENT')throw error;}
const ledger=path.join(hostRoot,'companion-provider/player1/dispatch.jsonl');
const count=async()=>(await readFile(ledger,'utf8')).trim().split('\n').filter(Boolean).length;
if(await count()!==beforeExpected)throw Error('EXACT_DISPATCH_BASELINE_CHANGED_NO_RETRY');
if(beforeExpected+test.actors.length>plan.stopAfterDispatches)throw Error('PLAN_ALLOWANCE_EXHAUSTED');
// Read only our existing seat credential. It is never printed, exported or sent
// anywhere except this loopback service. The OpenAI key remains inside its worker.
const seatToken=JSON.parse(await readFile(path.join(hostRoot,'room.private.json'),'utf8')).credentials.human.seatToken;
async function request(subpath,method='GET',body){
  const url=new URL(subpath,'http://127.0.0.1:5483/starcraft-tmg-level3/companion/api/v1/');
  if(url.origin!=='http://127.0.0.1:5483')throw Error('LOOPBACK_ONLY');
  url.searchParams.set('roomId',roomId);
  const response=await fetch(url,{method,redirect:'error',headers:{authorization:'Bearer '+seatToken,'content-type':'application/json'},
    ...(body?{body:JSON.stringify({...body,roomId})}:{}),signal:AbortSignal.timeout(600000)});
  const payload=await response.json(),value=payload.result||payload;
  if(!response.ok||!value)throw Error('LOCAL_COMPANION_HTTP_'+response.status);
  return value;
}
const packages=test.actors.map(([slug])=>'starcraft-tmg.companion.'+slug);
const eraIds=Object.fromEntries(test.actors.map(([slug,rank])=>{
  const era=COMPANION_CATALOGUE_V1.entries.find(entry=>entry.characterId==='starcraft.'+slug)?.pack.eras.find(era=>era.knowledgeRank===rank);
  if(!era)throw Error('PLAN_ERA_UNKNOWN');return ['starcraft-tmg.companion.'+slug,era.personaState];
}));
const previousCase=test.continueFromCase?JSON.parse(await readFile(path.join(output,test.continueFromCase+'.public.json'),'utf8')):null;
const continuationId=previousCase?.conversationId||test.resumeConversationId;
const conversation=continuationId
  ?await request('conversations/'+continuationId)
  :await request('conversations','POST',{packageIds:packages,eraIds,forceNew:true});
if(!conversation.ok)throw Error('OPEN_REJECTED_'+conversation.reason);
if(continuationId&&conversation.status!=='active')throw Error('ACTIVE_CONTINUATION_REQUIRED_BEFORE_INFERENCE');
if(test.expectedTurnCounterBefore!==undefined&&conversation.turnCounter!==test.expectedTurnCounterBefore)throw Error('FROZEN_HISTORY_BASELINE_CHANGED');
const historyProjection=message=>({turnSequence:message.turnSequence,participantId:message.participantId,content:message.content});
const priorHistory=(conversation.messages||[]).map(historyProjection);
const manifest=JSON.parse(await readFile('content/characters/standard-cards/manifest.json','utf8'));
for(const card of conversation.standardCards||[]){
  const expected=test.expectedCards?.find(row=>row.packageId===card.packageId&&row.eraId===card.eraId)
    ||manifest.cards.find(row=>row.companionPackageId===card.packageId&&row.eraId===card.eraId);
  if(!expected||card.version!==plan.cardVersion||card.cardHash!==expected.cardHash)throw Error('FROZEN_OR_CURRENT_CARD_HASH_REQUIRED_BEFORE_INFERENCE');
}
if(conversation.standardCards?.length!==test.actors.length)throw Error('ACTOR_COUNT_CHANGED');
const revisionRoute='/starcraft-tmg-level3/product/v1/rooms/'+roomId+'/revision';
const gameBefore=plan.expectedRoomStateHash?await request(revisionRoute):null;
if(gameBefore&&gameBefore.stateHash!==plan.expectedRoomStateHash)throw Error('ROOM_CHANGED_BEFORE_INFERENCE');
await mkdir(output,{recursive:true});
await writeFile(path.join(output,caseId+'.claim.json'),JSON.stringify({caseId,conversationId:conversation.conversationId,beforeDispatches:beforeExpected,
  expectedPhysicalCalls:test.actors.length,question:test.question,at:new Date().toISOString(),automaticRetries:0,trainingTruth:false},null,2),{flag:'wx'});
const result=await request('conversations/'+conversation.conversationId+'/turns','POST',{content:test.question});
const proof={caseId,proofSource:'actual_local_service_HTTP_response',capturedAt:new Date().toISOString()};
for(const key of ['ok','reason','conversationId','roomId','seatKey','turnCounter','roomAuthority','standardCards','providerAccounting','replies'])
  if(result[key]!==undefined)proof[key]=result[key];
if(result.messages)proof.messages=result.messages.slice(-(1+(result.replies?.length||0)));
proof.dispatchesBefore=beforeExpected;proof.dispatchesAfter=await count();proof.trainingTruth=false;
if(gameBefore){
  const gameAfter=await request(revisionRoute);
  proof.roomStateBefore=gameBefore;proof.roomStateAfter=gameAfter;
  proof.gameStateUnchanged=gameBefore.stateHash===gameAfter.stateHash&&gameBefore.stateRevision===gameAfter.stateRevision;
}
if(test.expectedSections){
  const contexts=(result.replies||[]).map(reply=>reply.promptLayers?.roomContext);
  proof.roomContextChecks={expectedSections:test.expectedSections,
    everySpeakerReceivedRequestedSections:contexts.length===test.actors.length&&contexts.every(context=>JSON.stringify(context?.requestedSections)===JSON.stringify(test.expectedSections)),
    allSamePlayerScope:contexts.every(context=>context?.seatKey==='player1'&&context?.roomMutationAuthority===false&&context?.visibility==='player_visible'),
    allSameProjection:contexts.length>0&&new Set(contexts.map(context=>context?.projectionHash)).size===1};
}
if(continuationId){
  proof.continuationOf=test.continueFromCase||test.continuationOf;
  proof.historyPrefixTurns=priorHistory.length;
  proof.historyPrefixUnchanged=Array.isArray(result.messages)
    ?JSON.stringify(priorHistory)===JSON.stringify(result.messages.slice(0,priorHistory.length).map(historyProjection)):null;
}
await writeFile(resultFile,JSON.stringify(proof,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({caseId,ok:result.ok,before:beforeExpected,after:proof.dispatchesAfter,cards:result.standardCards?.map(card=>({name:card.name,version:card.version})),
  replies:result.replies?.map(reply=>({actor:reply.participantId,content:reply.content,selected:reply.promptLayers?.worldInfo?.selectedIds}))}));
if(!result.ok||proof.dispatchesAfter!==beforeExpected+test.actors.length)throw Error('CASE_FAILED_RECORDED_WITHOUT_RETRY');
if(continuationId&&!proof.historyPrefixUnchanged)throw Error('PRIOR_HISTORY_CHANGED');
if(test.expectedSections&&Object.entries(proof.roomContextChecks).some(([key,value])=>key!=='expectedSections'&&value!==true))throw Error('ROOM_CONTEXT_CHECK_FAILED_RECORDED');
if(gameBefore&&!proof.gameStateUnchanged)throw Error('ROOM_CHANGED_DURING_CASE');
if(!test.keepOpen)await request('conversations/'+conversation.conversationId+'/close','POST',{});
