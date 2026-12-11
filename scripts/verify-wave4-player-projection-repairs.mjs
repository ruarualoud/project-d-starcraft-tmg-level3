import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {projectStarcraftTmgBattleWorkbenchV1 as workbench} from '../packages/client-domain/battle-workbench-v1.mjs';
import {projectStarcraftTmgBattlefieldPresentationV1 as board} from '../packages/client-domain/battlefield-presentation-v1.mjs';
import {describeNativeActionFormV1 as describe,compileNativeActionFormValuesV1 as compile} from '../packages/client-domain/native-action-form-v1.mjs';
import {projectCombatTimelineV1 as timeline} from '../packages/room-runtime/combat-timeline-v1.mjs';
import {seatCasualtyDomain,BOARD_CASUALTY_KINDS} from '../packages/client-domain/seat-casualty-domain-v1.mjs';
const options={wave4Pvp:true},xy={xMilliInches:12750,yMilliInches:2700};
const report=(roots,checks)=>console.log(JSON.stringify({ok:true,roots,checks}));
const coord={coordinateUnit:'milli-inch'};
const dark=describe({actionType:'set_dark_swarm',parameterSchema:{required:['coordinate'],coordinate:coord}},options);
assert.equal(compile(dark,{coordinate:xy}).complete,true);
assert.equal(compile(dark,{coordinate:{xMilliInches:1}}).complete,false);
assert.equal(compile(dark,{coordinate:{...xy,xMilliInches:.3}}).complete,false);
const holo=describe({actionType:'choose_holo_surprise',parameterSchema:{required:['choice'],choice:{enum:['place','skip']},
 targetUnitId:{enum:['alpha'],requiredWhen:{choice:'place'}},coordinate:{...coord,requiredWhen:{choice:'place'}}}},options);
assert.deepEqual(compile(holo,{choice:'place'}).missing.sort(),['coordinate','targetUnitId']);
assert.equal(compile(holo,{choice:'place',coordinate:xy,targetUnitId:'alpha'}).complete,true);
assert.deepEqual(compile(holo,{choice:'skip',coordinate:xy,targetUnitId:'alpha'}).parameters,{choice:'skip'});
const omega=describe({actionType:'use_active_ability',parameterSchema:{required:['xMilliInches','yMilliInches'],groundPoint:{unit:'milli-inch'}}},options);
assert.equal(omega.groundPoint,true);assert.deepEqual(compile(omega,xy),{complete:true,missing:[],invalid:[],parameters:xy});
assert.equal(compile(omega,{coordinate:xy}).complete,false);
report(['C18','L01','L02'],['菌群坐标整数及缺轴拒绝','全息选择放置必填，跳过清除旧值','欧米伽地图点按两个顶层整数提交']);
const proof=JSON.parse(await readFile(process.argv[2],'utf8'));
const marker=proof.shuttle.marker;
const project=(state,revision=1,seat='player1',source={})=>({roomProjection:{room:{roomId:'ut',stateRevision:revision},viewer:{seatKey:seat},state},
 officialProfileSource:{viewerSideKey:seat,...source}});
