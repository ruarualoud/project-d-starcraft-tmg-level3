import assert from 'node:assert/strict'
import {resolve,join} from 'node:path'
import {randomUUID} from 'node:crypto'
import {existsSync,readdirSync,readFileSync} from 'node:fs'
const [root,fixture]=process.argv.slice(2).map(v=>resolve(v))
for(const dir of [root,resolve(fixture,'../../..')])assert(dir.startsWith(resolve(import.meta.dirname,'../../build/personal-server-'))&&existsSync(join(dir,'.personal-staging')))
assert(/\/build\/wave4-web\/smoke-\w{6}$/.test(fixture))
const load=path=>import(join(root,path+'.mjs'))
const product=name=>load('packages/product-composition/'+name)
const {loadWave4V31FrozenReleaseV1}=await load('scripts/support/wave4-v31-frozen-release-v1')
const inputs=await loadWave4V31FrozenReleaseV1(root)
const {freezeArmyBuilderReleaseValueV2}=await load('packages/source-data/official-army-builder-release-bundle-v2')
freezeArmyBuilderReleaseValueV2(inputs.context.resources.armyBuilder)
const {missionCards,missionOptions,verifyOpening}=await load('scripts/personal/missions')
const {prepareOfficialStandardEngineeringOpeningV1:big,OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY:policy}=await product('official-standard-room-factory-v1')
const {prepareOfficialSkirmish500EngineeringOpeningV1:small}=await product('official-skirmish-500-room-factory-v1')
const {createWave4PvpScopedTableV1}=await load('scripts/support/wave4-pvp-scoped-table-v1')
const {createOfficialPremadeMapConfiguratorV1}=await product('official-premade-map-configurator-v1')
const {loadHumanMissionSourceV1}=await product('wave3-human-match-v1')
const {battleMap}=await load('scripts/personal/table')
const {context,dataset,snapshot}=inputs
const source=await loadHumanMissionSourceV1(root)
const config=createOfficialPremadeMapConfiguratorV1()
let count=0
for(const id of readdirSync(join(fixture,'rooms'))){
 const src=JSON.parse(readFileSync(join(fixture,'rooms',id,'lineup-source.json')))
 const {recipes,abilityScope,aiSeed,aiDeployment:deploymentRecordKey,playerRepairs,rosterImpactRoutes,rosterSourceVersion}=src
 const standard=src.setupId.endsWith('standard'),scale=standard?'Standard':'Skirmish'
 const setup={scale,aiMissionCards:missionCards(context,scale)}
 const candidates=Object.entries(recipes).map(([sideKey,recipe])=>({...recipe,sideKey,scaleId:scale,mineralBudget:standard?2000:500,
  units:recipe.units.map(({upgradeNames,...unit})=>({...unit,upgrades:upgradeNames.map(upgradeName=>({upgradeName}))}))}))
 const rows=Object.entries(setup.aiMissionCards).reverse()
 for(const [missionRecordKey,card] of rows){
  try{
   const opening=(standard?big:small)({releaseContext:context,dataset,snapshot,roomId:'product-wave4-pvp-'+randomUUID(),recipes,
    mapConfiguration:battleMap(config,aiSeed,deploymentRecordKey),missionRecordKey,deploymentRecordKey,
    ...await missionOptions(setup,missionRecordKey,()=>source),...(standard?{armySpendPolicy:policy}:{})})
   verifyOpening(opening,setup,missionRecordKey)
   const {state}=createWave4PvpScopedTableV1({inputs,opening,candidates,abilityScope,playerRepairs,rosterImpactRoutes,rosterSourceVersion})
   verifyOpening(state,setup,missionRecordKey)
   const p=state.officialGameplayDataBundle.missionScoringProfile
   assert.equal(p.startingSupply,card.startingSupply)
   assert.equal(p.extraSupplyPerRound,card.extraSupply)
   assert.equal(p.engagementScale,scale)
   assert(p.scoringRules&&p.missionEffectIrHash)
   assert.equal(state.board.missionMarkers.length,standard?5:3)
   console.log(scale,card.family,state.stage,p.gameLengthRounds,p.specialLeadWinThreshold,'OK')
   count++
  }catch(e){console.error(scale,card.family,String(e.stack).split('\n').slice(0,3).join(' ').replaceAll(root,'').slice(0,290))}
 }
}
assert.equal(count,14)
