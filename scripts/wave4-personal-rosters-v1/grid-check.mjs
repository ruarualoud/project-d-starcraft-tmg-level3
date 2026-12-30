import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {lowWalls} from './server/table.mjs'
import {atomicWrite} from '../lib/development-context.mjs'
const suite=import.meta.dirname
const read=f=>JSON.parse(readFileSync(join(suite,f+'.json')))
const luna=f=>read('../wave4-luna-rosters-v1/'+f)
const coverage=luna('coverage'),report=luna('coverage-report')
const races=['Terran','Zerg','Protoss']
const groups=new Map()
const keys=new Set()
for(const p of coverage){
  const match=/^luna-([SL][1-7]m[1-6])-/.exec(p.id)
  assert(match)
  const code=match[1]
  assert.equal('faction_cards:'+p.army.deploymentId,p.deploymentRecordKey)
  assert.equal(p.army.mineralsLimit,code[0]==='S'?500:2000)
  assert(races.includes(p.army.faction)&&races.includes(p.opponentRace)&&!p.opponentFactionId)
  const key=[p.setupId,p.seedId,p.deploymentRecordKey,p.army.faction,p.opponentRace].join('/')
  assert(!keys.has(key)); keys.add(key)
  if(!groups.has(code))groups.set(code,[])
  groups.get(code).push(p)
}
assert.equal(keys.size,540)
assert.equal(groups.size,60)
const result=[]
for(const [code,rows] of groups){
  const base=luna('checks/coverage/'+code)
  const {seedId,deploymentRecordKey,sourceHash,bindingHash}=base
  assert.equal(rows.length,9)
  assert(rows.every(p=>p.deploymentRecordKey===deploymentRecordKey&&p.seedId===seedId))
  const variant=lowWalls[deploymentRecordKey]?.[seedId]
  const proof=variant?read('checks/'+code):base
  if(variant){
    assert.match(base.error,/^SEMANTIC_RULES_REACHABILITY_FAILED:/)
    assert.deepEqual(proof.lowWalls,variant)
    assert.equal(proof.sourceHash,sourceHash)
    assert.equal(proof.bindingHash,bindingHash)
    assert.equal(proof.seedId,seedId)
    assert.equal(proof.deploymentRecordKey,deploymentRecordKey)
    assert(proof.reachabilityHash)
  }else{
    assert(!base.error,base.error)
    assert(base.missionMarkerPlacementHash&&base.missionSpatialReachabilityAuditHash)
    assert(base.everySideEnterableByAtLeastOneCurrentBase&&base.everyMarkerAndQuarterReachableByAtLeastOneCurrentBase&&base.opposingSidesConnectedByAtLeastOneCurrentBase)
  }
  assert(proof.roomFreezeHash)
  result.push({code,seedId,deploymentRecordKey,sourceHash,lowWalls:variant,roomFreezeHash:proof.roomFreezeHash,choices:rows.length})
}
assert.equal(report.totals.recommendations,keys.size)
const summary={tables:result.length,maps:new Set(result.map(r=>r.seedId)).size,deployments:new Set(result.map(r=>r.deploymentRecordKey)).size,
  lowWallAgreements:result.filter(r=>r.lowWalls).length,recommendations:keys.size,distinctArmies:report.totals.uniqueArmies}
await atomicWrite(join(suite,'checks/grid.json'),JSON.stringify({summary,tables:result},null,2)+'\n')
console.log(summary)
