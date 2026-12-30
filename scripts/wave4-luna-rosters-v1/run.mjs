import {readFile,stat} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {atomicWrite} from '../lib/development-context.mjs'
import {openProduct,compilePreset} from './product.mjs'
import {batches,initial,jobsFor,sha} from './brief.mjs'
import {attempt,generate,inspect,saved} from './luna.mjs'
import {preflight} from './preflight.mjs'

const [command='--inspect',...names]=process.argv.slice(2)
const file=path=>join(import.meta.dirname,path)
const load=async path=>JSON.parse(await readFile(file(path),'utf8'))
const save=(path,value)=>atomicWrite(file(path),JSON.stringify(value,null,2)+'\n')
const requested=names.length?names:command==='--inspect'?initial:batches
assert.ok(['--inspect','--paid','--recover','--verify','--export','--openings','--pairs'].includes(command))
assert.ok(requested.every(n=>batches.includes(n)))
assert.ok(!['--paid','--recover'].includes(command)||names.length,'Supply explicit paid batch names')
const product=await openProduct()

async function assemble(){
  const presets=[],accepted=[],rejected=[],usage=[]
  for(const batch of batches){
    const reply=saved(product,batch)
    if(!reply)continue
    const {rosters,usageReceipt:r}=reply
    usage.push({batch,model:r.reportedModel,effort:r.sentReasoningEffort,receiptHash:r.receiptHash,
      physicalAttempts:r.physicalAttempts,input:r.usage.inputUnits,output:r.usage.outputUnits})
    const {jobs}=reply
    for(const choice of rosters){
      if(!jobs.some(j=>j.id===choice.id))rejected.push({batch,error:'UNREQUESTED_ID'})
    }
    for(const job of jobs){
      try{
        const matches=rosters.filter(c=>c.id===job.id)
        assert.equal(matches.length,1,'MISSING_OR_DUPLICATE_ID')
        const {preset,minerals,gas}=compilePreset(product,job,matches[0],Date.parse(r.finishedAt))
        presets.push(preset)
        accepted.push({id:job.id,batch,label:preset.label,minerals,gas,sha256:sha(preset)})
      }catch(error){
        rejected.push({batch,id:job.id,error:error.message.slice(0,220)})
      }
    }
  }
  assert.equal(new Set(presets.map(p=>p.id)).size,presets.length)
  const totals=usage.reduce((a,r)=>({requests:a.requests+r.physicalAttempts,input:a.input+r.input,output:a.output+r.output}),
    {requests:0,input:0,output:0})
  const failures=batches.flatMap(b=>attempt(b).failures)
  const missing=initial.flatMap(batch=>jobsFor(product,batch)).map(j=>j.id)
    .filter(id=>!presets.some(p=>p.id===id))
  for(const row of rejected){
    const correction=accepted.find(a=>a.id===row.id)
    if(correction)row.correctedBy=correction.batch
  }
  return {presets,report:{totals,usage,accepted,missing,rejected,failures}}
}

async function publish(){
  const before=await load('presets.json')
  const {presets,report}=await assemble()
  assert.ok(presets.length,'NO_VERIFIED_LUNA_PRESETS')
  for(const old of before)assert.ok(presets.some(p=>p.id===old.id&&sha(p)===sha(old)),'WOULD_OVERWRITE_VERIFIED_PRESET')
  assert.deepEqual(await load('presets.json'),before,'CONCURRENT_CHANGE')
  await save('report.json',report)
  await save('presets.json',presets)
  console.log('published',presets.length,report.totals,report.rejected.filter(r=>!r.correctedBy))
}

