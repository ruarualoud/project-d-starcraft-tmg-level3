import assert from 'node:assert/strict';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { COMPANION_CATALOGUE_V1 } from '../content/characters/companion-catalogue-v1.mjs';
import { createWave3OpenAICompanionProfileV1, estimateWave3OpenAICompanionUsageV1 }
  from '../content/provider/wave3-openai-companion-profile-v1.mjs';
import { hashStarcraftTmgContract as hash } from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import { createInMemoryPersistenceAdapter } from '../packages/companion-backend-module-v1/index.mjs';
import { createStarcraftTmgCompanionProductModuleV1, companionProductPackageInputFromCatalogueEntryV1 }
  from '../packages/product-composition/companion-product-module-v1.mjs';
import { projectCompanionRequestedContextV1, selectCompanionRoomContextSectionsV1 }
  from '../packages/product-composition/companion-room-context-v1.mjs';
import { createSharedCompanionStrategyV1 } from '../packages/product-composition/companion-matchup-reply-v1.mjs';
import { createProductCompanionLiveProviderV1 } from '../packages/secure-provider-runtime/companion-live-provider-v1.mjs';
import { createProductRoomCredentialStoreV1 } from '../packages/secure-provider-runtime/product-room-credential-store-v1.mjs';
import { createStarcraftTmgPrivatePayloadCodec } from '../packages/room-store/room-store-v1.mjs';

// Counterfactual tabletop snapshot, not a native room transition or a
// published roster plan. Use the real companion path and the usual BYOK worker.
const live = process.argv.includes('--live');
const menuReplay = process.argv.find(arg=>arg.startsWith('--replay-menu='))?.split('=')[1];
assert(menuReplay === undefined || ['three','four','four-other'].includes(menuReplay));
const otherRoles = menuReplay === 'four-other';
const frozen = process.argv.includes('--frozen-preferences') || Boolean(menuReplay);
const control = process.argv.includes('--control');
const allRoles = process.argv.includes('--all-roles');
const focused = process.argv.includes('--focused-expanded');
assert(!focused || !frozen&&!allRoles&&!control);
assert(!allRoles || !frozen&&!control, 'the six-role run plans once rather than replaying a frozen menu');
assert(!control || frozen && !live, 'control is a frozen, offline replay only');
const callLimit = allRoles?7:otherRoles?4:frozen?2:3;
const evidence = 'build/playtest-web/companion-matchup/deployed-plan-probe-' + randomUUID();
await mkdir(evidence, { recursive: true, mode: 0o700 });
const read = async filename => JSON.parse(await readFile(filename, 'utf8'));
const save = (filename, value) => writeFile(path.join(evidence, filename), JSON.stringify(value, null, 2) + '\n', { mode: 0o600 });
const fixture = await read('build/playtest-web/companion-player-isolation/player2-projection-fixture.public.json');
const prior = await read('build/playtest-web/companion-matchup/shared-retest-1d09ac03-343d-4ef9-943c-2141f18eea25/receipt.public.json');
const frozenPath = 'build/playtest-web/companion-matchup/deployed-plan-probe-110705cc-c033-44f6-a548-e3aaca24d644';
const expandedPath = 'build/playtest-web/companion-matchup/deployed-plan-probe-17198808-60b3-476e-9d15-c09c3869b3d2';
const menuPath = menuReplay && menuReplay !== 'three' ? expandedPath : frozenPath;
const [frozenPreflight,frozenResponse,frozenReport] = frozen || allRoles || focused ? await Promise.all([
  read(frozenPath+'/preflight.public.json'),read(menuPath+'/response.public.json'),read(menuPath+'/report.public.json'),
]) : [];
const { projection, workbench } = fixture;
assert.equal(projection.viewer.seatKey, 'player2');
const originalRoom = projection.room.roomId;
const sourceStateHash = projection.room.stateHash;
const mission = projection.state.mission.name;
const tank = projection.state.pieces.find(piece => piece.unitId === 'siege_tank');
const tankRow = workbench.units.find(unit => unit.id === tank.id);
const marker = projection.state.board.missionMarkers.find(row => row.number === 5 && row.affinityColour === 'neutral');
assert(tank && tankRow && marker && tank.models.length === 1);
const model = tank.models[0];
const radius = model.baseWidthInches / 2;
const terrain = projection.state.board.terrain;
const nearestToMarker = [];
for (let x = 32; x <= 49; x++) for (let y = 4; y <= 15; y++) {
  // Only a clear initial footprint for the declared screenshot scenario.
  // This does not establish any legal deployment path or line of sight.
  const free = terrain.every(({ footprint }) => footprint?.shape === 'axis_aligned_rectangle' &&
    (footprint.maxXMilliInches / 1000 <= x - radius || footprint.minXMilliInches / 1000 >= x + radius
      || footprint.maxYMilliInches / 1000 <= y - radius || footprint.minYMilliInches / 1000 >= y + radius));
  if (free) nearestToMarker.push({xInches:x,yInches:y,distance:Math.hypot(x-marker.xInches,y-marker.yInches)});
}
nearestToMarker.sort((a,b)=>a.distance-b.distance);
assert(nearestToMarker.length, 'fixture needs a clear on-table snapshot position');
const {xInches,yInches} = nearestToMarker[0];
Object.assign(tank, {isOnField:true,isInReserves:false,leadingModelId:model.id,xInches,yInches});
Object.assign(model, {isOnField:true,xInches,yInches});
Object.assign(tankRow, {location:'battlefield'});
workbench.deployment.battlefield.push(tank.id);
workbench.deployment.reserve = workbench.deployment.reserve.filter(id=>id!==tank.id);
const stage = {round:1,phase:'movement',stage:'activation_phases',activeSideKey:'player2'};
Object.assign(projection.state, stage);
Object.assign(workbench.scenario, stage);
workbench.rulesQuickView.actionContexts = [];
const roomId = frozen || allRoles || focused ? frozenPreflight.roomId : 'isolated-p2-' + randomUUID();
const stateHash = hash({sourceStateHash,roomId,tank:tank.id,xInches,yInches,stage});
Object.assign(projection.room, {roomId,stateRevision:1,stateHash});
Object.assign(workbench, {roomId,stateRevision:1,stateHash});

