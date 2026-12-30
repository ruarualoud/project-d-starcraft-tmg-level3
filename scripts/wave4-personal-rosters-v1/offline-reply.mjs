// Imported by smoke.mjs in its test child only. No usable customer key or provider.
import {registerHooks} from 'node:module'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const catalog=JSON.parse(readFileSync('scripts/personal/presets.json','utf8'))
globalThis.fixtureDispatch=async(key,r,measure)=>{
  assert.equal(key,'ephemeral-fixture-only')
  const facts=r.promptNodes[0].content
  assert.equal(facts.context.information,'faction_only')
  assert(!JSON.stringify(r).includes('never-send-player-name'))
  assert(facts.map.terrain.length>0)
  assert(facts.scoring?.name&&facts.scoring.missionParams&&facts.scoring.conditions&&facts.scoring.additionalConditions)
  assert(facts.deploymentCard.name)
  assert(facts.deploymentCard.missionMarkers.length>0)
  const options=catalog.filter(x=>x.setupId===facts.context.setupId && x.army.factionCardId==='terran_armed_forces')
  const a=options[facts.complement?1:0].army
  const channels=facts.ownArmy?{plan:{objective:'Hold primary',deployment:'Cover the marker',priorities:['Score'],
    roles:facts.ownArmy.units.map(u=>({id:u.unitInstanceId,task:'Screen'})),adaptation:'Fall back'}}:
    {army:{units:a.roster.map(u=>({unitId:u.unitId,size:u.size,upgrades:u.activeUpgrades.map(n=>u.availableUpgrades[n].name)})),tactics:a.tacticalCardIds}}
  return measure(async()=>({usageReceipt:{requestId:r.requestId,status:200,physicalAttempts:1,automaticRetries:0,
    usage:{inputUnits:100,outputUnits:40,totalUnits:140}},output:{channels}}))
}
registerHooks({load(url,context,load){
  const result=load(url,context)
  if(url.endsWith('/scripts/personal/preparation.mjs'))return {...result,source:String(result.source).replace('catch(e){const {body,status}=failure(e);',"catch(e){if(!e.status)console.error(String(e.stack).split('\\n').slice(0,5).join('\\n'));const {body,status}=failure(e);")}
  if(!url.endsWith('/scripts/personal/host.mjs'))return result
  const src=String(result.source)
  assert(src.includes('send=paidRequest'))
  return {...result,source:src.replace('send=paidRequest','send=globalThis.fixtureDispatch')}
}})
