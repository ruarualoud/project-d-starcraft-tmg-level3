import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {prepareRosterAuthorCommandV1,projectRosterAuthorCommandV1} from '../packages/roster-strategist/roster-workflow-author-command-v1.mjs';
import {rosterInvestigationScopeContinuityErrorV1} from '../packages/roster-strategist/roster-investigation-scope-continuity-v1.mjs';
import {validateStarcraftTmgProviderJsonSchemaValueV1 as validate} from '../packages/structured-generation/output-contract-registry-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
const root=new URL('../',import.meta.url).pathname,copy=structuredClone;
const source=root+'build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3';
const id='review-resolution:r24:combat_and_losses:method:df868c88d381eaf7:source-revision:order0:scene-reduced-1:input-repair:repair-policy-owner:v1:investigation:method:250062295e6a4ed5:source-revision:strategy-frontier';
const out=process.argv[2]??await fs.mkdtemp(root+'build/slice272-author-scope-command-e98-'),memory=new Map();
const report=process.argv[2]?JSON.parse(await fs.readFile(out+'/result.json','utf8')):{status:'running',checks:[],providerCalls:0,nativeCalls:0,injectedReplies:0,productionWrites:0};
report.status='running';delete report.error;
const get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(source+'/artifacts/'+ref+'.json','utf8'));
let state,captured,bytes;
const save=async()=>{if(state)await fs.writeFile(out+'/checkpoint.json',JSON.stringify(state));await fs.mkdir(out+'/artifacts',{recursive:true});for(const[ref,v]of memory)await fs.writeFile(out+'/artifacts/'+ref+'.json',JSON.stringify(v));if(captured)await fs.writeFile(out+'/request.json',JSON.stringify(captured));await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));};
const mark=async name=>{report.checks.push(name);await save();console.log(name);};
try{
 const request=await get('65fb8b7465e464038b36aeb8301f5e8c191101a0201ef73b09071e041489590c'),paid=await get('72092efdb96daf5edee1e650e65c0659667db7d7da17261390f71671cf85181f');
 const current=prepareRosterAuthorCommandV1(request),decision=paid.output.decisions[0];
 if(!report.checks.includes('scope-command-wire')){
  assert.ok(current,'Real author ownership handoff falls back to the full rejected decision instead of the incremental command');
  assert.equal(current.responseFormat.outputContractRef.version,'1.9.0');
  const command={action:'decide',publicReason:paid.output.publicReason,reads:[],catalogueQueries:[],questionUpdates:[],newQuestions:[],decision:copy(decision)};
  delete command.decision.dataQuestions;
  const proof=command.decision.nextInvestigation.proofContract.obligations[0];
  const scopeFields=['observation','proofRequirement','roundScope','spatialScope'];
  const newScope=Object.fromEntries(scopeFields.map(k=>[k,copy(proof[k])]));
  for(const k of scopeFields)delete proof[k];
  proof.kind='preserve_assigned';
  assert.equal(validate(current.responseFormat.schema,command).ok,true);
  const kept=projectRosterAuthorCommandV1({request:current,output:command});assert.deepEqual(kept.errors,[]);
  const originalScope=request.promptNodes.find(n=>n.kind==='investigation_continuation_contract').proofScopeLineage[0].proof;
  for(const k of scopeFields)assert.deepEqual(kept.output.decisions[0].nextInvestigation.proofContract.obligations[0][k],originalScope[k]);
  assert.deepEqual(kept.output.decisions[0].dataQuestions,current.strategyRepairState.originalOutput.decisions[0].dataQuestions);
  const invalid=copy(command);Object.assign(invalid.decision.nextInvestigation.proofContract.obligations[0],{kind:'new_bounded',...newScope});
  assert.ok(projectRosterAuthorCommandV1({request:current,output:invalid}).errors.some(e=>e.code==='author_scope_new_question_required'));
  const oldWire=copy(command);Object.assign(oldWire.decision.nextInvestigation.proofContract.obligations[0],newScope);assert.equal(validate(current.responseFormat.schema,oldWire).ok,false);
  const wrongPath=copy(command);wrongPath.decision.nextInvestigation.proofContract.obligations[0].planClaimPath='/plan/other';assert.ok(projectRosterAuthorCommandV1({request:current,output:wrongPath}).errors.some(e=>e.code==='author_scope_assignment_missing'));
  assert.equal(validate(request.responseFormat.schema,paid.output).ok,true);
  assert.equal(rosterInvestigationScopeContinuityErrorV1(decision,request.promptNodes.find(n=>n.kind==='investigation_continuation_contract').proofScopeLineage).code,'investigation_same_question_scope_changed');
  const oldRequest=await get('9dfc9ae1e3d22d83ea2171a799d536e60c67497361375e936f60acf1841658b9'),oldPaid=await get('2d2477f8797a2d4e5fb4d335f7da98bc16c696c35fec225f5d735aeb694e1f24');
  assert.deepEqual(projectRosterAuthorCommandV1({request:oldRequest,output:oldPaid.output}).errors,[]);
  await mark('scope-command-wire');
 }

 const makeBoundedCommand=r=>{
  const ledger=r.promptNodes.find(n=>n.kind==='strategy_semantic_repair').questions;
  const {dataQuestions,...selected}=copy(decision),questionNumber=ledger.length+1;
  const proof=selected.nextInvestigation.proofContract.obligations[0];
  const scopeFields=['observation','proofRequirement','roundScope','spatialScope'];
  const scope=Object.fromEntries(scopeFields.map(k=>[k,copy(proof[k])]));for(const k of scopeFields)delete proof[k];
  proof.questionNumber=questionNumber;Object.assign(proof,{kind:'new_bounded',...scope});
  proof.ifSupported='ENGINEERING INJECTION: only this unit and selected pending-casualty successor receive a conditional observation; the original Marine1/full-budget question is not answered.';
  proof.ifRefuted='ENGINEERING INJECTION: retain the local negative result without declaring the original plan false.';
  selected.nextInvestigation.questionNumbers=[questionNumber];
  selected.nextInvestigation.decisionToEnable='ENGINEERING INJECTION: determine whether this one explicitly selected casualty successor is useful limited evidence, not a proof for the original Marine1 question.';
  selected.publicReason='ENGINEERING INJECTION: authorize only the separately stated bounded subquestion; preserve the original unresolved loss predicate and unchanged army/Plan.';
  return {action:'decide',publicReason:selected.publicReason,reads:[],catalogueQueries:[],questionUpdates:[],newQuestions:[{
   question:'On saved state e123b85eb02858f46de46a932c752424ba13d337ae947ba236c11d4043e90664, after resolving its one pending casualty on player1-branch-1a15f2f25a04, what marker eligibility and contextual Supply does that actual successor have?',
   classification:'optional_probe',publicReason:'ENGINEERING INJECTION: a separate conditional observation of this exact branch; it cannot answer the unchanged original loss-budget predicate.',
   evidenceNumbers:copy(decision.dataQuestions[0].evidenceNumbers)}],decision:selected};
 };
 bytes=await fs.readFile(source+'/workflow.json');const original=JSON.parse(bytes);
 state=process.argv[2]?JSON.parse(await fs.readFile(out+'/checkpoint.json','utf8')):copy(original);
 if(process.argv[2])for(const f of await fs.readdir(out+'/artifacts'))memory.set(f.slice(0,-5),JSON.parse(await fs.readFile(out+'/artifacts/'+f,'utf8')));
 const oldWork=copy(original.work.find(w=>w.id===id));
 const descriptor=state.work.findLast(w=>w.inputs?.tools?.value?.laboratory).inputs.tools.value;
 const participants=await get(state.evidence.findLast(e=>e.id.startsWith('participant-source:')).artifactRef);
 const deny=()=>{report.nativeCalls++;assert.fail('No Native/Builder execution allowed in this scope/dispatch gate');};
 const restore=async({receipt})=>assert.equal(typeof receipt.branchStateHash,'string');
 const laboratory={...Object.fromEntries(descriptor.operations.map(o=>[o.method,deny])),labDescriptor:()=>copy(descriptor.laboratory),readParticipantConfigurations:()=>copy(participants),describeComparisonInterventions:()=>copy(descriptor.nativeInterventions),describeMapQueries:()=>copy(descriptor.mapQueries),restoreHypotheticalBranch:restore,restoreNativeActionBranch:restore,restoreFormationSelectionBranch:restore,restoreProjectedScenarioBranch:restore};
 const store={load:async()=>copy(state),save:async value=>{state=copy(value)},get,put:async value=>{const ref=createHash('sha256').update(JSON.stringify(value)).digest('hex');memory.set(ref,copy(value));return ref;}};
 let stop=false,mode='inject';
 const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e98-author-scope',laboratory,builderPort:{evaluateRosterCandidate:deny},createDraftContext:deny,
  shouldStopReadQuery:()=>stop,onRequest:r=>{captured=copy(r);if(mode==='capture')stop=true;},onReply:()=>{stop=true},deliberation:{deliberate:async r=>{
   assert.equal(mode,'inject');report.injectedReplies++;const output=makeBoundedCommand(r),v=validate(r.responseFormat.schema,output);assert.equal(v.ok,true,JSON.stringify(v.issues));
   return {output,receipt:{providerKind:'offline_injection',paidProviderCall:false,contextHash:r.contextHash,roundKind:r.roundKind,sessionId:r.sessionId,roundIndex:r.roundIndex,outputHash:hash(output),outputContractRef:r.responseFormat.outputContractRef}};
  }}});
 let run=await make();
 if(!report.checks.includes('product-owner-to-bounded-method')){
  await run.advance({concurrency:1,priorityComparisonPurposeWorkId:id});await save();const work=state.work.find(w=>w.id===id),result=work.resultRef?await get(work.resultRef):null;
  assert.equal(work.status,'evidence_ready',JSON.stringify({status:work.status,failure:work.failure,result}));
  assert.equal(captured.responseFormat.outputContractRef.version,'1.9.0');
  const chosen=result.value.decisions[0];assert.equal(chosen.dataQuestions.length,5);assert.equal(chosen.dataQuestions[0].classification,'necessary_fact');
  assert.equal(chosen.dataQuestions[0].question,decision.dataQuestions[0].question);assert.equal(chosen.dataQuestions[4].classification,'optional_probe');
  assert.equal(chosen.nextInvestigation.proofContract.obligations[0].spatialScope.unitIds[0],'player1-branch-1a15f2f25a04');
  assert.deepEqual(chosen.nextInvestigation.questionNumbers,[5]);assert.equal(chosen.mutation,null);
  const method=state.work.find(w=>w.investigationFor===id&&!original.work.some(o=>o.id===w.id));assert.ok(method,'Explicit bounded inquiry must produce its method owner');
  assert.equal(method.role,'roster_workflow_experiment_planner');assert.equal(method.status,'ready');report.methodId=method.id;report.boundedQuestion=chosen.dataQuestions[4].question;
  assert.deepEqual(work.operationState.calls.slice(0,oldWork.operationState.calls.length),oldWork.operationState.calls);
  assert.equal(state.draftRef,original.draftRef);assert.equal(state.acceptanceGranted,false);await mark('product-owner-to-bounded-method');
 }
 if(!report.checks.includes('cold-method-request')){
  await save();state=JSON.parse(await fs.readFile(out+'/checkpoint.json','utf8'));mode='capture';stop=false;run=await make();
  await run.advance({concurrency:1,priorityComparisonPurposeWorkId:report.methodId});await save();
  assert.equal(captured?.roleCommunication?.workId,report.methodId);const assignment=captured.promptNodes.find(n=>n.kind==='workflow_role_assignment');
  report.methodInputKeys=Object.keys(assignment.inputs);assert.ok(JSON.stringify(assignment.inputs).includes(report.boundedQuestion),'Cold method must receive the selected bounded predicate');
  assert.ok(JSON.stringify(captured.promptNodes).includes('player1-branch-1a15f2f25a04'));
  assert.equal(state.draftRef,original.draftRef);assert.equal(state.acceptanceGranted,false);assert.equal(report.injectedReplies,1);assert.equal(report.providerCalls,0);assert.equal(report.nativeCalls,0);
  await mark('cold-method-request');
 }
 report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,stack:error.stack?.split('\n').slice(0,7)};process.exitCode=1;}
if(bytes)assert.deepEqual(await fs.readFile(source+'/workflow.json'),bytes);await save();console.log(JSON.stringify({directory:out,...report}));
