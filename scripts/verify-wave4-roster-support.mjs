import assert from 'node:assert/strict';
import {table,army,put,phase,ready,terrans} from './support/wave4-roster-support-ut.mjs';
import {projectOfficialContextualSupplyValueV1 as supply} from '../packages/rule-atoms/official-contextual-supply-projection-v1.mjs';
import {quoteOfficialSelectedUnitPsionicLinkV1 as discount} from '../packages/product-composition/official-match-lifecycle-family-adapter-v1.mjs';
import {isOfficialCurrentProductUnitOnCreepV1} from '../packages/product-composition/official-current-product-state-facts-v1.mjs';

const group=process.argv[2];
const report=(roots,checks)=>console.log(JSON.stringify({ok:true,roots,checks}));
const val=(state,pieceId,context)=>supply({state,pieceId,context}).effectiveSupply;
const unit=(s,id)=>s.pieces.find(p=>p.id===id);
function commander(s,id){
  const p=unit(s,id),base=p.currentSupply;
  for(const context of ['mission_marker_control','objective_completion','disengage_check'])assert.equal(val(s,id,context),base+1);
  assert.equal(val(s,id,'supply_pool_calculation'),base);
}
function ability(rt,s,id,name){
  const d=rt.enumerate(s).parameterDomains.find(d=>d.pieceId===id && d.abilityName===name);
  assert.ok(d,'expected '+name+' for '+id);
  return d;
}
function activate(rt,s,id,name,more={}){
  const d=ability(rt,s,id,name), pay=d.parameterSchema.paymentCardInstanceIds.enum[0];
  const params={activeUnitId:id,paymentCardInstanceIds:pay,...more};
  if(pay.length)assert.throws(()=>rt.instantiate(s,d,{...params,paymentCardInstanceIds:[]}));
  const {action}=rt.instantiate(s,d,params);
  return rt.apply(s,action);
}
if(!group||group==='omega'){
  const recipe=army('kerrigan_s_swarm',['malignant_creep'],[['k','kerrigan'],['raptor','kerrigan_swarm_raptor__zergling_']]);
  const {state:s,match}=table(recipe);
  put(s,'k',12,12);put(s,'marine',18,12);put(s,'raptor',10,6);ready(s);
  for(const name of ['Crushing Grip','Mutating Carapace']){
    const d=ability(match,s,'k',name);
    assert.deepEqual(d.parameterSchema.targetUnitId.enum,['marine']);
    const after=activate(match,s,'k',name,{targetUnitId:'marine'}).state;
    if(name==='Crushing Grip')assert.equal(unit(after,'marine').activatedPhases.movement,true);
    else assert.ok(unit(after,'k').officialAbilityEffects.some(e=>e.selectedEnemyPieceId==='marine'));
    const far=structuredClone(s);put(far,'marine',38,12);
    assert.ok(!match.enumerate(far).parameterDomains.some(d=>d.abilityName===name));
  }
  const phase2=structuredClone(s);phase(phase2,'assault');
  const leapt=activate(match,phase2,'raptor','Leap').state;
  assert.ok(unit(leapt,'raptor').officialAbilityEffects.some(e=>e.chargeDistanceModifier===2));
  const omega=ability(match,s,'k','Omega Network');
  assert.throws(()=>match.instantiate(s,omega,{activeUnitId:'k',paymentCardInstanceIds:[],xMilliInches:18000,yMilliInches:12000}));
  const next=structuredClone(activate(match,s,'k','Omega Network',{xMilliInches:35000,yMilliInches:18000}).state);
  const worm=next.pieces.find(p=>p.officialUnitRecordKey==='army_units:omega_worm');
  assert.ok(worm?.isStructure && worm.sizeCharacteristic>0);
  assert.ok(!match.enumerate(next).parameterDomains.some(d=>d.abilityName==='Omega Network' && d.actionType==='use_active_ability'));
  assert.ok(next.officialCharacteristicStatusFamilySourceBundle.definitionIds.includes('unit:omega_worm/detection-any-phase@1'));
  assert.ok(next.officialUnitLifecycleFamilySourceBundle.definitionIds.includes('unit:omega_worm/omega-network-any-phase@1'));
  assert.equal(val(next,worm.id,'mission_marker_control'),0);
  put(next,'k',30,18);
  assert.equal(isOfficialCurrentProductUnitOnCreepV1(next,unit(next,'k')),false);
  phase(next,'movement','player1',2);
  assert.equal(isOfficialCurrentProductUnitOnCreepV1(next,unit(next,'k')),true);
  report(['C26'],['Kerrigan targets, payment and effects','Raptor paid Leap +2','Omega summon, enemy exclusion, singleton, Size, Structure, Detection and deferred creep aura']);
}
if(!group||group==='terran'){
  const recipe=army('raynor_s_raiders',['engineering_bay'],[['jim','jim_raynor'],['medic','medic','Advanced Medic Facilities'],['raider','raynor_s_raider__marine_']]);
  const {state:s}=table(recipe);
  const jim=put(s,'jim',12,12),medic=put(s,'medic',16,12);put(s,'raider',12,18);ready(s);
  commander(s,jim.id);
  assert.equal(val(s,'medic','supply_pool_calculation'),0);assert.equal(val(s,'medic','mission_marker_control'),medic.currentSupply);
  unit(s,'raider').currentSupply=0;
  assert.equal(val(s,'raider','mission_marker_control'),1);assert.equal(val(s,'raider','objective_completion'),1);
  assert.equal(val(s,'raider','supply_pool_calculation'),0);assert.equal(val(s,'raider','disengage_check'),0);
  put(s,'jim',35,12);
  assert.equal(val(s,'raider','objective_completion'),0);
  const unpaid=structuredClone(recipe);unpaid.units[1].upgradeNames=[];
  const {state:b}=table(unpaid);const other=put(b,'medic',16,12);
  assert.ok(other.currentSupply>0);assert.equal(val(b,'medic','supply_pool_calculation'),other.currentSupply);
  report(['C13','C15','C29'],['Jim Commander, operative contexts','Medic pool vs marker, paid vs unpaid','Freedom Fighters 0 to 1, near/far, four contexts']);
}
if(!group||group==='protoss'){
  const {state:s}=table(army('templar_caste',[],[['tass','tassadar'],['templar','high_templar']]),army('khalai',['forge'],[['art','artanis']]));
  put(s,'tass',12,12);put(s,'art',20,12);ready(s);commander(s,'tass');commander(s,'art');
  report(['C13','C14'],['Tassadar and Artanis commanders on opposite sides, marker/objective/disengage vs pool']);
}
if(!group||group==='queen'||group==='zagara'){
  for(const id of (group?[group]:['queen','zagara'])){
    const recipe=id==='queen'?army('zerg_swarm',['accelerating_creep'],[[id,id,'Domineering Presence'],['brood','zergling']])
      :army('zagara_s_swarm',['reactive_creep'],[[id,id],['brood','zergling']]);
    const {state:s,match}=table(recipe);put(s,id,12,12);const brood=put(s,'brood',17.2,12);ready(s);
    if(id==='zagara')commander(s,id);
    const request={pieceId:id,sideKey:'player1',resourceType:'BM',printedResourceCost:1};
    const near=brood.models.map(m=>m.xInches);
    for(const m of brood.models)m.xInches+=20;
    for(let i=0;i<5;i++)brood.models[i].xInches=near[i];
    assert.equal(discount(s,request),null);
    brood.models[5].xInches=near[5];assert.equal(discount(s,request)?.effectiveResourceCost,0);
    if(id==='queen'){
      const d=ability(match,s,id,'Domineering Presence');
      assert.ok(d.parameterSchema.targetUnitId.enum.includes('brood'));
      const after=activate(match,s,id,'Domineering Presence',{targetUnitId:'brood'}).state;
      assert.equal(val(after,'brood','mission_marker_control'),brood.currentSupply+1);
      assert.equal(val(after,'brood','supply_pool_calculation'),brood.currentSupply);
      assert.equal(discount(after,request),null);
    }else assert.equal(discount(s,request,{consume:true}).effectiveResourceCost,0);
    discount(s,request,{consume:true});assert.equal(discount(s,request),null);
    phase(s,'movement','player1',2);assert.equal(discount(s,request)?.effectiveResourceCost,0);
    report(id==='queen'?['C23','C28']:['C13','C22'],[id+' six vs seven models, payment, once per round and refresh',id==='queen'?'Domineering marker bonus vs pool':'Zagara Commander']);
  }
}
