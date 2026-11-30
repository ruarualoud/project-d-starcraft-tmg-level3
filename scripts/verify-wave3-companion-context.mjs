import assert from 'node:assert/strict';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomUUID} from 'node:crypto';
import {createStarcraftProductRoomHostV1} from './support/starcraft-product-room-host-v1.mjs';
import {projectCompanionRoomContextV1, projectCompanionRequestedContextV1, selectCompanionRoomContextSectionsV1,
  decodeCompanionTerrainV1, encodeCompanionTerrainV1, decodeCompanionModelsV1} from '../packages/product-composition/companion-room-context-v1.mjs';
import {liveProviderRequestFromCompanion} from '../packages/secure-provider-runtime/companion-worker-adapter-v1.mjs';
import {createStarcraftTmgCompanionRoomSessionServiceV1} from '../packages/product-composition/companion-room-session-service-v1.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const directory=path.join(root,'build/playtest-web/context-regression',randomUUID());
await mkdir(directory,{recursive:true});
const requests=[];
// Sanitized army/map input, never the live room's credentials or persistence.
const input=JSON.parse(await readFile(path.join(root,'content/fixtures/wave3-companion-context-v1.json'),'utf8'));
const host=process.argv.includes('--projection-only')?null:await createStarcraftProductRoomHostV1({root,fixtureRoot:root,dataDirectory:directory,
  liveEnabled:false,offlineWave3MatchVersion:'2.99.12',mapConfiguration:input.mapConfiguration,
  companionProvider:{portId:'companion_provider_port_v1',adapterId:'offline-context-verifier',implementsRealProvider:false,
    network:'none',async complete(request){
      requests.push({request,wire:liveProviderRequestFromCompanion(request,96*1024)});
      return {ok:true,response:{content:'OFFLINE_CONTEXT_FIXTURE_'+requests.length,rationale:'',uncertainty:'unknown',
        usage:{promptTokens:0,completionTokens:0,reportedCostUnits:0}},
        receipt:{networkAttempts:0,paidInference:'not_performed',reportedCostUnits:0}};
    }}});
