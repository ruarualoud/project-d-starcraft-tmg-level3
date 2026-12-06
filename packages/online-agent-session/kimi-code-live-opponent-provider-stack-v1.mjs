import {withExperimentQuotaStopV1} from './experiment-quota-stop-v1.mjs';
// Kimi Code owns inference/authentication. Existing live Planner/Action, tools,
// legal execution, match memory and correction loops remain the same product.
import fs from 'node:fs/promises';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {hashStarcraftTmgContract as hash} from '../authoritative-engine/referee-crypto-v1.mjs';
import {createKimiCodeShadowDeliberationV1, decodeKimiCodeJsonReplyV1} from '../roster-planning-workspace/kimi-code-shadow-deliberation-v1.mjs';
import {routedStrategySnapshot} from './live-opponent-provider-stack-v1.mjs';
import {createStarcraftTmgLiveFlashDecisionPortV1} from './live-flash-decision-port-v1.mjs';
import {createSqliteStarcraftTmgLiveDecisionStoreV1} from './sqlite-live-decision-store-v1.mjs';
import {createInMemoryStarcraftTmgPromptArtifactStoreV1} from './prompt-artifact-store-v1.mjs';
import {STARCRAFT_TMG_PROVIDER_PROMPT_ARTIFACT_MAX_BYTES} from '../secure-provider-runtime/provider-egress-contract-v1.mjs';
const copy=structuredClone;
export function kimiBattleRequestV1(artifact,sessionId,roundIndex){
 const bridge=artifact.nodes.find(n=>n.nodeId==='json-agent-query-interface')?.content;
 if(!bridge?.terminalShape||!['planning','action','decision'].includes(bridge.terminalChannel)||artifact.agentLoop)
  throw Error('KIMI_BATTLE_JSON_CHANNEL_REQUIRED');
 const channel=bridge.terminalChannel==='planning'?'planning':'decision';
 const promptNodes=copy(artifact.nodes);
 for(const node of promptNodes){if(node.nodeId==='json-agent-query-interface')node.content.terminalChannel=channel;
   if(node.nodeId==='live-decision-policy'&&node.content?.output)node.content.output.terminalChannel=channel;}
 const schema={type:'object',properties:{[channel]:copy(bridge.terminalShape),
   query_requests:{type:'object',properties:{requests:{type:'array',items:{type:'object',properties:{requestId:{type:'string'},queryKind:{type:'string'},arguments:{type:'object',additionalProperties:true}},required:['requestId','queryKind','arguments'],additionalProperties:false}}},required:['requests'],additionalProperties:false}},additionalProperties:false};
 return {sessionId,roundIndex,roundKind:artifact.responseContract.stage,contextHash:artifact.promptArtifactHash,
  promptPack:artifact.promptPack,promptNodes,responseContract:copy(artifact.responseContract),
  userMessage:'Use exactly the existing stage/channel and tool contracts. Return one public JSON channel only. Host owns tool execution and Rules; no hidden reasoning.',
  responseFormat:{schema,outputContractRef:{id:'starcraft.live.kimi-json-channel',version:'1.0.0',hash:hash(schema)}}};
}

