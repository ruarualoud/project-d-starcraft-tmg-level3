import {runProductBoundaryCheck,summarizeProductBoundary} from '../lib/product-boundary-check.mjs'
import {createLedger} from './server/meter.mjs'
import {bindPlan} from './server/generator.mjs'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync,existsSync,readdirSync} from 'node:fs'
import {join,resolve,basename,relative} from 'node:path'
import assert from 'node:assert/strict'
const root=resolve(process.argv[2])
assert(root.startsWith(resolve(import.meta.dirname,'../../build/personal-server-')))
assert(existsSync(join(root,'.personal-staging')))
const pair=process.argv.includes('--prepare-only')
const local=join(root,'build/wave4-web')
const dirs=readdirSync(local).filter(n=>/^smoke-\w{6}$/.test(n))
const dir=process.argv.find(v=>/^smoke-\w{6}$/.test(v))??(dirs.length===1?dirs[0]:null)
assert(dirs.includes(dir),'Specify a smoke test directory')
const run=join(local,dir)
const file=join(run,'preparation.sqlite')
const evidenceRef=relative(resolve(import.meta.dirname,'../..'),file)
// Only synthetic smoke data is eligible. Resolve job ownership from the fixture ledger.
function openProduct(){
  const db=new DatabaseSync(file,{readOnly:true})
  const rows=db.prepare('SELECT id,owner FROM jobs').all()
  db.close()
  const ledger=createLedger(file)
  return {ledger,rows,close:ledger.close}
}
const result=await runProductBoundaryCheck({
  directory:join(run,'checkpoint'),
  identity:{factoryModule:'server/meter.mjs',factoryExport:'createLedger',sourceRef:evidenceRef,contractVersion:'1'},
  steps:[{name:'coldRecovery',openProduct,async check({ledger,rows},_,{saveCheckpoint}){
    const modes=new Set()
    let opened=0,preview=0
    for(const row of rows){
      const job=ledger.read(row.id,row.owner)
      const p=job.payload
      const u=ledger.meter(job.id).summary()
      assert.equal(ledger.grantOwner(job.id),p.accountKey?row.owner:undefined)
      assert.equal(u.pending,0)
      assert(!JSON.stringify(job).includes('ephemeral-fixture-only'))
      if(p.personal){
        assert.equal(job.state,'preview')
        assert(p.dual && p.army.id!==p.first.id)
        preview++
        continue
      }
      modes.add(p.context.scale+'/'+p.source)
      assert.equal(u.total,p.source==='agent'?280:140)
      assert.equal(bindPlan(p.plan.body,p.context,p.recipe).hash,p.plan.hash)
      if(p.source==='preset'&&!pair){
        assert.equal(job.state,'launched')
        assert.equal(ledger.byRoom(job.room,row.owner).total,u.total)
        const ref=join(run,'rooms',job.room,'lineup-source.json')
        const record=JSON.parse(readFileSync(ref))
        assert.equal(record.aiJob,job.id)
        assert.deepEqual(record.aiPlan,p.plan)
        assert.deepEqual(record.recipes.player2,p.recipe)
        assert.equal(record.sourceHash,p.context.sourceHash)
        assert.equal(record.aiSeed,p.context.map)
        assert.equal(record.aiMission,p.context.mission)
        assert.equal(record.aiDeployment,p.context.deployment)
        assert.throws(()=>ledger.byRoom(job.room,'different-owner'),/JOB_NOT_FOUND/)
        opened++
        await saveCheckpoint(relative(resolve(import.meta.dirname,'../..'),ref),p.context.scale)
      }else assert.equal(job.state,'ready')
    }
    assert.equal(modes.size,6)
    assert.equal(opened,pair?0:2)
    if(pair)assert.equal(preview,1)
    return {evidenceRef,checkpointRef:evidenceRef+'#jobs',modes:[...modes],opened,preview}
  }}]
})
console.log(basename(root),summarizeProductBoundary(result))
