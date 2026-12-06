// Reproduce the actual calibration defect: Teach only allowed requiredData,
// so an author-owned score convention had no typed output lane. Inject an
// explicitly classified reply at the REAL role executor; no Provider/Native.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterWorkflowReadRoleExecutorV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
import {rosterPendingQuestionWorkV1} from '../packages/roster-strategist/roster-review-data-questions-v1.mjs';
import {createRosterPlanningSecureDeliberationFactoryV1,projectRosterProviderInstructionsV1} from '../packages/roster-planning-workspace/roster-planning-secure-deliberation-factory-v1.mjs';
import {encodeRosterProviderInputV1} from '../packages/roster-strategist/roster-prompt-evidence-encoding-v1.mjs';
import {priceStarcraftTmgDeepSeekCurrentUsageV2} from '../packages/secure-provider-runtime/provider-pricing-v2.mjs';
const cwd=process.cwd(),base=path.join(cwd,'build/slice272-product-generation-v645-E7Jbhw/workspace/decision-workflows/decision-7a110025-576b-4df8-985a-a34bf3b23226');
const bytes=await fs.readFile(path.join(base,'workflow.json')),state=JSON.parse(bytes);
const read=async ref=>JSON.parse(await fs.readFile(path.join(base,'artifacts',ref+'.json'),'utf8'));
const original=await read('d6341f0120b7ff3c104ebbf82807d3c87fb31ea457bc43f0fb66f08d6f248b30');
const work=state.work.find(w=>w.id==='product:teach:r1:subject-v1');
const assignment=original.promptNodes.find(n=>n.kind==='workflow_role_assignment');
const live=process.argv.includes('--live');
const output=await fs.mkdtemp(path.join(cwd,live?'build/slice272-teach-question-lanes-live-c12-':'build/slice272-teach-question-lanes-c12-'));
// Restore the EXACT historical r1 subject only in this isolated reader. The
// original r3 workflow is never written or resumed and no old Plan is a new result.
if(live){state.draftRef=work.inputs.revisionReviewContext.value.sourceDraftRef;
  state.draftRevision=work.inputs.revisionReviewContext.value.draftRevision;state.scope=structuredClone(assignment.scope);}
const evidenceNumber=254;
const injected={action:'finish',publicReason:'Explicit fault-injection classification; not a real model or approved strategy.',reads:[],catalogueQueries:[],proposals:[{
  claimPaths:['/scoreRoute'],disposition:'challenge',publicReason:'The author must define the schedule convention; a separate route claim needs a tool fact.',
  alternatives:['State the intended schedule convention.'],disconfirmation:'A source already declaring that convention would remove this author question.',evidenceNumbers:[evidenceNumber],
  dataQuestions:[
    {question:'作者对targetVpSchedule累计/增量口径的声明',classification:'author_decision',publicReason:'The Plan author chooses its notation; no Native query can choose it.',evidenceNumbers:[evidenceNumber]},
    {question:'该地图指定单位到目标点的合法路线',classification:'necessary_fact',publicReason:'The adopted arrival claim needs actual geometry.',evidenceNumbers:[]},
    {question:'对手未来是否优先攻击该单位',classification:'future_condition',publicReason:'A future opponent choice, not known history.',evidenceNumbers:[]},
  ]}]};
const memory=new Map(),store={load:async()=>structuredClone(state),get:async ref=>memory.has(ref)?structuredClone(memory.get(ref)):read(ref),
  put:async value=>{const ref=hash(value);memory.set(ref,structuredClone(value));return ref;}};
let checkpoint,captured,stubCalls=0,adapter,reply,realCalls=0;
const startedAt=new Date().toISOString(),sessionId=path.basename(output);
const stub={deliberate:async r=>{stubCalls++;return {output:structuredClone(injected),receipt:{
    contextHash:r.contextHash,roundKind:r.roundKind,roundIndex:r.roundIndex,sessionId:r.sessionId,
    outputHash:hash(injected),outputContractRef:r.responseFormat.outputContractRef,paidProviderCall:false}};}};
let deliberation=stub;
if(live){adapter=await createRosterPlanningSecureDeliberationFactoryV1();
  const port=await adapter.factory.createForRun({sessionId,runKind:'teach-framework',planHash:assignment.scope.plan,
    onEvent:async event=>fs.appendFile(path.join(output,'provider-events.jsonl'),JSON.stringify(event)+'\n')});
  deliberation={deliberate:async request=>{if(realCalls++)throw Error('ONE_REAL_REQUEST_ONLY');return port.deliberate(request);}};}
