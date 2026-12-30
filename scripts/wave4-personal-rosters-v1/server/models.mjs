// Only fixed profiles are accepted. A client cannot supply a URL or override the model.
import {createProviderProfile} from '../../packages/character-agent/contracts-v1.mjs'
import {STARCRAFT_TMG_TICKET_23_LIVE_FLASH_PROVIDER_PROFILE_V1 as flash} from '../../content/provider/ticket-23-live-provider-profiles-v1.mjs'
import {createStarcraftTmgProviderEgressWorkerPortV1 as worker} from '../../luna/packages/secure-provider-runtime/provider-egress-worker-port-v1.mjs'
import {createStarcraftTmgProviderProfileRegistryV1 as registry} from '../../luna/packages/secure-provider-runtime/provider-profile-registry-v1.mjs'
import {requireValue} from './vault.mjs'
export const luna=createProviderProfile({
  providerProfileId:'starcraft-tmg.wave4.battle.gpt-5.6-luna.xhigh.v1',version:'1.0.0',
  provider:'openai-api-direct',baseUrl:'https://api.openai.com/v1',model:'gpt-5.6-luna',
  thinkingMode:'provider_default',reasoningEffort:'xhigh',temperature:1,topP:1,
  contextBudget:400000,outputBudget:12288,toolSupport:true,timeoutMs:120000,
  retryPolicy:{maxAttempts:1,owner:'wave4-v31-taldarim-stukov',internalRetry:false},
  fallbackPolicy:'fail_closed',extensions:{maxOutputField:'max_completion_tokens',sendReasoningEffort:true}
})
export function battleProfile(type){
  requireValue(type==='deepseek'||type==='luna','MODEL_LOCKED')
  return type==='luna'?luna:flash
}
const str={type:'string'},array=items=>({type:'array',items})
const object=properties=>({type:'object',properties,required:Object.keys(properties),additionalProperties:false})
const contracts={
  army:object({tactics:array(str),units:array(object({unitId:str,size:{...str,enum:['small','large']},upgrades:array(str)}))}),
  plan:object({objective:str,deployment:str,priorities:array(str),adaptation:str,roles:array(object({id:str,task:str}))}),
  action:object({id:str,parametersJson:str,reason:str}),
  companion_reply:object({text:str})
}
export function forLuna(request){
  const [channel]=request.responseContract.allowedChannels
  requireValue(Object.hasOwn(contracts,channel)&&request.responseContract.allowedChannels.length===1,'LUNA_CHANNEL')
  const tool={name:'submit_'+channel,description:'Commit one '+channel+' using only the current task facts.',
    parameters:contracts[channel],strict:true}
  const instruction=' Call '+tool.name+' exactly once with the channel value as arguments. Omit the channels wrapper.'+
    (channel==='action'?' Encode parameters as the string parametersJson, e.g. "{}" for a complete entry.':'')
  return {...request,promptPack:'wave4_luna_'+channel+'_v1',maxOutputUnits:luna.outputBudget,
    userMessage:request.userMessage+instruction,agentLoop:{mode:'native_tools',toolChoice:'required',
      tools:[{type:'function',function:tool}],continuationMessages:[]}}
}
export function readLuna(request,result){
  const channel=request.responseContract.allowedChannels[0]
  const calls=result.output?.providerTurn?.toolCalls
  const r=result.usageReceipt
  requireValue(r?.requestedModel===luna.model && (r.reportedModel===luna.model||r.reportedModel?.startsWith(luna.model+'-'))&&
    r.sentReasoningEffort==='xhigh','UNEXPECTED_MODEL')
  // Retain the provider receipt even if the selected channel needs a correction.
  let value=calls?.length===1&&!calls[0].argumentIssue&&calls[0].name==='submit_'+channel?calls[0].arguments:null
  if(value&&channel==='action'){
    try{
      const parameters=JSON.parse(value.parametersJson)
      value=parameters&&typeof parameters==='object'&&!Array.isArray(parameters)?{id:value.id,reason:value.reason,parameters}:null
    }catch{value=null}
  }
  return {...result,output:{channels:{[channel]:value}}}
}
export function lunaRegistry(){
  return registry({entries:[{providerProfile:luna,completionPath:'/responses',transportTimeoutMs:300000,
    requestOutputLimit:luna.outputBudget}],allowedProviders:[luna.provider]})
}
export function lunaPort(){
  const raw=worker({providerProfileRegistry:lunaRegistry(),maxWorkers:1,maxOutputBytes:1024*1024,
    handshakeTimeoutMs:30000,shutdownGraceMs:4500})
  return {
    attachCredential:args=>raw.attachCredential(args),
    close:()=>raw.close(),
    async complete({workerRef,providerRequest}){
      const response=await raw.complete({workerRef,providerRequest:forLuna(providerRequest)})
      return readLuna(providerRequest,response)
    }
  }
}
