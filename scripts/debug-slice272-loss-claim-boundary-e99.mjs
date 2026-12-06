import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRosterLossDeclarationRecheckV1,prepareRosterLossBudgetBasisV1} from '../packages/roster-strategist/roster-loss-budget-basis-v1.mjs';
import {rosterReviewCheckPassedV1} from '../packages/roster-strategist/roster-review-data-questions-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import {validateStarcraftTmgProviderJsonSchemaValueV1 as validate} from '../packages/structured-generation/output-contract-registry-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
const root=new URL('../',import.meta.url).pathname,copy=structuredClone;
const source=root+'build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3';
const out=process.argv[2]??await fs.mkdtemp(root+'build/slice272-loss-claim-boundary-e99-');
const report=process.argv[2]?JSON.parse(await fs.readFile(out+'/result.json','utf8')):{status:'running',checks:[],providerCalls:0,nativeCalls:0,injectedReplies:0,productionWrites:0};
report.status='running';delete report.error;const memory=new Map();let state,captured,originalBytes;
const get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(source+'/artifacts/'+ref+'.json','utf8'));
const save=async()=>{if(state)await fs.writeFile(out+'/checkpoint.json',JSON.stringify(state));await fs.mkdir(out+'/artifacts',{recursive:true});for(const[ref,v]of memory)await fs.writeFile(out+'/artifacts/'+ref+'.json',JSON.stringify(v));if(captured)await fs.writeFile(out+'/request.json',JSON.stringify(captured));await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));};
const mark=async name=>{report.checks.push(name);await save();console.log(name);};
try{
 originalBytes=await fs.readFile(source+'/workflow.json');const original=JSON.parse(originalBytes);
 const old=original.work.find(w=>w.id==='final-review:r24:combat_and_losses'),job=createRosterLossDeclarationRecheckV1({work:old});report.recheckId=job.id;
 const oldRequest=await get(old.operationState.calls.at(-1).requestRef);
 if(!report.checks.includes('declared-intent-not-measurement')){
  assert.equal(old.inputs.review.value.obligations[0].question.includes('losses affect models'),true,'Exact original ambiguous obligation must be reproduced');
  assert.equal(job.inputs.review.value.lossClaimBasisVersion,1,'Recheck still inherits the ambiguous unqualified loss-propagation demand');
  assert.notEqual(job.inputs.review.value.obligations[0].question,old.inputs.review.value.obligations[0].question);
  assert.deepEqual(job.inputs.review.value.obligations,job.inputs.reviewScope.value.obligations);
  const projected=prepareRosterLossBudgetBasisV1(oldRequest),basis=projected.promptNodes.find(n=>n.kind==='loss_budget_quantity_basis');
  assert.equal(basis.version,3);assert.equal(basis.sources[0].aggregateCap,undefined);
  assert.equal(basis.sources[0].groups[0].aggregateCap,6);
  assert.equal(basis.sources[0].measurementScope.lossDistributionProvided,false);
  assert.equal(basis.sources[0].measurementScope.controlThresholdProven,false);
  assert.equal(basis.sources[0].authorship.lossBudgetStatus,'declared');
  assert.ok(projected.promptNodes.some(n=>n.kind==='combat_loss_claim_boundary'));
  assert.equal(rosterReviewCheckPassedV1({checkId:'combat_and_losses',verdict:'conditional',dataQuestions:[{classification:'necessary_fact',question:'INJECTION: actual Supply threshold contradicts adopted claim'}]}),false);
  await mark('declared-intent-not-measurement');
 }
 state=process.argv[2]?JSON.parse(await fs.readFile(out+'/checkpoint.json','utf8')):copy(original);
 if(process.argv[2])for(const f of await fs.readdir(out+'/artifacts'))memory.set(f.slice(0,-5),JSON.parse(await fs.readFile(out+'/artifacts/'+f,'utf8')));
 const descriptor=state.work.findLast(w=>w.inputs?.tools?.value?.laboratory).inputs.tools.value;
 const participants=await get(state.evidence.findLast(e=>e.id.startsWith('participant-source:')).artifactRef);
 const deny=()=>{report.nativeCalls++;assert.fail('No Native/Builder call in this review-contract test');};
 const restore=async({receipt})=>assert.equal(typeof receipt.branchStateHash,'string');
 const laboratory={...Object.fromEntries(descriptor.operations.map(o=>[o.method,deny])),labDescriptor:()=>copy(descriptor.laboratory),readParticipantConfigurations:()=>copy(participants),describeComparisonInterventions:()=>copy(descriptor.nativeInterventions),describeMapQueries:()=>copy(descriptor.mapQueries),restoreHypotheticalBranch:restore,restoreNativeActionBranch:restore,restoreFormationSelectionBranch:restore,restoreProjectedScenarioBranch:restore};
 const store={load:async()=>copy(state),save:async value=>{state=copy(value)},get,put:async value=>{const ref=createHash('sha256').update(JSON.stringify(value)).digest('hex');memory.set(ref,copy(value));return ref;}};
 let stop=false,mode='capture',response='intent';
 const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e99-loss-boundary',laboratory,builderPort:{evaluateRosterCandidate:deny},createDraftContext:deny,
  shouldStopReadQuery:()=>stop,onRequest:r=>{captured=copy(r);if(mode==='capture')stop=true;},onReply:()=>{stop=true},deliberation:{deliberate:async r=>{
   assert.equal(mode,'inject');report.injectedReplies++;
   const value=response==='intent'?{checkId:'combat_and_losses',verdict:'conditional',publicReason:'ENGINEERING INJECTION: current cap6 is an author risk budget, not a measured casualty distribution or a guarantee. This injection tests routing only, not strategic approval.',evidenceNumbers:[1672],conditions:['No measured loss propagation is established by the declaration.'],dataQuestions:[{question:'What does the current loss cap declare?',classification:'authored_choice',publicReason:'ENGINEERING INJECTION: current Plan declares cumulative cap6 through round5; this is a choice, not Native evidence.',evidenceNumbers:[1672]}]}
    :{checkId:'combat_and_losses',verdict:'needs_evidence',publicReason:'ENGINEERING INJECTION: a hypothetical adopted Supply threshold lacks a matching source; a loss budget does not prove it.',evidenceNumbers:[1672],conditions:[],dataQuestions:[{question:'INJECTION: source for the hypothetical adopted Supply threshold?',classification:'necessary_fact',publicReason:'ENGINEERING INJECTION: actual adopted numerical claim needs Native evidence, unlike the declared budget.',evidenceNumbers:[]}]};
   const output={action:'finish',publicReason:value.publicReason,reads:[],catalogueQueries:[],checks:[value]};
   const v=validate(r.responseFormat.schema,output);assert.equal(v.ok,true,JSON.stringify(v.issues));
   return {output,receipt:{providerKind:'offline_injection',paidProviderCall:false,contextHash:r.contextHash,roundKind:r.roundKind,sessionId:r.sessionId,roundIndex:r.roundIndex,outputHash:hash(output),outputContractRef:r.responseFormat.outputContractRef}};
  }}});
 let run=await make();
 if(!report.checks.includes('product-cold-review-input')){
  if(!state.work.some(w=>w.id===job.id))await run.enqueue([job]);
  let first;
  if(process.argv[2])first=JSON.parse(await fs.readFile(out+'/request.json','utf8'));
  else{stop=false;await run.advance({concurrency:1,priorityComparisonPurposeWorkId:job.id});await save();first=copy(captured);}
  assert.equal(first.roleCommunication.workId,job.id);
  assert.ok(first.promptNodes.some(n=>n.kind==='combat_loss_claim_boundary'));
  const basis=first.promptNodes.find(n=>n.kind==='loss_budget_quantity_basis');assert.ok(basis?.sources.some(s=>s.groups.some(g=>g.aggregateCap===6)));
  state=JSON.parse(await fs.readFile(out+'/checkpoint.json','utf8'));run=await make();stop=false;
  await run.advance({concurrency:1,priorityComparisonPurposeWorkId:job.id});
  // Reopening the product registers its capability catalogue, so its metadata
  // count may grow. Verify the ACTUAL assignment, typed facts and wire contract,
  // not a whole-request hash that includes unrelated navigation metadata.
  for(const kind of ['workflow_role_assignment','workflow_input_delivery','loss_budget_quantity_basis','combat_loss_claim_boundary'])
    assert.deepEqual(captured.promptNodes.find(n=>n.kind===kind),first.promptNodes.find(n=>n.kind===kind),'Cold request changed '+kind);
  assert.deepEqual(captured.responseFormat,first.responseFormat);assert.equal(captured.userMessage,first.userMessage);
  assert.equal(state.work.find(w=>w.id===old.id).resultRef,old.resultRef);assert.equal(state.draftRef,original.draftRef);
  await mark('product-cold-review-input');
 }
 if(!report.checks.includes('product-verdict-and-parent-boundary')){
  mode='inject';stop=false;await run.advance({concurrency:1,priorityComparisonPurposeWorkId:job.id});await save();
  const done=state.work.find(w=>w.id===job.id),result=done.resultRef?await get(done.resultRef):null;
  assert.equal(done.status,'evidence_ready',JSON.stringify({status:done.status,result}));
  assert.equal(rosterReviewCheckPassedV1(result.value.checks[0]),true);
  const assessment=await run.finalAssessment();report.intentAssessment={keys:Object.keys(assessment),issues:assessment.semanticIssues?.map(x=>({workId:x.workId,checkId:x.checkId,code:x.code}))};
  assert.ok(!assessment.semanticIssues?.some(x=>x.workId===job.id&&x.checkId==='combat_and_losses'));
  assert.equal(state.acceptanceGranted,false,'Local conditional pass must not publish the Plan');
  const next=createRosterLossDeclarationRecheckV1({work:done});report.negativeRecheckId=next.id;await run.enqueue([next]);response='fact-gap';stop=false;
  await run.advance({concurrency:1,priorityComparisonPurposeWorkId:next.id});await save();
  const neg=state.work.find(w=>w.id===next.id),negResult=neg.resultRef?await get(neg.resultRef):null;
  assert.equal(neg.status,'evidence_ready',JSON.stringify({status:neg.status,negResult}));assert.equal(rosterReviewCheckPassedV1(negResult.value.checks[0]),false);
  const before=await run.finalAssessment();assert.ok(before.semanticIssues.some(x=>x.workId===next.id&&x.code==='needs_evidence'));
  await save();state=JSON.parse(await fs.readFile(out+'/checkpoint.json','utf8'));run=await make();const after=await run.finalAssessment();
  assert.deepEqual(after,before);assert.equal(state.acceptanceGranted,false);assert.equal(state.draftRef,original.draftRef);
  assert.equal(state.work.find(w=>w.id===old.id).resultRef,old.resultRef);assert.equal(report.injectedReplies,2);await mark('product-verdict-and-parent-boundary');
 }
 report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,stack:error.stack?.split('\n').slice(0,7)};process.exitCode=1;}
if(originalBytes)assert.deepEqual(await fs.readFile(source+'/workflow.json'),originalBytes);await save();console.log(JSON.stringify({directory:out,...report}));
