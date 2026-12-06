// Same-product paired debugging; original workflow is read-only.
import fs from 'node:fs/promises';
import {writeFileSync} from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {createKimiCodeShadowDeliberationV1} from '../packages/roster-planning-workspace/kimi-code-shadow-deliberation-v1.mjs';
import {createRosterPlanningSecureDeliberationFactoryV1,projectRosterProviderInstructionsV1} from '../packages/roster-planning-workspace/roster-planning-secure-deliberation-factory-v1.mjs';
import {prepareRosterProductNextStageV1} from '../packages/roster-planning-workspace/roster-decision-product-journey-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),[pairDirectory,provider]=process.argv.slice(2);
assert(['deepseek','kimi'].includes(provider));assert(/^slice272-provider-convergence-e(?:156|158)-[A-Za-z0-9]+$/u.test(path.basename(pairDirectory))&&path.dirname(pairDirectory)===root+'/build');
const read=p=>fs.readFile(p,'utf8').then(JSON.parse),digest=s=>createHash('sha256').update(s).digest('hex');
const manifest=await read(pairDirectory+'/manifest.json'),base=pairDirectory+'/'+provider;
const gate=await read(root+'/build/'+(manifest.engineeringGate==='e157'?'e157':'e155')+'-current.json');
assert.equal((await read(gate.out+'/result.json')).status,'passed','Affected product and cold gates required');
for(const gateId of manifest.additionalEngineeringGates??[]){
 assert(/^e\d+$/u.test(gateId));const extra=await read(root+'/build/'+gateId+'-current.json');
 assert.equal((await read(extra.out+'/result.json')).status,'passed','Additional affected recovery gate required');
}
for(const [file,expected]of Object.entries(manifest.codeHashes))assert.equal(digest(await fs.readFile(root+'/'+file)),expected,'Both providers must use the same frozen implementation');
const id=manifest.runId,env=await read(base+'/product-environment.json'),job=await read(base+'/workspace/decision-product-journeys/'+id+'/journey.json');
const prior=await read(base+'/report.json').catch(e=>{if(e.code==='ENOENT')return null;throw e;});
if(prior&&!['closed','stopped'].includes(prior.status))throw Error('Previous controller is not closed; inspect its handle first');
if(prior)await fs.writeFile(base+'/report-before-resume-'+process.pid+'.json',JSON.stringify(prior,null,2));
const report=prior?{...prior,pid:process.pid,status:'initializing',resumptions:[...(prior.resumptions??[]),
  {at:new Date().toISOString(),previousPid:prior.pid,priorStatus:prior.status,priorFailure:prior.failure??null}]}:
  {provider,pid:process.pid,status:'initializing',startedAt:new Date().toISOString(),turns:[],toolBoundaries:0,originalWrites:0,automaticRetries:0,scope:'Same saved D method-repair task, same product code and approved design. Not whole-Plan acceptance.'};
