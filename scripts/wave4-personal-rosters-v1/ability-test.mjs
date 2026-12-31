import {readFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {randomUUID} from 'node:crypto'
const root=resolve(process.argv[2])
if(!root.startsWith(resolve(import.meta.dirname,'../../build/personal-server-'))||readFileSync(join(root,'.personal-staging'),'utf8')!=='local')throw Error('Local test stage required')
const load=path=>import(join(root,path+'.mjs'))
const reference=process.argv.includes('--reference-replay')
  ?(await import('./rules-profile.mjs')).armReferenceReplay(root):null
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
const reactionTest=process.argv.includes('--reaction-status')
const zeratul=reactionTest||process.argv.includes('--zeratul')
const timed=process.argv.includes('--timed-skills')
const a=structuredClone(army(timed?'raynor_s_raiders':zeratul?'tal_darim':'daelaam-vs-raynor_s_raiders')),b=army(reactionTest?'terran_armed_forces':timed?'tal_darim':'raynor_s_raiders')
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
const options={inputs,opening,candidates,abilityScope,playerRepairs:true,rosterImpactRoutes:true,rosterSourceVersion:timed||reactionTest?8:7}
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
const orderTest=timed||process.argv.includes('--orders')
const identity=await native.create(roomId,orderTest?(await load('scripts/support/pd-rooms')).makeAiAuthority(prior.authority):prior.authority)
const seat={roomId,seatToken:identity.player1.seatToken}
const command=async (kind,select,parameters)=>native.commit({roomId,credential:identity.player1,operationKey:randomUUID(),kind,select,parameters})
const read=()=>native.store.loadRoom(roomId)
const legal=async()=>{const value=await native.room.legalSpace(seat);assert(value.ok,value.reason??value.code);return value.legalSpace}
const warp=d=>raw(d).definitionId==='card:warp_prism/warp-conduit-any@1'
if(orderTest){
  try{
    const authority=(await load('scripts/support/pd-rooms')).makeAiAuthority(prior.authority)
    await (await import('./order-test.mjs')).verifyOrders({load,native,identity,roomId,legal,read,timed})
    if(timed){
      const saved=(await read()).envelope
      native.close()
      reference?.enable()
      native=prior.open({reuseValidatedTransition:true})
      await native.create(roomId,authority)
      const check=await native.room.replayRoom(seat)
      assert(check.ok&&check.matchesCurrent&&check.receiptCount===5)
      assert.equal((await read()).envelope.stateHash,saved.stateHash)
      reference?.verify()
      console.log('Cold replay OK',check.receiptCount)
    }
  }finally{native.close()}
  process.exit(0)
}
await command('finite',r=>r.action.actionType==='resolve_mission_start_of_round')
const shade=process.argv.includes('--shade')
await command('finite',r=>r.action.sourceAction.chosenFirstActorSideKey==='player1')
if(reactionTest){
 try{
  await (await import('./reaction-room-test.mjs')).check({roomId,identity,native,prior,load,witness,raw})
 }finally{native.close()}
 process.exit(0)
}
const afterPylon=shade||process.argv.includes('--after-pylon')
if(afterPylon){
  assert(zeratul)
  const act=async(side,select,parameters=()=>({}))=>native.commit({roomId,credential:identity[side],
    operationKey:randomUUID(),kind:'parameterized',select,parameters})
  const deploy=async(side,id)=>{
    const {state}=(await read()).envelope
    await act(side,d=>d.actionType==='deploy'&&d.pieceId===side+'-unit-'+id,
      d=>witness(d,(_,p)=>prior.runtime.instantiate(state,d,p)).parameters)
    console.log('deployed',side,id)
  }
  await deploy('player1',3)
  const {state}=(await read()).envelope
  await act('player1',d=>raw(d).abilityName==='Proxy Pylon',d=>{
    for(const x of [14,24,16,8,7,6,5,4,12,28])for(const y of [9,12,6,5,4,8]){
      const params={activeUnitId:d.pieceId,paymentCardInstanceIds:[],coordinate:{xMilliInches:x*1000,yMilliInches:y*1000}}
      try{prior.runtime.instantiate(state,d,params);return params}catch(error){
        if(!/^(UNIT_LIFECYCLE_|MODEL_BASE_GEOMETRY_|SPECIAL_TERRAIN_|SELECTED_SPATIAL_)/.test(error.message))throw error
      }
    }
    throw Error('No valid Pylon point')
  })
  if(shade){
    const {state}=(await read()).envelope
    const prism=state.cardResources.player1.find(r=>r.officialCardRecordKey==='tactical_cards:warp_prism').cardInstanceId
    await act('player1',d=>d.actionType==='set_psionic_transfer_shade',d=>{
      const paymentCardInstanceIds=raw(d).parameterSchema.paymentCardInstanceIds.choices.find(cards=>!cards.includes(prism))
      const errors=new Set()
      for(const y of [8,28,5,31,11,25,14,22,18])for(const x of [13,17,20,25,27,30,39,44,48,51,3,6,10,34]){
        const params={paymentCardInstanceIds,coordinate:{xMilliInches:x*1000,yMilliInches:y*1000}}
        try{prior.runtime.instantiate(state,d,params);return params}catch(e){errors.add(e.message.split(':')[0])}
      }
      throw Error('No valid Shade point '+[...errors])
    })
    console.log('shade created')
  }
  await act('player1',d=>d.actionType==='finish_activation')
  await deploy('player2',1)
  await act('player2',d=>d.actionType==='finish_activation')
}
const move=await read()
await command('parameterized',r=>r.actionType==='deploy'&&(!zeratul||r.pieceId==='player1-unit-1'),
  d=>witness(d,(_,p)=>prior.runtime.instantiate(move.envelope.state,d,p)).parameters)
const at=await read()
assert.equal(at.stateRevision,shade?9:afterPylon?8:3)
assert(!(await legal()).parameterDomains.some(warp))
console.log('baseline',at.stateRevision)
native.close()
const next=build({...options,rosterSourceVersion:8}),expanded=await make(next)
if(shade){
  const {isDeepStrictEqual}=await import('node:util')
  const src=base.state.officialPsionicTransferSourceBundle,dst=next.state.officialPsionicTransferSourceBundle
  console.log('changed Shade fields',Object.keys(src).filter(k=>!isDeepStrictEqual(src[k],dst[k])))
}

const continuation=abilityContinuation({roomId,base:base.state,next:next.state,prior,expanded,revision:at.stateRevision})
if(shade){
  const old=at.envelope.state
  const unchanged=structuredClone(old.pendingPsionicTransferEffects)
  const projected=continuation.project(old,at.envelope)
  const original=old.pendingPsionicTransferEffects[0],view=projected.pendingPsionicTransferEffects[0]
  assert.notEqual(view.effectHash,original.effectHash)
  assert.equal(view.sourcePlanHash,original.sourcePlanHash)
  assert.equal(view.tokenId,original.tokenId)
  assert.equal(view.sourceBundleHash,next.state.officialPsionicTransferSourceBundle.bundleHash)
  assert.equal(projected.psionicTransferUseHistory[0].effectHash,view.effectHash)
  assert.deepEqual(old.pendingPsionicTransferEffects,unchanged)
  assert.equal(projected.log,old.log)
  assert.equal(projected.board,old.board)
  assert.equal(projected.cardResources,old.cardResources)
  assert.throws(()=>continuation.project({...old,psionicTransferUseHistory:[]},at.envelope),/PSIONIC_TRANSFER_EFFECT_BINDING_INVALID/)
  assert.throws(()=>continuation.project({...old,pendingPsionicTransferEffects:[{...original,sourcePieceId:'different'}]},at.envelope),/PSIONIC_TRANSFER_EFFECT_BINDING_INVALID/)
  const mismatch={...next.state,officialPsionicTransferSourceBundle:{...next.state.officialPsionicTransferSourceBundle,whollyWithinMilliInches:13000}}
  const changed=abilityContinuation({roomId,base:base.state,next:mismatch,prior,expanded,revision:at.stateRevision})
  assert.throws(()=>changed.project(old,at.envelope),/PSIONIC_TRANSFER_CONTINUATION_SOURCE_CHANGED/)
  console.log('verified active Shade, rejected changed origin, missing usage and changed range')
}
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
const checkOnly=async(d,parameters)=>{
  const m=await legal()
  const proposal={kind:'parameterized',domainId:d.domainId,parameters}
  const {preview,ok,reason,message}=await native.room.previewAction({...seat,proposal,expectedStateRevision:m.stateRevision,
    expectedStateHash:m.stateHash,expectedMatchBindingHash:m.matchBindingHash,expectedLegalSpaceHash:m.legalSpaceHash})
  assert(ok,reason+' '+message)
  const drop=await native.room.discardPreview({...seat,previewId:preview.previewId,previewToken:preview.previewToken,
    previewContentHash:preview.previewSeal.contentHash})
  assert(drop.ok&&drop.discarded&&drop.previewId===preview.previewId)
  assert.equal((await read()).envelope.stateHash,m.stateHash)
}
const finish=async()=> (await legal()).parameterDomains.find(d=>d.actionType==='finish_activation')
if(afterPylon){
  await checkOnly(await finish(),{})
  await checkOnly(row,pay)
  assert.equal((await read()).stateRevision,at.stateRevision)
  console.log('checked, discarded both previews')
}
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
if(afterPylon){
  await checkOnly(await finish(),{})
  await command('parameterized',d=>d.actionType==='finish_activation',()=>({}))
  native.close()
  await reopen()
  const done=await read()
  assert.equal(done.stateRevision,at.stateRevision+2)
  assert.equal(done.envelope.state.board.markers.at(-1).markerRole,'reserve_deploy_beacon')
  if(shade){
    const effect=done.envelope.state.pendingPsionicTransferEffects[0]
    assert.equal(effect.tokenId,at.envelope.state.pendingPsionicTransferEffects[0].tokenId)
    assert.equal(effect.sourcePlanHash,at.envelope.state.pendingPsionicTransferEffects[0].sourcePlanHash)
    assert.equal(done.envelope.state.psionicTransferUseHistory.length,1)
    assert.equal(done.envelope.state.board.tokens.filter(t=>t.tokenId===effect.tokenId).length,1)
  }
  const response=await native.room.legalSpace({roomId,seatToken:identity.player2.seatToken})
  assert(response.legalSpace.parameterDomains.some(d=>d.actionType==='deploy'))
  console.log('P2 can deploy after Zeratul')
}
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