const markers=board(project({board:{markers:[marker]}}));assert.equal(markers.markers[0].visualMarker,true);
assert.equal(markers.markers[0].geometryRenderable,false);assert.equal(markers.markers[0].widthMilliInches,null);
assert.equal(markers.markers[0].xMilliInches,28000);
assert.ok(!markers.diagnostics.some(x=>x.includes(marker.markerId)));
assert.ok(board(project({board:{markers:[{...marker,physicalPresence:true}]}})).diagnostics.some(x=>x.includes('geometry_unknown')));
report(['C12'],['原 Shuttle 信标坐标 28、25 英寸，视觉图标可见，规则底座仍为空','未知物理几何仍产生诊断']);
for(const seat of ['player1','player2']){
 for(const key of ['siege_tank','infested_siege_tank']){
  for(const [i,size] of [2,3,2].entries()){
   const unit={id:'a',sideKey:'player1',officialUnitRecordKey:'army_units:'+key,sizeCharacteristic:size};
   assert.equal(workbench(project({pieces:[unit]},i+1,seat)).units[0].sizeCharacteristic,size);
  }
 }
 for(const [effective,count,damage,expected] of [[5,2,0,10],[6,2,2,10],[6,1,1,5]]){
  const unit={id:'a',sideKey:'player1',stats:{hp:5},currentModels:count,damageMarker:damage};
  const detail=workbench(project({pieces:[unit]},2,seat,{effectiveHitPointsByPieceId:{a:effective}})).units[0];
  assert.equal(detail.hpPerModel,effective);assert.equal(detail.remainingDurability,expected);
 }
}
report(['C09','L04'],['普通与感染坦克模式往返，两席每次投影视图读取当前 Size','有效 HP 5→6、编队余血及模型移除，两席一致']);
for(const dmg of [0,3]){
 const journal=proof.fireWall.publicEvents.map(({revision,eventTypes})=>({sequence:revision,payload:{type:'accepted_transition',
  payload:{postStateRevision:revision,action:{},events:eventTypes.map(type=>({type,...(type==='automatic_hits_damage'?
   {targetId:'marine',stages:{totalDamage:dmg},postDamageMarker:dmg,casualtyModelIds:[]}:{} )}))}}}));
 const rows=timeline(journal,{roomId:'ut',publicJournalSequence:14,stateRevision:14}).entries;
 const triggers=rows.filter(e=>e.explanation?.event?.startsWith('fire_wall_'));
 assert.deepEqual(triggers.map(e=>e.revision),[8,14]);
 assert.deepEqual(rows.filter(e=>e.explanation?.event==='automatic_hits_damage').map(e=>[e.damage,e.targetId]),[[dmg,'marine']]);
 assert.ok(rows.some(e=>e.explanation?.event==='automatic_hits_armour_pool_rolled'));
 assert.ok(!timeline(journal,{roomId:'ut',publicJournalSequence:8,stateRevision:8}).entries.some(e=>e.revision>8));
}
report(['C10'],['冻结火墙事件顺序，护甲、零伤与有伤、继续移动，超过当前修订的事件不可见']);
for(const kind of BOARD_CASUALTY_KINDS){
 const domain={pieceId:'defender',domainId:'ut',parameterKind:kind,raw:{sourceDomain:{sideKey:'player2'}}};
 assert.equal(seatCasualtyDomain([domain],'player2',true),domain);
 for(const seat of [null,'observer','player1'])assert.equal(seatCasualtyDomain([domain],seat,true),undefined);
 assert.equal(seatCasualtyDomain([domain],'player2',false),undefined);assert.equal(seatCasualtyDomain([],'player2',true),undefined);
}
report(['C33'],['远程、模板、近战伤亡域只向本修订所属席开放，过期域、零伤无选择及旁观拒绝']);
const {canAssignCloseCombatDiceV1:canAssign,closeCombatAllocationBudgetV1:budget}=await import('../packages/product-composition/official-selected-roster-attack-allocation-contract-v1.mjs');
for(const ids of [['one'],['one','two','three']]){
 const constraints={declineCloseRanksAttackDice:ids.length*2,declineCloseRanksContributingModelIds:ids,declineCloseRanksEffectiveRateOfAttack:2};
 for(const substitute of ids){
  const pool=budget(constraints,'decline',substitute);assert.equal(pool,(ids.length-1)*2);
  const rows=ids.filter(id=>id!==substitute).map((modelId,i)=>({modelId,targetUnitIds:[i?'b':'a']}));
  const allocations=rows.map(row=>({targetUnitId:row.targetUnitIds[0],dice:2}));
  assert.ok(canAssign(rows,2,allocations));assert.equal(allocations.reduce((n,row)=>n+row.dice,0),pool);
 }
 assert.equal(budget(constraints,'decline'),ids.length*2);assert.equal(budget(constraints,'move','one'),undefined);
}
report(['C19'],['模板独占模型余骰为零、多模型扣除替代者、换模板模型后重新按目标分配']);
