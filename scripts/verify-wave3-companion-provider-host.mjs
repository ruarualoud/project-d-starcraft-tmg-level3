import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {createStarcraftProductRoomHostV1,PRODUCT_PREFIX} from './support/starcraft-product-room-host-v1.mjs';
import {createWave3OpenAICompanionProfileV1} from '../content/provider/wave3-openai-companion-profile-v1.mjs';
import {STARCRAFT_TMG_TICKET_23_LIVE_ADJUTANT_FLASH_PROVIDER_PROFILE_V1 as ds} from '../content/provider/ticket-23-live-provider-profiles-v1.mjs';
const root=process.cwd(),directory=path.resolve('build/playtest-web/companion-provider-host',randomUUID());
await mkdir(directory,{recursive:true});
const fixture=JSON.parse(await readFile('content/fixtures/wave3-companion-context-v1.json','utf8'));
const openai=createWave3OpenAICompanionProfileV1();
const choices=[{type:'openai',label:'OpenAI',profile:openai},{type:'deepseek',label:'DeepSeek',profile:ds}];
const expected=new Map([['player1:openai-api-direct','sk-synthetic-host-player-one-1234'],['player2:deepseek-openai-compatible-direct','synthetic-host-player-two-deepseek'],['player2:openai-api-direct','sk-synthetic-host-player-two-1234']]);
const captures=[];
const options={root,fixtureRoot:root,dataDirectory:directory,liveEnabled:false,offlineWave3MatchVersion:'2.99.12',
  companionProfile:openai,companionProviderChoices:choices,defaultCompanionProviderType:'openai',companionMaxDispatches:100,
  companionProviderFactory({credentialIngress,providerProfile,dataDirectory}){return {portId:'companion_provider_port_v1',adapterId:'offline-selection-host',implementsRealProvider:false,network:'none',async complete(request){
    const key=await credentialIngress();
    try{assert(key.credentialBytes.equals(Buffer.from(expected.get(request.metadata.seatKey+':'+providerProfile.provider))));}
    finally{key.credentialBytes.fill(0);}
    captures.push({seat:request.metadata.seatKey,provider:providerProfile.provider,directory:dataDirectory});
    return {ok:true,response:{content:'OFFLINE_PROVIDER_SELECTION_FIXTURE',rationale:'',uncertainty:'unknown',usage:{promptTokens:0,completionTokens:0,reportedCostUnits:0}},receipt:{networkAttempts:0,paidInference:'not_performed',reportedCostUnits:0}};
  },async close(){}};}};
