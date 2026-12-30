import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {atomicWrite} from '../lib/development-context.mjs'
import {openProduct,compilePreset} from './product.mjs'
import {inspect,generate,saved,attempt} from './luna.mjs'
import {tables,meetingProduct} from './coverage-tables.mjs'
import {coverageBatches,bindSelections,raceOrder} from './coverage-plan.mjs'
import {sha} from './brief.mjs'

const file=name=>join(import.meta.dirname,name)
const load=name=>JSON.parse(readFileSync(file(name)))
const write=(name,data,spaces=2)=>atomicWrite(file(name),JSON.stringify(data,null,spaces)+'\n')
const originalHash='74940124dbdbd7d12ba8c365a0959e861565c741e716a2fdf120df46835399d9'
function checkSource(){
  assert.equal(createHash('sha256').update(readFileSync(file('presets.json'))).digest('hex'),originalHash)
}

function verifiedCandidates(product){
  checkSource()
  const candidates=load('presets.json')
  const {accepted}=load('report.json')
  assert.equal(candidates.length,30)
  const seen=new Map()
  for(const p of candidates){
    const row=accepted.find(r=>r.id===p.id)
    assert.equal(row.sha256,sha(p))
    if(!seen.has(row.batch))seen.set(row.batch,saved(product,row.batch))
    const {jobs,rosters,usageReceipt}=seen.get(row.batch)
    const job=jobs.find(j=>j.id===p.id)
    const choice=rosters.find(c=>c.id===p.id)
    const rebuilt=compilePreset(product,job,choice,Date.parse(usageReceipt.finishedAt))
    assert.equal(sha(rebuilt.preset),sha(p))
  }
  return candidates
}

// Exclude labels, timestamps, mission and deployment bindings from the count.
function armyKey(army){
  const units=army.roster.map(u=>JSON.stringify([u.unitId,u.size,u.activeUpgrades.map(n=>u.availableUpgrades[n].name).sort()])).sort()
  return sha([army.mineralsLimit,army.factionCardId,[...army.tacticalCardIds].sort(),units])
}
const tuple=p=>[p.setupId,p.seedId,p.deploymentRecordKey,p.army.faction,p.opponentRace].join('/')
function validate(p,row,source,product){
  assert.ok(!Object.hasOwn(p,'opponentFactionId')&&raceOrder.includes(p.opponentRace))
  assert.equal(p.seedId,row.seedId)
  assert.equal(p.deploymentRecordKey,row.deploymentRecordKey)
  assert.equal('faction_cards:'+p.army.deploymentId,p.deploymentRecordKey)
  assert.equal('faction_cards:'+p.army.missionId,row.setup.missionRecordKey)
  assert.equal(p.army.faction,source.army.faction)
  assert.equal(armyKey(p.army),armyKey(source.army))
  const factory=row.code.startsWith('L7')?product.coverage.supplement:product
  assert.equal(row.setup.sourceHash,factory.release.releaseContext.manifest.manifestHash)
  const audit=factory.audit(p.army,row.setup)
  assert.equal(audit.race,p.army.faction)
}

