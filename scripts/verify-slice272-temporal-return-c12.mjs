// Reproduce the actual E7Jbhw no-witness handoff and proposed bound-only replay.
// Saved production bytes are read-only. Provider/Native responses are NOT run.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {projectRosterWorkflowToolRepairV1,createRosterWorkflowLaboratoryExecutorV1} from '../packages/roster-strategist/roster-workflow-laboratory-v1.mjs';
import {createRosterWorkflowReadRoleExecutorV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const source=path.join(root,'build/slice272-product-generation-v645-E7Jbhw/workspace/decision-workflows/decision-7a110025-576b-4df8-985a-a34bf3b23226');
const bytes=await fs.readFile(path.join(source,'workflow.json'));
const state=JSON.parse(bytes),out=await fs.mkdtemp(path.join(root,'build/slice272-temporal-return-c12-'));
const read=async ref=>JSON.parse(await fs.readFile(path.join(source,'artifacts',ref+'.json'),'utf8'));
const saved=await read('1a01908c0e6e9538f21094c309d2244c454e01d9f6a433969a2a49156948d216');
const original=await read('231b0d08b59480db06af179a7c9a37dc972c384ad5ba8ac4c058f546ef762546');
const assignment=original.promptNodes.find(n=>n.kind==='workflow_role_assignment');
const fixture=()=>{const memory=new Map();return {load:async()=>structuredClone(state),get:async ref=>memory.has(ref)?structuredClone(memory.get(ref)):read(ref),
  put:async value=>{const ref=hash(value);memory.set(ref,structuredClone(value));return ref;}};};
const checks=[];let nativeCalls=0;
async function check(name,fn){try{await fn();checks.push({name,status:'passed'});}catch(e){checks.push({name,status:'failed',reason:e.stack});}}
await check('source return identifies the missing conditional choice, not merely no witness',()=>{
  const result=projectRosterWorkflowToolRepairV1(saved.value);
  assert.equal(result.resolutionRequired,'explicit_conditional_premise');
  assert.equal(result.outcomeDiagnostics.missingChoices[0].argumentPointer,'/initiativeOutcome');
  assert.equal(result.outcomeDiagnostics.missingChoices[0].occurrences,13);
  assert.deepEqual(result.outcomeDiagnostics.missingChoices[0].nativeChanceContracts,[saved.value.receipt.failures[0].nativeChanceContract]);
  assert.equal(result.outcomeDiagnostics.boundExpansionAddressesMissingChoice,false);
  assert.equal(result.factAnswered,false);assert.equal(result.nativeRetryAuthorized,false);
  const mixed=structuredClone(saved.value);mixed.receipt.failures.push({reason:'native_control_unknown',stateHash:'injected'});
  assert.equal(projectRosterWorkflowToolRepairV1(mixed).outcomeDiagnostics.otherFailureCount,1);
});
await check('actual role receives concise cause plus readable original, with no source rewrite',async()=>{
  const store=fixture(),work=state.work.find(w=>w.id===assignment.workId);let captured;
  const execute=createRosterWorkflowReadRoleExecutorV1({store,sessionId:path.basename(out),onRequest:async r=>{captured=r;},
    deliberation:{deliberate:async r=>{const output={command:{kind:'conclude',conclusion:{status:'blocked',answer:'Injected transport probe; no strategy verdict.',evidenceNumbers:[],conditions:[]},unresolvedQuestions:['Transport-only probe.']}};
      return {output,receipt:{contextHash:r.contextHash,roundKind:r.roundKind,roundIndex:r.roundIndex,sessionId:r.sessionId,
        outputHash:hash(output),outputContractRef:r.responseFormat.outputContractRef,paidProviderCall:false}};}}});
  await execute({...assignment,evidenceDirectory:state.evidence},{operationState:{version:1,turn:0,reads:structuredClone(work.operationState.reads),calls:[],pending:null},
    checkpointOperation:async()=>{},readEvidence:async()=>{throw Error('UNEXPECTED_NEW_READ');}});
  const inputs=captured.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs;
  assert.equal(inputs.task.value.failure.queryRepair.resolutionRequired,'explicit_conditional_premise');
  const receipt=inputs.failedObservation.value.receipt;
  assert.equal(receipt.schema,'pregame_temporal_receipt_directory_v1');
  assert.equal(receipt.deferredSections.observations.count,saved.value.receipt.observations.length);
  assert.equal(receipt.deferredSections.observations.pointer,'/receipt/observations');
  assert.equal(receipt.sourceEvidenceId,assignment.inputs.failedObservation.evidenceId);
  assert.equal(receipt.failures.length,13);
  assert(JSON.stringify(captured.promptNodes[0]).length<JSON.stringify(original.promptNodes[0]).length/10);
  assert.deepEqual((await read('1a01908c0e6e9538f21094c309d2244c454e01d9f6a433969a2a49156948d216')),saved);
});
await check('real tool executor returns bound-only repeat before Native search',async()=>{
  const store=fixture(),work=state.work.find(w=>w.id.endsWith('e4a0fcfca59e3ee0:order0:step-arrival'));
  const receipt=saved.value.receipt,descriptor={version:receipt.laboratoryVersion,sourceStateHash:receipt.sourceStateHash,
    rulesRuntimeHash:receipt.rulesRuntimeHash,builderBundleHash:receipt.builderBundleHash};
  const lab={labDescriptor:()=>descriptor,querySingleUnitTemporal:async()=>{nativeCalls++;throw Error('UNEXPECTED_NATIVE_BOUND_ONLY_REPLAY');}};
  const adapter=createRosterWorkflowLaboratoryExecutorV1({laboratory:lab,store});
  const selected=structuredClone(work.inputs.request.value);
  // Use the already resolved exact parent, as the existing dependency resolver does.
  selected.args={...saved.value.request,maximumStates:1200,maximumUnitActionsPerPath:8};delete selected.args.queryId;
  selected.bindings=[];selected.guards=[];
  const result=await adapter.execute({workId:work.id,role:work.role,scope:state.scope,
    inputs:{request:{source:'literal',value:selected}}},{operationState:{},checkpointOperation:async()=>{}});
  assert.equal(result.value.executed,false);
  assert.equal(result.value.reason,'unchanged_missing_conditional_input');
  assert.equal(result.value.queryRepair.resolutionRequired,'explicit_conditional_premise');
  assert.equal(result.value.priorObservation.originalResultRef,'1a01908c0e6e9538f21094c309d2244c454e01d9f6a433969a2a49156948d216');
  assert.equal(result.value.receipt.search.maximumStates,400,'Original observation must not pretend to have run 1200 states');
  assert.equal(nativeCalls,0);
});
assert((await fs.readFile(path.join(source,'workflow.json'))).equals(bytes));
const passed=checks.every(c=>c.status==='passed');
await fs.writeFile(path.join(out,'result.json'),JSON.stringify({status:passed?'passed':'failed',checks,nativeCalls,
  paidProviderCalls:0,productionWrites:0,injectedModelReply:true,strategicEffectProven:false},null,2));
console.log(JSON.stringify({out,status:passed?'passed':'failed',checks,nativeCalls}));if(!passed)process.exitCode=1;
