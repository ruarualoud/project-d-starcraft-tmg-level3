import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import * as presentation from '../packages/roster-strategist/roster-source-review-presentation-v1.mjs';
import {validateStarcraftTmgProviderJsonSchemaValueV1 as validate} from '../packages/structured-generation/output-contract-registry-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
const root=new URL('../',import.meta.url).pathname;
const dir=root+'build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3';
const out=process.argv[2]??await fs.mkdtemp(root+'build/slice272-coverage-identity-e93-');
const bytes=await fs.readFile(dir+'/workflow.json'),original=JSON.parse(bytes),copy=structuredClone,memory=new Map();
let state=copy(original);
const report=process.argv[2]?JSON.parse(await fs.readFile(out+'/progress.json','utf8')):{status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
if(process.argv[2]){
  state=JSON.parse(await fs.readFile(out+'/checkpoint.json','utf8'));
  for(const file of await fs.readdir(out+'/artifacts'))memory.set(file.slice(0,-5),JSON.parse(await fs.readFile(out+'/artifacts/'+file,'utf8')));
}
const get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const store={load:async()=>copy(state),save:async v=>{state=copy(v)},get,
  put:async v=>{const ref=createHash('sha256').update(JSON.stringify(v)).digest('hex');memory.set(ref,copy(v));return ref;}};
const save=async()=>{await fs.mkdir(out+'/artifacts',{recursive:true});for(const[ref,v]of memory)await fs.writeFile(out+'/artifacts/'+ref+'.json',JSON.stringify(v));await fs.writeFile(out+'/checkpoint.json',JSON.stringify(state));await fs.writeFile(out+'/progress.json',JSON.stringify(report));};
const mark=async name=>{report.checks.push(name);await save();console.log(name);};
try{
  const id='review-resolution:r24:combat_and_losses:method:df868c88d381eaf7:source-review:v2';
  const work=original.work.find(w=>w.id===id),call=work.operationState.calls.at(-1),request=await get(call.requestRef),reply=await get(call.replyRef);
  if(!report.checks.includes('identity')){
    assert.equal(request.scopedCoverageFormVersion,1);assert.equal(reply.output.checks[0].checkId,'combat_and_losses');
    const fresh=presentation.prepareRosterSourceReviewRequestV1(request);
    assert.equal(Object.hasOwn(fresh.responseFormat.schema.properties.checks.items.properties,'checkId'),false,
      'A sole Host-owned coverage identity must not be a model-written free-text field');
    const freshOutput=copy(reply.output);delete freshOutput.checks[0].checkId;
    assert.equal(validate(fresh.responseFormat.schema,freshOutput).ok,true);
    assert.equal(fresh.scopedCoverageFormVersion,2);
    for(const [req,output]of [[request,reply.output],[fresh,freshOutput]]){
      const result=presentation.projectRosterScopedCoverageCheckIdentityV1({request:req,output,schema:req.responseFormat.schema});
      assert.equal(result.output.checks[0].checkId,'question_coverage');
      const expected=copy(reply.output);expected.checks[0].checkId='question_coverage';assert.deepEqual(result.output,expected);
      assert.equal(validate(result.validationSchema,result.output).ok,true);
    }
    for(const variant of ['multi','other-role','other-obligation']){
      const badReq=copy(request),badOutput=copy(reply.output);
      const assignment=badReq.promptNodes.find(n=>n.kind==='workflow_role_assignment');
      if(variant==='multi')badOutput.checks.push(copy(badOutput.checks[0]));
      if(variant==='other-role')assignment.role='roster_workflow_strategy_decision';
      if(variant==='other-obligation'){assignment.inputs.review.value.obligations=[{checkId:'another_check'}];badReq.roleCommunication.reviewHandles=[{handle:'q1',checkId:'another_check'}];}
      const result=presentation.projectRosterScopedCoverageCheckIdentityV1({request:badReq,output:badOutput,schema:badReq.responseFormat.schema});
      assert.deepEqual(result.output,badOutput);assert.deepEqual(result.projection,[]);
    }
    const noChecks=copy(reply.output);noChecks.checks=[];
    assert.deepEqual(presentation.projectRosterScopedCoverageCheckIdentityV1({request,output:noChecks,schema:request.responseFormat.schema}).output,noChecks);
    await mark('identity');
  }
  const descriptor=state.work.findLast(w=>w.inputs?.tools?.value?.laboratory).inputs.tools.value;
  const participants=await get(state.evidence.findLast(e=>e.id.startsWith('participant-source:')).artifactRef);
  const deny=()=>{report.nativeCalls++;assert.fail('No Native/Builder');};
  const restore=async({receipt})=>assert.equal(typeof receipt.branchStateHash,'string');
  const laboratory={...Object.fromEntries(descriptor.operations.map(o=>[o.method,deny])),
    labDescriptor:()=>copy(descriptor.laboratory),readParticipantConfigurations:()=>copy(participants),
    describeComparisonInterventions:()=>copy(descriptor.nativeInterventions),describeMapQueries:()=>copy(descriptor.mapQueries),
    restoreHypotheticalBranch:restore,restoreNativeActionBranch:restore,restoreFormationSelectionBranch:restore,restoreProjectedScenarioBranch:restore};
  let mode='saved',stop=false;
  const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e93-single-coverage',laboratory,
    builderPort:{evaluateRosterCandidate:deny},createDraftContext:deny,shouldStopReadQuery:()=>stop,onReply:()=>{stop=true},
    deliberation:{deliberate:async request=>{
      if(mode!=='new-wire'){report.providerCalls++;assert.fail('No Provider replay');}
      report.injectedReplies=(report.injectedReplies??0)+1;
      assert.equal(request.scopedCoverageFormVersion,2);
      assert.equal(Object.hasOwn(request.responseFormat.schema.properties.checks.items.properties,'checkId'),false);
      const output=copy(reply.output);delete output.checks[0].checkId;
      assert.equal(validate(request.responseFormat.schema,output).ok,true);
      return {output,receipt:{providerKind:'offline_injection',paidProviderCall:false,contextHash:request.contextHash,
        roundKind:request.roundKind,sessionId:request.sessionId,roundIndex:request.roundIndex,
        outputHash:hash(output),outputContractRef:request.responseFormat.outputContractRef}};
    }}});
  if(!report.checks.includes('new-wire')){
    const saved=copy(state);state=copy(original);
    const trial=state.work.find(w=>w.id===id);trial.status='ready';trial.operationState.correction=null;
    mode='new-wire';let fresh=await make();await fresh.advance({concurrency:1,priorityComparisonPurposeWorkId:id});
    const after=state.work.find(w=>w.id===id);
    await fs.writeFile(out+'/new-wire-work.json',JSON.stringify(after));
    assert.equal(after.status,'evidence_ready',JSON.stringify({status:after.status,correction:after.operationState?.correction,failure:after.failure}));
    const result=(await get(after.resultRef)).value;
    assert.equal(result.checks[0].checkId,'question_coverage');assert.equal(result.checks[0].verdict,'needs_evidence');
    assert.deepEqual(result.checks[0].dataQuestions,reply.output.checks[0].dataQuestions);
    assert.equal(state.acceptanceGranted,false);assert.equal(state.draftRef,original.draftRef);
    state=saved;mode='saved';stop=false;await mark('new-wire');
  }
  let run=await make();
  if(!report.checks.includes('product')){
    if(state.work.find(w=>w.id===id).status!=='evidence_ready'){
      await run.revalidateRoleReply({workId:id,reason:'E93 Host-owned sole coverage identity; retain actual classification, sources, missing facts, author decisions and paid history.'});
      await run.advance({concurrency:1,priorityComparisonPurposeWorkId:id});await save();
    }
    const after=state.work.find(w=>w.id===id);
    assert.equal(after.status,'evidence_ready',JSON.stringify({status:after.status,correction:after.operationState?.correction,failure:after.failure}));
    assert.deepEqual(after.operationState.calls,work.operationState.calls);
    const result=(await get(after.resultRef)).value,check=result.checks[0];
    assert.equal(check.checkId,'question_coverage');assert.equal(check.verdict,'needs_evidence');
    assert.deepEqual(check.dataQuestions,reply.output.checks[0].dataQuestions);
    assert.equal(check.requiredData.length,1);assert.equal(check.requiredDecisions.length,1);
    assert.equal(state.draftRef,original.draftRef);assert.equal(state.acceptanceGranted,false);
    await mark('product');
  }
  if(!report.checks.includes('cold')){
    const before=copy(state.work.find(w=>w.id===id));await save();
    state=JSON.parse(await fs.readFile(out+'/checkpoint.json','utf8'));memory.clear();
    for(const file of await fs.readdir(out+'/artifacts'))memory.set(file.slice(0,-5),JSON.parse(await fs.readFile(out+'/artifacts/'+file,'utf8')));
    run=await make();const cold=await run.inspect();assert.deepEqual(cold.work.find(w=>w.id===id),before);
    assert.equal(cold.draftRef,original.draftRef);assert.equal(cold.acceptanceGranted,false);await mark('cold');
  }
  report.status='passed';delete report.error;
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,stack:error.stack?.split('\n').slice(0,6)};process.exitCode=1;}
assert.deepEqual(await fs.readFile(dir+'/workflow.json'),bytes);await save();await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
console.log(JSON.stringify({directory:out,...report}));
