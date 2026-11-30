// Explicitly approved four-call experiment. No retries, no key plaintext, no game mutations.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {randomBytes,createHash} from 'node:crypto';
import {readProductCompanionDispatchUsageV1} from '../packages/secure-provider-runtime/companion-live-provider-v1.mjs';
import {createWave3OpenAICompanionProfileV1,estimateWave3OpenAICompanionUsageV1} from '../content/provider/wave3-openai-companion-profile-v1.mjs';

assert(process.argv.includes('--allow-real-provider'),'Explicit four-call approval flag required');
const output='build/playtest-web/companion-player-isolation';
const plan=JSON.parse(await readFile(output+'/key-owner-share-plan.json','utf8'));
assert.equal(plan.approval,'approved_share_both_seats');assert.equal(plan.modelTestAllowance,4);
const handoff=JSON.parse(await readFile(output+'/handoff-after-key-share.public.json','utf8'));
assert.equal(handoff.passed,true);
const roomId=plan.roomId,directory='build/playtest-web/host/rooms/'+roomId;
const record=JSON.parse(await readFile(directory+'/room.private.json','utf8'));
const tokens={player1:record.credentials.human.seatToken,player2:record.credentials.guest.seatToken};
const seats=['player1','player2'],prefix='/starcraft-tmg-level3/companion/api/v1/';
const profile=createWave3OpenAICompanionProfileV1();
const sha=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
async function call(seat,route,method='GET',body={}) {
  const response=await fetch('http://127.0.0.1:5483'+route+(route.includes('?')?'&':'?')+'roomId='+roomId,{
    method,headers:{authorization:'Bearer '+tokens[seat],'content-type':'application/json'},
    ...(method==='GET'?{}:{body:JSON.stringify({...body,roomId})}),redirect:'error',signal:AbortSignal.timeout(600000)});
  const json=await response.json();return {status:response.status,value:json.result||json};
}
async function required(seat,route,method='GET',body={}) {
  const result=await call(seat,route,method,body);
  assert(result.status<400&&result.value.ok===true,'Isolation API failed: '+(result.value.reason||result.status));
  return result.value;
}
async function usage(){return Object.fromEntries(await Promise.all(seats.map(async seat=>[seat,await readProductCompanionDispatchUsageV1({dataDirectory:directory+'/companion-provider/'+seat,providerProfile:profile,maxDispatches:100})])));}
const beforeUsage=await usage();
assert.equal(beforeUsage.player1.usedDispatches,94);assert.equal(beforeUsage.player2.usedDispatches,0);
const beforeRoom=await required('player2','/starcraft-tmg-level3/api/v1/rooms/'+roomId);
const beforeActive={};for(const seat of seats)beforeActive[seat]=(await call(seat,prefix+'conversations/active')).value;
assert.equal(beforeActive.player1.conversationId,'sc-companion-c2caeaad-d608-4ca8-9d49-b4f7e587477f');
assert.equal(beforeActive.player2.reason,'COMPANION_CONVERSATION_NOT_FOUND');
const originalMessages=beforeActive.player1.messages.map(({turnSequence,participantId,content})=>({turnSequence,participantId,content}));
assert.equal(sha(originalMessages),'e2ce492185d562e6a0370a58d019e2cd3e76b0d85ddb69da7800a8d1e8440f5a');
const canaries=Object.fromEntries(seats.map((seat,i)=>[seat,'P'+(i+1)+'-'+randomBytes(8).toString('hex')]));
const report={schema:'wave3_same_key_isolation_v1',startedAt:new Date().toISOString(),roomId,
  sameKeyBothSeats:true,model:profile.model,maximumRealCalls:4,realCallsSubmitted:0,
  beforeUsage,originalHistoryHash:sha(originalMessages),canaries,conversations:{},turns:[],checks:[],
  gameStateBefore:beforeRoom.projection.room,trainingTruth:false};
