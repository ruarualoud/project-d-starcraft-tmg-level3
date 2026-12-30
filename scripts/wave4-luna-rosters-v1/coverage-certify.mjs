import {readFile} from 'node:fs/promises'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {atomicWrite} from '../lib/development-context.mjs'
import {openProduct} from './product.mjs'
import {tables,prepareCertification,meetingProduct} from './coverage-tables.mjs'

// Run the real terrain, deployment and Hold Position marker checks once per
// table. These checks depend on the current release, not a player roster.
const prefixes=process.argv.slice(2)
const original=await openProduct()
const product=prefixes.length===1&&prefixes[0]==='L7'?meetingProduct(original):original
const t=tables(product), certify=prepareCertification(product,t)
const selected=t.rows.filter(x=>!prefixes.length||prefixes.some(p=>x.code.startsWith(p)))
assert.ok(selected.length)
const directory=join(import.meta.dirname,'checks','coverage')
for(const row of selected){
  const {code,seedId,binding,deploymentRecordKey,setup}=row
  const path=join(directory,code+'.json')
  const previous=await readFile(path,'utf8').then(JSON.parse).catch(e=>{if(e.code!=='ENOENT')throw e})
  if(previous){
    assert.equal(previous.bindingHash,binding.bindingHash)
    assert.equal(previous.sourceHash,setup.sourceHash)
    assert.equal(previous.seedId,seedId)
    if(previous.error)process.exitCode=1
    continue
  }
  const record={code,seedId,deploymentRecordKey,missionRecordKey:setup.missionRecordKey,
    sourceHash:setup.sourceHash,bindingHash:binding.bindingHash}
  const start=performance.now()
  try{
    const f=certify(row)
    assert.equal(f.deploymentGeometryBindingHash,binding.bindingHash)
    assert.equal(f.seedId,seedId)
    assert.ok(f.rulesLayerFrozen && f.missionMarkerPlacementHash && f.roomFreezeHash)
    for(const key of ['roomFreezeHash','missionMarkerPlacementHash','missionSpatialReachabilityAuditHash',
        'everyEntrySegmentUsable','everySideEnterableByAtLeastOneCurrentBase',
        'everyMarkerAndQuarterReachableByAtLeastOneCurrentBase','opposingSidesConnectedByAtLeastOneCurrentBase'])
      record[key]=f[key]
  }catch(e){
    record.error=e.message.slice(0,300)
    process.exitCode=1
  }
  await atomicWrite(path,JSON.stringify(record,null,2)+'\n')
  console.log(code,record.error||'certified',Math.round(performance.now()-start))
}
