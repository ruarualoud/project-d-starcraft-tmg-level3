import assert from 'node:assert/strict'
import {readFileSync,existsSync,mkdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {registerHooks} from 'node:module'
import {createStarcraftTmgProviderProfileRegistryV1,lunaProfile,model,effort}
  from '../../build/wave4-seat-luna-20261213-2aoJCZ/transport.mjs'
import {wave4OriginalBattleProfile} from '../../../../../build/wave4-machine-sync-v31-254edb44bc80/candidate/scripts/support/wave4-original-openai-worker.mjs'
import {hashStarcraftTmgContract} from '../../../../../build/wave4-machine-sync-v31-254edb44bc80/candidate/packages/authoritative-engine/referee-crypto-v1.mjs'
import {createStarcraftTmgProviderEgressWorkerPortV1} from '../../../../../build/wave4-r3-distance-window-effort-20261204/luna-split-trial/runtime/packages/secure-provider-runtime/provider-egress-worker-port-v1.mjs'
import {requestFor,batches,sha,jobsFor} from './brief.mjs'
import {compilePreset} from './product.mjs'
import {preflight} from './preflight.mjs'
import {coverageBatches,coverageRequest} from './coverage-plan.mjs'

const profile=lunaProfile(wave4OriginalBattleProfile)
assert.equal(model,'gpt-5.6-luna')
assert.equal(effort,'xhigh')
const registry=createStarcraftTmgProviderProfileRegistryV1({
  entries:[{providerProfile:profile,completionPath:'/responses',transportTimeoutMs:300000,requestOutputLimit:16384}],
  allowedProviders:['openai-api-direct']})
const profileRef={id:profile.providerProfileId,version:profile.version,hash:profile.integrity.hash}
const {egressBinding:binding}=await registry.resolveEgressBinding({profileRef})
assert.equal(binding.endpoint.hostname,'api.openai.com')
assert.equal(binding.endpoint.path,'/v1/responses')

// Same offline wire inspector as the existing continuous seat adapter. Only export
// the two pure serialization functions on a separate import. No worker changes.
async function serializers(){
  const target=new URL('../../../../../build/wave4-r3-distance-window-effort-20261204/luna-split-trial/runtime/packages/secure-provider-runtime/provider-egress-transport-v1.mjs?public-roster-inspect',import.meta.url)
  const hook=registerHooks({load(url,ctx,next){
    if(url!==target.href)return next(url,ctx)
    return {format:'module',shortCircuit:true,source:readFileSync(target,'utf8')+'\nexport {requestBody,normalizeProviderRequest};'}
  }})
  try{return await import(target.href)}finally{hook.deregister()}
}
const {requestBody,normalizeProviderRequest}=await serializers()

export function inspect(product,batch){
  const failures=[]
  const revision=batch.endsWith('-fix')
  if(revision){
    const source=batch.slice(0,-4)
    const prior=saved(product,source)
    assert.ok(prior,'MISSING_PRIOR_LUNA_RESPONSE')
    for(const job of jobsFor(product,source)){
      const matches=prior.rosters.filter(r=>r.id===job.id)
      assert.equal(matches.length,1)
      try{compilePreset(product,job,matches[0],Date.parse(prior.usageReceipt.finishedAt))}
      catch(error){failures.push({choice:matches[0],error:error.message.slice(0,220)})}
    }
  }
  const coverage=coverageBatches.includes(batch)
  const req=coverage?coverageRequest(product,batch):requestFor(product,batch,revision?failures:undefined)
  const body=JSON.parse(requestBody(normalizeProviderRequest(req,binding),binding))
  assert.equal(body.model,model)
  assert.equal(body.reasoning.effort,effort)
  assert.equal(body.tools.length,1)
  assert.equal(body.tools[0].name,coverage?'choose_matchups':'write_rosters')
  assert.equal(body.tool_choice,'required')
  assert.equal(body.store,false)
  assert.equal(body.input.length,2)
  assert.ok(!body.previous_response_id)
  assert.doesNotMatch(JSON.stringify(body),/opponentArmy|playerArmy|playerRoster|roomId|seatToken|userId|accountId/i)
  return {req,mark:{batch,requestId:req.requestId,model,effort,wireHash:sha(body),wireBytes:Buffer.byteLength(JSON.stringify(body))}}
}

const folder=join(import.meta.dirname,'receipts')
const read=file=>JSON.parse(readFileSync(file,'utf8'))
const once=(file,data)=>writeFileSync(file,JSON.stringify(data,null,2)+'\n',{flag:'wx',flush:true,mode:0o600})
// Advance only past recorded transport failures. An unfinished dispatch,
// or a received reply with bad content, must never silently cause another call.
export function attempt(batch){
  assert.ok(batches.includes(batch)||coverageBatches.includes(batch))
  const failures=[]
  for(let i=0;;i++){
    const suffix=i?'-retry'+i:''
    const prefix=join(folder,batch+suffix)
    if(!existsSync(prefix+'.failure.json'))return {prefix,suffix,failures}
    assert.ok(existsSync(prefix+'.request.json')&&!existsSync(prefix+'.reply.json'))
    failures.push({batch,requestId:read(prefix+'.request.json').requestId,...read(prefix+'.failure.json')})
  }
}
export function saved(product,batch){
  const {prefix,suffix}=attempt(batch)
  if(!existsSync(prefix+'.reply.json'))return null
  const {mark,req}=inspect(product,batch)
  mark.requestId+=suffix
  assert.deepEqual(read(prefix+'.request.json'),mark)
  const {usageReceipt,output}=read(prefix+'.reply.json')
  const {receiptHash,...fields}=usageReceipt
  assert.equal(hashStarcraftTmgContract(fields),receiptHash)
  assert.equal(fields.responseFingerprint,sha(output))
  assert.equal(fields.requestId,mark.requestId)
  assert.equal(fields.egressPolicyHash,binding.policyHash)
  assert.equal(fields.status,200)
  assert.equal(fields.requestedModel,model)
  assert.ok(fields.reportedModel===model||fields.reportedModel?.startsWith(model+'-'),'LUNA_MODEL_MISMATCH')
  assert.equal(fields.sentReasoningEffort,effort)
  assert.equal(fields.physicalAttempts,1)
  assert.equal(fields.automaticRetries,0)
  const {toolCalls}=output.providerTurn
  assert.equal(toolCalls.length,1)
  const [call]=toolCalls
  if(coverageBatches.includes(batch)){
    assert.ok(!call.argumentIssue && call.name==='choose_matchups')
    return {choices:call.arguments,usageReceipt}
  }
  assert.ok(!call.argumentIssue && call.name==='write_rosters')
  assert.ok(Array.isArray(call.arguments.rosters))
  const jobs=req.promptNodes[0].content.jobs
  return {rosters:call.arguments.rosters,usageReceipt,jobs}
}

// Only the CLI's explicit paid command enters this function. Do not reuse
// forSeat(), which binds an unrelated archived game and its receipts file.
export async function generate(product,batch,recover=false){
  const {req,mark}=inspect(product,batch)
  if(saved(product,batch))return
  const {prefix,suffix,failures}=attempt(batch)
  assert.equal(failures.length>0,recover,'EXPLICIT_RECOVERY_ONLY')
  for(const [i,failure] of failures.entries()){
    const previousSuffix=i?'-retry'+i:''
    const previous=read(join(folder,batch+previousSuffix+'.request.json'))
    assert.deepEqual(previous,{...mark,requestId:mark.requestId+previousSuffix})
    assert.ok(['PROVIDER_TRANSPORT_FAILED','PROVIDER_DNS_RESOLUTION_FAILED','PROVIDER_TIMEOUT'].includes(failure.code))
    const interrupted=coverageBatches.includes(batch)&&failure.code==='PROVIDER_TRANSPORT_FAILED'&&
      failure.status===200&&failure.attempts===1&&failure.progress?.phase==='reading_response_body'&&
      failure.progress.milestonesMs?.responseCompleted===null&&failure.progress.diagnostics?.httpMessageComplete===false&&
      failure.progress.diagnostics.networkErrorCode==='ECONNRESET'
    assert.ok(failure.status===null||interrupted,'CHECK_HTTP_RESULT_BEFORE_REPLACEMENT')
  }
  mark.requestId+=suffix
  req.requestId=mark.requestId
  assert.ok(!existsSync(prefix+'.request.json'),'DISPATCH_ALREADY_RECORDED')
  assert.equal((await preflight()).status,'passed')
  mkdirSync(folder,{recursive:true})
  const {readWave4DevelopmentCredential}=await import('../../../../../build/wave4-machine-sync-v31-254edb44bc80/candidate/scripts/support/wave4-development-keychain.mjs')
  const worker=createStarcraftTmgProviderEgressWorkerPortV1({providerProfileRegistry:registry,maxWorkers:1,
    maxOutputBytes:1024*1024,handshakeTimeoutMs:30000,shutdownGraceMs:4500})
  try{
    const bytes=await readWave4DevelopmentCredential()
    let attachment
    try{
      attachment=await worker.attachCredential({attachmentId:mark.requestId,providerProfile:profile,credentialBytes:bytes})
    }finally{bytes.fill(0)}
    assert.ok(attachment.ok)
    once(prefix+'.request.json',mark)
    console.log('dispatch',batch,model,effort,mark.wireBytes)
    let result
    try{
      result=await worker.complete({workerRef:attachment.workerRef,providerRequest:req})
    }catch(error){
      const receipt=error.safeReceipt
      const failure={code:error.code,status:receipt?.status,attempts:receipt?.physicalAttempts,
        definitelyNotSent:receipt?.requestDefinitelyNotSent,receiptHash:receipt?.receiptHash,
        progress:receipt?.transportProgress}
      once(prefix+'.failure.json',failure)
      throw Error(JSON.stringify(failure))
    }
    once(prefix+'.reply.json',{usageReceipt:result.usageReceipt,output:result.output})
    const {usageReceipt,rosters,choices}=saved(product,batch)
    console.log('received',batch,rosters?.length??Object.keys(choices).length,usageReceipt.usage)
  }finally{await worker.close()}
}