if(command==='--inspect'){
  for(const batch of requested)console.log(inspect(product,batch).mark)
}else if(command==='--paid'||command==='--recover'){
  assert.equal((await preflight()).status,'passed')
  assert.equal(new Set(names).size,names.length)
  for(const batch of names){
    await generate(product,batch,command==='--recover')
    await publish()
  }
}else if(command==='--export'){
  await publish()
}else if(command==='--verify'){
  const {presets,report}=await assemble()
  assert.ok(presets.length,'NO_VERIFIED_LUNA_PRESETS')
  assert.deepEqual(await load('presets.json'),JSON.parse(JSON.stringify(presets)))
  assert.deepEqual(await load('report.json'),JSON.parse(JSON.stringify(report)))
  const faction=id=>product.cat.cards.find(c=>c.isFactionCard&&c.id===id)
  const available=new Set(product.cat.cards.filter(c=>c.isFactionCard).map(c=>c.id))
  for(const setup of product.setups){
    const rows=presets.filter(p=>p.setupId===setup.id)
    const generic=rows.filter(p=>p.seedId==='*'&&p.opponentRace==='*')
    const specific=rows.filter(p=>p.seedId!=='*')
    if(!report.missing.length){
      assert.deepEqual(new Set(generic.map(p=>p.army.factionCardId)),available)
      assert.deepEqual(new Set(specific.map(p=>p.opponentRace)),new Set(['Terran','Zerg','Protoss']))
    }
    for(const p of specific){
      assert.equal(p.seedId,setup.seedId)
      if(p.opponentFactionId)assert.equal(faction(p.opponentFactionId).faction,p.opponentRace)
      const base=generic.find(g=>g.army.factionCardId===p.army.factionCardId)
      if(base)assert.notDeepEqual(product.audit(p.army,setup).recipe,product.audit(base.army,setup).recipe)
    }
  }
  assert.throws(()=>inspect(product,'opponentArmy'),/UNKNOWN_PUBLIC_BATCH/)
  for(const batch of initial){
    const clean=inspect(product,batch).mark
    assert.deepEqual(inspect({...product,opponentArmy:'untrusted',roomId:'untrusted'},batch).mark,clean)
  }
  console.log('verified',presets.length,report.totals,'missing',report.missing)
}else if(command==='--pairs'){
  const {presets}=await assemble()
  for(const setup of product.setups){
    const rows=presets.filter(p=>p.setupId===setup.id&&p.opponentRace==='*'&&p.seedId==='*')
    const control=rows.find(p=>p.army.factionCardId==='daelaam')
    const opponent=rows.find(p=>p.army.factionCardId==='zerg_swarm')
    const path='checks/openings/pair-'+setup.minerals+'.json'
    const record={seedId:setup.seedId,participants:[control,opponent].map(p=>({id:p.id,sha256:sha(p)}))}
    if(await stat(file(path)).catch(()=>null)){
      assert.deepEqual(await load(path),record)
      continue
    }
    await product.opening(setup,opponent.army,setup.seedId,control.army)
    await save(path,record)
    console.log('opened pair',setup.id)
  }
}else{
  // A saved model answer, never a manually supplied list, is the source for an opening.
  const presets=await load('presets.json')
  const {accepted}=await load('report.json')
  for(const batch of requested){
    const reply=saved(product,batch)
    if(!reply)continue
    for(const job of reply.jobs){
      const preset=presets.find(p=>p.id===job.id)
      if(!preset||!accepted.some(a=>a.id===job.id&&a.batch===batch))continue
      const path='checks/openings/'+job.id+'.json'
      if(await stat(file(path)).catch(()=>null)){
        assert.equal((await load(path)).sha256,sha(preset))
        continue
      }
      const matches=reply.rosters.filter(c=>c.id===job.id)
      assert.equal(matches.length,1)
      const {preset:rebuilt,setup}=compilePreset(product,job,matches[0],Date.parse(reply.usageReceipt.finishedAt))
      assert.equal(sha(rebuilt),sha(preset))
      const seedId=job.seedId==='*'?setup.seedId:job.seedId
      await product.opening(setup,preset.army,seedId)
      await save(path,{id:job.id,seedId,sha256:sha(preset),receiptHash:reply.usageReceipt.receiptHash})
      console.log('opened',job.id)
    }
  }
}
