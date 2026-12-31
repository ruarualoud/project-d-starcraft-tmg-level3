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
const {prepareOfficialStandardEngineeringOpeningV1:prepare,OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY:policy}=await prod('official-standard-room-factory-v1')
const {createWave4PvpScopedTableV1:build,WAVE4_ALARAK_SCOPE:abilityScope}=await load('scripts/support/wave4-pvp-scoped-table-v1')
const {createOfficialPremadeMapConfiguratorV1}=await prod('official-premade-map-configurator-v1')
const {loadHumanMissionSourceV1}=await prod('wave3-human-match-v1')
const {battleMap}=await load('scripts/personal/table')
const {manualArmyRecipeV1}=await load('scripts/support/starcraft-product-room-host-v1')
const {projectOfficialProductCatalogueV1}=await load('packages/source-data/official-product-catalogue-projection-v1')
const cat=projectOfficialProductCatalogueV1({dataset,snapshot,sourceBinding:{releaseSourceHash:context.manifest.manifestHash}})
const pool=JSON.parse(readFileSync(join(root,'scripts/personal/presets.json')))
const army=id=>pool.find(x=>x.id==='luna-2000-'+id).army
const zeratul=process.argv.includes('--zeratul')
const a=structuredClone(army(zeratul?'tal_darim':'daelaam-vs-raynor_s_raiders')),b=army('raynor_s_raiders')
if(zeratul){
  a.roster[0]=army('nerazim').roster.find(r=>r.unitId==='zeratul')
  a.roster=a.roster.filter(r=>r.unitId!=='immortal')
  a.tacticalCardIds=a.tacticalCardIds.map(id=>id==='robotics_facility'?'warp_prism':id)
}
const scale='Standard',setup={scale,aiMissionCards:missionCards(context,scale)},missionRecordKey='faction_cards:mission_hold_position',deploymentRecordKey='faction_cards:gWudxJ1dMPAF8vP6UghB'
const recipes=Object.fromEntries([a,b].map((army,i)=>{const side='player'+(i+1);return [side,manualArmyRecipeV1(army,cat,side,2000,{savedUpgradeNames:true})]}))
const candidates=Object.entries(recipes).map(([sideKey,recipe])=>({...recipe,sideKey,scaleId:scale,mineralBudget:2000,
 units:recipe.units.map(({upgradeNames,...unit})=>({...unit,upgrades:upgradeNames.map(upgradeName=>({upgradeName}))}))}))
import {temporaryVault} from './fixture.mjs'

process.env.SC_VAULT=temporaryVault(root)
const opening=prepare({releaseContext:context,dataset,snapshot,roomId:'product-wave4-pvp-'+randomUUID(),recipes,
 mapConfiguration:battleMap(createOfficialPremadeMapConfiguratorV1(),'standard-d6-1',deploymentRecordKey),missionRecordKey,deploymentRecordKey,...await missionOptions(setup,missionRecordKey,()=>loadHumanMissionSourceV1(root)),armySpendPolicy:policy})
verifyOpening(opening,setup,missionRecordKey)
const options={inputs,opening,candidates,abilityScope,playerRepairs:true,rosterImpactRoutes:true,rosterSourceVersion:7}
const {bindWave4TurretRoom:bind}=await load('scripts/support/wave4-turret-room-v1')
import {mkdtempSync} from 'node:fs'
import assert from 'node:assert/strict'

const {abilityContinuation}=await load('scripts/personal/ability-continuation')
const {wave4PvpEntryWitness:witness}=await load('scripts/support/wave4-pvp-scoped-table-v1')
const roomId='product-wave4-pvp-'+randomUUID()
const directory=mkdtempSync(join(root,'build/wave4-web/resume-'))
const make=async scene=>bind({inputs,...scene,directory,humanConfirmed:true,writeArtifacts:false,humanParameterConstraints:true})
const base=build(options),prior=await make(base)
const raw=d=>d.sourceDomain?raw(d.sourceDomain):d
let native=prior.open({reuseValidatedTransition:true})
const identity=await native.create(roomId,prior.authority)
const seat={roomId,seatToken:identity.player1.seatToken}
const command=async (kind,select,parameters)=>native.commit({roomId,credential:identity.player1,operationKey:randomUUID(),kind,select,parameters})
const read=()=>native.store.loadRoom(roomId)
const legal=async()=>{const value=await native.room.legalSpace(seat);assert(value.ok,value.reason??value.code);return value.legalSpace}
const warp=d=>raw(d).definitionId==='card:warp_prism/warp-conduit-any@1'
await command('finite',r=>r.action.actionType==='resolve_mission_start_of_round')
await command('finite',r=>r.action.sourceAction.chosenFirstActorSideKey==='player1')
const move=await read()
await command('parameterized',r=>r.actionType==='deploy'&&(!zeratul||r.pieceId==='player1-unit-1'),
  d=>witness(d,(_,p)=>prior.runtime.instantiate(move.envelope.state,d,p)).parameters)