const planBody = {
  status:'test_plan_bound',
  objective:'优先保住第二轮的 5 号中立标记得分机会。首轮只有摧毁敌方补给可以得分；不为了提前踩点而硬换主力。',
  strategicApproach:['让 Swarmling 承担低成本争点压力，保留 Hydralisk 作为主力与后续远程威胁。',
    '如果占点线路无法经 Rules Preview 确认安全，先保补给；敌方支援后来暴露时再优先争取补给击杀。'],
  activationPriorities:['先核对 5 号标记方向的合法路线与敌方坦克射线，再决定 Swarmling 是否前推。'],
  reservePolicy:['保留 Hydralisk，除非经预览确认它能形成有把握的交换。'],
  reviseIf:['5 号路线受威胁或支援暴露时重估，不预设已知射界。'],
};
const plan = {...planBody,planHash:hash({roomId,side:'player2',planBody})};
const coreQuestion = '分别答，各限四句。用当前战桌、双方军表、任务规则和我方 P2 的 Plan，分别说你会选哪个打法、看重什么取舍。我方虫族怎么打对方 P1 人族攻城坦克？兼顾当前坦克落位、5号中立标记与保留主力。不要假定尚未核实的射线，用你自己的口吻。';
const question = (otherRoles?'扎加拉、诺娃、阿塔尼斯和泽拉图':allRoles?'六位副官':'凯瑞甘和雷诺')+coreQuestion;
const packet = {roomId,sideKey:'player2',sourceStateHash,stateHash,stage,mission,tank:{id:tank.id,location:'battlefield',xInches,yInches},
  plan,question,declaredSnapshot:true,nativeTransition:false,trainingTruth:false};
if((frozen&&!otherRoles)||focused) assert.deepEqual(packet,frozenPreflight,'frozen board, Plan, and question must be identical');
if(allRoles||otherRoles) assert.deepEqual({...packet,question:frozenPreflight.question},frozenPreflight,'reuse the exact test board and Plan');
if(menuReplay) {
  const sourcePacket=await read(menuPath+'/preflight.public.json');
  assert.deepEqual(sourcePacket,frozenPreflight,'both menus must originate from the same board, Plan, and question');
  assert.equal(frozenResponse.sharedStrategy.status,'completed');
  assert.equal(frozenResponse.sharedStrategy.options.length,menuReplay==='three'?3:4);
}
await save('preflight.public.json',packet);

