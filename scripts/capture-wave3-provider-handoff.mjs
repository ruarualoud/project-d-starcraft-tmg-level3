import {readFile,writeFile} from 'node:fs/promises';
import {projectCompanionRequestedContextV1} from '../packages/product-composition/companion-room-context-v1.mjs';
import {readProductCompanionDispatchUsageV1} from '../packages/secure-provider-runtime/companion-live-provider-v1.mjs';
import {createWave3OpenAICompanionProfileV1} from '../content/provider/wave3-openai-companion-profile-v1.mjs';
const roomId='product-21050d64-11bf-4211-8e08-635e35504035';
const directory='build/playtest-web/host/rooms/'+roomId;
const record=JSON.parse(await readFile(directory+'/room.private.json','utf8'));
const tokens={player1:record.credentials.human.seatToken,player2:record.credentials.guest.seatToken};
const shared=process.argv.includes('--after-key-share');
const after=shared||process.argv.includes('--after-key-move');
async function get(seat,route){const response=await fetch('http://127.0.0.1:5483'+route,{headers:{authorization:'Bearer '+tokens[seat]},redirect:'error',signal:AbortSignal.timeout(600000)});const json=await response.json();if(!response.ok)throw Error('HANDOFF_HTTP_'+response.status);return json.result||json;}
const keyRoute='/starcraft-tmg-level3/product/v1/rooms/'+roomId+'/provider-key';
const prefix='/starcraft-tmg-level3/companion/api/v1/';
const p1Conversation='sc-companion-c2caeaad-d608-4ca8-9d49-b4f7e587477f';
const [p1,p2,room,active1,active2,cross]=await Promise.all([
  get('player1',keyRoute),get('player2',keyRoute),get('player2','/starcraft-tmg-level3/api/v1/rooms/'+roomId),
  get('player1',prefix+'conversations/active?roomId='+roomId),get('player2',prefix+'conversations/active?roomId='+roomId),
  get('player2',prefix+'conversations/'+p1Conversation+'?roomId='+roomId),
]);
for(const [seat,result] of [['player1',p1],['player2',p2]]){
  if(result.provider.ownerSeat!==seat||JSON.stringify(result.provider.availableProviders.map(p=>p.type))!==JSON.stringify(['openai','deepseek']))throw Error('PROVIDER_CHOICES_NOT_DEPLOYED');
}
const sourceConfigured=p1.provider.availableProviders.find(p=>p.type==='openai').persisted;
const targetConfigured=p2.provider.availableProviders.find(p=>p.type==='openai').persisted;
if(sourceConfigured!==(shared?true:!after)||targetConfigured!==after)throw Error('KEY_OWNER_STATE_NOT_AS_EXPECTED');
if(cross.ok!==false||cross.reason!=='COMPANION_CONVERSATION_SCOPE_MISMATCH'||cross.messages)throw Error('CROSS_SEAT_GUARD_FAILED');
const fixture=JSON.parse(await readFile('build/playtest-web/companion-player-isolation/player2-projection-fixture.public.json','utf8'));
const own=projectCompanionRequestedContextV1(room.projection,fixture.workbench,{sections:['roster','resources'],question:'我的军表和矿气花费'});
const tank=projectCompanionRequestedContextV1(room.projection,fixture.workbench,{sections:['units'],question:'我的坦克能打多远？'});
if(own.workbench.roster.length!==10||tank.workbench.units.length!==0||own.state.armyResourceBudgetsBySide.player2.mineralSpent!==2000)throw Error('USER_ZERG_CONTEXT_NOT_CORRECT');
const origin='http://127.0.0.1:5483';
const page=await fetch(origin+'/match',{cache:'no-store'});const html=await page.text();
const scriptPath=html.match(/src="([^"]*entry-[^"]+\.js)"/)?.[1];
if(!scriptPath)throw Error('WEB_ENTRY_MISSING');const scriptUrl=new URL(scriptPath,origin);if(scriptUrl.origin!==origin)throw Error('LOCAL_WEB_ENTRY_REQUIRED');
const entryResponse=await fetch(scriptUrl);if(!entryResponse.ok)throw Error('WEB_ASSET_HTTP_'+entryResponse.status);
const js=(await entryResponse.text()).replace(/\\u([0-9a-f]{4})/gi,(_,h)=>String.fromCharCode(parseInt(h,16)));
if(!js.includes('服务商切换失败')||!js.includes('当前席位：'))throw Error('UPDATED_PROVIDER_UI_NOT_SERVED');
const profile=createWave3OpenAICompanionProfileV1();
const usage={};for(const seat of ['player1','player2'])usage[seat]=await readProductCompanionDispatchUsageV1({dataDirectory:directory+'/companion-provider/'+seat,providerProfile:profile,maxDispatches:100});
const report={passed:true,stage:shared?'after-key-share':after?'after-key-move':'before-key-move',at:new Date().toISOString(),
  providers:{player1:p1.provider,player2:p2.provider},openaiUsage:usage,
  conversations:{player1:{ok:active1.ok,conversationId:active1.conversationId||null,turnCounter:active1.turnCounter??null},player2:{ok:active2.ok,reason:active2.reason||null,conversationId:active2.conversationId||null}},
  crossSeatReadDenied:true,userArmy:{seat:'player2',faction:own.viewer.army.publicFactionCardNames,groups:own.workbench.roster.length,mineralSpent:2000,vespeneSpent:own.state.armyResourceBudgetsBySide.player2.vespeneSpent,myTankProfiles:tank.workbench.units.length},
  room:{stateRevision:room.projection.room.stateRevision,stateHash:room.projection.room.stateHash},web:{entry:scriptUrl.pathname,providerSelectorServed:true,seatLabelServed:true},realProviderCalls:0,trainingTruth:false};
await writeFile('build/playtest-web/companion-player-isolation/handoff-'+report.stage+'.public.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({passed:true,stage:report.stage,sourceOpenAIConfigured:sourceConfigured,targetOpenAIConfigured:targetConfigured,providerChoices:['OpenAI','DeepSeek'],userArmy:report.userArmy,openaiUsage:usage,room:report.room,web:report.web,realProviderCalls:0}));
