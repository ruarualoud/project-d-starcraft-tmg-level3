import {execFileSync} from 'node:child_process'
import {stripTypeScriptTypes} from 'node:module'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {openProduct} from './product.mjs'

// Read the requested public Expo source directly from its branch, without a checkout.
const rev='codex/wave4-expo-parity-1230'
const git=(...args)=>execFileSync('git',args,{cwd:import.meta.dirname,encoding:'utf8'})
const commit=git('rev-parse',rev).trim()
const src=git('show',commit+':apps/starcraft-tmg-expo/lib/army-calc.ts')
const {computeArmyState,repriceArmyCopy}=await import('data:text/javascript;base64,'+
  Buffer.from(stripTypeScriptTypes(src)).toString('base64'))
const read=async path=>JSON.parse(await readFile(new URL(path,import.meta.url),'utf8'))
const {cat}=await openProduct()
const coverage=process.argv.includes('--coverage')?await read('coverage-report.json'):null
const presets=await read(coverage?'coverage.json':'presets.json')
const {accepted}=await read('report.json')
assert.ok(presets.length && presets.length===(coverage?.assignments.length??accepted.length))
const sources=new Map(coverage?.assignments.map(r=>[r.id,r.sourceId]))
let upgrades=0
for(const {id,army} of presets){
  const target={datasetHash:army.officialDatasetHash,minerals:army.mineralsLimit,
    missionId:army.missionId,deploymentId:army.deploymentId}
  const restored=repriceArmyCopy(army,cat.units,cat.cards,target)
  const {id:_new,name:_label,createdAt:_created,updatedAt:_updated,...actual}=restored
  const {id:_old,name:_oldLabel,createdAt:_oldCreated,updatedAt:_oldUpdated,...expected}=army
  assert.deepEqual(JSON.parse(JSON.stringify(actual)),expected,id)
  const {mineralsUsed,gasUsed}=computeArmyState(restored,cat.cards)
  const row=accepted.find(r=>r.id===(sources.get(id)??id))
  assert.deepEqual([mineralsUsed,gasUsed],[row.minerals,row.gas],id)
  upgrades+=army.roster.reduce((n,u)=>n+u.activeUpgrades.length,0)
}
console.log({commit,restored:presets.length,upgrades})