delete report.failure;
const save=async()=>{await fs.writeFile(base+'/report.json.tmp',JSON.stringify(report,null,2));await fs.rename(base+'/report.json.tmp',base+'/report.json');};
const log=x=>console.log(JSON.stringify({at:new Date().toISOString(),provider,...x}));
let product,secure,stop=true,turn;
let lastNativeDiagnosticAt=0;
function observeNativeDiagnostic(event){
 const now=Date.now();if(now-lastNativeDiagnosticAt<15000)return;
 try{
  writeFileSync(base+'/native-progress.json',JSON.stringify({kind:'diagnostic_not_rules_evidence',
   at:new Date(now).toISOString(),pid:process.pid,provider,turn:turn?.index,workId:turn?.workId,
   stage:event.stage,sample:event.sample,index:event.index,batchElapsedMs:event.elapsedMs,
   processCpuMicroseconds:process.cpuUsage(),memoryBytes:process.memoryUsage(),
   rulesAuthority:false,trainingTruth:false},null,2)+'\n');
  lastNativeDiagnosticAt=now;
 }catch{/* Observability cannot fail the query or change its result. */}
}
await save();
try{
 if(provider==='deepseek')secure=await createRosterPlanningSecureDeliberationFactoryV1();
 const factory=provider==='deepseek'?secure.factory:{availability:()=>({available:true,kind:'kimi_code_cli_acp_shadow',modelVersion:'k3',paidProvider:true,supportsExplicitProviderHandoff:true}),async createForRun(binding){return {async deliberate(request){
  const folder=base+'/kimi-'+String(report.turns.length).padStart(3,'0');
  const adapter=await createKimiCodeShadowDeliberationV1({directory:folder,maxCalls:1,timeoutMs:600000,instructions:projectRosterProviderInstructionsV1({request,runKind:binding.runKind}),onProgress:async e=>{if(['public_output_checkpoint'].includes(e.type))return;turn.providerProgress={type:e.type,at:new Date().toISOString()};await save();log({type:'provider_progress',progress:e.type});}});
  try{return await(await adapter.factory.createForRun(binding)).deliberate(request);}finally{await adapter.close();}
 }}}};
 product=await createRosterPlanningProductModuleV1({root,fixtureRoot:env.fixtureRoot,dataDirectory:base+'/workspace',mapConfiguration:env.mapConfiguration,referenceArmyRecipes:env.referenceArmyRecipes,deliberationFactory:factory,observeQueryBatchDiagnostic:observeNativeDiagnostic});
 await product.decisionJourney.withWorkflowWriter(id,async()=>{
 const run=await product.openDecisionWorkflow({runId:id,setup:job.seed.setup,candidateInput:job.seed.candidateInput,shouldStopReadQuery:()=>stop,
 onRequest:async r=>{turn.request={contextHash:r.contextHash,roundKind:r.roundKind,outputContractRef:r.responseFormat?.outputContractRef,logicalPromptHash:digest(JSON.stringify({promptPack:r.promptPack,promptNodes:r.promptNodes,userMessage:r.userMessage,responseContract:r.responseContract})),instructionsHash:digest(projectRosterProviderInstructionsV1({request:r,runKind:'teach-framework'}))};turn.requestPreparedAt=new Date().toISOString();await save();log({type:'request',workId:turn.workId,contextHash:r.contextHash});},
 onReply:async r=>{stop=true;turn.receipt=r.receipt;turn.action=r.output?.command?.kind??r.output?.action;turn.replyAt=new Date().toISOString();await save();log({type:'reply',action:turn.action,latencyMs:r.receipt?.latencyMs,usage:r.receipt?.usage});},
 onTool:()=>{stop=true;report.toolBoundaries++;log({type:'tool_boundary'});},
 onEvent:async e=>{if(e.type==='provider_dispatch'){turn.dispatch=e.dispatch;await save();}if(e.type==='round_failed')log({type:'round_failed',code:e.error?.code??e.failure?.code});}});
 async function status(){const state=await run.inspect();const prefix=manifest.comparisonPrefix;const focus=state.work.filter(w=>w.id.startsWith(prefix)).map(w=>({id:w.id,role:w.role,status:w.status,resultRef:w.resultRef,calls:w.operationState?.calls?.length??0,consecutiveCorrections:w.operationState?.consecutiveCorrections??0,failure:w.failure??null}));report.current={revision:state.draftRevision,draftRef:state.draftRef,focus};await save();log({type:'status',revision:state.draftRevision,focus});return state;}
 report.status='ready';await status();log({type:'ready',pid:process.pid});
 const input=readline.createInterface({input:process.stdin});
 for await(const line of input){
  if(line==='close')break;
  if(line==='status'){await status();continue;}
  if(line==='stage'){await prepareRosterProductNextStageV1(run,job);await status();continue;}
  if(line.startsWith('retry-network:')){
   const workId=line.slice('retry-network:'.length);assert(workId.startsWith(manifest.comparisonPrefix));
   assert(!(report.networkRecoveries??[]).some(r=>r.workId===workId),'One explicit transport recovery per named work');
   const state=await run.inspect(),work=state.work.find(w=>w.id===workId),dispatch=work?.failure?.providerDispatch;
   assert(dispatch&&work.operationState?.pending,'Recorded failed dispatch and pending identity required');
   const recovery=await run.retryProviderDispatch({workId,dispatch,allowUnknownCharge:true,
    authorizationId:'user-standing-network-recovery-e158-20261103',
    ...(provider==='kimi'?{providerHandoff:{providerKind:'kimi_code_cli_acp_shadow',modelVersion:'k3'}}:{}),
    reason:'One controlled recovery under standing user instruction after recorded transport failure; original pending identity, unknown fee and all counters retained. No strategy/contract change or new review scope.'});
   report.networkRecoveries=[...(report.networkRecoveries??[]),{workId,priorDispatch:dispatch,recovery,at:new Date().toISOString()}];
   await save();await status();continue;
  }
  if(!line.startsWith('advance:'))throw Error('Unknown bounded command');
  const workId=line.slice(8);assert(workId.startsWith(manifest.comparisonPrefix),'Outside approved comparison');
  const before=await run.inspect(),work=before.work.find(w=>w.id===workId);assert(work&&['ready','needs_model_choice'].includes(work.status),'Work not ready');
  if(work.operationState?.pending){
   const retry=work.operationState.retryProviderDispatch;
   assert(retry?.explicitSingleRetry===true&&retry.retryAuthorizationId
     &&retry.contextHash===work.operationState.pending.contextHash,'Pending request requires its existing exact product retry authorization');
  }
  turn={index:report.turns.length+1,workId,startedAt:new Date().toISOString(),beforeStatus:work.status};report.turns.push(turn);report.status='running';await save();stop=false;
  const start=Date.now();const result=await run.advance({concurrency:1,priorityComparisonPurposeWorkId:workId});stop=true;turn.wallMs=Date.now()-start;turn.ran=result.ran.map(w=>({id:w.id,status:w.status,failure:w.failure}));
  const after=await status(),done=after.work.find(w=>w.id===workId);turn.after={status:done.status,resultRef:done.resultRef,correction:done.operationState?.correction,consecutiveCorrections:done.operationState?.consecutiveCorrections,lastCall:done.operationState?.calls?.at(-1),failure:done.failure,pending:done.operationState?.pending};
  if(done.resultRef){const artifact=await run.readArtifact(done.resultRef);await fs.writeFile(base+'/turn-'+turn.index+'-result.json',JSON.stringify(artifact,null,2));}
  turn.completedAt=new Date().toISOString();report.status='ready';await save();log({type:'boundary',index:turn.index,workId,wallMs:turn.wallMs,after:turn.after});
 }
 });report.status='closed';
}catch(error){report.status='stopped';report.failure={code:error.code??null,message:error.message};process.exitCode=1;}
finally{await product?.closeDecisionWorkflows();await secure?.close();report.completedAt=new Date().toISOString();await save();log({type:'closed',status:report.status,failure:report.failure});}