const at=await read()
assert.equal(at.stateRevision,3)
assert(!(await legal()).parameterDomains.some(warp))
console.log('baseline',at.stateRevision)
native.close()
const next=build({...options,rosterSourceVersion:8}),expanded=await make(next)

const continuation=abilityContinuation({roomId,base:base.state,next:next.state,prior,expanded,revision:at.stateRevision})
const reopen=async()=>{
  native=prior.open({reuseValidatedTransition:true,continuation})
  const restored=await native.create(roomId,prior.authority)
  assert.deepEqual(restored,identity)
  const check=await native.room.replayRoom(seat)
  assert(check.ok&&check.matchesCurrent,check.code||'replay failed')
  console.log('replayed',check.receiptCount)
}
await reopen()
assert.equal((await read()).envelope.stateHash,at.envelope.stateHash)
const row=(await legal()).parameterDomains.find(warp)
assert(row)
if(process.argv.includes('--skill-preview')){
  const {writeFileSync}=await import('node:fs')
  const actual=raw(row)
  assert.equal(actual.constraints.geometry.minimumEnemyGapInches,10)
  const pointDomains=(await legal()).parameterDomains.map(raw).map(d=>({
    definitionId:d.definitionId,abilityName:d.abilityName,actionType:d.actionType,
    effectKind:d.effectKind,parameterKind:d.parameterKind,geometry:d.constraints?.geometry,
    keys:Object.keys(d.parameterSchema??{})
  }))
  writeFileSync(join(directory,'visible-skill-types.json'),JSON.stringify(pointDomains))
  console.log('preview sample',directory.split('/').at(-1),[...new Set(pointDomains.map(d=>d.abilityName))])
}
assert(!(await native.room.legalSpace({roomId,seatToken:identity.player2.seatToken})).legalSpace.parameterDomains.some(warp))
const pay={activeUnitId:row.pieceId,paymentCardInstanceIds:[],coordinate:{xMilliInches:20000,yMilliInches:19500}}
await command('parameterized',warp,()=>pay)
const after=await read()
assert.equal(after.envelope.state.board.markers.at(-1).markerRole,'reserve_deploy_beacon')
assert.equal(after.envelope.state.cardResources.player1.find(r=>r.officialCardRecordKey==='tactical_cards:warp_prism').readiness,'exhausted')
assert(!(await legal()).parameterDomains.some(warp))
console.log('marker',after.stateRevision)
native.close()
await reopen()
assert.equal((await read()).envelope.stateHash,after.envelope.stateHash)
assert((await legal()).parameterDomains.some(r=>r.actionType==='finish_activation'))
native.close()
// The Zeratul fixture stops after cold replay. The second army composition also checks a four-model landing.
if(zeratul){
  assert.equal(row.pieceId,'player1-unit-1')
  console.log('verified Zeratul')
}else{
  let current=after.envelope.state
  const rt=expanded.runtime
  const opts={matchBinding:after.envelope.matchBinding}
  const menu=()=>rt.enumerate(current,{...opts,sideKey:current.activeSideKey??'player1'})
  for(let i=0;i<24&&current.round===1;i++){
    const m=menu()
    const beacon=m.parameterDomains.find(warp)
    if(beacon){
      const piece=current.pieces.find(p=>p.id===beacon.pieceId)
      const placementPlan={leadingModelId:piece.models[0].id,placements:piece.models.map(({id},i)=>({
        modelId:id,xMilliInches:20000+Math.floor(i/2)*1600,yMilliInches:20288+(i%2)*1600}))}
      assert(m.candidates.some(x=>x.actionType==='decline_current_product_round_end_opportunity'))
      const resolved=rt.apply(current,rt.instantiate(current,beacon,{placementPlan}).action,opts)
      assert(resolved.events.some(e=>e.type==='reserve_deployed_via_special_entry'))
      assert(resolved.state.pieces.find(p=>p.id===piece.id).isOnField)
      console.log('round-end deployment',placementPlan.placements.length)
      break
    }
    const finish=m.parameterDomains.find(x=>x.actionType==='finish_activation')
    const action=finish?rt.instantiate(current,finish,{}).action:m.candidates.find(x=>x.isEnabled)
    assert(action)
    current=rt.apply(current,action,opts).state
  }
  assert(menu().parameterDomains.some(warp))
  console.log('verified')
}