const packageIds = otherRoles?[]:prior.cards.map(card=>card.packageId);
const eraIds = otherRoles?{}:Object.fromEntries(prior.cards.map(card=>[card.packageId,card.eraId]));
if(allRoles||otherRoles) for(const [role,era] of Object.entries({
  zagara:'post_lotv.swarm_regent_char',nova_terra:'post_lotv.covert_ops',
  artanis:'lotv.amon_war',zeratul:'lotv.final_warning',
})){
  const id='starcraft-tmg.companion.'+role;
  packageIds.push(id);
  eraIds[id]=era;
}
const cardDir='content/characters/standard-cards/';
const manifest = await read(cardDir+'manifest.json');
const standardRoleplayCards = await Promise.all(manifest.cards
  .filter(row=>eraIds[row.companionPackageId]===row.eraId)
  .map(async row=>({...row,card:await readFile(cardDir+row.file,'utf8')})));
const packages=COMPANION_CATALOGUE_V1.entries
  .map(companionProductPackageInputFromCatalogueEntryV1).filter(pkg=>packageIds.includes(pkg.packageId));
const profile=createWave3OpenAICompanionProfileV1();
let worker;
if (live) {
  const originalDir='build/playtest-web/host/rooms/'+originalRoom;
  const original=await read(originalDir+'/room.private.json');
  const codec=createStarcraftTmgPrivatePayloadCodec({key:original.storeKey,
    keyId:originalRoom+'-store',trustLevel:'development_persistent'});
  const store=createProductRoomCredentialStoreV1({directory:path.resolve(originalDir,'companion-credentials'),
    codec,roomId:originalRoom,providerId:profile.provider});
  worker=createProductCompanionLiveProviderV1({dataDirectory:path.resolve(evidence),providerProfile:profile,maxDispatches:callLimit,
    usagePricer:estimateWave3OpenAICompanionUsageV1,
    async credentialIngress(){
      const credentialBytes=await store.read('player2');
      if(!credentialBytes)throw Error('P2 provider key unavailable');
      return {credentialBytes};
    }});
}
const fake=(body)=>({ok:true,response:{content:JSON.stringify(body),rationale:'',uncertainty:'unknown',
  usage:{promptTokens:0,completionTokens:0,reportedCostUnits:0}},
receipt:{networkAttempts:0,paidInference:'not_performed',reportedCostUnits:0}});
const requestEvidence=[];
const provider={portId:'companion_provider_port_v1',adapterId:'isolated-deployed-tank-probe',
  implementsRealProvider:live,network:live?'isolated_worker_https_egress':'none',
  async complete(request) {
    const strategist=request.metadata.responseMode==='matchup_strategy';
    const phase=strategist?'shared_strategy':request.companionRef.id.split('.').at(-1);
    assert.equal(request.metadata.seatKey,'player2');
    assert.equal(request.metadata.roomId,roomId);
    assert(!requestEvidence.some(entry=>entry.phase===phase),'one attempt per requested phase');
    assert(requestEvidence.length<callLimit);
    if(frozen)assert(!strategist,'frozen menu must never trigger a strategy call');
    const inputs=request.messages.map(message=>message.content);
    const evidenceEntry={phase,requestId:request.requestId,planRead:inputs.some(content=>content.includes(plan.planHash)
      &&content.includes(plan.objective)),positionRead:inputs.some(content=>content.includes('"xInches":'+xInches)),
    sameOptions:strategist?null:inputs.flatMap(content=>content.split('\n').filter(line=>line.startsWith('{"options":')))
      .map(content=>JSON.parse(content).options)[0]||null};
    assert(evidenceEntry.planRead&&evidenceEntry.positionRead,'both strategy and role requests must receive position and Plan');
    if(!strategist)assert(Array.isArray(evidenceEntry.sameOptions)&&evidenceEntry.sameOptions.length>=2);
    if(allRoles||focused){
      if(strategist){
        const facts=JSON.parse(inputs[1]).battlefieldAndPlan;
        evidenceEntry.evaluationFocuses=facts.companionEvaluationFocuses;
        assert.equal(evidenceEntry.evaluationFocuses.length,allRoles?6:2);
        assert(evidenceEntry.evaluationFocuses.every(row=>Object.keys(row).join(',')==='role,focus'));
      } else {
        const preferences=inputs.flatMap(content=>content.split('\n').filter(line=>line.startsWith('Tactical judgment preference (')));
        assert.equal(preferences.length,1);
        evidenceEntry.preference=preferences[0];
      }
    }
    if(frozen){
      const source=frozenReport.requestEvidence.find(entry=>entry.phase===phase)
        || frozenReport.requestEvidence.find(entry=>entry.sameOptions);
      assert.deepEqual(evidenceEntry.sameOptions,source.sameOptions,'candidate order, content, and reason menu must be identical');
      const prefix='Tactical judgment preference (';
      const preferenceLines=inputs.flatMap(content=>content.split('\n').filter(line=>line.startsWith(prefix)));
      assert.equal(preferenceLines.length,control?0:1);
      evidenceEntry.preference=preferenceLines[0]||null;
      evidenceEntry.promptHash=hash(request.messages);
      evidenceEntry.promptWithoutPreferenceHash=hash(request.messages.map(message=>({...message,
        content:message.content.split('\n').filter(line=>!line.startsWith(prefix)).join('\n')})));
      if(menuReplay) {
        const withoutMenu=request.messages.map(message=>({...message,
          content:message.content.split('\n').map(line=>{
            if(!line.startsWith('{"options":'))return line;
            const {options,...fixed}=JSON.parse(line);
            return JSON.stringify(fixed);
          }).join('\n')}));
        evidenceEntry.promptWithoutMenuHash=hash(withoutMenu);
      }
    }
    requestEvidence.push(evidenceEntry);
    await save('requests.public.json',requestEvidence);
    if(worker)return worker.complete(request);
    const mockOptions=[
      {approach:'force_position',unitIds:['hydralisk','zagara'],markerId:'mission-marker-5'},
      {approach:'cut_support',unitIds:['bile_launcher','defiler'],markerId:'mission-marker-3'},
      {approach:'protect_supply',unitIds:['swarmling__zergling_','zergling'],markerId:'mission-marker-5'},
    ];
    if(allRoles)mockOptions.push(
      {approach:'force_position',unitIds:['swarmling__zergling_','zergling'],markerId:'mission-marker-5'},
      {approach:'cut_support',unitIds:['hydralisk','kerrigan'],markerId:null},
      {approach:'protect_supply',unitIds:['bile_launcher','defiler'],markerId:'mission-marker-5'});
    const mockChoices={
      sarah_kerrigan:['option-1','pressure_deployed_position','pressure'],
      jim_raynor:['option-1','pressure_deployed_position','fireline'],
      zagara:['option-4','keep_options_open','pressure'],
      nova_terra:['option-2','punish_exposed_support','verify'],
      artanis:['option-3','deny_supply','coordinate'],
      zeratul:['option-6','wait_for_a_trade','patience'],
    };
    if(strategist)return fake({options:mockOptions});
    const [optionId,reason,voice]=mockChoices[phase];
    if(menuReplay) {
      const menu=evidenceEntry.sameOptions;
      const option=menu.find(row=>row.id===optionId)||menu[0];
      return fake({optionId:option.id,reason:Object.keys(option.reasons)[0],voice});
    }
    return fake({optionId,reason,voice});
  }};
