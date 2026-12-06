import {readDefenderCasualtySelection} from './defender-casualty-v1.mjs';
import {WRATH} from '../source-data/official-alarak-source-v1.mjs';
import assert from 'node:assert/strict';
import {isDeepStrictEqual} from 'node:util';
import {hashStarcraftTmgContract as hash} from '../authoritative-engine/referee-crypto-v1.mjs';
import {createMovementRelationProjector,MOVEMENT_CANDIDATES} from './movement-relations-v1.mjs';
import {OFFICIAL_ROACHLING_INFESTATION_DEFINITION_ID} from '../source-data/official-summon-data-bundle-v1.mjs';
import {PLAYER_ENCODER} from './player-knowledge-v2.mjs';
import {FRIENDLY_UNIT_ENCODER,projectFriendlyUnit} from './friendly-unit-projection-v5.mjs';
import {PAYMENT_ENCODER,isReviewedDamageDefinition,projectDamagePayment} from './friendly-damage-payment-v6.mjs';
import {readPrecisionPool,visiblePrecisionSelection} from './ranged-precision-v1.mjs';
import {validateOfficialDisplacementChoicesV1} from '../rule-atoms/official-token-displacement-geometry-v1.mjs';

// Signed feature hashing gives the existing MLP a fixed width for variable size armies.
// Index arrays preserve model/weapon/terrain relationships. Null, empty and zero are distinct.
export function featureVector(value, width) {
  const out = Array(width).fill(0);
  function add(name, value) {
    let h = 2166136261;
    for(let i=0;i<name.length;i++) h=Math.imul(h ^ name.charCodeAt(i),16777619);
    out[(h>>>1)%width] += h&1 ? value : -value;
  }
  function walk(row, path) {
    if (Array.isArray(row)) {
      add(path+'.length',1+Math.log1p(row.length));
      row.forEach((item,i)=>walk(item,path+'['+i+']'));
    } else if(row!==null && typeof row==='object') {
      for(const key of Object.keys(row).sort()) walk(row[key],path+'.'+key);
    } else if (typeof row==='number') {
      assert.ok(Number.isFinite(row)); add(path+'.number',1); add(path+'.value',Math.sign(row)*Math.log1p(Math.abs(row)));
    } else add(path+'='+String(row),1);
  }
  walk(value,''); return out.map(x=>Math.asinh(x));
}
const refKeys = new Set(('activeUnitId unitId pieceId sourcePieceId targetUnitId surgeTargetUnitId criticalTargetUnitId targetPieceId targetId friendlyDamagePayment leadingModelId modelId casualtyModelIds paymentCardInstanceIds attackerModelIds cardInstanceId targetUnitIds targetModelIds targetContactModelId entrySegmentId supportTerrainIds markerId tokenId').split(' '));
const numericKeys = new Set(('dice convertedFailedArmourDieIndices convertedFailedDieIndices convertedFailedEvadeDieIndices xMilliInches yMilliInches rotationDegrees entryAlongEdgeMilliInches').split(' '));
const submittedEnums={
  outcome:['success','failure'],
  kind:['distance_shortfall','declared_target_spread','occupied_cross_section_distance_shortfall'],
  choice:['place','skip'],
  attackMode:['bombard'],
  closeRanksMode:['decline','move'],
};
const containerKeys = new Set(['path','placements','parameters','finalModelPositions','coordinate','placementPlan','targets','failureProof','allocations']);
function chosenParameters(parameters,refs) {
  const result={};
  for(const [key,value] of Object.entries(parameters??{})) {
    if(refKeys.has(key)) {
      const visible=id=>{assert.ok(refs.has(id),'unbound player-visible action reference: '+key);return refs.get(id);};
      result[key]=Array.isArray(value)?value.map(visible):visible(value);
    } else if(Object.hasOwn(submittedEnums,key)) {
      assert.ok(submittedEnums[key].includes(value),'unreviewed player choice: '+key);result[key]=value;
    } else if(key==='elevation') {
      assert.ok(['ground','ground_level','mid','high','elevated','elevated_level','high_ground'].includes(value),'unknown spatial elevation');
      result[key]=value;
    } else if(numericKeys.has(key)) {
      assert.ok((Array.isArray(value)?value:[value]).every(Number.isFinite));result[key]=value;
    } else if(containerKeys.has(key)) result[key]=Array.isArray(value)?value.map(v=>chosenParameters(v,refs)):chosenParameters(value,refs);
    else throw Error('PPO_ACTION_PARAMETER_VISIBILITY_UNREVIEWED:'+key);
  }
  return result;
}
function encodeSubmittedParameters(candidate,refs,native,seat,knowledge) {
  const parameters=candidate.proposal.parameters;
  if([FRIENDLY_UNIT_ENCODER,PAYMENT_ENCODER].includes(knowledge?.encoderVersion) && Object.hasOwn(parameters??{},'friendlyUnitId')) {
    const friendlyUnitId=projectFriendlyUnit(candidate,native,knowledge,seat);
    const {friendlyUnitId:raw,...rest}=parameters;
    return {...chosenParameters(rest,refs),friendlyUnitId};
  }
  if(knowledge?.encoderVersion===PAYMENT_ENCODER && isReviewedDamageDefinition(native)) {
    const friendlyDamagePayment=projectDamagePayment(candidate,native,knowledge,seat);
    const {friendlyDamagePayment:raw,...rest}=parameters;
    return {...chosenParameters(rest,refs),friendlyDamagePayment};
  }
  if(native?.actionType==='deploy' && parameters?.tokenDisplacements!==undefined) {
    const schema=native.parameterSchema.tokenDisplacements;
    assert.equal(native.sideKey,seat);assert.equal(schema?.controller,'moving_leading_model_controller');
    assert.ok(refs.get(native.pieceId)?.startsWith('self/unit/'));
    const {tokenDisplacements,...core}=parameters;
    const visible=validateOfficialDisplacementChoicesV1(tokenDisplacements).map(({tokenId,coordinate})=>{
      const token=refs.get(tokenId);
      assert.ok(token?.startsWith('board/token/'),'displaced token must be visible to the acting seat');
      return {tokenId:token,coordinate};
    });
    return {...chosenParameters(core,refs),tokenDisplacements:visible};
  }
  if (native?.parameterKind==='official_blast_template_declaration_v1' && native.actionType==='blast_template_attack') {
    assert.ok(native.sideKey===seat && refs.get(native.pieceId)?.startsWith('self/unit/'));
    const {primaryTargetUnitId,primaryTargetModelId,spotterModelId,templateCenter,batchOrderUnitIds,...rest}=parameters;
    assert.deepEqual(Object.keys(rest),[]);
    const option=native.constraints.targets.find(t=>t.unitId===primaryTargetUnitId && t.modelId===primaryTargetModelId
      && t.spotterModelId===spotterModelId);
    assert.ok(option,'blast template requires a native target and spotter combination');
    const unit=refs.get(primaryTargetUnitId),model=refs.get(primaryTargetModelId);
    assert.ok(unit?.startsWith('opponent/unit/') && model?.startsWith(unit+'/model/'),'blast template target must be a visible opposing model');
    assert.deepEqual(Object.keys(templateCenter).sort(),['xInches','yInches']);
    const milli=inches=>{
      const value=Math.round(inches*1000);
      assert.ok(Number.isSafeInteger(value) && value/1000===inches,'template center must be a canonical coordinate');
      return value;
    };
    const encoded={primaryTargetUnitId:unit,primaryTargetModelId:model,
      templateCenter:{xMilliInches:milli(templateCenter.xInches),yMilliInches:milli(templateCenter.yInches)}};
    if(spotterModelId!==undefined){
      const spotter=refs.get(spotterModelId);
      assert.ok(spotter?.startsWith('self/unit/') && spotter.includes('/model/'),'template spotter must be a visible friendly model');
      encoded.spotterModelId=spotter;
    }
    if(batchOrderUnitIds!==undefined){
      assert.ok(Array.isArray(batchOrderUnitIds) && batchOrderUnitIds.length>0 && new Set(batchOrderUnitIds).size===batchOrderUnitIds.length);
      encoded.batchOrderUnitIds=batchOrderUnitIds.map(id=>{
        const ref=refs.get(id);
        assert.ok(/^(self|opponent)\/unit\/\d+$/.test(ref),'template batch must refer to a visible unit');
        return ref;
      });
    }
    return encoded;
  }
  if (native?.parameterKind==='official_ranged_attack_declaration_v1' && native.actionType==='declare_ranged_attack') {
    assert.equal(native.sideKey,seat);
    assert.ok(refs.get(native.pieceId)?.startsWith('self/unit/'),'ranged declaration must belong to the acting unit');
    assert.deepEqual(Object.keys(parameters).sort(),[...native.parameterSchema.required].sort());
    const {reactionAbilityName,paymentCardInstanceIds}=parameters;
    assert.ok(native.parameterSchema.reactionAbilityName.enum.includes(reactionAbilityName));
    assert.ok(native.constraints.choices.some(row=>row.reactionAbilityName===reactionAbilityName
      && isDeepStrictEqual(row.paymentCardInstanceIds,paymentCardInstanceIds)),
      'ranged declaration requires an available ability and its matching payment');
    if (paymentCardInstanceIds===undefined) return {reactionAbilityName};
    const payments=paymentCardInstanceIds.map(id=>{
      const label=refs.get(id);
      assert.ok(label?.startsWith('self/card/'),'ranged declaration payment must be a visible card of the acting player');
      return label;
    });
    return {reactionAbilityName,paymentCardInstanceIds:payments};
  }
  const precision = readPrecisionPool(native,seat);
  if (precision) return visiblePrecisionSelection(precision,parameters);
  const selected = readDefenderCasualtySelection(native, parameters, seat);
  if (selected) {
    const target = refs.get(native.pieceId);
    assert.ok(target?.startsWith('self/unit/'), 'casualties must belong to the defending unit');
    const models = selected.casualtyModelIds.map(id => {
      const model = refs.get(id);
      assert.ok(model?.startsWith(target + '/model/'), 'casualty must reference a visible model of the defending unit');
      return model;
    });
    // Some engaged units must remove casualties in a specific order.
    const ordered = native.constraints.selectionContract.orderedRemovalRequired;
    return ordered ? {casualtyRemovalOrder: models} : {casualtyModelIds: models};
  }
  if(native?.definitionId===WRATH && native.actionType==='resolve_relocation_ability' && native.effectKind==='grant_run') {
    assert.equal(native.sideKey,seat);
    assert.deepEqual(Object.keys(parameters),['friendlyDamagePayment']);
    const payment=parameters.friendlyDamagePayment;
    assert.ok(native.parameterSchema.friendlyDamagePayment.enum.includes(payment));
    const [donorId,...modelIds]=payment.split(' / ');
    const donor=refs.get(donorId),casualties=modelIds.map(id=>refs.get(id));
    assert.ok(donor?.startsWith('self/unit/') && casualties.every(ref=>ref?.startsWith(donor+'/model/')),
      'payment must use an eligible visible friendly unit and its models');
    return {friendlyDamagePayment:{donor,casualties}};
  }
  if(native?.actionType!=='resolve_unit_lifecycle_ability')return chosenParameters(parameters,refs);
  if(native.definitionId==='card:cocoon/spawn-larva-any@1' && native.effectKind==='respawn_models') {
    const actor=refs.get(native.pieceId),schema=native.parameterSchema;
    assert.ok(native.sideKey===seat && actor?.startsWith('self/unit/') && parameters.activeUnitId===native.pieceId);
    const {placementPlan,...rest}=parameters;
    assert.deepEqual(Object.keys(placementPlan).sort(),['leadingModelId','placements']);
    const allowed=schema.placementPlan.properties;
    const modelFields=allowed.placements.items.properties;
    const resolveModel=(id,field)=>{
      const ref=refs.get(id);
      assert.ok(field.enum.includes(id) && ref?.startsWith(actor+'/model/'),'respawn requires a visible model of the acting unit');
      return ref;
    };
    return {...chosenParameters(rest,refs),placementPlan:{
      leadingModelId:resolveModel(placementPlan.leadingModelId,allowed.leadingModelId),
      placements:placementPlan.placements.map(({contactModelId,modelId,...point})=>({
        ...chosenParameters(point,refs),modelId:resolveModel(modelId,modelFields.modelId),
        contactModelId:resolveModel(contactModelId,modelFields.contactModelId)}))}};
  }
  const summon=native.definitionId===OFFICIAL_ROACHLING_INFESTATION_DEFINITION_ID && native.effectKind==='summon_unit';
  const morph=native.definitionId==='card:cocoon/ravager-morph-any@1' && native.effectKind==='morph_model';
  if(!summon && !morph)return chosenParameters(parameters,refs);
  const actor=refs.get(native.pieceId);
  assert.ok(native.sideKey===seat && actor?.startsWith('self/unit/') && parameters.activeUnitId===native.pieceId,
    'lifecycle choice must belong to the acting player');
  const anchorKey=summon?'parentContactModelId':'sourceModelId';
  const anchor=refs.get(parameters[anchorKey]);
  assert.ok(native.parameterSchema[anchorKey].enum.includes(parameters[anchorKey]) && anchor?.startsWith(actor+'/model/'),
    'lifecycle anchor must be an eligible visible model of the acting unit');
  const {[anchorKey]:anchorId,placementPlan,...other}=parameters;
  const result={...chosenParameters(other,refs),[anchorKey]:anchor};
  if(morph){assert.equal(placementPlan,undefined);return result;}
  // These models are being created. Resolve only the model fields of THIS
  // placement plan against its Rules-declared slots, never against hidden IDs.
  const ids=native.constraints.summonPlacement.modelIds;
  assert.equal(native.constraints.createdUnitRecordKey,'army_units:roachling');
  assert.ok(Array.isArray(ids) && ids.length>0 && new Set(ids).size===ids.length);
  assert.deepEqual(Object.keys(placementPlan).sort(),['leadingModelId','placements']);
  const slots=new Map(ids.map((id,index)=>[id,'self/summon/roachling/model/'+index]));
  const placedIds=placementPlan.placements.map(p=>p.modelId);
  assert.deepEqual([...placedIds].sort(),[...ids].sort());
  assert.ok(slots.has(placementPlan.leadingModelId));
  result.placementPlan={leadingModelId:slots.get(placementPlan.leadingModelId),
    placements:placementPlan.placements.map(({modelId,...point})=>{
      assert.ok(Object.keys(point).every(k=>['xMilliInches','yMilliInches','rotationDegrees'].includes(k)));
      return {modelId:slots.get(modelId),...chosenParameters(point,refs)};
    })};
  return result;
}

