// Local integration test only. Intercept just the model service in the disposable engine.
// Decisions are supplied interactively at the moment of each request.
import {registerHooks} from 'node:module'
import assert from 'node:assert/strict'
assert(process.send && process.env.PD_INTERACTIVE_TEST==='offline')
const pending=new Map()
process.on('message',({requestId,channels})=>{
  pending.get(requestId)?.(channels)
  pending.delete(requestId)
})
globalThis.interactivePort=()=>({
  async attachCredential({credentialBytes,providerProfile}){
    assert.equal(credentialBytes.toString(),'offline-test-not-a-provider-key')
    return {ok:true,workerRef:providerProfile.model}
  },
  async complete({workerRef,providerRequest:r}){
    const phase=r.responseContract.allowedChannels[0]
    assert(['army','plan','action'].includes(phase))
    const content=r.promptNodes[0].content
    assert(!JSON.stringify(r).includes('offline-test-not-a-provider-key'))
    if(phase!=='action'){
      assert.equal(content.context.information,'faction_only')
      assert(!JSON.stringify(content).includes('player1-unit-'))
    }else assert(content.pregamePlan && content.planHash)
    const channels=await new Promise(resolve=>{
      pending.set(r.requestId,resolve)
      process.send({kind:'decision',requestId:r.requestId,phase,content})
    })
    // This is a synthetic response envelope, never a paid provider usage claim.
    const luna=workerRef==='gpt-5.6-luna'
    const args=phase==='action'?{id:channels.action.id,reason:channels.action.reason,parametersJson:JSON.stringify(channels.action.parameters)}:channels[phase]
    if(luna)assert.equal(r.agentLoop.tools[0].function.name,'submit_'+phase)
    const output=luna?{providerTurn:{toolCalls:[{name:'submit_'+phase,arguments:args}]}}:{channels}
    return {output,usageReceipt:{reportedModel:workerRef,sentReasoningEffort:luna?'xhigh':undefined,offlineFixture:true,status:200,physicalAttempts:1,automaticRetries:0,
      requestId:r.requestId,requestedModel:workerRef,usage:{inputUnits:0,outputUnits:0,totalUnits:0}}}
  },async close(){}
})
registerHooks({load(url,context,next){
  const result=next(url,context)
  if(!url.endsWith('/packages/secure-provider-runtime/provider-egress-worker-port-v1.mjs'))return result
  const marker='export function createStarcraftTmgProviderEgressWorkerPortV1(options = {}) {'
  const src=String(result.source)
  assert.equal(src.split(marker).length,2)
  return {...result,source:src.replace(marker,marker+'return globalThis.interactivePort();')}
}})
