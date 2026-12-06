import {clone,hash} from '../skill-production/common.mjs';
const pick=(o,keys)=>Object.fromEntries(keys.filter(k=>o?.[k]!==undefined).map(k=>[k,clone(o[k])]));
// Explicit public fields only. No provider/session/private roster-storage data.
// Group repeated attributes, retaining each actual footprint including gaps.
export function compilePostgameEnvironmentFactsV1(state){
 const groups=new Map();
 for(const t of state.board?.terrain||[]){
  const properties=pick(t,['name','category','heightTier','blocksLos','providesCover','difficult','impassable','hazard','effectKeywords','terrainKind','size','standableHorizontalSurface','elevationSurface','blocksPlacement','isRemoved']);
  const key=hash(properties);if(!groups.has(key))groups.set(key,{properties,cells:[]});
  groups.get(key).cells.push(pick(t,['id','terrainId','footprint','xInches','yInches','rotationDegrees','openings','accessPoints']));
 }
 const records=new Set((state.pieces||[]).map(p=>p.officialUnitRecordKey));
 const select=(rows,fields)=>(rows||[]).filter(p=>records.has(p.recordKey)).map(p=>pick(p,fields));
 return {
  schemaVersion:'postgame_environment_facts_v1',authority:'saved_initial_native_state_not_strategy_recommendation',
  stateHash:hash(state),dataBinding:pick(state,['dataVersion','dataBundleHash','sourceRefreshPerformed','repositoryFallbackUsed']),
  coordinates:{units:'inches',footprintUnits:'milli_inches_when_named',origin:'bottom_left'},
  board:pick(state.board,['widthInches','heightInches','scenarioMapId','scenarioMapName','deploymentId','deploymentName','accessPoints','missionMarkers','missionMarkerControlGeometry','engagementGeometry']),
  terrainGroups:[...groups.values()],terrainCount:(state.board?.terrain||[]).length,
  deployment:clone(state.officialDeploymentGeometryBinding||null),
  pieces:(state.pieces||[]).map(p=>({...pick(p,['id','sideKey','name','officialUnitRecordKey','currentModels','maxModels','currentSupply','compositionKind','combatTags','selectedUpgradeNames','equipment','weaponChoices','isOnField','xInches','yInches']),
   models:(p.models||[]).map(m=>pick(m,['id','baseShape','baseWidthInches','baseDepthInches','baseRotationDegrees','elevation','supportTerrainIds','damage','remainingWounds','isOnField','isDestroyed','xInches','yInches']))})),
  unitProfiles:select(state.officialUnitCardSupplyDataBundle?.unitProfiles,['recordKey','unitName','name','factionTag','armySlotType','speed','supplyProfile','compositions','combatRange']),
  combatProfiles:select(state.officialCombatProfileBundle?.profiles,['recordKey','unitName','name','tags','armourThreshold','evadeThreshold','hitPoints','shield','squadProfile','combatWeapons']),
  weaponProfiles:select(state.officialAttackProfileCatalogueV2?.profiles,['recordKey','profileKey','weaponName','phase','range','rateOfAttack','hitThreshold','damage','surge','targetTags','effects','sourceTextHash']),
  selectedAbilities:(state.officialSelectedRosterAbilitySourceBundle?.routes||[]).map(r=>pick(r,['routeId','pieceId','sideKey','recordKey','abilityName','activationText','sourceDescription','cost','phase','effectKind','targetKind','routeStatus','sourceTextHash'])),
  selectedPassives:(state.officialSelectedRosterAbilitySourceBundle?.passiveBindings||[]).map(r=>pick(r,['pieceId','sideKey','recordKey','abilityName','sourceDescription','effectKind','sourceTextHash'])),
  limitations:['Initial state only; later state changes are in the Native timeline.','Profile catalogues can include unselected weapons; selected equipment and actual actions determine availability.','Geometry is input evidence, not a precomputed reachable-route or line-of-sight conclusion.'],
 };
}
