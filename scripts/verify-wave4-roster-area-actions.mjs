import assert from 'node:assert/strict';
import {army,table,put,ready,phase} from './support/wave4-roster-support-ut.mjs';
import {battleAbilityBlocks} from '../packages/room-runtime/in-memory-room-v1.mjs';
const group=process.argv[2];
const recipes={
  bile:army('zerg_swarm',['accelerating_creep'],[['actor','ravager','Bloated Bile Ducts','Potent Bile'],['brood','zergling']]),
  bombard:army('zerg_swarm',['accelerating_creep'],[['actor','bile_launcher'],['brood','zergling']]),
  wall:army('templar_caste',['forge'],[['actor','tassadar'],['ally','high_templar']]),
  storm:army('khalai',['forge','templar_archives'],[['actor','high_templar','Psionic Storm'],['ally','immortal']]),
  gale:army('templar_caste',['forge','templar_archives'],[['ally','tassadar'],['actor','twilight_templar__high_templar_']]),
  shuttle:army('khalai',['robotics_facility'],[['actor','reaver','Shuttle']]),
  defiler:army('zagara_s_swarm',['reactive_creep'],[['actor','defiler','Cancerous Bite'],['brood','zergling']]),
  firebat:army('terran_armed_forces',['armory'],[['actor','firebat','Need A Light?']]),
};
if(group==='mixed'){
 const caster=army('templar_caste',['forge','templar_archives'],[['tass','tassadar'],['caster','high_templar','Psionic Storm']]);
 for(const [opponent,unit,key] of [
   [army('zerg_swarm',['accelerating_creep'],[['other','ravager'],['launcher','bile_launcher']]),'other','bile'],
   [army('terran_armed_forces',['academy'],[['other','raven','Seeker Missile']]),'other','seeker'],
 ]){
   const {state,match,native}=table(caster,opponent);
   put(state,'caster',12,8);put(state,'tass',9,14);put(state,unit,18,10);ready(state);
   const p1=match.enumerate(state).parameterDomains;
   assert.ok(p1.some(d=>d.pieceId==='tass'&&d.definitionId?.includes('/force-wall-')));
   const storm=p1.find(d=>d.pieceId==='caster'&&d.actionType==='cast_psionic_storm');assert.ok(storm);
   assert.equal(match.queryPsionicStormRules(state,'player1','caster',storm.definitionId,'assault').result.baseSuccessThreshold,5);
   phase(state,'movement','player2');
   const p2=match.enumerate(state).parameterDomains;
   if(key==='bile'){
     assert.ok(p2.some(d=>d.pieceId===unit&&d.actionType==='set_corrosive_bile'));
     assert.ok(p2.some(d=>d.pieceId===unit&&d.actionType==='set_deep_tunnel_burrow'));
     assert.ok(state.officialBombardTargetingPolicy && state.officialReleaseBileAssaultTiming);
   }else{
     const seeker=p2.find(d=>d.pieceId===unit&&d.definitionId?.includes('/seeker-missile-'));assert.ok(seeker);
     const rules=native.query(state,{queryKind:'raven_seeker_missile_rules'});
     assert.equal(rules.result.profile.impact.timing,'phase_end');
     let raw=seeker;while(raw.sourceDomain)raw=raw.sourceDomain;
     const {action}=match.instantiate(state,seeker,{activeUnitId:unit,targetUnitId:'caster',paymentCardInstanceIds:raw.parameterSchema.paymentCardInstanceIds.enum[0]});
     const release=match.apply(state,action);assert.ok(release.events.length);
     const end=structuredClone(release.state);phase(end,'assault');
     end.players.player1.passedPhases.assault=true;end.players.player2.passedPhases.assault=true;
     const impact=native.query(end,{queryKind:'raven_seeker_missile_rules',sourcePieceId:unit,targetUnitId:'caster'}).result.impact;
     assert.equal(impact.automaticHits.hits,4);
   }
 }
 console.log(JSON.stringify({ok:true,roots:['C16','C17','C21','C27'],checks:['同房组装力墙与灵能风暴，分别对阵腐蚀胆汁、深隧与胆汁发射器，及实购渡鸦追猎导弹；两席均取得各自原生动作']}));
}else{
assert.ok(recipes[group],'Unknown roster UT group: '+group);
const {state:s,native,match}=table(recipes[group]);
const a=group==='shuttle'?s.pieces.find(p=>p.id==='actor'):put(s,'actor',12,12);
const enemy=put(s,'marine',25,12);
if(['defiler','firebat'].includes(group)){
 const edge=Math.max(...a.models.map(m=>m.xInches+m.baseWidthInches/2));
 const left=Math.min(...enemy.models.map(m=>m.xInches-m.baseWidthInches/2));
 put(s,'marine',25+edge+.18-left,12);
}
ready(s);
if(['defiler','firebat'].includes(group))phase(s,'combat');
const menu=match.enumerate(s);
const unwrap=d=>{while(d.sourceDomain)d=d.sourceDomain;return d};
const domains=menu.parameterDomains.filter(d=>d.pieceId==='actor');
function perform(d,params){const {action}=match.instantiate(s,d,params);return match.apply(s,action)}
const report=(roots,checks)=>console.log(JSON.stringify({ok:true,roots,checks}));
if(group==='shuttle'){
 const d=domains.find(d=>d.definitionId==='unit:reaver/shuttle-movement-phase@1');assert.ok(d);
 const params={activeUnitId:'actor',paymentCardInstanceIds:[],coordinate:{xMilliInches:11000,yMilliInches:21000}};
 assert.throws(()=>perform(d,{...params,coordinate:{xMilliInches:25000,yMilliInches:12000}}));
 assert.deepEqual(battleAbilityBlocks(s,'player1').filter(b=>b.abilityName==='Shuttle'),[]);
 const result=perform(d,params);assert.ok(result.events.some(e=>e.type==='unit_activation_finished' && e.pieceId==='actor'));
 const next=structuredClone(result.state);assert.equal(next.pieces.find(p=>p.id==='actor').activatedPhases.movement,true);
 assert.equal(next.board.markers.filter(m=>m.markerRole==='reserve_deploy_beacon').length,1);
 for(const round of [1,2]){phase(next,'movement','player1',round);
   if(round===1)assert.ok(!match.enumerate(next).parameterDomains.some(row=>row.definitionId===d.definitionId));
   assert.ok(battleAbilityBlocks(next,'player1').some(b=>b.abilityName==='Shuttle' && b.reason==='used_this_game'));
   assert.ok(!battleAbilityBlocks(next,'player2').some(b=>b.abilityName==='Shuttle'));}
 report(['C11','C25'],['后备 Reaver 合法布点结束激活、敌人近旁拒绝','本席终局限用提示、对席隔离、跨轮继续禁用']);
}else if(['bile','bombard','storm','gale','wall'].includes(group)){
 const actionType={bile:'set_corrosive_bile',bombard:'set_bile_bomb',storm:'cast_psionic_storm',gale:'cast_psionic_storm',wall:'resolve_characteristic_status_ability'}[group];
 const d=domains.find(d=>d.actionType===actionType && (group!=='wall'||unwrap(d).abilityName==='Force Wall'));assert.ok(d,group);
 const raw=unwrap(d),schema=raw.parameterSchema;
 const payments=schema.paymentCardInstanceIds.enum ?? schema.paymentCardInstanceIds.choices ?? raw.constraints.payments;
 const point={xMilliInches:16000,yMilliInches:12000};
 const params={paymentCardInstanceIds:payments[0],...(group==='bile'?{placements:a.models.map(m=>({modelId:m.id,...point}))}:
   group==='wall'?{activeUnitId:a.id,positions:[{xMilliInches:14500,yMilliInches:12000,rotationDegrees:90},{xMilliInches:12000,yMilliInches:16000,rotationDegrees:0}]}:{coordinate:point})};
 if(group!=='wall'){
   const {describeNativeActionFormV1,compileNativeActionFormValuesV1}=await import('../packages/client-domain/native-action-form-v1.mjs');
   const compiled=compileNativeActionFormValuesV1(describeNativeActionFormV1(raw,{wave4Pvp:true}),params);
   assert.equal(compiled.complete,true,JSON.stringify(compiled));
   assert.deepEqual(compiled.parameters,params);
 }
 assert.throws(()=>match.instantiate(s,d,{...params,paymentCardInstanceIds:[]}));
 const result=perform(d,params), after=result.state;
 const tokens=after.board.tokens.filter(t=>!t.isRemoved);
 assert.ok(tokens.length>0);
 if(group==='wall'){
   assert.equal(tokens.filter(t=>t.tokenKind==='force_wall').length,2);
   assert.equal(after.officialBattlefieldAssetComponentProfile.componentEvidence.force_wall.baseWidthMm,100);
   assert.throws(()=>perform(d,{...params,positions:[params.positions[0],params.positions[0]]}));
   assert.equal(after.officialForceWallTraversalPolicy.minimumCrossingSize,3);
   const assault=structuredClone(after);delete assault.selectedRosterActivationWindow;phase(assault,'assault');
   const assaultDomains=match.enumerate(assault).parameterDomains.filter(d=>d.pieceId===a.id);
   const push=assaultDomains.find(d=>d.definitionId?.includes('/telekinetic-push-'));assert.ok(push);
   const rawPush=unwrap(push), shifted=tokens.map(t=>({tokenId:t.tokenId,xMilliInches:Math.round(t.coordinate.x*1000)+100,
     yMilliInches:Math.round(t.coordinate.y*1000),rotationDegrees:t.baseRotationDegrees}));
   const pushParams={activeUnitId:a.id,paymentCardInstanceIds:rawPush.parameterSchema.paymentCardInstanceIds.enum[0],positions:shifted};
   const pushed=match.apply(assault,match.instantiate(assault,push,pushParams).action);
   assert.equal(pushed.events.filter(e=>e.type==='force_wall_relocated').length,2);
   assert.throws(()=>match.instantiate(assault,push,{...pushParams,positions:shifted.slice(1)}));
   const coverage=native.query(assault,{queryKind:'psi_lightning_coverage',pieceId:a.id});
   const lightning=assaultDomains.find(d=>d.definitionId?.includes('/psi-lightning-'));assert.ok(lightning);
   assert.ok(coverage.result.affectedUnits.some(row=>row.unitId===a.id && row.incomingDamage===1));
   const struck=match.apply(assault,match.instantiate(assault,lightning,{activeUnitId:a.id,paymentCardInstanceIds:[]}).action);
   assert.ok(struck.events.some(e=>e.type==='ability_direct_damage'));
   report(['C17'],['塔萨达尔按来源施放两枚 100 × 40 mm 力墙，重叠、少支付拒绝；大小阈值为 3，推移两墙、拒绝少推一墙，闪电实际造成直接伤害']);
 }else if(group==='bile'){
   assert.equal(tokens.filter(t=>t.tokenKind==='corrosive_bile').length,a.models.length);
   assert.equal(after.officialCorrosiveBileUpgradeSourceBundle.routes.length,2);
   const effect=match.queryCorrosiveBileProjection(after).effects[0];
   assert.equal(effect.sourcePieceId,a.id);
   assert.deepEqual(effect.tokens.map(t=>t.tokenId).sort(),tokens.map(t=>t.tokenId).sort());
   assert.ok(params.paymentCardInstanceIds.every(id=>after.cardResources.player1.some(c=>c.cardInstanceId===id && c.readiness==='exhausted')));
   assert.equal(after.officialReleaseBileAssaultTiming,after.officialCorrosiveBileDamagePolicy.policyHash);
   assert.throws(()=>perform(d,{...params,placements:[]}));
   report(['C16'],['腐蚀胆汁每模型付费布点，两项已购升级与突击末消费者，缺模型或少支付拒绝']);
 }else if(group==='bombard'){
   assert.ok(result.events.some(e=>e.type==='bile_bomb_token_set'));
   assert.equal(match.queryBombardStatus(after).bindings.length,1);
   assert.ok(after.officialBombardTargetingPolicy && after.officialBombardReplacementPolicy && after.officialBombardRemovalLifecyclePolicy);
   report(['C21'],['Bile Launcher 合法布点、实际扣费，选靶、替换及移除消费者共同装配']);
 }else{
   assert.ok(tokens.some(t=>t.tokenKind==='psionic_storm'));assert.ok(result.events.some(e=>e.type==='psionic_storm_token_set'));
   assert.throws(()=>perform(d,{...params,coordinate:{xMilliInches:48000,yMilliInches:32000}}));
   for(const [phaseName,kind] of [['movement','non_lethal_damage'],['assault','standard_damage']]){
     const rules=match.queryPsionicStormRules(s,'player1',a.id,d.definitionId,phaseName).result;
     assert.equal(rules.baseSuccessThreshold,group==='storm'?5:4);assert.equal(rules.damage.kind,kind);
   }
   assert.ok(!domains.some(row=>row.actionType==='cast_psionic_storm'&&row.definitionId!==d.definitionId));
   report(['C27'],[group+' 实际施放、支付、超距负例、对应定义与阶段末处理']);
 }
}else if(group==='defiler'){
 const d=domains.find(row=>unwrap(row).weaponName==='Cancerous Bite');assert.ok(d);const raw=unwrap(d);
 const params={closeRanksMode:'decline',allocations:[{targetUnitId:'marine',dice:raw.constraints.declineCloseRanksAttackDice}],criticalTargetUnitId:'marine'};
 const instantiated=match.instantiate(s,d,params);
 const transition=match.apply(s,instantiated.action,{chanceReveals:Array(instantiated.action.chance?.count ?? 0).fill(4)});assert.ok(transition.events.length);
 const unpaid=structuredClone(recipes.defiler);unpaid.units[0].upgradeNames=[];
 const b=table(unpaid);put(b.state,'actor',12,12);put(b.state,'marine',enemy.xInches,12);ready(b.state);phase(b.state,'combat');
 assert.ok(!b.match.enumerate(b.state).parameterDomains.some(row=>unwrap(row).weaponName==='Cancerous Bite'));
 const {matchesStarcraftTmgParameterizedPreviewActionV1:matches}=await import('../packages/client-domain/staged-ranged-preview-v1.mjs');
 const {hashStarcraftTmgContract:hash}=await import('../packages/authoritative-engine/referee-crypto-v1.mjs');
 let attack=instantiated.action;while(!attack.meleePlan)attack=attack.attackAction??attack.sourceAction;
 const declaration={actionType:'declare_melee_attack_before_target_reaction',executorId:'starcraft-tmg-melee-target-reaction-v1',pieceId:attack.pieceId,sideKey:attack.sideKey,phase:attack.phase,weaponName:attack.weaponName,targetId:'marine',targetUnitIds:['marine'],sourceAction:attack,sourceActionHash:hash(attack)};
 assert.ok(matches(declaration,raw,params));assert.ok(!matches({...declaration,targetId:'other'},raw,params));
 assert.ok(!matches(declaration,raw,{...params,allocations:[{targetUnitId:'marine',dice:0}]}));
 report(['C03','C04'],['实购 Cancerous Bite 能开房并提交近战，未购买无该武器','同一近战计划封装守方反应，错误目标和骰数拒绝']);
}else if(group==='firebat'){
 const {closeCombatAllocationBudgetV1:budget}=await import('../packages/product-composition/official-selected-roster-attack-allocation-contract-v1.mjs');
 const d=domains.find(row=>row.actionType==='firebat_flamer_fight');assert.ok(d);
 const raw=unwrap(d),c=raw.constraints;
 const actorId=c.declineCloseRanksFightingModelIds[0],dice=budget(c,'decline',actorId);
 const params={closeRanksMode:'decline',primaryTargetUnitId:enemy.id,attackerModelId:actorId,targetModelId:enemy.models[0].id,
   allocations:dice?[{targetUnitId:enemy.id,dice}]:[]};
 assert.throws(()=>match.instantiate(s,d,{...params,allocations:[{targetUnitId:enemy.id,dice:dice+c.declineCloseRanksEffectiveRateOfAttack}]}),/ALLOCATION/);
 assert.ok(match.instantiate(s,d,params).action);
 report(['C19'],['普通军表火蝠实际模板近战，网页预算送裁判可预览，加入替代模型的骰数被拒绝']);
}
}
