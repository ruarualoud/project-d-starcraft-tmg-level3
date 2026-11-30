import {createWave4TurretRoundScene} from './wave4-turret-round-v1.mjs';
import {createOfficialReleaseRosterStateV2} from '../../packages/product-composition/official-release-roster-state-v2.mjs';
import {declareWave3EngineeringCoherencyV1} from './wave3-room-boundary-fixture-v1.mjs';
import {OFFICIAL_FIREBAT_STIMPACK_ID,OFFICIAL_INCINERATOR_GAUNTLETS_ID} from '../../packages/source-data/official-firebat-source-v1.mjs';
import {createOfficialAbilityEffectIrCatalogueV1} from '../../packages/source-data/official-ability-effect-ir-v1.mjs';
import {createOfficialProtossSupportBundleV2} from '../../packages/product-composition/official-protoss-unique-family-adapter-v1.mjs';
import {bindWave4TokenBoard} from './wave4-token-board-v1.mjs';
export function createWave4FirebatScene(inputs,{kind='ranged',stimpack=true,compositionKind='small',upgrades=[],fireWallPlacement=false,
  opponentRecordKey='marine',opponentFaction='terran_armed_forces',opponentCards=['armory'],opponentUpgrades=[],opponentCompositionKind='small',opponentAnchorRecordKey,opponentStartsInReserves=false,alliedRecordKey,
  relocationDefinitionIds,meleeModifierDefinitionIds,protossSupportDefinitionIds,unitLifecycleDefinitionIds,
  extraSourceDefinitionIds=[],reactionDefinitionIds,beforeCasualtyPolicyVersion,opponentCharacteristicDefinitionIds=[],opponentCoherencyRangeMilliInches,
  battlefieldModifierDefinitionIds,includeImpactAllocation=false,includeBeforeCasualtyBatch=Boolean(reactionDefinitionIds)}={}){
  if(!['ranged','melee'].includes(kind))throw Error('FIREBAT_SCENE_KIND_INVALID');
  const template=createWave4TurretRoundScene(inputs),ids=[OFFICIAL_FIREBAT_STIMPACK_ID,...opponentCharacteristicDefinitionIds];
  if(fireWallPlacement)ids.push(OFFICIAL_INCINERATOR_GAUNTLETS_ID);
  const sourceDefinitionIds=[...ids,...extraSourceDefinitionIds,...(meleeModifierDefinitionIds||[]),...(relocationDefinitionIds||[]),...(protossSupportDefinitionIds||[]),
    ...(unitLifecycleDefinitionIds||[]),...(reactionDefinitionIds||[]),...(battlefieldModifierDefinitionIds||[])];
  const unit=(id,key)=>({unitInstanceId:id,recordKey:'army_units:'+key,
    compositionKind:key==='firebat'?compositionKind:id==='enemy'?opponentCompositionKind:'small',upgrades:key==='firebat'?upgrades:opponentUpgrades});
  const built=createOfficialReleaseRosterStateV2({context:inputs.context,sourceDefinitionIds,meleeModifierDefinitionIds,
    characteristicDefinitionIds:ids,relocationDefinitionIds,unitLifecycleDefinitionIds,battlefieldModifierDefinitionIds,
    includeAbilitySourcePhases:true,includeCharacteristicConsumers:true,canonicalResourceTypes:true,
    ...(reactionDefinitionIds?{reactionDefinitionIds,includeBeforeCasualtyBatch,beforeCasualtyPolicyVersion}:{}),
    includeMelee:true,includeImpactAllocation,candidatesBySide:{player1:{sideKey:'player1',scaleId:'Standard',mineralBudget:2000,
      factionRecordKey:'tactical_cards:terran_armed_forces',tacticalCardRecordKeys:['tactical_cards:armory'],units:[unit('firebat','firebat'),...(alliedRecordKey?[unit('ally',alliedRecordKey)]:[])]},
      player2:{sideKey:'player2',scaleId:'Standard',mineralBudget:2000,factionRecordKey:'tactical_cards:'+opponentFaction,
        tacticalCardRecordKeys:opponentCards.map(id=>'tactical_cards:'+id),units:[unit('enemy',opponentRecordKey),...(opponentAnchorRecordKey?[unit('anchor',opponentAnchorRecordKey)]:[])]}}});
  const keys=['round','firstPassSideByPhase','scores','gameOver','terminal','engagementScale','armyBuildingEngagementScale',
    'board','officialModelGapTransitPolicy','officialMissionRuntimeDescriptor','officialMissionSupplyProfile','supplyLossLedger',
    'officialMissionRuntimeState','officialMissionDeploymentDraftDataBundle','officialMissionEffectCatalogue'];
  const state={...Object.fromEntries(keys.map(k=>[k,structuredClone(template.state[k])])),...built.state,
    phase:'start_of_round',stage:'mission_start_of_round',activeSideKey:'player1',firstPlayerSideKey:'player1',phaseFirstActorByRound:{},log:[]};
  if (protossSupportDefinitionIds?.length) {
    const catalogue = createOfficialAbilityEffectIrCatalogueV1({dataset:inputs.context.dataset,
      identityCatalogue: inputs.context.resources.abilityIdentities, sourcePhasePolicy:state.officialAbilitySourcePhasePolicy, sourceDefinitionIds});
    state.officialProtossUniqueFamilySourceBundle = createOfficialProtossSupportBundleV2(catalogue, protossSupportDefinitionIds);
  }
  for(const p of state.pieces){
    if(p.id==='enemy'&&opponentStartsInReserves)continue;
    Object.assign(p,{isOnField:true,isInReserves:false,deploymentStatus:'deployed',leadingModelId:p.models[0].id});
    const x=p.id==='firebat'?12:p.id==='ally'?34:p.id==='anchor'?4:kind==='melee'?15.5:21;
    p.models.forEach((m,i)=>{const wide=p.id==='firebat'&&p.models.length===6,slot=wide?[1,0,2,3,4,5][i]:i,columns=wide?3:2;
      Object.assign(m,{isOnField:true,elevation:'ground_level',
        xInches:x+(slot%columns)*(m.baseWidthInches+0.05),yInches:(p.id==='anchor'?19:12)+Math.floor(slot/columns)*(m.baseDepthInches+0.05)});});
  }
  declareWave3EngineeringCoherencyV1(state,{planIdPrefix:'wave4-firebat-'+kind,
    coherencyRangeForPiece:piece=>piece.id==='enemy'?opponentCoherencyRangeMilliInches:undefined});
  if(fireWallPlacement)bindWave4TokenBoard(inputs,state);
  return{state,sourceDefinitionIds,characteristicRuntimeDefinitionIds:ids,roundControl:true,
    roundDefinitionIds:reactionDefinitionIds||battlefieldModifierDefinitionIds?sourceDefinitionIds:ids,
    runtimeOptions:{includeRanged:true,includeMelee:true,includePrecisionChoices:true,includeArmourChoices:true,includeReleasePhaseControl:true,
      ...(fireWallPlacement?{includeFireWallPlacementOnly:true}:{})},
    scenario:{kind:'wave4_firebat_'+kind,stimpack,declaredEngineeringPositions:true,officialFirebatRoundBaseMm:40,
      flamerSubstitutionIncluded:false,fireWallIncluded:false,...(fireWallPlacement?{fireWallPlacementOnly:true}:{}),fullMatchAdmission:false}};
}
