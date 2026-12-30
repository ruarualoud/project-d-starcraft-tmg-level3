import {openProduct} from '../wave4-luna-rosters-v1/product.mjs'
import {tables,prepareCertification,meetingProduct} from '../wave4-luna-rosters-v1/coverage-tables.mjs'
import {lowWalls,battleMap} from './server/table.mjs'
import assert from 'node:assert/strict'
import {atomicWrite} from '../lib/development-context.mjs'
import {join} from 'node:path'
const original=await openProduct()
const which=process.argv.slice(2)
const verified=[]
for(const p of [original,...(Object.keys(lowWalls).includes('faction_cards:f1fL4RiJ2zPOF4BeDlgl')?[meetingProduct(original)]:[])]){
  const t=tables(p)
  for(const row of t.rows){
    const {deploymentRecordKey:key,seedId,code}=row
    const reduced=lowWalls[key]?.[seedId]
    if(!reduced||which.length&&!which.includes(code))continue
    const {config}=t
    const alt={...config,prepareRoomConfiguration(raw,ctx){
      return config.prepareRoomConfiguration(battleMap(config,raw.seedId,key),ctx)
    }}
    const f=prepareCertification(p,{...t,config:alt})(row)
    assert(f.everyMarkerAndQuarterReachableByAtLeastOneCurrentBase&&f.everySideEnterableByAtLeastOneCurrentBase&&
      f.opposingSidesConnectedByAtLeastOneCurrentBase&&f.rulesLayerFrozen&&f.missionMarkerPlacementHash)
    const result={code,seedId,deploymentRecordKey:key,lowWalls:reduced,sourceHash:row.setup.sourceHash,
      roomFreezeHash:f.roomFreezeHash,bindingHash:f.deploymentGeometryBindingHash,reachabilityHash:f.missionSpatialReachabilityAuditHash}
    await atomicWrite(join(import.meta.dirname,'checks',code+'.json'),JSON.stringify(result,null,2)+'\n')
    console.log(code,'certified',reduced)
    verified.push(code)
  }
}
assert.equal(verified.length,which.length||Object.values(lowWalls).flatMap(o=>Object.keys(o)).length)
