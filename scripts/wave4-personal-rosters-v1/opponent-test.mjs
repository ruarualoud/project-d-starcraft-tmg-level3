import {registerHooks} from 'node:module'
import {existsSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {randomUUID} from 'node:crypto'
import assert from 'node:assert/strict'
import {createLedger} from './server/meter.mjs'
const root=resolve(process.argv[2])
assert(root.startsWith(resolve(import.meta.dirname,'../../build/personal-server-')))
assert(existsSync(join(root,'.personal-staging')))
let received
globalThis.testWorker=()=>({
  async attachCredential({providerProfile}){return {ok:true,workerRef:providerProfile.model}},
  async complete({workerRef,providerRequest:r}){
    received=r.promptNodes[0].content
    return {output:{channels:{action:{id:'f0',parameters:{}}}},
      usageReceipt:{status:200,physicalAttempts:1,automaticRetries:0,requestedModel:workerRef,requestId:r.requestId,
        usage:{inputUnits:37,outputUnits:11,totalUnits:48}}}
  },close(){}
})
registerHooks({load(url,context,load){
  const result=load(url,context)
  if(!url.endsWith('/scripts/support/pd-opponent.mjs'))return result
  const src=String(result.source)
  assert(src.includes("const port=type==='luna'?lunaPort():worker("))
  return {...result,source:src.replace("const port=type==='luna'?lunaPort():worker(",'const port=globalThis.testWorker(')}
}})
const {createOpponent}=await import(join(root,'scripts/support/pd-opponent.mjs'))
const ledger=createLedger(':memory:'),job=ledger.create(randomUUID(),'local','launched',{},80000)
const agent=await createOpponent(async()=>({credentialBytes:Buffer.from('mock-not-a-real-credential')}))
const plan={body:{objective:'Hold primary'},hash:'test-hash'}
const request={scope:{seatKey:'player2'},credentialMaterialIncluded:false,
  roomProjection:{state:{round:1}},legalSpace:{finiteActions:[{actionKey:'pass1',action:{actionType:'pass'}}],parameterDomains:[]}}
const result=await agent.decide(request,{},{},{},()=>{},plan,ledger.meter(job.id))
assert.equal(result.ok,true,result.reason)
assert.equal(result.proposal.actionKey,'pass1')
assert.deepEqual(received.pregamePlan,plan.body)
assert.equal(received.planHash,plan.hash)
const usage=ledger.meter(job.id).summary()
assert.equal(usage.total,48)
assert.equal(usage.phases[0].phase,'battle')
await agent.close()
ledger.close()
console.log('Opponent received bound Plan, chose current legal action and settled battle usage.')
