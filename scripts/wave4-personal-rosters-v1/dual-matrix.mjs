// Fast exhaustive draft transitions. dual-check.mjs covers real army audits and engine openings.
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {resolve,join} from 'node:path'
const root=resolve(process.argv[2])
assert(root.startsWith(resolve(import.meta.dirname,'../../build/personal-server-'))&&existsSync(join(root,'.personal-staging')))
const load=path=>import(join(root,path+'.mjs'))
const {loadWave4V31FrozenReleaseV1}=await load('scripts/support/wave4-v31-frozen-release-v1')
const {createDraft,applyDraft,draftEvidence,draftForSeat}=await load('scripts/support/human-dual-draft-v1')
const {missionCards,missionOptions}=await load('scripts/personal/missions')
const {forBattle,MEETING,meetingCandidate}=await load('scripts/personal/deployments')
const {tournamentCards,frozenCards,tournamentOpening,agreement}=await load('scripts/personal/tournament')
const {createOfficialPremadeMapConfiguratorV1}=await load('packages/product-composition/official-premade-map-configurator-v1')
const {battleMap}=await load('scripts/personal/table')
const inputs=await loadWave4V31FrozenReleaseV1(root)
const extra=meetingCandidate(inputs)
const missions=missionCards(inputs.context,'Standard')
const deployments={...forBattle(inputs,'Standard'),[MEETING]:extra.card}
const legacy={
 maps:Object.fromEntries(Array.from({length:6},(_,i)=>['standard-d6-'+(i+1),'Standard '+(i+1)])),
 missions:{'faction_cards:mission_hold_position':'Hold Position','faction_cards:mission_fire_in_the_sky':'Fire in the Sky','faction_cards:mission_artefact_hunt':'Artefact Hunt'},
 deployments:{'faction_cards:gWudxJ1dMPAF8vP6UghB':'One Bridge Too Close','faction_cards:2NdngLtIeZAprsWr25hM':'Gauntlet'}
}
const current=tournamentCards(legacy,missions,deployments)
const setup={scale:'Standard',draftCards:current,aiMissionCards:missions}
const config=createOfficialPremadeMapConfiguratorV1()
const p='player1',q='player2'
assert.equal(frozenCards({...current,meetingHash:'changed'},legacy,current),null)
assert.equal(frozenCards({...legacy,missions},legacy,current),null)
const scope='test'
const compile=async(_id,side)=>({race:'Terran',gas:side===p?1:2,minerals:1990,
 recipe:{factionRecordKey:'test',units:[],tacticalCardRecordKeys:[]}})
let total=0,low=0
async function exercise(pool,seedId,mission,dep){
 const d=createDraft(structuredClone(pool))
 d.seedId=seedId
 const s={draft:d}
 const binding={draftCards:frozenCards(d.cards,legacy,current)}
 const post=(side,value,body={})=>applyDraft(s,side,{version:d.version,op:d.step,value,...body},compile,binding)
 const other=(list,id)=>Object.keys(list).find(k=>k!==id)
 const candidates=[0,1].map(i=>({army:{name:'list '+i},missions:[mission,other(pool.missions,mission)],deployments:[dep,other(pool.deployments,dep)]}))
 await post(p,null,{candidates})
 assert(!draftForSeat(d,q).offers[p])
 await post(q,null,{candidates})
 await post(q,1)
 assert(!draftForSeat(d,p).picks)
 await post(p,0)
 await post(d.actor,'blue')
 await post(d.actor,'deployments')
 for(const id of [mission,dep]){
  await assert.rejects(post(d.actor===p?q:p,['player1-1','player2-1']),/DRAFT_TURN_CHANGED/)
  await post(d.actor,['player1-1','player2-1'])
  assert(d.choices.every(c=>c.value===id))
  await post(d.actor,'player1-0')
 }
 const walls=agreement(d)
 assert.deepEqual(d.selected,{missions:mission,deployments:dep})
 for(const side of [q,p]){
  if(walls.length)await assert.rejects(post(side,null,d.selected),/DRAFT_WALL_AGREEMENT_REQUIRED/)
  await post(side,null,{...d.selected,acceptLowWalls:!!walls.length})
 }
 const first={abilityScope:scope,draft:draftEvidence(d)}
 const open=()=>tournamentOpening(first,setup,legacy,scope,extra)
 if(pool===legacy){assert.deepEqual(open(),{});return}
 assert(open().expanded)
 assert.equal(!!open().inputs,dep===MEETING)
 const map=battleMap(config,seedId,dep)
 if(walls.length){
  for(const id of walls)assert.equal(map.terrainSetup.valuesByInstance[id].attributes.size,1)
  low++
  first.draft.agreedLowWalls=[]
  assert.throws(open,/DRAFT_WALL_AGREEMENT_REQUIRED/)
 }
 total++
}
for(const mission of Object.keys(current.missions)){
 await missionOptions(setup,mission,()=>({}))
 for(const dep of Object.keys(current.deployments))for(const seed of Object.keys(current.maps))await exercise(current,seed,mission,dep)
}
await exercise(legacy,'standard-d6-1',Object.keys(legacy.missions)[0],Object.keys(legacy.deployments)[1])
assert.equal(low,21)
assert.equal(total,294)
console.log(total,'draft transitions,',low,'bilateral wall approvals, legacy and tamper checks OK')
