import assert from 'node:assert/strict';
import path from 'node:path';
import {readFile} from 'node:fs/promises';
import {timingParameters} from './support/wave4-timing-room-v1.mjs';
import {table,army,inputs,phase,ready} from './support/wave4-roster-support-ut.mjs';
import {openWave3EngineeringStoreV1} from './support/wave3-room-boundary-fixture-v1.mjs';
import {refreshOfficialReleaseRosterDerivedStateV2 as refresh} from '../packages/product-composition/official-release-roster-state-v2.mjs';
import {createOfficialSelectedRosterSpatialActionRuntimeV1 as spatial} from '../packages/product-composition/official-selected-roster-spatial-action-runtime-v1.mjs';
import {deriveOfficialEngagementGraphV2 as graph} from '../packages/rule-atoms/official-engagement-graph-v2.mjs';
import {createOfficialModelBaseFootprintV1 as base,evaluateOfficialPhysicalFootprintRelationV1 as relation} from '../packages/rule-atoms/official-model-base-geometry-rules-kernel-v1.mjs';
const [group,fixtureDir,casePath]=process.argv.slice(2);
const room=path.basename(fixtureDir);
const store=openWave3EngineeringStoreV1({directory:fixtureDir,filename:'room.sqlite',readOnly:true});
let archived;try{archived=structuredClone((await store.loadRoom(room)).envelope.state)}finally{store.close()}
function put(s,p,coordinates){
 Object.assign(p,{isOnField:true,isInReserves:false,isDestroyed:false,deploymentStatus:'deployed',leadingModelId:p.models[0].id,xInches:coordinates[0][0],yInches:coordinates[0][1],
  elevation:'ground_level',activatedPhases:{movement:false,assault:false,combat:false}});
 p.models.forEach((m,i)=>Object.assign(m,{xInches:coordinates[i][0],yInches:coordinates[i][1],isOnField:true,elevation:'ground_level'}));
 const slot=s.reserveManifestBySide[p.sideKey].find(r=>r.pieceId===p.id);if(slot)slot.deploymentStatus='deployed';
}
function align(s,p,x,y){
 const step=Math.max(p.models[0].baseDepthInches,p.models[0].baseWidthInches)+.02;
 const slots=[[0,0],[-1,0],[-.5,.8661],[.5,.8661],[-.5,-.8661],[.5,-.8661],[1,0]];
 put(s,p,p.models.map((m,i)=>[x+step*slots[i][0],y+step*slots[i][1]]));
}
const report=(roots,checks)=>console.log(JSON.stringify({ok:true,roots,checks}));
if(group==='roachling'){
 const {recipes}=JSON.parse(await readFile(casePath,'utf8'));
 // The archived child carries Hive's signed Brutal Instinct status. Preserve
 // its source in the comparison roster so Close Ranks can consume it normally.
 recipes.player2.tacticalCardRecordKeys.push('tactical_cards:hive');
 const {match,state}=table(recipes.player1,recipes.player2);
 let s=state;
 const child=archived.pieces.find(row=>row.officialUnitRecordKey==='army_units:roachling');
 const mother=s.pieces.find(row=>row.officialUnitRecordKey==='army_units:corpser__roach_');
 const target=s.pieces.find(row=>row.officialUnitRecordKey==='army_units:artanis');
 Object.assign(child,{sideKey:mother.sideKey,summonParentPieceId:mother.id,isRemoved:false});s.pieces.push(child);
 phase(s,'combat',mother.sideKey);align(s,mother,13,14);align(s,child,23,14);
 const x=23+(child.models[0].baseWidthInches+target.models[0].baseWidthInches)/2;
 put(s,child,[[23,14],[22.3,15.25],[21.6,14]]);
 align(s,target,x,14);s=refresh({context:inputs.context,state:s});ready(s);
 assert.ok(graph(s).engagedUnitIds.includes(child.id));assert.ok(!graph(s).engagedUnitIds.includes(mother.id));
 const fights=view=>match.enumerate(view).parameterDomains.filter(d=>d.actionType==='fight'&&d.pieceId===child.id);
 const find=v=>fights(v).find(d=>d.weaponName==='Claws');
 assert.ok(!find({...s,officialPvpIndependentRoachlingCombat:false}));
 const d=find(s);assert.ok(d,'child fights with unengaged parent on board');
 const already=structuredClone(s);already.pieces.find(p=>p.id===child.id).activatedPhases.combat=true;
 assert.equal(find(already),undefined);
 const absent=structuredClone(s), reserve=absent.pieces.find(p=>p.id===mother.id);
 Object.assign(reserve,{isOnField:false,isInReserves:true,deploymentStatus:'in_reserves'});
 for(const m of reserve.models){m.isOnField=false;delete m.xInches;delete m.yInches;}
 absent.reserveManifestBySide[mother.sideKey].find(r=>r.pieceId===mother.id).deploymentStatus='in_reserves';
 assert.ok(find(absent));
 const raw=d.sourceDomain??d;const params={closeRanksMode:'decline',allocations:[{targetUnitId:target.id,dice:raw.constraints.declineCloseRanksAttackDice}]};
 for(const key of ['criticalTargetUnitId','surgeTargetUnitId'])if(d.parameterSchema.required.includes(key))params[key]=target.id;
 assert.throws(()=>match.instantiate(s,d,params),/BURROWED_CLOSE_RANKS_REQUIRED/);
 const lead=child.models[1];
 const point=(m,advance=0)=>({xMilliInches:Math.round((m.xInches+advance)*1000),yMilliInches:Math.round(m.yInches*1000),
  elevation:'ground',supportTerrainIds:[]});
 Object.assign(params,{closeRanksMode:'move',leadingModelId:lead.id,path:[point(lead,.18)],
  placements:child.models.filter(m=>m.id!==lead.id).map(m=>({modelId:m.id,...point(m),rotationDegrees:0}))});
 let action;
 for(let dice=1;dice<=child.models.length*raw.constraints.declineCloseRanksEffectiveRateOfAttack;dice++){
   try{action=match.instantiate(s,d,{...params,allocations:[{targetUnitId:target.id,dice}]}).action;break;}
   catch(error){if(!/ALLOCAT|DICE/.test(error.message))throw error;}
 }
 assert.ok(action,'aligned post-Close-Ranks dice must be executable');
 const events=[];
 let current=s;
 for(let stage=0;stage<18;stage++){
   const result=match.apply(current,action,{chanceReveals:Array(action.chance?.count??0).fill(3)});
   current=result.state;events.push(...result.events);
   if(current.pieces.find(p=>p.id===child.id).activatedPhases.combat && current.activeSideKey===target.sideKey)break;
   const legal=match.enumerate(current);
   const finite=legal.candidates.filter(c=>c.isEnabled!==false).map(c=>c.action??c);
   const next=finite.find(c=>c.actionType==='pass_reaction_family_window')
     ?? finite.find(c=>/^(roll|resolve|complete)_melee_/u.test(c.actionType))
     ?? finite.find(c=>c.actionType==='finish_activation' && c.pieceId===child.id);
   if(next){action=next;continue;}
   assert.equal(legal.parameterDomains.length,1,'unexpected Claws continuation: '+JSON.stringify({
     candidates:finite.map(c=>c.actionType),domains:legal.parameterDomains.map(d=>d.actionType),events:events.map(e=>e.type)}));
   const domain=legal.parameterDomains[0];
   action=match.instantiate(current,domain,timingParameters(domain)).action;
 }
 assert.ok(current.pieces.find(p=>p.id===child.id).activatedPhases.combat,'independent Claws activation must finish');
 assert.ok(!current.pieces.find(p=>p.id===mother.id).activatedPhases.combat);
 assert.equal(current.activeSideKey,target.sideKey);
 assert.ok(events.some(e=>e.type==='close_combat_attack'));
 assert.ok(events.some(e=>e.type==='unit_activation_finished' && e.pieceId===child.id));
 report(['C32'],['实存 Roachling 接敌且母体未接敌时，Claws 合拢、分骰、完成子体激活并交棒，母体未耗用；母体后备、已行动子体和旧版过滤作对照']);
}else if(group==='gliding'){
 const fromRoster=table(army('raynor_s_raiders',[],[['actor','marauder']])).state;
 assert.equal(fromRoster.officialPvpDroneGliding,true);
 const s=archived;phase(s);const actor=s.pieces.find(p=>p.officialUnitRecordKey==='army_units:marauder');
 const drone=s.pieces.find(p=>p.officialUnitRecordKey==='army_units:point_defense_drone');
 const {leaderModelId,leader,follower}=JSON.parse(await readFile(path.join(fixtureDir,'drone-gliding-preview.json'),'utf8'));
 delete s.selectedRosterActivationWindow;actor.activatedPhases.movement=false;
 s.officialPvpDroneGliding=fromRoster.officialPvpDroneGliding;
 // The archived head already occupies the clear control endpoint. Move the whole
 // starting formation back so both recorded endpoints represent a real movement.
 actor.xInches-=.4;for(const m of actor.models)m.xInches-=.4;
 const rt=spatial(s);
 function move(view,endX,choice){
  const d=rt.enumerate(view).parameterDomains.find(row=>row.actionType==='move'&&row.pieceId===actor.id);
  assert.ok(d);
  const params={leadingModelId:leaderModelId,path:[{xMilliInches:Math.round(endX*1000),yMilliInches:leader.yInches*1000}],
   placements:actor.models.filter(m=>m.id!==leaderModelId).map(m=>({modelId:m.id,xMilliInches:(endX===leader.xInches?follower.xInches:12.9)*1000,yMilliInches:follower.yInches*1000,rotationDegrees:0})),
   ...(choice?{modelDisplacements:choice}:{})};
  return rt.instantiate(view,d,params).action;
 }
 const disabled={...s,officialPvpDroneGliding:false};
 assert.throws(()=>move(disabled,leader.xInches),/OVERLAP/);
 const action=move(s,leader.xInches);assert.equal(action.spatialPlan.glidingPlacements.length,1);
 const result=rt.apply(s,action);assert.ok(result.events.some(row=>row.type==='gliding_model_displaced'));
 const next=result.state,other=next.pieces.find(p=>p.id===drone.id),mover=next.pieces.find(p=>p.id===actor.id);
 const fp=(piece,model)=>base({piece,model,dataBundle:s.officialModelBaseGeometryDataBundle});
 const contact=relation({left:fp(other,other.models[0]),right:fp(mover,mover.models.find(m=>m.id===leaderModelId))});
 assert.ok(!contact.overlappingInteriors && contact.minimumSeparationMilliInches<=1);
 assert.throws(()=>move(s,leader.xInches,[{modelId:drone.models[0].id,coordinate:{xMilliInches:10,yMilliInches:10}}]));
 const clear=move(s,15.1);
 assert.equal(clear.spatialPlan.glidingPlacements,undefined);
 report(['L06'],['原封存无人机、原 15.6 英寸重叠落点，位移后底座接触、无重叠；15.1 英寸无位移；越界与无 Gliding 拒绝']);
}else throw Error('unknown group');
