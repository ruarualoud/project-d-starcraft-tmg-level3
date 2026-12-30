import assert from 'node:assert/strict'
import {freezeArmyBuilderReleaseValueV2} from '../../build/showcase-launch-20261227-Cr9RPs/flow17/packages/source-data/official-army-builder-release-bundle-v2.mjs'
import {fileURLToPath} from 'node:url'
import {loadWave4V31FrozenReleaseV1} from '../../build/showcase-launch-20261227-Cr9RPs/flow17/scripts/support/wave4-v31-frozen-release-v1.mjs'
import {manualArmyRecipeV1} from '../../build/showcase-launch-20261227-Cr9RPs/flow17/scripts/support/starcraft-product-room-host-v1.mjs'
import {createWave4PvpScopedTableV1, WAVE4_ALARAK_SCOPE} from '../../build/showcase-launch-20261227-Cr9RPs/flow17/scripts/support/wave4-pvp-scoped-table-v1.mjs'
import {newAi} from '../../build/showcase-launch-20261227-Cr9RPs/flow17/scripts/support/pd-rooms.mjs'
import {projectOfficialProductCatalogueV1} from '../../build/showcase-launch-20261227-Cr9RPs/flow17/packages/source-data/official-product-catalogue-projection-v1.mjs'
import {WAVE4_NATIVE_INFESTED_RECORDS} from '../../build/showcase-launch-20261227-Cr9RPs/flow17/packages/source-data/wave4-player-source-rulings-v1.mjs'
import {loadWave3HumanMatchSetupsV1,wave3HumanMapConfiguration} from '../../build/showcase-launch-20261227-Cr9RPs/flow17/packages/product-composition/wave3-human-match-v1.mjs'
import {createOfficialPremadeMapConfiguratorV1} from '../../build/showcase-launch-20261227-Cr9RPs/flow17/packages/product-composition/official-premade-map-configurator-v1.mjs'
import {prepareOfficialSkirmish500EngineeringOpeningV1} from '../../build/showcase-launch-20261227-Cr9RPs/flow17/packages/product-composition/official-skirmish-500-room-factory-v1.mjs'
import {buildOfficialRoomArmyAuditV1, prepareOfficialStandardEngineeringOpeningV1,
  OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY} from '../../build/showcase-launch-20261227-Cr9RPs/flow17/packages/product-composition/official-standard-room-factory-v1.mjs'

export const root=fileURLToPath(new URL('../../build/showcase-launch-20261227-Cr9RPs/flow17/',import.meta.url))
export const keyId=key=>key.split(':')[1]
const budgetPolicy=setup=>setup.scale==='Standard'?{armySpendPolicy:OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY}:{}

export async function openProduct(){
  const inputs=await loadWave4V31FrozenReleaseV1(root)
  const {context,dataset,snapshot}=inputs
  // The frozen runtime was deserialized from JSON. Restore immutability so
  // the official verifier can reuse the same fully checked static catalogue.
  const builder=freezeArmyBuilderReleaseValueV2(context.resources.armyBuilder)
  const scope=new Set(builder.catalogueSelection.selectedRecordKeys)
  const sourceHash=context.manifest.manifestHash
  const cat=projectOfficialProductCatalogueV1({dataset,snapshot,sourceBinding:{releaseSourceHash:sourceHash}})
  cat.cards=cat.cards.filter(c=>scope.has('tactical_cards:'+c.id))
  cat.units=cat.units.filter(u=>scope.has('army_units:'+u.id))
  for(const unit of cat.units){
    if(inputs.sourceAdmission && Object.hasOwn(WAVE4_NATIVE_INFESTED_RECORDS,'army_units:'+unit.id))
      for(const upgrade of unit.upgrades)upgrade.activation=upgrade.activation.replace(/Command Points?/gi,'Biomass')
    if(unit.id==='alarak')unit.upgrades.find(u=>u.name==='Bane Blades').phase='Combat Phase'
  }
  const base=await loadWave3HumanMatchSetupsV1(root)
  const setups=['Skirmish','Standard'].map(scale=>{
    const {minerals,seedId,deploymentRecordKey,deployment}=base.find(s=>s.scale===scale)
    const missionRecordKey='faction_cards:mission_hold_position'+(scale==='Skirmish'?'__skirmish_':'')
    return {id:'wave4-engineering-'+scale.toLowerCase(),scale,minerals,seedId,deploymentRecordKey,deployment,
      missionRecordKey,sourceHash,officialDatasetHash:dataset.datasetHash,releaseSelection:{abilityScope:WAVE4_ALARAK_SCOPE}}
  })
  assert.deepEqual(setups.map(s=>s.minerals),[500,2000])
  function audit(army,setup,side='player2',releaseContext=context){
    assert.equal(army.officialDatasetHash,dataset.datasetHash,'PRODUCT_ROSTER_SELECTION_SOURCE_MISMATCH')
    const recipe=manualArmyRecipeV1(army,cat,side,setup.minerals,{savedUpgradeNames:true})
    const {armyResourceBudgetResult:result}=buildOfficialRoomArmyAuditV1(builder,side,recipe,{
      dataset,releaseContext,scaleId:setup.scale,mineralBudget:setup.minerals,...budgetPolicy(setup)})
    return {recipe,minerals:result.mineralSpent,gas:result.vespeneSpent,race:result.factionCard.raceTag}
  }
  // Exercise the server's public newAi selector without creating a persistent room or seats.
  async function opening(setup,army,seedId=setup.seedId,publicControl){
    const samples=[]
    const record=await newAi({
      request:{body:{setupId:setup.id,matchMode:'user_vs_agent',...(publicControl?{army:publicControl}:{ownPreset:'pd-0'}),
        ...(army?{opponentArmy:army}:{opponentPreset:'pd-1'})}},
      setupFor:id=>setups.find(s=>s.id===id),catalogueFor:()=>cat,
      compileArmy:(_id,side,{army},setup)=>{samples.push(army);return audit(army,setup,side)},
      withRoom:(_id,_open,record)=>record
    })
    const {recipes,abilityScope,playerRepairs,rosterImpactRoutes,rosterSourceVersion}=record
    const {missionRecordKey,deploymentRecordKey}=setup
    const prepare=setup.scale==='Skirmish'?prepareOfficialSkirmish500EngineeringOpeningV1:prepareOfficialStandardEngineeringOpeningV1
    const opening=prepare({releaseContext:context,dataset,snapshot,roomId:'product-wave4-pvp-luna-offline',
      recipes,mapConfiguration:wave3HumanMapConfiguration({seedId}),missionRecordKey,deploymentRecordKey,...budgetPolicy(setup)})
    const candidates=Object.entries(recipes).map(([sideKey,recipe])=>({...recipe,sideKey,
      scaleId:setup.scale,mineralBudget:setup.minerals,
      units:recipe.units.map(({upgradeNames,...u})=>({...u,upgrades:upgradeNames.map(upgradeName=>({upgradeName}))}))}))
    createWave4PvpScopedTableV1({inputs,opening,candidates,abilityScope,legacyVirusBinding:false,
      playerRepairs,rosterImpactRoutes,rosterSourceVersion})
    return samples
  }
  return {builder,cat,setups,audit,opening,release:{dataset,snapshot,releaseContext:context}}
}