export function encodeKnowledgeDecision({roomProjection, legalSpace, candidates, freeze, knowledge, onMovementOption, onVisibleContext, onVisibleChoice}) {
  const seat=roomProjection.viewer.seatKey;
  assert.equal(legalSpace.sideKey,seat);
  assert.equal(knowledge.seat,seat);
  assert.equal(knowledge.revision,roomProjection.room.stateRevision);
  assert.equal(knowledge.stateHash,roomProjection.room.stateHash);
  assert.equal(legalSpace.revision,knowledge.revision);
  assert.equal(legalSpace.stateHash,knowledge.stateHash);
  assert.equal(freeze.datasetHash,knowledge.datasetHash);
  assert.ok(candidates.length);
  const {observation,refs}=knowledge;
  const {board, ...facts}=observation;
  // Existing non-combat frames retain their context when no pool has been rolled.
  facts.board=undefined;
  if (freeze.candidateVersion===MOVEMENT_CANDIDATES) {
    const domain=legalSpace.parameterDomains?.find(d=>d.actionType==='choose_ranged_precision_hits');
    if (domain) {
      const native=domain.constraints?.delegateDomain??domain, actor=refs.get(native.pieceId);
      assert.ok(actor?.startsWith('self/unit/'));
      facts.rolledPrecision={actor,...readPrecisionPool(native,seat)};
    }
  }
  const armour=(legalSpace.parameterDomains??[]).filter(d=>d.actionType==='choose_automatic_hits_tough_armour')
    .map(d=>d.constraints?.armourFacts);
  if(armour.length) facts.rolledArmour=armour.map(pool=>{
    assert.ok(Array.isArray(pool?.armourRolls) && pool.armourRolls.every(n=>Number.isInteger(n)&&n>=1&&n<=6));
    return {rolls:pool.armourRolls, threshold:pool.armourThreshold, saves:pool.originalSaves,
      tough:pool.toughValue, failed:pool.failedDieIndices, maximumConversions:pool.maximumConvertedDice};
  });
  if(Object.hasOwn(board,'entryEdges')) {
    if(knowledge.ownHighlordRunUnitId){
      const run=(legalSpace.parameterDomains??[]).map(d=>d.constraints?.delegateDomain??d)
        .find(d=>d.actionType==='run' && d.pieceId===knowledge.ownHighlordRunUnitId && d.sideKey===seat);
      if(run){
        const unit=refs.get(run.pieceId),maxDistanceMilliInches=run.constraints.maxDistanceMilliInches;
        assert.ok(unit?.startsWith('self/unit/') && Number.isSafeInteger(maxDistanceMilliInches) && maxDistanceMilliInches>=0);
        facts.highlordRun={unit,maxDistanceMilliInches};
      }
    }
    const charge=(legalSpace.parameterDomains??[]).map(d=>d.constraints?.delegateDomain??d)
      .find(d=>d.parameterKind==='official_selected_roster_charge_resolution_v1');
    if(charge) {
      const {leadingModelId,declaredTargets,chargeRoll,maxDistanceMilliInches}=charge.constraints;
      assert.ok(Number.isInteger(chargeRoll) && chargeRoll>=1);
      assert.ok(Number.isSafeInteger(maxDistanceMilliInches) && maxDistanceMilliInches>=0);
      facts.rolledCharge={...chosenParameters({leadingModelId,targets:declaredTargets},refs),chargeRoll,maxDistanceMilliInches};
    }
  }
  onVisibleContext?.(facts);
  const global=featureVector(facts,1024);
  // Terrain occupies many more rows than the armies. Give the board its own channels.
  global.push(...featureVector(board,1024));
  const parameterDomainsById=new Map();
  const movementDomains=new Map();
  if(freeze.candidateVersion===MOVEMENT_CANDIDATES)for(const domain of legalSpace.parameterDomains??[]) {
    const native=domain.constraints?.delegateDomain??domain;
    parameterDomainsById.set(domain.domainId,native);
    if(['move','run'].includes(domain.actionType) && native.constraints?.modelProfiles)
      movementDomains.set(domain.domainId,native);
  }
  const movement=movementDomains.size?createMovementRelationProjector(knowledge):null;
  const rows=candidates.map((candidate,index)=>{
    const a=candidate.semantic;
    const entity=id=>{if(!id)return null;assert.ok(refs.has(id),'action refers to an undisclosed entity');return refs.get(id);};
    const domain=movementDomains.get(candidate.proposal.domainId);
    const relationships=domain?movement.candidate(a.pieceId,candidate.proposal.parameters,domain.constraints.maxDistanceMilliInches):null;
    if(relationships)onMovementOption?.({index,key:candidate.key,relationships});
    const visibleChoice={...(relationships?{movement:{distances:relationships.distances,
      modelObjectives:relationships.models.map(m=>({ref:m.ref,objectives:m.objectives})),
      spreadAfterMilliInches:relationships.spreadAfterMilliInches,spreadBeforeMilliInches:relationships.spreadBeforeMilliInches,
      speedBudgetMilliInches:relationships.speedBudgetMilliInches,travelledMilliInches:relationships.travelledMilliInches}}:{}),
      type:a.actionType, actor:entity(a.pieceId),target:entity(a.targetId),
      weapon:a.weaponName??null,ability:a.definitionId??null,
      ...(a.sourceCardId?{sourceCard:entity(a.sourceCardId)}:{}),
      first:a.chosenFirstActorSideKey?(seat===a.chosenFirstActorSideKey?'self':'opponent'):null,
      parameters:encodeSubmittedParameters(candidate,refs,parameterDomainsById.get(candidate.proposal.domainId),seat,knowledge)};
    onVisibleChoice?.(visibleChoice,candidate.key);
    const features=featureVector(visibleChoice,256);
    return {key:candidate.key,features};
  });
  return {encoderVersion:knowledge.encoderVersion??PLAYER_ENCODER,freezeHash:hash(freeze),global,candidates:rows};
}
