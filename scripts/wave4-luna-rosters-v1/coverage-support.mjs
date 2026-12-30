import {readFileSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {atomicWrite} from '../lib/development-context.mjs'

const file=name=>join(import.meta.dirname,name)
const read=name=>JSON.parse(readFileSync(file(name)))
const hash=name=>createHash('sha256').update(readFileSync(file(name))).digest('hex')
const recommendations=read('coverage.json'), report=read('coverage-report.json')
const sources=read('presets.json')
assert.equal(hash('presets.json'),report.originalHash)
const dataset=read('../../build/showcase-launch-20261227-Cr9RPs/flow17/content/source-releases/wave4-20261127/dataset.json')
const groups=new Map()
const race=['Terran','Zerg','Protoss']
const frequencies={}
const uniqueByScale={500:new Set(),2000:new Set()}
const styles={}
const ids=new Set()
assert.equal(recommendations.length,report.assignments.length)
for(const [index,p] of recommendations.entries()){
  const {key,id,sourceId}=report.assignments[index]
  assert.equal(p.id,id)
  assert.ok(!ids.has(id))
  ids.add(id)
  const code=key.slice(0,-1)
  const source=sources.find(s=>s.id===sourceId)
  const {army}=p
  assert.deepEqual(army,{...source.army,id,deploymentId:p.deploymentRecordKey.split(':')[1]})
  assert.ok(!Object.hasOwn(p,'opponentFactionId')&&race.includes(p.opponentRace)&&race.includes(army.faction))
  assert.ok(['balanced','control','aggressive'].includes(p.style))
  frequencies[sourceId]=(frequencies[sourceId]||0)+1
  uniqueByScale[army.mineralsLimit].add(sourceId)
  styles[p.style]=(styles[p.style]||0)+1
  if(!groups.has(code))groups.set(code,[])
  groups.get(code).push(p)
}
assert.deepEqual(frequencies,report.counts)
const tables=[]
for(const [code,rows] of groups){
  const {seedId,deploymentRecordKey,setupId,army}=rows[0]
  assert.equal(rows.length,9)
  for(const ai of race)for(const enemy of race){
    assert.equal(rows.filter(r=>r.army.faction===ai&&r.opponentRace===enemy&&r.seedId===seedId&&
      r.setupId===setupId&&r.deploymentRecordKey===deploymentRecordKey).length,1)
  }
  const ref='checks/coverage/'+code+'.json'
  const table={code,seedId,setupId,deploymentRecordKey,deployment:dataset.recordsByKey[deploymentRecordKey].payload.name,
    missionRecordKey:'faction_cards:'+army.missionId,recommendations:rows.length,status:'pending'}
  if(existsSync(file(ref))){
    const record=read(ref)
    for(const key of ['code','seedId','deploymentRecordKey','missionRecordKey'])assert.equal(record[key],table[key])
    table.evidence=ref
    if(record.error){
      table.status='rejected'
      table.error=record.error
      // Compare only the corresponding staged PvE check, never admissions
      // for other missions, card revisions, maps or deployments.
      const alternative='../wave4-personal-rosters-v1/checks/'+code+'.json'
      if(existsSync(file(alternative))){
        const check=read(alternative)
        for(const key of ['code','seedId','deploymentRecordKey','bindingHash','sourceHash'])
          assert.equal(check[key],record[key])
        assert.ok(check.roomFreezeHash&&check.reachabilityHash&&check.lowWalls?.length)
        table.pveOverride={evidence:alternative,lowWalls:check.lowWalls,roomFreezeHash:check.roomFreezeHash}
      }
    }else{
      assert.ok(record.roomFreezeHash&&record.missionMarkerPlacementHash&&record.missionSpatialReachabilityAuditHash)
      table.status='certified'
    }
  }
  tables.push(table)
}
assert.equal(new Set(tables.map(t=>[t.setupId,t.seedId,t.deploymentRecordKey].join('/'))).size,tables.length)
const statuses=Object.fromEntries(['certified','rejected','pending'].map(status=>[status,tables.filter(t=>t.status===status).length]))
const verifiedAdjustments=tables.filter(t=>t.pveOverride).length
const pve={certified:statuses.certified+verifiedAdjustments,verifiedAdjustments,
  rejectedWithoutVerifiedAdjustment:statuses.rejected-verifiedAdjustments,pending:statuses.pending}
if(process.argv.includes('--final')){
  assert.equal(tables.length,60)
  assert.equal(statuses.pending,0)
  assert.equal(new Set(tables.map(t=>t.deploymentRecordKey)).size,13)
  assert.equal(report.totals.missing,0)
}
const scaleSummary=Object.entries(uniqueByScale).map(([minerals,chosen])=>({minerals:+minerals,
  selections:recommendations.filter(r=>r.army.mineralsLimit===+minerals).length,sourcePresets:chosen.size}))
const summary={coverageSha256:hash('coverage.json'),recommendations:recommendations.length,
  uniqueArmies:report.totals.uniqueArmies,styles,scaleSummary,statuses,pve,tables}
await atomicWrite(file('coverage-support.json'),JSON.stringify(summary,null,2)+'\n')
console.log('defaults',statuses,'pve',pve,'armies',scaleSummary,'styles',styles)
for(const t of tables.filter(t=>t.error))console.log(t.code,t.deployment,t.seedId,t.error)