// Complete saved public replies are recovered locally, never sent a second time.
// The caller passes the journal's exact request and prompt binding. Incomplete
// or mismatched calls remain unresolved; schema validity belongs to LiveDecision.
export async function readKimiBattleCompletedResponseV1({dataDirectory,requestHash,promptAssemblyHash}) {
 if(!/^[a-f0-9]{64}$/.test(requestHash)||!/^[a-f0-9]{64}$/.test(promptAssemblyHash))return null;
 let attempt;try{attempt=JSON.parse(await fs.readFile(path.join(dataDirectory,'kimi-attempts',requestHash+'.json'),'utf8'))}catch(e){if(e.code==='ENOENT')return null;throw e;}
 if(attempt.contextHash!==promptAssemblyHash)return null;
 if(attempt.status==='completed')return {ok:true,requestHash,promptAssemblyHash,result:attempt.result,settledAt:attempt.settledAt,source:'kimi-attempts/'+requestHash+'.json'};
 for(const entry of await fs.readdir(dataDirectory,{withFileTypes:true})) {
  if(!entry.isDirectory()||!entry.name.startsWith('kimi-battle-'))continue;
  const directory=path.join(dataDirectory,entry.name);
  for(const name of await fs.readdir(directory)) {
   if(!/^turn-\d+\.request\.private\.json$/.test(name))continue;
   const prefix=path.join(directory,name.replace('.request.private.json',''));
   const request=JSON.parse(await fs.readFile(prefix+'.request.private.json','utf8'));
   if(request.contextHash!==promptAssemblyHash)continue;
   let terminal,checkpoint,rawText;
   try{[terminal,checkpoint,rawText]=await Promise.all([fs.readFile(prefix+'.terminal.private.json','utf8').then(JSON.parse),fs.readFile(prefix+'.public-progress.private.json','utf8').then(JSON.parse),fs.readFile(prefix+'.response.private.txt','utf8')]);}catch(e){if(e.code==='ENOENT')continue;throw e;}
   if(terminal.failed!==false||terminal.acpStopReason!=='end_turn'||terminal.turnReason!=='completed'||terminal.promptReason!=='completed'
    ||terminal.contextHash!==promptAssemblyHash||checkpoint.contextHash!==promptAssemblyHash||checkpoint.sessionId!==terminal.sessionId
    ||checkpoint.publicTextHash!==hash(rawText)||checkpoint.publicBytes!==Buffer.byteLength(rawText)
    ||!['complete_unreviewed','failed_complete_response'].includes(checkpoint.outcome)||!(terminal.usage?.totalUnits>0))continue;
   let output;try{output=decodeKimiCodeJsonReplyV1({request,rawText}).output}catch(e){if(e.code!=='ROSTER_WORKSPACE_OUTPUT_UNPARSEABLE')throw e;output={providerTurn:{kind:'invalid_json',content:rawText}};}
   return {ok:true,requestHash,promptAssemblyHash,source:path.relative(dataDirectory,prefix),settledAt:checkpoint.recordedAt,
    result:{ok:true,output,usageReceipt:terminal.usage,providerEvidence:{reportedModel:'k3',harness:'kimi_code_acp',costAccountingMode:'subscription_usage_only'}}};
  }
 }
 return null;
}

export function createKimiBattleAttemptObserverV1(dataDirectory){return {async observe({requestHash,promptAssemblyHash}){
 if(!/^[a-f0-9]{64}$/.test(requestHash)||!/^[a-f0-9]{64}$/.test(promptAssemblyHash))return {ok:false};
 try{await fs.access(path.join(dataDirectory,'kimi-attempts',requestHash+'.json'));return {ok:false};}
 catch(error){if(error.code!=='ENOENT')throw error;
 // Adapter atomically records 'sending' BEFORE invoking native ACP. Absence
 // proves a local preparation failure, never an ambiguous network call.
 return {ok:true,attempt:{requestHash,promptAssemblyHash,status:'abandoned_before_egress',providerMayHaveBeenCalled:false,chargedUnits:0,usageKnown:true,reportedInputUnits:0,reportedOutputUnits:0,reportedTotalUnits:0,settledAt:new Date().toISOString()}};}
 }};}


// Persist only typed native diagnostics. Provider messages may contain prompts
// or credentials; neither raw messages nor partial answers belong in this row.
export function summarizeKimiBattleFailureV1(error, interruption = null) {
 const nativeKinds = ['KIMI_ACP_EXITED','KIMI_ACP_TIMEOUT','KIMI_ACP_RPC',
  'KIMI_ACP_INVALID_JSON','KIMI_SHADOW_INCOMPLETE_OR_TOOL_USE',
  'ROSTER_WORKSPACE_KIMI_TURN_FAILED','ROSTER_WORKSPACE_KIMI_EMPTY_RESPONSE',
  'ROSTER_WORKSPACE_AMBIGUOUS_DISPATCH_STOP','ROSTER_WORKSPACE_OUTPUT_UNPARSEABLE'];
 const sources = [error?.code,error?.providerOriginalFailure,error?.message,interruption?.failure];
 const nativeKind = nativeKinds.find(code => sources.some(value =>
  typeof value === 'string' && (value === code || value.startsWith(code + ':')))) || 'unclassified';
 const token = value => typeof value === 'string' && /^[A-Za-z_][A-Za-z0-9_]{0,79}$/.test(value) ? value : null;
 // Native provider error codes are namespaced (for example provider.api_error).
 // Keep that typed code and error class, without copying any provider message.
 const errorCode = value => typeof value === 'string' && value.length <= 80
  && /^[A-Za-z_][A-Za-z0-9_]*(?:\.[A-Za-z_][A-Za-z0-9_]*)*$/.test(value) ? value : null;
 const count = value => Number.isSafeInteger(value) && value >= 0 ? value : null;
 const terminal = error?.terminal || interruption?.terminal;
 return {schema:'kimi_battle_failure_diagnostic_v1',nativeKind,
  responseOutcome: token(interruption?.outcome),
  publicBytes: count(interruption?.publicBytes),
  completeNativeTerminalRecorded: Boolean(terminal),
  terminal: terminal ? {failed:terminal.failed===true,
   acpStopReason:token(terminal.acpStopReason),turnReason:token(terminal.turnReason),
   promptReason:token(terminal.promptReason),errorCode:errorCode(terminal.errorCode),
   errorName:token(terminal.errorName),
   usage:terminal.usage ? Object.fromEntries(['inputUnits','outputUnits','totalUnits']
    .map(key=>[key,count(terminal.usage[key])])) : null} : null,
  rawMessageStored:false,automaticRetryAuthorized:false,trainingTruth:false};
}