const bytes=value=>Buffer.byteLength(JSON.stringify(value));
try {
  let item,args,room,workbench;
  if(process.argv.includes('--captured')||process.argv.includes('--projection-only')) {
    const sourcePath=process.argv.includes('--projection-only')?'build/playtest-web/character-knowledge/game-roleplay-evaluation/projection-fixture.public.json':'build/playtest-web/companion-context-source.public.json';
    const captured=JSON.parse(await readFile(path.join(root,sourcePath),'utf8'));
    room={ok:true,projection:captured.projection};workbench={ok:true,snapshot:captured.workbench};
  } else {
    const created=await host.create({...input,matchMode:'human_vs_human',lineupId:'offline-context-repro'});
    item=await host.get(created.roomId);
    args={roomId:created.roomId,seatToken:item.record.credentials.human.seatToken};
    room=await item.fixture.roomRuntime.readRoom(args);
    workbench=await item.fixture.roomRuntime.readBattleWorkbench(args);
  }
  assert.equal(room.ok,true); assert.equal(workbench.ok,true);
  const context=projectCompanionRoomContextV1(room.projection,workbench.snapshot);
  const sizes=Object.fromEntries(Object.entries(context).map(([key,value])=>[key,bytes(value)]));
  const stateSizes=Object.fromEntries(Object.entries(context.state).map(([key,value])=>[key,bytes(value)]));
  const workbenchSizes=Object.fromEntries(Object.entries(context.workbench).map(([key,value])=>[key,bytes(value)]));
  const report={contextBytes:bytes(context),sizes,stateSizes,workbenchSizes,
    terrainCount:room.projection.state.board.terrain.length,providers:0};
  await writeFile(path.join(directory,'context.public.json'),JSON.stringify(context));
  await writeFile(path.join(directory,'report.public.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify({...report,evidence:path.relative(root,directory)}));
  const boundMission=room.projection.state.officialGameplayDataBundle?.missionScoringProfile;
  if(boundMission){
  assert.equal(context.state.missionRules.coverage,'current_bound_mission_card');
  assert.equal(context.state.missionRules.profile.recordKey,room.projection.state.officialMissionRuntimeState.missionRecordKey);
  assert.deepEqual(context.state.missionRules.profile.scoringRules,boundMission.scoringRules);
  assert.deepEqual(context.state.missionRules.sourceText,boundMission.sourceText);
  assert.equal(context.state.missionRules.exactActionLegalityIncluded,false);
  const missionOnly=projectCompanionRequestedContextV1(room.projection,workbench.snapshot,{sections:['mission'],question:'这场任务怎么计分？'});
  assert.deepEqual(missionOnly.state.missionRules,context.state.missionRules);
  assert.equal(missionOnly.workbench.units,undefined);
  const mismatchedMission=structuredClone(room.projection);
  mismatchedMission.state.officialMissionRuntimeState.missionRecordKey='faction_cards:another_mission';
  assert.equal(projectCompanionRoomContextV1(mismatchedMission,workbench.snapshot).state.missionRules.reason,'current_mission_card_binding_mismatch');
  const corruptMission=structuredClone(room.projection);
  corruptMission.state.officialGameplayDataBundle.missionScoringProfile.gameLengthRounds+=1;
  assert.equal(projectCompanionRoomContextV1(corruptMission,workbench.snapshot).state.missionRules.coverage,'unavailable');
  }else assert.equal(context.state.missionRules.coverage,'unavailable');
  const originalTerrain=room.projection.state.board.terrain.map(({terrainHash,...piece})=>piece);
  const lossless=projectCompanionRoomContextV1(room.projection,workbench.snapshot,{includeTerrainCells:true});
  assert.deepEqual(decodeCompanionTerrainV1(lossless.state.board.terrainTable),originalTerrain);
  assert.equal(context.state.board.terrainSummary.exactFootprintsIncluded,false);
  assert.equal(context.state.board.terrainSummary.envelopesAreNotFootprints,true);
  for(const piece of context.state.pieces) {
    const restored={...context.state.pieceCommon,...piece};
    const original=room.projection.state.pieces.find(row=>row.id===restored.id);
    assert.deepEqual(decodeCompanionModelsV1(piece.modelTable),original.models);
    for(const key of ['statuses','isOnField','isDestroyed','activatedPhases','selectedUpgradeNames'])
      assert.deepEqual(restored[key],original[key]);
  }
  assert.deepEqual(context.workbench.units.map(unit=>unit.stats),workbench.snapshot.units.map(unit=>unit.stats));
  assert.deepEqual(context.state.cardResources,room.projection.state.cardResources);
  assert.deepEqual(context.state.scores,room.projection.state.scores);
  assert.deepEqual(context.workbench.scenario,workbench.snapshot.scenario);
  assert.throws(()=>projectCompanionRoomContextV1(room.projection,{...workbench.snapshot,stateRevision:-1}),/CONTEXT_STALE/);
  const withCanary=structuredClone(room.projection);withCanary.state.opponentPrivatePlan={text:'PRIVATE_PLAN_CANARY'};
  assert(!JSON.stringify(projectCompanionRoomContextV1(withCanary,workbench.snapshot)).includes('PRIVATE_PLAN_CANARY'));
  // Non-rectangular / changed original geometry must use the exact fallback.
  const polygon={id:'polygon',terrainId:'other',name:'test',footprint:{shape:'polygon',points:[[0,0],[1,0],[0,1]]},
    originalFootprint:{shape:'polygon',points:[[0,0],[2,0],[0,1]]}};
  assert.deepEqual(decodeCompanionTerrainV1(encodeCompanionTerrainV1([polygon])),[polygon]);
  assert(bytes(context)<=65536,'Companion room context must fit a 64 KiB chat input budget');
  const routeCases=[['你好，凯瑞甘。今天心情怎么样？',[]],['请记住口令「蓝色矿晶」',[]],
    ['看下我的军表',['roster']],['我的坦克射程是多少？',['units']],['我还剩多少人口？',['resources']],
    ['这场任务怎么计分？',['mission']],['地图上的地形与视线怎么看？',['terrain']],['这条规则是否合法？',['rules']],
    ['我这份表属于哪个阵营？带了几辆坦克，给它们装了什么？花了多少矿和气？',['roster','units','resources']],
    ['我的坦克能打多远？',['units']],['这局地图多大，现在第几轮？',['overview','terrain']],
    ['凯瑞甘，当年你为主宰做过什么任务？',[]],['先歇口气，聊点轻松的。你们喝咖啡吗？',[]]];
  const routedBytes={};
  for(const [question,expected] of routeCases) {
    const sections=selectCompanionRoomContextSectionsV1(question);assert.deepEqual(sections,expected,question);
    const selected=projectCompanionRequestedContextV1(room.projection,sections.length?workbench.snapshot:null,{sections,question});
    routedBytes[question]=bytes(selected);
    if(sections.length){
      assert.equal(selected.viewer.army.sideKey,'player1');
      assert.deepEqual(selected.viewer.army.observedUnitFactions,['Terran']);
      assert.deepEqual(selected.viewer.army.publicFactionCardNames,["Raynor's Raiders"]);
    }else assert.equal(selected.viewer.army,undefined);
    if(!sections.length){assert.equal(selected.state,undefined);assert.equal(selected.workbench,undefined);assert(bytes(selected)<1024);}
    if(sections.includes('roster')){assert.equal(selected.state.board,undefined);assert.equal(selected.workbench.roster.length,8);}
    if(sections.includes('units')){assert.equal(selected.workbench.units.length,1);assert.equal(selected.workbench.units[0].unitId,'siege_tank');}
    if(sections.includes('resources')){
      if(!sections.includes('units')&&!sections.includes('overview'))assert.equal(selected.workbench.units,undefined);
      if(!sections.includes('terrain'))assert.equal(selected.state.board,undefined);
    }
  }
  console.log(JSON.stringify({routedBytes}));
  if(item) {
    await item.setUserKey('player1','synthetic-offline-context-credential-1234567890');
    let workbenchReads=0;
    const service=createStarcraftTmgCompanionRoomSessionServiceV1({companionBackend:item.companion.backend,
      roomRuntime:{...item.fixture.roomRuntime,async readBattleWorkbench(){
        workbenchReads++;return workbench;
      }}});
    const opened=await service.openConversation({...args,packageIds:['starcraft-tmg.companion.sarah_kerrigan']});
    assert.equal(opened.ok,true,opened.reason);
    // Seed real accepted turns to exercise long-history assembly without making
    // 20 provider calls or changing the gameplay state.
    const runtime=item.companion.backend.sessionRuntime;
    for(let i=0;i<20;i++) {
      const next=await runtime.peekNextTurn(opened.conversationId);
      await runtime.submitTurn(opened.conversationId,{participantId:next.ownerParticipantId,
        expectedTurnSequence:next.turnSequence,content:i===0?'OLDER_DIALOGUE_SENTINEL':`offline saved turn ${i}`,mentions:[]});
    }
    const reply=await service.sendMessage({...args,conversationId:opened.conversationId,content:'LATEST_MESSAGE_SENTINEL 请确认这是离线接线验证。'});
    assert.equal(reply.ok,true,JSON.stringify({reason:reply.reason,provider:reply.provider}));
    assert.equal(requests.length,1);assert.equal(reply.messages.length,22,'complete saved history must remain intact');
    const wire=JSON.stringify(requests[0].wire);
    assert(wire.includes('LATEST_MESSAGE_SENTINEL'));assert(!wire.includes('OLDER_DIALOGUE_SENTINEL'));
    assert(wire.includes('earlier dialogue turns are omitted'));
    const packet=JSON.parse(requests[0].request.messages.find(message=>message.role==='system'&&message.content.includes('"roomContext"')).content);
    assert.equal(packet.roomContext.projectionContract.battlefieldIncluded,false);
    assert.equal(packet.roomContext.state,undefined);assert.equal(packet.roomContext.workbench,undefined);
    assert.equal(workbenchReads,0,'ordinary conversation must skip the workbench entirely');
    const unitReply=await service.sendMessage({...args,conversationId:opened.conversationId,content:'我的坦克射程是多少？'});
    assert.equal(unitReply.ok,true,unitReply.reason);assert.equal(workbenchReads,1);
    const parsePacket=index=>JSON.parse(requests[index].request.messages.find(message=>message.role==='system'&&message.content.includes('"roomContext"')).content).roomContext;
    assert.equal(parsePacket(1).workbench.units.length,1);
    assert.equal(parsePacket(1).workbench.units[0].unitId,'siege_tank');
    const casualAgain=await service.sendMessage({...args,conversationId:opened.conversationId,content:'你今天心情怎么样？'});
    assert.equal(casualAgain.ok,true,casualAgain.reason);assert.equal(workbenchReads,1,'old battle questions must not make context sticky');
    assert.equal(parsePacket(2).state,undefined);assert.equal(requests.length,3);
    assert(bytes(requests[0].wire)<=96*1024);
    const after=await item.fixture.roomRuntime.readRoom(args);
    assert.equal(after.projection.room.stateRevision,room.projection.room.stateRevision);
    assert.equal(after.projection.room.stateHash,room.projection.room.stateHash);
    const cardManifest=JSON.parse(await readFile(path.join(root,'content/characters/standard-cards/manifest.json'),'utf8'));
    const standardCards=await Promise.all(cardManifest.cards.map(async row=>({
      companionPackageId:row.companionPackageId,eraId:row.eraId,
      card:JSON.parse(await readFile(path.join(root,'content/characters/standard-cards',row.file),'utf8')),
    })));
    let standardWorkbenchReads=0;
    const standardService=createStarcraftTmgCompanionRoomSessionServiceV1({companionBackend:item.companion.backend,
      standardRoleplayCards:standardCards,roomRuntime:{...item.fixture.roomRuntime,async readBattleWorkbench(){standardWorkbenchReads++;return workbench;}}});
    const standardOpened=await standardService.openConversation({...args,packageIds:['starcraft-tmg.companion.sarah_kerrigan']});
    assert.equal(standardOpened.ok,true,JSON.stringify(standardOpened));
    const standardStart=requests.length;
    for(const question of ['你好，凯瑞甘','我的坦克射程是多少？','你今天心情怎么样？']){
      const reply=await standardService.sendMessage({...args,conversationId:standardOpened.conversationId,content:question});
      assert.equal(reply.ok,true,JSON.stringify(reply));
    }
    const standardRequests=requests.slice(standardStart);
    const roomPacket=request=>request.messages.find(message=>message.role==='system'&&message.content.startsWith('{"roomContext"'));
    assert.equal(roomPacket(standardRequests[0].request),undefined);
    const standardUnits=JSON.parse(roomPacket(standardRequests[1].request).content).roomContext;
    assert.equal(standardUnits.workbench.units.length,1);assert.equal(standardUnits.workbench.units[0].unitId,'siege_tank');
    assert.equal(roomPacket(standardRequests[2].request),undefined);assert.equal(standardWorkbenchReads,1);
    assert(standardRequests.every(row=>row.request.metadata.responseMode==='standard_roleplay'));
    const sixPackages=['sarah_kerrigan','jim_raynor','zagara','nova_terra','artanis','zeratul'].map(slug=>'starcraft-tmg.companion.'+slug);
    const six=await standardService.openConversation({...args,packageIds:sixPackages});
    assert.equal(six.ok,true);assert.equal(six.standardCards.length,6);
    const groupStart=requests.length;
    for(const [question,expected] of [
      ['我这份表属于哪个阵营？带了几辆坦克，给它们装了什么？花了多少矿和气？',['roster','units','resources']],
      ['我的坦克能打多远？',['units']],
      ['各位，这场任务怎么计分？',['mission']],
      ['先歇口气，聊点轻松的。你们喝咖啡吗？',[]],
    ]){
      const offset=requests.length;
      const result=await standardService.sendMessage({...args,conversationId:six.conversationId,content:question});
      assert.equal(result.ok,true,result.reason);assert.equal(result.replies.length,6);
      assert.equal(requests.length-offset,6,'One physical-shaped fixture request per speaker');
      for(const reply of result.replies){
        assert.deepEqual(reply.promptLayers.roomContext.requestedSections,expected);
        assert.equal(reply.promptLayers.roomContext.seatKey,'player1');
        assert.equal(reply.promptLayers.roomContext.stateRevision,room.projection.room.stateRevision);
        assert.equal(reply.promptLayers.history.broadcastIndependent,true);
      }
      for(const captured of requests.slice(offset)){
        assert.equal(captured.request.metadata.responseMode,'standard_roleplay');
        const fixtureIds=[...JSON.stringify(captured.wire).matchAll(/OFFLINE_CONTEXT_FIXTURE_(\d+)/gu)].map(match=>Number(match[1]));
        assert(fixtureIds.every(id=>id<=offset||id>offset+6),'Same-batch replies must not prime another broadcast speaker');
        const packet=roomPacket(captured.request);
        if(!expected.length)assert.equal(packet,undefined,'Returning to casual chat removes the new battlefield packet for all six');
        else{
          const projected=JSON.parse(packet.content).roomContext;
          assert.deepEqual(projected.projectionContract.requestedSections,expected);
          if(expected.includes('units')){
            assert.equal(projected.workbench.units.length,1);
            assert.equal(projected.workbench.units[0].unitId,'siege_tank');
          }
          if(expected.includes('mission')){
            assert.deepEqual(projected.state.missionRules.sourceText,boundMission.sourceText);
            assert.deepEqual(projected.state.missionRules.profile.scoringRules,boundMission.scoringRules);
            assert.equal(projected.workbench.units,undefined);
          }
        }
      }
    }
    const interactionOffset=requests.length;
    const interaction=await standardService.sendMessage({...args,conversationId:six.conversationId,content:'请你们互相讨论刚才的咖啡话题，接着彼此的发言。'});
    assert.equal(interaction.ok,true);assert.equal(interaction.replies.length,6);
    assert(interaction.replies.every(reply=>reply.promptLayers.history.broadcastIndependent===false));
    assert(JSON.stringify(requests[interactionOffset+1].wire).includes('OFFLINE_CONTEXT_FIXTURE_'+(interactionOffset+1)),'Interactive replies retain the previous speaker');
    assert.equal(standardWorkbenchReads,4,'Only the three explicit group game questions read the workbench');
    const finalRoom=await item.fixture.roomRuntime.readRoom(args);
    assert.equal(finalRoom.projection.room.stateRevision,room.projection.room.stateRevision);
    assert.equal(finalRoom.projection.room.stateHash,room.projection.room.stateHash);
    console.log(JSON.stringify({passed:true,wireBytesByRoute:requests.map(row=>bytes(row.wire)),savedMessages:casualAgain.messages.length,
      workbenchReads,casualChatWorkbenchReads:0,standardWorkbenchReads,standardRoleplayRequests:standardRequests.length,
      sixActorFixtureRequests:requests.length-groupStart,sixActorContextsIsolated:true,
      realProviderCalls:0,gameplayUnchanged:true}));
  } else console.log(JSON.stringify({passed:true,realProviderCalls:0,capturedProjectionChecks:true}));
} finally {await host?.close();}