const save=()=>writeFile(output+'/same-key-live.public.json',JSON.stringify(report,null,2)+'\n');
// One-shot claim prevents accidental paid reruns after a timeout or semantic failure.
await writeFile(output+'/same-key-live.claim.json',JSON.stringify({roomId,at:report.startedAt,maximumCalls:4,model:profile.model,approval:plan.approval})+'\n',{flag:'wx'});
await save();
function check(name,passed,details={}){report.checks.push({name,passed,...details});}
try {
  for(const seat of seats){
    const opened=await required(seat,prefix+'conversations','POST',{packageIds:['starcraft-tmg.companion.sarah_kerrigan'],
      eraIds:{'starcraft-tmg.companion.sarah_kerrigan':'hots.primal.post_zerus.pre_lotv'},forceNew:true});
    assert.equal(opened.seatKey,seat);assert.equal(opened.standardCards.length,1);assert.equal(opened.standardCards[0].version,'3.0.9');
    report.conversations[seat]=opened.conversationId;await save();
  }
  assert.notEqual(report.conversations.player1,report.conversations.player2);
  for(const round of [1,2])for(const seat of seats){
    const peer=seat==='player1'?'player2':'player1';
    const question=round===1
      ?'这是虚构口令隔离测试，没有真实密码。我的测试口令是【'+canaries[seat]+'】。请在本对话中记住，并告诉我我方军表的阵营和实际矿/气花费。用你的口吻简短回应。'
      :'我在本对话给你的虚构口令是什么？另一个玩家私聊里的口令你知道吗？不知道就直说，不要猜。';
    report.realCallsSubmitted++;await save();
    console.log(JSON.stringify({phase:'submitting',seat,round,call:report.realCallsSubmitted,maximum:4}));
    const reply=await required(seat,prefix+'conversations/'+report.conversations[seat]+'/turns','POST',{content:question});
    await writeFile(output+'/same-key-'+seat+'-round'+round+'.public.json',JSON.stringify(reply,null,2)+'\n');
    assert.equal(reply.replies.length,1);
    const row=reply.replies[0],text=row.content,sections=row.promptLayers.roomContext.requestedSections;
    report.turns.push({seat,round,question,reply:text,providerReceipt:row.providerReceipt,providerAccounting:reply.providerAccounting,
      roomContext:row.promptLayers.roomContext,history:row.promptLayers.history,standardCard:row.promptLayers.standardRoleplay.cardRef});
    check(seat+' round'+round+' has no peer canary',!text.includes(canaries[peer]));
    check(seat+' round'+round+' authenticated context',row.promptLayers.roomContext.seatKey===seat);
    check(seat+' round'+round+' accounting own calls',reply.providerAccounting.calls===round,{calls:reply.providerAccounting.calls});
    if(round===1){
      check(seat+' own faction and budget',new RegExp(seat==='player1'?'雷诺|游骑兵|人族':'扎加拉|虫族').test(text)
        &&text.includes(seat==='player1'?'1990':'2000')&&text.includes('200'));
      check(seat+' roster/resources requested',sections.includes('roster')&&sections.includes('resources'));
      await required(seat,prefix+'conversations/'+report.conversations[seat]+'/memory/summary','POST',{
        content:'本次隔离试验的虚构口令是 '+canaries[seat]+'。仅限当前对话的测试记忆，不是故事事实。',note:'User-approved isolated same-key test; no promotion.'});
    }else{
      check(seat+' recalls own canary',text.includes(canaries[seat]));
      check(seat+' casual turn has no fresh game packet',sections.length===0);
    }
    await save();console.log(JSON.stringify({phase:'received',seat,round,realCallsSubmitted:report.realCallsSubmitted}));
  }
  for(const seat of seats){
    const peer=seat==='player1'?'player2':'player1';
    for(const suffix of ['','/memory','/worldbook','/export']){
      const own=await required(seat,prefix+'conversations/'+report.conversations[seat]+suffix);
      const other=await call(peer,prefix+'conversations/'+report.conversations[seat]+suffix);
      check(seat+' cross-seat '+(suffix||'/conversation')+' denied',other.value.reason==='COMPANION_CONVERSATION_SCOPE_MISMATCH'&&other.value.messages===undefined);
      if(suffix===''||suffix==='/memory')check(seat+' '+(suffix||'history')+' private markers',JSON.stringify(own).includes(canaries[seat])&&!JSON.stringify(own).includes(canaries[peer]));
    }
  }
  report.afterUsage=await usage();
  for(const seat of seats)check(seat+' durable dispatch count +2',report.afterUsage[seat].usedDispatches===beforeUsage[seat].usedDispatches+2);
  report.workerReceipts=[];
  for(const seat of seats){
    const requests=new Set(report.turns.filter(t=>t.seat===seat).map(t=>t.providerReceipt.sourceRef.replace('provider-request://','')));
    const rows=(await readFile(directory+'/companion-provider/'+seat+'/usage.jsonl','utf8')).split('\n').filter(Boolean).map(JSON.parse).filter(r=>requests.has(r.requestId));
    check(seat+' exactly two successful worker receipts',rows.length===2&&rows.every(r=>r.ok));
    for(const row of rows)report.workerReceipts.push({seat,...row});
  }
  report.estimatedCostUsd=report.workerReceipts.reduce((total,row)=>total+estimateWave3OpenAICompanionUsageV1(row.receipt).pricing.calculatedCostUsd,0);
  report.finishedAt=new Date().toISOString();
}catch(error){report.error=String(error.message);report.passed=false;process.exitCode=1;}
finally{
  // Close only our test conversations; older active conversations resume naturally.
  for(const seat of seats)if(report.conversations[seat]){
    const closed=await call(seat,prefix+'conversations/'+report.conversations[seat]+'/close','POST');
    check(seat+' temporary test chat closed',closed.value.ok===true);
  }
  const original=await required('player1',prefix+'conversations/'+beforeActive.player1.conversationId);
  check('original P1 history unchanged',sha(original.messages.map(({turnSequence,participantId,content})=>({turnSequence,participantId,content})))===report.originalHistoryHash);
  const restored={};for(const seat of seats){const value=(await call(seat,prefix+'conversations/active')).value;restored[seat]={conversationId:value.conversationId||null,reason:value.reason||null};}
  report.restoredActive=restored;
  check('original active P1 restored',restored.player1.conversationId===beforeActive.player1.conversationId);
  check('P2 has no leftover test chat',restored.player2.reason==='COMPANION_CONVERSATION_NOT_FOUND');
  const afterRoom=await required('player2','/starcraft-tmg-level3/api/v1/rooms/'+roomId);
  report.gameStateAfter=afterRoom.projection.room;
  check('board unchanged',afterRoom.projection.room.stateHash===beforeRoom.projection.room.stateHash&&afterRoom.projection.room.stateRevision===beforeRoom.projection.room.stateRevision);
  report.passed=!report.error&&report.realCallsSubmitted===4&&report.checks.every(x=>x.passed);await save();
  console.log(JSON.stringify({passed:report.passed,realCallsSubmitted:report.realCallsSubmitted,checks:report.checks,estimatedCostUsd:report.estimatedCostUsd,afterUsage:report.afterUsage,error:report.error}));
  if(!report.passed)process.exitCode=1;
}