let host=await createStarcraftProductRoomHostV1(options);
try{
  const created=await host.create({...fixture,matchMode:'human_vs_human',lineupId:'offline-provider-selection'});
  const roomId=created.roomId,item=await host.get(roomId),tokens={player1:item.record.credentials.human.seatToken,player2:item.record.credentials.guest.seatToken};
  const keyPath=PRODUCT_PREFIX+'/rooms/'+roomId+'/provider-key';
  const prefix='/starcraft-tmg-level3/companion/api/v1/';
  async function call(seat,pathname,method='GET',body={}){
    const r=await host.handle({pathname,method,headers:{authorization:'Bearer '+tokens[seat]},query:{roomId},body:{...body,...(pathname.startsWith(prefix)?{roomId}:{})}});
    return {status:r.status,value:r.response.result||r.response};
  }
  const before=await item.fixture.roomRuntime.readRoom({roomId,seatToken:tokens.player1});
  let p2=await call('player2',keyPath,'POST',{providerType:'deepseek'});
  assert.equal(p2.value.provider.ownerSeat,'player2');assert.equal(p2.value.provider.providerType,'deepseek');assert.equal(p2.value.provider.configured,false);
  assert.equal((await call('player1',keyPath)).value.provider.providerType,'openai');
  assert.equal((await call('player2',keyPath,'POST',{providerType:'openai',seatKey:'player1'})).status,400);
  assert.equal((await call('player2',keyPath,'POST',{providerType:'unapproved'})).status,400);
  assert.equal((await call('player1',keyPath,'POST',{apiKey:'sk-synthetic-without-provider-type'})).value.reason,'PRODUCT_PROVIDER_TYPE_REQUIRED');
  assert.equal((await call('player2',keyPath,'DELETE')).value.reason,'PRODUCT_PROVIDER_TYPE_REQUIRED');
  await call('player1',keyPath,'POST',{apiKey:expected.get('player1:openai-api-direct'),remember:true,providerType:'openai'});
  await call('player2',keyPath,'POST',{apiKey:expected.get('player2:deepseek-openai-compatible-direct'),remember:true,providerType:'deepseek'});
  const convs={};
  for(const seat of ['player1','player2']){
    const result=await call(seat,prefix+'conversations','POST',{packageIds:['starcraft-tmg.companion.sarah_kerrigan'],forceNew:true});
    assert.equal(result.value.ok,true,JSON.stringify(result.value));convs[seat]=result.value.conversationId;
  }
  assert.notEqual(convs.player1,convs.player2);
  for(const [caller,target] of [['player1','player2'],['player2','player1']]){
    for(const suffix of ['','/memory','/worldbook','/export']){
      const rejected=await call(caller,prefix+'conversations/'+convs[target]+suffix);
      assert.equal(rejected.value.reason,'COMPANION_CONVERSATION_SCOPE_MISMATCH');assert.equal(rejected.value.messages,undefined);
    }
  }
  for(const seat of ['player1','player2']){
    const reply=await call(seat,prefix+'conversations/'+convs[seat]+'/turns','POST',{content:'你好，简短回应即可。'});
    assert.equal(reply.value.ok,true,JSON.stringify(reply.value));
  }
  for(const seat of ['player1','player2']){
    const own=await call(seat,prefix+'conversations/'+convs[seat]);assert.equal(own.value.providerAccounting.calls,1);
    const status=await call(seat,prefix+'status');assert.equal(status.value.provider.accounting.calls,1);
  }
  assert.equal(captures.length,2);assert(captures[1].directory.endsWith(path.join('player2','deepseek')));
  await call('player2',keyPath,'POST',{providerType:'openai'});
  const missing=await call('player2',prefix+'conversations/'+convs.player2+'/turns','POST',{content:'保持当前对话继续。'});
  assert.equal(missing.value.ok,false);assert.equal(captures.length,2,'Missing selected key cannot call another provider');
  await call('player2',keyPath,'POST',{apiKey:expected.get('player2:openai-api-direct'),remember:true,providerType:'openai'});
  const continued=await call('player2',prefix+'conversations/'+convs.player2+'/continue','POST');
  assert.equal(continued.value.ok,true,JSON.stringify(continued.value));assert.equal(captures.length,3);
  const after=await item.fixture.roomRuntime.readRoom({roomId,seatToken:tokens.player1});
  assert.equal(after.projection.room.stateHash,before.projection.room.stateHash);
  await host.close();host=await createStarcraftProductRoomHostV1(options);
  for(const seat of ['player1','player2']){
    const restored=await call(seat,keyPath);assert.equal(restored.value.provider.providerType,'openai');assert.equal(restored.value.provider.persisted,true);
    const active=await call(seat,prefix+'conversations/active');assert.equal(active.value.conversationId,convs[seat]);
    if(seat==='player2')assert.equal(restored.value.provider.availableProviders.find(p=>p.type==='deepseek').persisted,true);
  }
  const report={passed:true,realProviderCalls:0,capturedFixtureCalls:captures.length,independentConversations:true,crossSeatSurfacesRejected:8,providerChoiceSeatLocal:true,missingKeyFallback:false,coldRestore:true,gameStateUnchanged:true,trainingTruth:false};
  await writeFile(path.join(directory,'report.public.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({...report,evidence:path.relative(root,directory)}));
}finally{await host.close();}