function build(product){
  const {t,candidates}=product.coverage
  const output=[],usage=[],assignments=[],counts={},failures=[]
  for(const batch of coverageBatches){
    failures.push(...attempt(batch).failures)
    const reply=saved(product,batch)
    if(!reply)continue
    const {choices,usageReceipt:r}=reply
    const selected=bindSelections(product,batch,choices)
    usage.push({batch,requestId:r.requestId,model:r.reportedModel,effort:r.sentReasoningEffort,receiptHash:r.receiptHash,
      input:r.usage.inputUnits,output:r.usage.outputUnits,selections:selected.length})
    for(const {preset:p,key,token,sourceId} of selected){
      const row=t.rows.find(t=>t.code===key.slice(0,-1))
      validate(p,row,candidates.find(c=>c.id===sourceId),product)
      output.push(p)
      assignments.push({id:p.id,batch,key,token,sourceId})
      counts[sourceId]=(counts[sourceId]??0)+1
    }
  }
  const keys=new Set(output.map(tuple))
  assert.equal(keys.size,output.length)
  assert.equal(new Set(output.map(p=>p.id)).size,output.length)
  const missing=[]
  for(const row of t.rows)for(const ai of raceOrder)for(const opponent of raceOrder){
    const k=[row.setup.id,row.seedId,row.deploymentRecordKey,ai,opponent].join('/')
    if(!keys.has(k))missing.push(k)
  }
  assert.equal(missing.length+output.length,t.rows.length*9)
  const uniqueArmies=new Set(output.map(p=>armyKey(p.army))).size
  const totals={recommendations:output.length,uniqueArmies,missing:missing.length,successfulRequests:usage.length,
    input:usage.reduce((n,r)=>n+r.input,0),output:usage.reduce((n,r)=>n+r.output,0)}
  return {output,report:{originalHash,totals,usage,failures,counts,missing,assignments}}
}

async function publish(product){
  const {output,report}=build(product)
  assert.ok(output.length)
  if(existsSync(file('coverage.json'))){
    const previous=load('coverage.json')
    const byId=new Map(output.map(p=>[p.id,sha(p)]))
    for(const p of previous)assert.equal(byId.get(p.id),sha(p),'PREVIOUS_RECOMMENDATION_CHANGED')
  }
  checkSource()
  await write('coverage-report.json',report)
  await write('coverage.json',output,0)
  console.log('saved',report.totals)
}

function precheck(product,batch){
  const {req,mark}=inspect(product,batch)
  const schema=req.agentLoop.tools[0].function.parameters
  const fixture=Object.fromEntries(schema.required.map(k=>[k,['1B','2A','1C']]))
  const bound=bindSelections(product,batch,JSON.parse(JSON.stringify(fixture)))
  assert.equal(bound.length,schema.required.length*3)
  for(const {key,sourceId,preset} of bound){
    const row=product.coverage.t.rows.find(t=>t.code===key.slice(0,-1))
    assert.equal(preset.army.faction[0],key.at(-1))
    assert.equal(armyKey(preset.army),armyKey(product.coverage.candidates.find(c=>c.id===sourceId).army))
    assert.equal(preset.army.deploymentId,row.deploymentRecordKey.split(':')[1])
    assert.ok(!('opponentFactionId' in preset))
  }
  assert.throws(()=>bindSelections(product,batch,{}))
  fixture[schema.required[0]]=['9B','1B','1B']
  assert.throws(()=>bindSelections(product,batch,fixture))
  assert.deepEqual(inspect({...product,opponentArmy:{untrusted:true}},batch).mark,mark)
  console.log('prepared',batch,bound.length,mark.wireBytes)
}

const [cmd='--inspect',...names]=process.argv.slice(2)
assert.ok(['--inspect','--verify','--export','--paid','--recover'].includes(cmd))
assert.ok(names.every(b=>coverageBatches.includes(b)))
if(['--paid','--recover'].includes(cmd))assert.ok(names.length)
const product=await openProduct()
const candidates=verifiedCandidates(product)
const t=tables(product)
const supplement=meetingProduct(product)
const supplemental=tables(supplement)
assert.equal(supplemental.rows.length,6)
t.rows.push(...supplemental.rows)
product.coverage={candidates,t,supplement}
if(cmd==='--verify'){
  const {output,report}=build(product)
  assert.equal(report.missing.length,0)
  assert.deepEqual(load('coverage-report.json'),report)
  assert.equal(sha(load('coverage.json')),sha(output))
  console.log('verified',report.totals)
}else if(cmd==='--export')await publish(product)
else for(const batch of names.length?names:coverageBatches){
  precheck(product,batch)
  if(cmd==='--inspect')continue
  await generate(product,batch,cmd==='--recover')
  await publish(product)
}
checkSource()
