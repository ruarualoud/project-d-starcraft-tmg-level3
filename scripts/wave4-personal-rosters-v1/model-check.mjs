import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {registerHooks} from 'node:module'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {randomUUID} from 'node:crypto'
const root=resolve(process.argv[2])
assert(root.startsWith(resolve(import.meta.dirname,'../../build/personal-server-')))
assert(existsSync(join(root,'.personal-staging')))
const mod=file=>import(join(root,file+'.mjs'))
const {forLuna,readLuna,lunaPort,lunaRegistry,battleProfile}=await mod('scripts/personal/models')
const {createLedger}=await mod('scripts/personal/meter')
const {createStarcraftTmgProviderProfileRegistryV1:registry}=await mod('packages/secure-provider-runtime/provider-profile-registry-v1')
assert.throws(()=>battleProfile('custom'),/MODEL_LOCKED/)
for(const type of ['luna','deepseek']){
  const profile=battleProfile(type)
  const isLuna=type==='luna'
  const target=pathToFileURL(join(root,isLuna?'luna':'','packages/secure-provider-runtime/provider-egress-transport-v1.mjs'))
  target.search='?inspect'
  const hook=registerHooks({load(url,c,next){
    if(url!==target.href)return next(url,c)
    return {format:'module',shortCircuit:true,source:readFileSync(target,'utf8')+'\nexport {requestBody,normalizeProviderRequest};'}
  }})
  const {requestBody,normalizeProviderRequest}=await import(target.href)
  hook.deregister()
  const reg=isLuna?lunaRegistry():registry({entries:[{providerProfile:profile,completionPath:'/chat/completions'}],allowedProviders:[profile.provider]})
  const {egressBinding:b}=await reg.resolveEgressBinding({profileRef:{id:profile.providerProfileId,version:profile.version,hash:profile.integrity.hash}})
  assert.equal(b.endpoint.hostname,isLuna?'api.openai.com':'api.deepseek.com')
  assert.equal(b.endpoint.path,isLuna?'/v1/responses':'/chat/completions')
  // Real credential attachment handshake, no complete() and no provider network.
  const {createStarcraftTmgProviderEgressWorkerPortV1}=await mod('packages/secure-provider-runtime/provider-egress-worker-port-v1')
  const port=isLuna?lunaPort():createStarcraftTmgProviderEgressWorkerPortV1({providerProfileRegistry:reg,maxWorkers:1,handshakeTimeoutMs:30000})
  const bytes=Buffer.from('local-handshake-only')
  try{
    const status=await port.attachCredential({attachmentId:randomUUID(),providerProfile:profile,credentialBytes:bytes})
    assert.equal(status.ok,true,status.reason)
  }finally{bytes.fill(0);await port.close()}
  const ledger=createLedger(':memory:')
  const job=ledger.create(randomUUID(),'test','army',{provider:type},400000)
  const meter=ledger.meter(job.id)
  for(const channel of ['army','plan','action','companion_reply']){
    const req={schemaVersion:'starcraft_tmg_direct_provider_request_v1',requestId:randomUUID(),intent:channel==='action'?'take_turn':'explain',
      promptPack:'wave4_pregame_v1',promptNodes:[{nodeType:'situation',content:{map:'standard-d6-2'}}],
      userMessage:'Provide a JSON result for the task.',responseContract:{allowedChannels:[channel],decisionCandidateSource:'current_menu'},maxOutputUnits:4096}
    const request=isLuna?forLuna(req):req
    const wire=JSON.parse(requestBody(normalizeProviderRequest(request,b),b))
    assert.equal(wire.model,profile.model)
    if(isLuna){
      assert.equal(wire.reasoning.effort,'xhigh')
      assert.equal(wire.tools.length,1);assert.equal(wire.tools[0].name,'submit_'+channel)
      assert.equal(wire.store,false);assert.equal(wire.tool_choice,'required')
      assert.equal(wire.parallel_tool_calls,false)
    }else assert(wire.messages.length)
    const args=channel==='action'?{id:'f0',parametersJson:'{}',reason:'protect'}:{text:'roundtrip'}
    const response={usageReceipt:{status:200,requestId:req.requestId,automaticRetries:0,physicalAttempts:1,
        requestedModel:profile.model,reportedModel:profile.model,sentReasoningEffort:profile.reasoningEffort,
        usage:{inputUnits:10,outputUnits:4,totalUnits:14}},
      output:isLuna?{providerTurn:{toolCalls:[{name:'submit_'+channel,arguments:args}]}}:{channels:{[channel]:args}}}
    const r=await meter.submit(channel,req,async()=>isLuna?readLuna(req,response):response)
    if(isLuna&&channel==='action')assert.deepEqual(r.output.channels.action.parameters,{})
    else assert.deepEqual(r.output.channels[channel],args)
    if(isLuna)assert.throws(()=>readLuna(req,{...response,usageReceipt:{...response.usageReceipt,reportedModel:'other'}}),/UNEXPECTED_MODEL/)
  }
  assert.equal(meter.summary().total,56)
  assert.equal(meter.summary().provider,type)
  console.log(profile.model,b.endpoint.path,'four offline serialization and accounting contracts passed')
  ledger.close()
}
