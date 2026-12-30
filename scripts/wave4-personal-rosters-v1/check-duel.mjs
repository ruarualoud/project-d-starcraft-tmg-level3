import {runProductBoundaryCheck,summarizeProductBoundary} from '../lib/product-boundary-check.mjs'
import {atomicWrite} from '../lib/development-context.mjs'
import {createLedger} from './server/meter.mjs'
import {bindPlan} from './server/generator.mjs'
import {readFileSync,existsSync} from 'node:fs'
import {join,resolve,relative} from 'node:path'
import assert from 'node:assert/strict'
const project=resolve(import.meta.dirname,'../..')
const run=resolve(process.argv[2])
const ref=relative(project,run)
assert(/^build\/personal-server-\w{6}\/build\/wave4-web\/duel-\w{6}$/.test(ref))
assert(existsSync(resolve(run,'../../../.personal-staging')))
const read=name=>JSON.parse(readFileSync(join(run,name+'.json')))
const report=read('verification')
const paid=report.mode==='paid local round'
if(!paid)assert.equal(report.mode,'local interactive decisions, no paid model')
const result=await runProductBoundaryCheck({
 directory:join(run,'checkpoint'),
 identity:{factoryModule:'server/meter.mjs',factoryExport:'createLedger',sourceRef:ref+'/verification.json',contractVersion:'1'},
 steps:[{name:'coldRecovery',openProduct:async()=>createLedger(join(run,'preparation.sqlite')),
 async check(ledger){
   const {DatabaseSync}=await import('node:sqlite')
   const db=new DatabaseSync(join(run,'preparation.sqlite'),{readOnly:true})
   const [j]=db.prepare("SELECT owner,id FROM jobs WHERE state='launched'").all()
   db.close()
   const job=ledger.read(j.id,j.owner),p=job.payload
   const snap=read('rooms/'+job.room+'/lineup-source')
   const usage=ledger.byRoom(job.room,j.owner)
   assert.equal(report.provider,usage.provider)
   assert.equal(snap.aiProvider??'deepseek',report.provider)
   assert.equal(snap.aiSeed,'standard-d6-2')
   assert.equal(snap.aiJob,j.id)
   assert.equal(p.context.opponentFaction,snap.recipes.player1.factionRecordKey)
   assert.equal(bindPlan(paid?p.plan.body:read('turn-2-plan-answer'),p.context,snap.recipes.player2).hash,report.planHash)
   assert.equal(snap.aiPlan.hash,report.planHash)
   if(paid){
     assert.equal(report.round,2)
     assert.equal(report.moves[0].round,1)
     assert.equal(report.moves.at(-1).round,2)
     assert(report.moves.slice(0,-1).every(m=>m.round===1))
     assert.equal(p.context.deployment,snap.aiDeployment)
     assert.equal(p.context.deployment,'faction_cards:2NdngLtIeZAprsWr25hM')
     assert.equal(snap.recipes.player2.factionRecordKey,'tactical_cards:daelaam')
     assert.equal(p.provider,report.provider)
     assert.equal(report.model,p.provider==='luna'?'gpt-5.6-luna':'deepseek-flash')
     assert.equal(usage.phases.find(p=>p.phase==='plan').calls,1)
     assert(!usage.phases.some(p=>p.phase==='army'))
     assert.equal(usage.total,report.usage.total)
     assert.equal(usage.pending,report.usage.pending)
     const db2=new DatabaseSync(join(run,'preparation.sqlite'),{readOnly:true})
     const rows=db2.prepare("SELECT phase,status,input,output FROM calls WHERE job=? ORDER BY stamp").all(job.id)
     db2.close()
     assert(rows.every(r=>r.status==='settled'?r.input>0&&r.output>0:r.status==='pending'&&r.input===null&&r.output===null))
     await atomicWrite(join(run,'usage.json'),JSON.stringify({provider:report.provider,model:report.model,usage,calls:rows},null,2)+'\n')
   }else assert.equal(usage.pending,0)
   assert.equal(report.receiptCount,report.moves.length)
   assert(report.matchesCurrent)
   let index=2
   const actions=[]
   for(const [i,m] of report.moves.entries()){
     assert.equal(m.revision,i+1)
     assert.deepEqual(read('move-'+m.revision),m)
     if(m.actor!=='player2')continue
     if(paid){actions.push(m.action);continue}
     const key='turn-'+(++index)+'-action',facts=read(key+'-input'),answer=read(key+'-answer')
     assert.equal(facts.planHash,report.planHash)
     const item=facts.menu.find(x=>x.id===answer.id)
     assert.equal(item?.action?.actionType??item?.actionType,m.action)
     actions.push([m.action,item.action?.pieceId??item.pieceId])
   }
   for(const side of ['player1','player2'])assert(report.moves.some(m=>m.action==='deploy'&&m.actor===side))
   const battle=usage.phases.find(x=>x.phase==='battle')
   if(paid)assert(battle.calls-battle.pending>=actions.length)
   else{
     assert.equal(report.moves.at(-1).next,'player1')
     assert.equal(battle.calls,actions.length)
   }
   return {evidenceRef:ref+'/verification.json',checkpointRef:ref+'/preparation.sqlite#jobs',
     modelRoute:report.provider,receipts:report.receiptCount,actions,externalInference:paid,confirmedTokens:usage.total,pending:usage.pending}
 }}]
})
console.log(summarizeProductBoundary(result),result.passed?.coldRecovery?.actions)
assert.equal(summarizeProductBoundary(result).status,'passed')
