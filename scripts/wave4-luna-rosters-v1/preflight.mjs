import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'
import {atomicWrite} from '../lib/development-context.mjs'
import {runProductBoundaryCheck} from '../lib/product-boundary-check.mjs'
import {openProduct,compilePreset} from './product.mjs'

const directory=join(import.meta.dirname,'checks')
const sample=join(directory,'public-samples.json')
const sourceRef='build/showcase-launch-20261227-Cr9RPs/flow17/scripts/support/pd-rooms.mjs'
const identity={sourceRef,factoryModule:'wave4-v31-frozen-release-v1.mjs',
  factoryExport:'loadWave4V31FrozenReleaseV1',contractVersion:'flow17-public-expo-v1'}
const evidence={checkpointRef:'public-samples.json',evidenceRef:sourceRef}

export async function preflight(){
  return runProductBoundaryCheck({directory,identity,steps:[
    {name:'consume',openProduct,async check(p){
      const rows=[]
      for(const s of p.setups){
        const [,army]=await p.opening(s)
        const {minerals,gas}=p.audit(army,s)
        rows.push({army,minerals,gas})
        console.log('public fixture',s.id,minerals,gas)
      }
      await atomicWrite(sample,JSON.stringify(rows,null,2)+'\n')
      return evidence
    }},
    {name:'coldRecovery',openProduct,async check(p){
      const rows=JSON.parse(await readFile(sample,'utf8'))
      for(const {army,minerals,gas} of rows){
        const {mineralsLimit,factionCardId,tacticalCardIds}=army
        const job={id:'fixture',minerals:mineralsLimit,seedId:'*',opponentRace:'*',style:'balanced',factionCardId}
        const units=army.roster.map(u=>({unitId:u.unitId,size:u.size,upgrades:u.activeUpgrades.map(i=>u.availableUpgrades[i].name)}))
        const built=compilePreset(p,job,{label:'公开验证样例',tacticalCardIds,units},0)
        const saved=JSON.parse(JSON.stringify(built.preset.army))
        assert.deepEqual([built.minerals,built.gas],[minerals,gas])
        assert.deepEqual(p.audit(saved,built.setup),p.audit(army,built.setup))
        assert.throws(()=>p.audit({...saved,officialDatasetHash:'wrong'},built.setup),/SOURCE_MISMATCH/)
        const altered=structuredClone(saved)
        altered.roster[0].activeUpgrades=[0]
        altered.roster[0].availableUpgrades[0].name='unavailable'
        assert.throws(()=>p.audit(altered,built.setup),/升级/)
        if(mineralsLimit===500)assert.throws(()=>p.audit({...saved,roster:saved.roster.slice(0,1)},built.setup),/EXACT_MINERAL/)
        else assert.ok(minerals<2000)
      }
      return {...evidence,cases:rows.length}
    }}
  ]})
}
if(import.meta.main)console.log((await preflight()).status)
