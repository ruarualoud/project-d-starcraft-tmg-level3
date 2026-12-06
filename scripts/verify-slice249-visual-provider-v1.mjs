import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {createHash} from 'node:crypto';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {compileActiveSandboxProviderArtifactV1 as compile} from '../packages/strategy-skills/active-sandbox-provider-artifact-v1.mjs';
import {normalizeProviderVisualInputsV1,providerVisualContentV1} from '../packages/secure-provider-runtime/provider-visual-input-v1.mjs';
import {createInMemoryStarcraftTmgPromptArtifactStoreV1} from '../packages/online-agent-session/prompt-artifact-store-v1.mjs';
import {createStarcraftTmgDurableProviderGatewayRuntimeV1} from '../packages/secure-provider-runtime/durable-provider-gateway-runtime-v1.mjs';
import {createSqliteStarcraftTmgProviderAttemptStoreV1} from '../packages/secure-provider-runtime/sqlite-provider-attempt-store-v1.mjs';
import {createStarcraftTmgProviderEgressTransportV1} from '../packages/secure-provider-runtime/provider-egress-transport-v1.mjs';
import {createStarcraftTmgProviderProfileRegistryV1} from '../packages/secure-provider-runtime/provider-profile-registry-v1.mjs';
import {STARCRAFT_TMG_TICKET_23_LIVE_FLASH_PROVIDER_PROFILE_V1 as profile} from '../content/provider/ticket-23-live-provider-profiles-v1.mjs';
const [source,out]=process.argv.slice(2); await fs.mkdir(out,{recursive:true});
const seal=(body,key)=>({...body,[key]:hash(body)});
const now=()=>new Date().toISOString();
const observation=JSON.parse(await fs.readFile(source+'/compact-request.json','utf8'));
const frame=(JSON.parse(await fs.readFile(source+'/result.json','utf8'))).frames[0];
const png=await fs.readFile(source+'/'+frame.ref);
observation.content[1].data=png.toString('base64');
const sessionId='sandbox-visual-fixture-session',sessionBindingHash=hash({sessionId}),principalScopeHash=hash({principal:'sandbox-visual-fixture'});
const artifact=compile({observation,sessionId,sessionBindingHash});
const report={status:'running',realModelCalls:0,originalRoomWrites:0,checks:[],
  scope:'actual artifact store -> durable gateway -> transport -> injected HTTPS -> settlement -> SQLite cold read; Host authority and worker adapter injected'};
const promptStore=createInMemoryStarcraftTmgPromptArtifactStoreV1({maxArtifactBytes:8*1024*1024});
const stored=promptStore.put({sessionId,sessionBindingHash,artifact});
assert.equal(stored.ok,true);
const profileRef={id:profile.providerProfileId,version:profile.version,hash:profile.integrity.hash};
const registry=createStarcraftTmgProviderProfileRegistryV1({entries:[{providerProfile:profile,completionPath:'/chat/completions'}],allowedProviders:[profile.provider]});
const {egressBinding}=await registry.resolveEgressBinding({profileRef});
const policy=seal({schemaVersion:'starcraft_tmg_provider_budget_policy_v1',maxTotalUnits:1000000,maxTurns:4,maxInputUnitsPerTurn:500000,maxOutputUnitsPerTurn:8192,timeoutMs:120000,cancellationSettlement:'consume_full_reservation_when_usage_is_unknown',timeoutSettlement:'consume_full_reservation_when_usage_is_unknown',automaticRetryAllowed:false,currency:'provider_units',trainingTruth:false},'policyHash');
const authority={schemaVersion:'starcraft_tmg_provider_gateway_execution_scope_v1.authority',roomId:'sandbox-visual-fixture-room',sessionId,sessionBindingHash,principalScopeHash,connectionEpoch:1,budgetOpenedAt:now(),budgetPolicy:policy,trainingTruth:false};
let wireBody=null,requests=0,attemptId;
const answer={channels:{sandbox:{query:{kind:'read_unit',unitId:JSON.parse(observation.content[0].text).facts.pieces[0].id}}}};
const transport=createStarcraftTmgProviderEgressTransportV1({resolveAddresses:async()=>[{address:'93.184.216.34',family:4}],requestImplementation(_options,callback){
  const req=new EventEmitter();req.destroy=()=>{req.destroyed=true;};req.setTimeout=()=>{};
  req.end=body=>{requests++;wireBody=JSON.parse(body);req.emit('finish');queueMicrotask(()=>{
    const res=new EventEmitter();const payload=JSON.stringify({id:'fixture-visual-response',model:profile.model,choices:[{message:{content:JSON.stringify(answer)}}],usage:{prompt_tokens:1100,completion_tokens:30,total_tokens:1130}});
    res.statusCode=200;res.headers={'content-type':'application/json','content-length':String(Buffer.byteLength(payload))};res.destroy=()=>{res.destroyed=true;};res.resume=()=>{};callback(res);
    queueMicrotask(()=>{res.emit('data',Buffer.from(payload));res.emit('end');});
  });};return req;
}});
let store=createSqliteStarcraftTmgProviderAttemptStoreV1({filename:out+'/attempts.sqlite'});
const gateway=createStarcraftTmgDurableProviderGatewayRuntimeV1({attemptStore:store,promptArtifactStore:promptStore,
  executionAuthorityPort:{async resolve(){return {ok:true,authority,attachmentContext:{}};}},
  attachmentControl:{async resolveExecutionAttachment(){return {ok:true,binding:{sessionBindingHash,principalScopeHash,connectionEpoch:1,providerProfileRef:profileRef,automaticRetryAllowed:false,sensitiveMaterialPersisted:false,consentReceiptHash:hash({consent:'fixture'}),egressPolicyHash:egressBinding.policyHash,workerRef:{id:'injected-worker'},attachmentProjectionHash:hash({attachment:'fixture'})}};}},
  workerPort:{async complete({providerRequest}){attemptId=providerRequest.requestId;assert.equal((await store.getAttempt(attemptId)).status,'dispatched');return transport.complete({egressBinding,credentialBytes:Buffer.from('fixture-only-not-a-live-key'),providerRequest});}},now});