const mapFactsBySeed=new Map()
export function mapFacts(seedId){
  if(mapFactsBySeed.has(seedId))return mapFactsBySeed.get(seedId)
  const map=createOfficialPremadeMapConfiguratorV1().preview({seedId})
  const {width,height}=map.artAsset.pixelSize
  const terrain=map.sourceOutlines.map(({instanceId,sourcePixelGeometry})=>{
    const pts=sourcePixelGeometry.flatMap(g=>g.rings.flat())
    const x=pts.map(p=>p[0]/width*map.battlefield.widthInches)
    const y=pts.map(p=>p[1]/height*map.battlefield.heightInches)
    const a=map.recommendedTerrainSetup.valuesByInstance[instanceId].attributes
    return [instanceId,a.terrainKind,a.heightTier,a.blocksPlacement,
      ...[Math.min(...x),Math.min(...y),Math.max(...x),Math.max(...y)].map(n=>+n.toFixed(1))]
  })
  const facts={seedId,...map.battlefield,terrainLegend:'name,kind,height,blocksPlacement,approximate image bounds x1 y1 x2 y2 in inches from top left. Not exact movement or LOS.',terrain}
  mapFactsBySeed.set(seedId,freezeArmyBuilderReleaseValueV2(facts))
  return facts
}

export function compilePreset(product,job,choice,timestamp){
  const {cat,setups,audit}=product
  const setup=setups.find(s=>s.minerals===job.minerals)
  const faction=cat.cards.find(c=>c.id===job.factionCardId && c.isFactionCard)
  const {id,seedId,opponentRace,opponentFactionId,style}=job
  const {label,tacticalCardIds,units}=choice
  assert.match(label,/^[\p{Script=Han}A-Za-z0-9 ·＋-]{2,30}$/u)
  assert.ok(Array.isArray(tacticalCardIds)&&Array.isArray(units)&&Number.isSafeInteger(timestamp))
  const roster=units.map(({unitId,size,upgrades})=>{
    const unit=cat.units.find(u=>u.id===unitId)
    assert.ok(unit && ['small','large'].includes(size) && Array.isArray(upgrades),'UNAVAILABLE_UNIT')
    const profile=unit[size+'Profile']
    assert.ok(profile?.models,'UNAVAILABLE_PROFILE')
    const activeUpgrades=upgrades.map(name=>{
      const indices=unit.upgrades.flatMap((u,i)=>u.name===name?[i]:[])
      assert.equal(indices.length,1,'UNAVAILABLE_UPGRADE '+unitId+' '+name)
      return indices[0]
    })
    return {unitId,name:unit.name,unitType:unit.unitType,size,baseCost:profile.cost,supply:profile.supply,
      activeUpgrades,availableUpgrades:unit.upgrades,stats:unit.stats,keywords:unit.keywords}
  })
  const army={id,name:label,faction:faction.faction,mineralsLimit:setup.minerals,gasLimit:setup.minerals/10,
    officialDatasetHash:setup.officialDatasetHash,factionCardId:faction.id,tacticalCardIds,roster,
    missionId:keyId(setup.missionRecordKey),deploymentId:keyId(setup.deploymentRecordKey),createdAt:timestamp,updatedAt:timestamp}
  const result=audit(army,setup)
  assert.equal(result.race,army.faction)
  assert.deepEqual(result.recipe.units.map(u=>u.upgradeNames),units.map(u=>u.upgrades))
  const preset={id,label,setupId:setup.id,seedId,opponentRace,...(opponentFactionId?{opponentFactionId}:{}),style,army}
  return {preset,setup,minerals:result.minerals,gas:result.gas}
}
