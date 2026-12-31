import {readFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {randomUUID} from 'node:crypto'
const root=resolve(process.argv[2])
if(!root.startsWith(resolve(import.meta.dirname,'../../build/personal-server-'))||readFileSync(join(root,'.personal-staging'),'utf8')!=='local')throw Error('Local test stage required')
const load=path=>import(join(root,path+'.mjs'))
const prod=n=>load('packages/product-composition/'+n)
const {loadWave4V31FrozenReleaseV1}=await load('scripts/support/wave4-v31-frozen-release-v1')
const inputs=await loadWave4V31FrozenReleaseV1(root)
const {context,dataset,snapshot}=inputs
const {freezeArmyBuilderReleaseValueV2}=await load('packages/source-data/official-army-builder-release-bundle-v2')
freezeArmyBuilderReleaseValueV2(context.resources.armyBuilder)
const {missionCards,missionOptions,verifyOpening}=await load('scripts/personal/missions')
const {prepareOfficialSkirmish500EngineeringOpeningV1}=await prod("official-skirmish-500-room-factory-v1")
const {prepareOfficialStandardEngineeringOpeningV1,OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY:policy}=await prod('official-standard-room-factory-v1')
const {createWave4PvpScopedTableV1:build,WAVE4_ALARAK_SCOPE:abilityScope}=await load('scripts/support/wave4-pvp-scoped-table-v1')
const {createOfficialPremadeMapConfiguratorV1}=await prod('official-premade-map-configurator-v1')
const {loadHumanMissionSourceV1}=await prod('wave3-human-match-v1')
const {battleMap}=await load('scripts/personal/table')
const {manualArmyRecipeV1}=await load('scripts/support/starcraft-product-room-host-v1')
const {projectOfficialProductCatalogueV1}=await load('packages/source-data/official-product-catalogue-projection-v1')
const cat=projectOfficialProductCatalogueV1({dataset,snapshot,sourceBinding:{releaseSourceHash:context.manifest.manifestHash}})
const pool=JSON.parse(readFileSync(join(root,'scripts/personal/presets.json')))
const army=(id,budget)=>pool.find(x=>x.id==='luna-'+budget+'-'+id).army
import {temporaryVault} from './fixture.mjs'

process.env.SC_VAULT=temporaryVault(root)
const {bindWave4TurretRoom:bind}=await load('scripts/support/wave4-turret-room-v1')
const pairs=[['kerrigan_s_swarm','zagara_s_swarm'],['templar_caste','terran_armed_forces-vs-kerrigan_s_swarm'],['nerazim','khalai'],['nova_covert_ops','zerg_swarm'],['daelaam','stukov_s_forces'],['tal_darim','raynor_s_raiders'],['terran_armed_forces','daelaam-vs-raynor_s_raiders']]
pairs.push(['terran_armed_forces','nerazim'],['stukov_s_forces','zagara_s_swarm'],['stukov_s_forces','tal_darim'])
function adapt(row,ids){
 row.tacticalCardIds=ids.split(' ')
 row.roster=row.roster.filter(r=>r.unitType==='Core').slice(0,2)
}
pairs.push(['daelaam','raynor_s_raiders'])
const selectedPairs=process.argv.length>3?process.argv.slice(3).map(Number):pairs.map((_,i)=>i)
for(const i of selectedPairs){
  const budget=i===10?500:2000
  const [a,b]=pairs[i].map(k=>structuredClone(army(k,budget)))
  if(i===7){adapt(a,'barracks barracks__proxy_ barracks__tech_lab_ dropship factory');adapt(b,'void_seeker gate_chronoboosted warp_prism warp_gate')}
  if(i===8){adapt(a,'healing_pathogen infested_barracks infested_barracks infested_command_center lair');adapt(b,'reactive_creep spawning_pool spawning_pool overseer hatchery lair')}
  if(i===9){adapt(a,'hungering_infestation infested_barracks infested_barracks infested_command_center hive');adapt(b,'warp_prism gate_chronoboosted gateway templar_archives')}
  if(i===10){a.tacticalCardIds=['warp_prism'];b.tacticalCardIds=['dropship']}
  const skirmish=budget===500
  const scale=skirmish?'Skirmish':'Standard'
  const missionRecordKey='faction_cards:mission_hold_position'+(skirmish?'__skirmish_':'')
  const deploymentRecordKey='faction_cards:'+(skirmish?'EyCV5SmTPXTrpqS6iy3e':'gWudxJ1dMPAF8vP6UghB')
  const setup={scale,aiMissionCards:missionCards(context,scale)}
  const prepare=skirmish?prepareOfficialSkirmish500EngineeringOpeningV1:prepareOfficialStandardEngineeringOpeningV1
  const recipes=Object.fromEntries([a,b].map((army,i)=>{const side='player'+(i+1);return [side,manualArmyRecipeV1(army,cat,side,budget,{savedUpgradeNames:true})]}))
  const candidates=Object.entries(recipes).map(([sideKey,recipe])=>({...recipe,sideKey,scaleId:scale,mineralBudget:budget,
   units:recipe.units.map(({upgradeNames,...unit})=>({...unit,upgrades:upgradeNames.map(upgradeName=>({upgradeName}))}))}))
  const opening=prepare({releaseContext:context,dataset,snapshot,roomId:'product-wave4-pvp-'+randomUUID(),recipes,
   mapConfiguration:battleMap(createOfficialPremadeMapConfiguratorV1(),skirmish?'skirmish-d3-1':'standard-d6-1',deploymentRecordKey),missionRecordKey,deploymentRecordKey,...await missionOptions(setup,missionRecordKey,()=>loadHumanMissionSourceV1(root)),...(skirmish?{}:{armySpendPolicy:policy})})
  verifyOpening(opening,setup,missionRecordKey)

  console.log('factory',i)
  const scene=build({inputs,opening,candidates,abilityScope,playerRepairs:true,rosterImpactRoutes:true,rosterSourceVersion:8})
  const {runtime}=await bind({inputs,...scene,humanConfirmed:true,writeArtifacts:false,humanParameterConstraints:true})
  const space=runtime.enumerate(scene.state,{sideKey:'player1'})
  if(!space.candidates.length&&!space.parameterDomains.length)throw Error('Opening has no player choices')
  console.log("pass",i,scene.sourceDefinitionIds.length,space.candidates.length)
}