try{
  assert.equal(artifact.visualInputs[0].sha256,frame.sha256);
  assert.equal(providerVisualContentV1('same text',undefined),'same text');
  assert.throws(()=>normalizeProviderVisualInputsV1([{...artifact.visualInputs[0],sha256:'0'.repeat(64)}]),/differ/);
  assert.throws(()=>normalizeProviderVisualInputsV1([{...artifact.visualInputs[0],url:'file:///not-allowed'}]),/Host PNG/);
  report.checks.push('same-revision PNG bytes; altered bytes/foreign fields rejected; text-only content unchanged');
  await gateway.initialize({recoveryIdempotencyKeyHash:hash({out}),recoveredAt:now()});
  const bounded=seal({schemaVersion:'starcraft_tmg_bounded_provider_request_v1',intent:'take_turn',requestPayloadHash:artifact.promptArtifactHash,inputUnits:stored.bytes+4096,maxOutputUnits:8192},'requestHash');
  const reservation=seal({sessionId,turnId:'sandbox-visual-fixture-turn',reservationId:'sandbox-visual-fixture-reservation',policyHash:policy.policyHash,requestHash:bounded.requestHash,inputUnits:bounded.inputUnits,maxOutputUnits:bounded.maxOutputUnits,reservedUnits:bounded.inputUnits+bounded.maxOutputUnits,reservedAt:now(),trainingTruth:false},'reservationHash');
  const result=await gateway.complete({schemaVersion:'starcraft_tmg_provider_gateway_request_v1',providerProfileRef:profileRef,promptAssemblyRef:stored.ref,boundedRequest:bounded,responseContract:{id:'sandbox-visual-response',version:'1',hash:artifact.responseContract.contractHash},budgetReservation:reservation});
  assert.deepEqual(result.output,answer);assert.equal(requests,1);
  assert.equal(wireBody.messages[1].content[1].type,'image_url');
  const wirePng=Buffer.from(wireBody.messages[1].content[1].image_url.url.split(',')[1],'base64');assert.deepEqual(wirePng,png);
  assert.equal(typeof wireBody.messages[0].content,'string');assert.ok(!wireBody.messages[0].content.includes(png.toString('base64')));
  report.checks.push('outer durable gateway dispatched once; actual transport emitted image_url bytes in user role, not base64 prose; injected reply settled');
  const before=await store.getAttempt(attemptId);assert.equal(before.status,'completed');await store.close();store=createSqliteStarcraftTmgProviderAttemptStoreV1({filename:out+'/attempts.sqlite'});
  assert.deepEqual(await store.getAttempt(attemptId),before);assert.equal(before.promptAssemblyHash,artifact.promptArtifactHash);
  report.checks.push('completed attempt and image-bound artifact identity survive SQLite cold read');
  report.image={sha256:frame.sha256,bytes:png.length,role:'user',wireType:'image_url',detail:'high'};report.status='passed';
  await fs.writeFile(out+'/delivered-contract.json',JSON.stringify({artifact:{...artifact,visualInputs:artifact.visualInputs.map(i=>({...i,data:'<PNG bytes retained in source frame>'}))},output:answer,usage:result.usageReceipt},null,2));
}catch(error){report.status='failed';report.error=error.stack;}
finally{await store.close();await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));process.exitCode=report.status==='passed'?0:1;}