const binding={roomId,seatToken:'synthetic-matchup-probe-token',packageIds,eraIds};
const authorized=input=>input.roomId===roomId&&input.seatToken===binding.seatToken;
const {service,backend}=createStarcraftTmgCompanionProductModuleV1({
  packages,standardRoleplayCards,enableSharedStrategy:true,enableTacticalPreferences:!control,
  ...(frozen&&!otherRoles?{createId:()=>menuReplay?'frozen-menu-comparison':frozenResponse.conversationId}:{}),
  persistence:createInMemoryPersistenceAdapter(),provider,
  roomRuntime:{
    async readRoom(input){return authorized(input)?{ok:true,projection}:{ok:false,reason:'FIXTURE_SCOPE_MISMATCH'};},
    async readCharacterPresentation(input){return authorized(input)?{ok:true,projection:{principalScopeHash:hash(roomId)}}:{ok:false};},
    async readBattleWorkbench(input){return authorized(input)?{ok:true,snapshot:workbench}:{ok:false};},
  },
  async readAdvisoryPlan(source){
    assert(source.room.roomId===roomId&&source.viewer.seatKey==='player2'&&source.room.stateHash===stateHash);
    return plan;
  },
});
try {
  const opened=await service.openConversation(binding);
  assert.equal(opened.ok,true,opened.reason);
  assert(opened.standardCards.every(card=>manifest.cards.some(saved=>card.packageId===saved.companionPackageId
    && card.eraId===saved.eraId && card.cardHash===saved.cardHash)));
  assert(otherRoles||prior.cards.every(saved=>opened.standardCards.some(card=>saved.packageId===card.packageId&&saved.cardHash===card.cardHash)));
  if(frozen){
    const context=projectCompanionRequestedContextV1(projection,workbench,
      {question,sections:selectCompanionRoomContextSectionsV1(question)});
    const shared=frozenResponse.sharedStrategy;
    const revalidated=createSharedCompanionStrategyV1(context,question,plan).resolve(JSON.stringify({
      options:shared.options.map(({approach,unitIds,markerId})=>({approach,unitIds,markerId})),
    }));
    assert.deepEqual(revalidated.options,shared.options,'sealed menu must still pass current validation');
    assert.equal(revalidated.rejected.length,0);
    const userTurn=frozenResponse.messages.find(message=>message.participantId===frozenResponse.userParticipantId);
    if(!otherRoles) assert.equal(opened.turnCounter+1,userTurn.turnSequence);
    await backend.persistenceGateway.put('product.companion-shared-strategy.v1',
      'companion-'+opened.conversationId+'-strategy-'+(opened.turnCounter+1),
      {status:'completed',...revalidated,contextHash:hash(context),advisoryPlan:plan});
  }
  const response=await service.sendMessage({...binding,conversationId:opened.conversationId,content:question});
  await save('response.public.json',response);
  const usage=live?(await readFile(path.join(evidence,'usage.jsonl'),'utf8')).trim().split('\n').filter(Boolean).map(JSON.parse):[];
  const cost=usage.reduce((sum,row)=>sum+(row.receipt?estimateWave3OpenAICompanionUsageV1(row.receipt).pricing.calculatedCostUsd:0),0);
  const candidates=(response.sharedStrategy?.options||[]).map(option=>({...option,units:option.unitIds.map(id=>workbench.units.find(u=>u.id===id).name)}));
  const replies=response.replies?.map((row,index)=>({name:opened.standardCards.find(card=>card.participantId===row.participantId)?.name||prior.cards[index].name,
    content:row.content,validation:row.promptLayers.matchupValidation,preference:row.promptLayers.tacticalPreference,history:row.promptLayers.history}));
  const report={evidence,live,frozen,control,allRoles,focused,menuReplay,menuSource:menuReplay?menuPath:undefined,
    baseline:frozen||allRoles||focused?frozenPath:null,ok:response.ok,reason:response.reason,planStatus:response.sharedStrategy?.planStatus,
    candidates,replies,requestEvidence,physicalCalls:usage.reduce((sum,row)=>sum+(row.receipt?.physicalAttempts||0),0),
    automaticRetries:usage.reduce((sum,row)=>sum+(row.receipt?.automaticRetries||0),0),cost,tank:packet.tank,trainingTruth:false};
  await save('report.public.json',report);
  console.log(JSON.stringify(report));
  assert.equal(response.ok,true,response.reason);
  assert.equal(requestEvidence.length,callLimit);
  assert(requestEvidence.filter(entry=>entry.phase!=='shared_strategy').every(entry=>
    JSON.stringify(entry.sameOptions)===JSON.stringify(requestEvidence.at(-1).sameOptions)));
  assert.equal(replies.length,packageIds.length);
  assert(replies.every(row=>row.validation.status==='accepted'&&row.history.broadcastIndependent));
  assert.equal(replies[1].history.batchRepliesExcluded,1);
  if(allRoles||focused||menuReplay){
    for(const row of replies){
      assert(row.preference?.applied);
      const selected=candidates.find(candidate=>candidate.id===row.validation.optionId);
      assert(selected&&selected.units.every(name=>row.content.includes(name)));
      assert.equal(row.validation.approach,selected.approach);
      assert.deepEqual(row.validation.unitIds,selected.unitIds);
      assert.equal(row.validation.markerId,selected.markerId);
    }
  }
  if(live){assert.equal(report.physicalCalls,callLimit);assert.equal(report.automaticRetries,0);}
} finally {
  await worker?.close();
}