const execute=createRosterWorkflowReadRoleExecutorV1({store,sessionId,
  onRequest:async r=>{captured=r;if(live){const encoding=encodeRosterProviderInputV1(r,'same_request_evidence_v1');
    await fs.writeFile(path.join(output,'request.json'),JSON.stringify({request:r,
      providerInstructions:projectRosterProviderInstructionsV1({request:r,runKind:'teach-framework'}),encodedProviderInput:encoding.input},null,2));
    console.log(JSON.stringify({stage:'dispatching',output,inputCharacters:encoding.afterCharacters}));}},
  onReply:async value=>{reply=value;if(live)await fs.writeFile(path.join(output,'reply.json'),JSON.stringify(value,null,2));},deliberation});
let outcome;
try{outcome=await execute({...assignment,evidenceDirectory:state.evidence},
  {operationState:{...structuredClone(work.operationState),pending:null,correction:null,consecutiveCorrections:0},
    checkpointOperation:async value=>{checkpoint=structuredClone(value);},
    readEvidence:async()=>{throw Error('UNEXPECTED_NEW_READ');}});
}catch(error){if(!live)throw error;outcome={failed:true,code:error.code??error.message};process.exitCode=1;}
finally{await adapter?.close();}
if(live){let price;try{price=reply?priceStarcraftTmgDeepSeekCurrentUsageV2({providerId:'deepseek-openai-compatible-direct',
  requestedModel:'deepseek-flash',reportedModel:reply.receipt.modelVersion,startedAt,usage:reply.receipt.usage}):null;}catch(error){price={unpriced:true,reason:error.message};}
  await fs.writeFile(path.join(output,'result.json'),JSON.stringify({status:outcome.failed?'failed':'returned_pending_semantic_assessment',
    outcome,correction:checkpoint?.correction??null,usage:reply?.receipt?.usage,latencyMs:reply?.receipt?.latencyMs,price,
    sourceDraftRef:state.draftRef,providerCalls:realCalls,nativeCalls:0,productionWrites:0,
    originalUnchanged:(await fs.readFile(path.join(base,'workflow.json'))).equals(bytes),formalPlanAccepted:false},null,2));
  console.log(JSON.stringify({stage:'finished',output,continuation:outcome.continuation??false,realCalls}));
  process.exit(process.exitCode??0);
}
try{
  assert.equal(outcome.continuation,undefined,JSON.stringify(checkpoint?.correction?.errors??outcome));
  const proposal=outcome.value.proposals[0],lanes=rosterPendingQuestionWorkV1(proposal);
  assert.deepEqual(proposal.requiredData,['该地图指定单位到目标点的合法路线']);
  assert.deepEqual(proposal.requiredDecisions,['作者对targetVpSchedule累计/增量口径的声明']);
  assert.equal(lanes.facts.length,1);assert.equal(lanes.authorDecisions.length,1);
  assert.deepEqual(proposal.conditions,['对手未来是否优先攻击该单位']);
  assert.equal(proposal.dataQuestions.length,3);
  assert.equal(captured.responseFormat.outputContractRef.version,'2.0.0');
  assert.equal(outcome.value.acceptanceGranted,false);assert.equal(stubCalls,1);
  assert.ok((await fs.readFile(path.join(base,'workflow.json'))).equals(bytes));
  await fs.writeFile(path.join(output,'result.json'),JSON.stringify({status:'passed',providerCalls:0,providerStubCalls:1,
    nativeCalls:0,productionWrites:0,originalUnchanged:true,typedQuestions:proposal.dataQuestions,
    projectedLanes:{requiredData:proposal.requiredData,requiredDecisions:proposal.requiredDecisions,conditions:proposal.conditions},
    semanticClassificationInjected:true,actualModelClassificationProven:false,formalPlanAccepted:false},null,2));
  console.log(JSON.stringify({status:'passed',output}));
}catch(error){await fs.writeFile(path.join(output,'result.json'),JSON.stringify({status:'failed',message:error.message,
  correction:checkpoint?.correction??null,outcome},null,2));console.log(JSON.stringify({status:'failed',output,message:error.message.slice(0,2000)}));process.exitCode=1;}