export async function createKimiCodeLiveOpponentProviderStackV1(options){
 const {roomId,seatKey,matchBinding,spatialQueryPort,memoryQueryPort}=options;
 if(!roomId||!['player1','player2'].includes(seatKey)||!matchBinding?.bindingHash||!spatialQueryPort?.query)
  throw Error('KIMI_BATTLE_SCOPE_REQUIRED');
 if(options.providerInteractionMode&&options.providerInteractionMode!=='json_channels_v1')throw Error('KIMI_BATTLE_JSON_CHANNEL_REQUIRED');
 const dataDirectory=path.resolve(options.dataDirectory);await fs.mkdir(dataDirectory,{recursive:true});
 const sessionId='kimi-battle-'+randomUUID(),sessionBindingHash=hash({roomId,seatKey,sessionId,binding:matchBinding.bindingHash});
 const strategySkillSnapshot=routedStrategySnapshot(options.strategyEntries,options.ownFaction,options.opponentFaction);
 const scope={gameId:'starcraft-tmg',roomId,seatKey,matchBindingHash:matchBinding.bindingHash};
 const maxOutputUnits=32768;
 const harness=await (options.harnessFactory??createKimiCodeShadowDeliberationV1)({
  directory:path.join(dataDirectory,sessionId),maxCalls:100000,timeoutMs:600000,maxCompletionTokens:maxOutputUnits,outputValidation:"live_decision_consumer",
  instructions:'You are a game decision model in Project D. Follow the supplied live player-view, stage, Skill, memory and exact tool/Rules evidence. Return only the requested public JSON. Do not access files, external tools, credentials, hidden enemy data or hidden chain-of-thought. This process proposes decisions; the Host alone validates and applies game actions.'});
 const port=await harness.factory.createForRun({sessionId,runKind:'live_match',planHash:matchBinding.bindingHash});
 const profileBody={providerId:'kimi-code-cli-acp',model:'k3',promptProtocol:'json_channels_v1',transport:'native_kimi_code_acp'};
 const profile={providerId:profileBody.providerId,model:'k3',profileRef:{id:'starcraft-kimi-code-k3',version:'1.0.0',hash:hash(profileBody)},maxOutputUnits};
 const promptArtifactStore=createInMemoryStarcraftTmgPromptArtifactStoreV1({maxArtifacts:8,maxArtifactBytes:STARCRAFT_TMG_PROVIDER_PROMPT_ARTIFACT_MAX_BYTES});
 const decisionStore=options.store??createSqliteStarcraftTmgLiveDecisionStoreV1({filename:path.join(dataDirectory,'live-decisions.sqlite')});
 const receiptsDirectory=path.join(dataDirectory,'kimi-attempts');await fs.mkdir(receiptsDirectory,{recursive:true});let round=0;
 const atomic=async(file,value)=>{await fs.writeFile(file+'.next',JSON.stringify(value),{mode:0o600});await fs.rename(file+'.next',file);};
 const supervisor={async readState(){return {providerId:profile.providerId,model:'k3',harness:'kimi_code_acp'};},async sendTurn(input){
  const resolved=promptArtifactStore.resolve(input.promptAssemblyRef);
  if(!resolved.ok)return {ok:false,reason:resolved.reason};
  const artifact=resolved.artifact;
  if(input.sessionId!==sessionId||artifact.sessionId!==sessionId||artifact.sessionBindingHash!==sessionBindingHash
    ||input.boundedRequest.requestPayloadHash!==artifact.promptArtifactHash||input.providerProfileRef.hash!==profile.profileRef.hash)
    return {ok:false,reason:'KIMI_BATTLE_BINDING_MISMATCH'};
  let request;try{request=kimiBattleRequestV1(artifact,sessionId,++round);}catch(error){return {ok:false,reason:error.code||'KIMI_BATTLE_JSON_CHANNEL_REQUIRED',turn:{chargedUnits:0}};}
  const file=path.join(receiptsDirectory,input.boundedRequest.requestHash+'.json');
  let prior=null;try{prior=JSON.parse(await fs.readFile(file,'utf8'))}catch(e){if(e.code!=='ENOENT')throw e;}
  if(prior){if(prior.contextHash!==request.contextHash)return {ok:false,reason:'KIMI_BATTLE_REQUEST_COLLISION'};
    if(prior.status==='completed')return prior.result;
    return {ok:false,reason:'KIMI_BATTLE_REQUEST_OUTCOME_UNKNOWN',turn:{chargedUnits:1}};}
  await atomic(file,{status:'sending',contextHash:request.contextHash,requestHash:input.boundedRequest.requestHash,promptAssemblyHash:artifact.promptArtifactHash,startedAt:new Date().toISOString()});
  try{const reply=await port.deliberate(request);const result={ok:true,output:reply.output,usageReceipt:reply.receipt.usage,
    providerEvidence:{reportedModel:'k3',harness:'kimi_code_acp',receiptHash:reply.receipt.receiptHash,costAccountingMode:'subscription_usage_only'}};
    await atomic(file,{status:'completed',contextHash:request.contextHash,result,receipt:reply.receipt,settledAt:new Date().toISOString()});return result;
  }catch(error){const reason=String(error.code||'KIMI_BATTLE_PROVIDER_FAILED');
    const interruption=harness.metadata?.()?.interruptions?.findLast(row=>row.contextHash===request.contextHash) || null;
    const diagnostic=summarizeKimiBattleFailureV1(error,interruption);
    await atomic(file,{status:'failed_or_unknown',contextHash:request.contextHash,requestHash:input.boundedRequest.requestHash,reason,diagnostic,settledAt:new Date().toISOString()});
    // Completed malformed JSON is a normal model-output correction, not a
    // transport retry. Preserve exact public bytes and known usage for Live.
    const saved=await readKimiBattleCompletedResponseV1({dataDirectory,requestHash:input.boundedRequest.requestHash,promptAssemblyHash:request.contextHash});
    if(saved?.ok){await atomic(file,{status:'completed',contextHash:request.contextHash,result:saved.result,previousFailure:reason,settledAt:saved.settledAt});return saved.result;}
    return {ok:false,reason,turn:{chargedUnits:1}};}
 }};
 const decisionPort=createStarcraftTmgLiveFlashDecisionPortV1({providerSupervisor:withExperimentQuotaStopV1(supervisor,{file:options.experimentQuotaStopFile,providerId:"kimi_code"}),promptArtifactStore,
  profileAvailabilityPort:{async check(){const a=harness.factory.availability();return {ok:a.available,available:a.available}}},
  strategySkillPort:{async resolve(){return {ok:true,snapshot:strategySkillSnapshot}}},spatialQueryPort,memoryQueryPort,
  providerAttemptObserver:createKimiBattleAttemptObserverV1(dataDirectory),
  providerCompletedResponsePort:{read:binding=>readKimiBattleCompletedResponseV1({dataDirectory,...binding})},
  store:decisionStore,profileCandidates:[profile],providerInteractionMode:'json_channels_v1',costAccountingMode:'subscription_usage_only',
  maxPlanningQueryRounds:options.maxPlanningQueryRounds,maxActionQueryRounds:options.maxActionQueryRounds,maxToolRounds:options.maxToolRounds});
 const preflight=await decisionPort.preflight({scope,matchMode:options.matchMode??'agent_vs_agent'});
 if(!preflight.ok){await harness.close();decisionStore.close?.();throw Error(preflight.reason)}
 const opened=await decisionPort.openMatch({scope,preflightReceipt:preflight,providerSession:{sessionId,connectionEpoch:1,sessionBindingHash},
  budget:{limitCnyMicros:null,maxProviderCalls:100000},resumeClosedMatch:true,promptPack:'selfplay_agent_prompt'});
 if(!opened.ok){await harness.close();decisionStore.close?.();throw Error(opened.reason)}
 return {scope,preflight,opened,decisionPort,strategySkillSnapshot,selectedProfile:profile,costAccountingMode:'subscription_usage_only',
  finalizeMatch:()=>decisionPort.closeMatch({scope}),async close(){await harness.close();decisionStore.close?.();}};
}
