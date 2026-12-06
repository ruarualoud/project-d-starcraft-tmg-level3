// Two new concrete production failures; never rerun prior passed gates.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {projectRosterAuthorCommandV1,prepareRosterAuthorCommandV1} from '../packages/roster-strategist/roster-workflow-author-command-v1.mjs';
import {projectRosterExperimentOperationCommandV1} from '../packages/roster-strategist/roster-experiment-operation-command-v1.mjs';
import {projectRosterWorkflowSavedSchemaRevalidationV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
import {verifyRosterNativeFactsV1,projectRosterControlDiagnosticsRevalidationV1} from '../packages/roster-strategist/roster-native-fact-claims-v1.mjs';
const root=new URL('../',import.meta.url).pathname;
const roots={A:root+'build/slice272-product-generation-v645-t3ajbN/workspace/decision-workflows/decision-462f5bda-8a48-4637-b720-e106a6d4edc0',
 B:root+'build/slice272-product-generation-v645-UqljZ4/workspace/decision-workflows/decision-a171b8e1-b2f6-480d-a74b-20cd9ea86ef7'};
const get=async(arm,ref)=>JSON.parse(await fs.readFile(roots[arm]+'/artifacts/'+ref+'.json','utf8'));
const bytes=Object.fromEntries(await Promise.all(Object.entries(roots).map(async([a,d])=>[a,await fs.readFile(d+'/workflow.json','utf8')])));
const report={providerCalls:0,nativeCalls:0,productionWrites:0,cases:{}};
async function check(name,fn){try{await fn();report.cases[name]='passed';}catch(e){report.cases[name]={error:e.stack};process.exitCode=1;}}
await check('A_lossless_agreeing_writes',async()=>{
 const request=await get('A','52f1e7179dce12114dcec28b238c75e0c95f9238f4f00c710bdc4ad291f6f655'),reply=await get('A','db73c09d181f5eb915117d349e5f0e5139a19d145dba287193c6fd943e4eb8fa');
 const result=projectRosterAuthorCommandV1({request,output:reply.output});
 assert.deepEqual(result.errors,[],'Matching classification/sources with two authored reasons are losslessly composable, not a conflict');
 const question=result.output.decisions[0].dataQuestions[5];
 assert(question.publicReason.includes(reply.output.questionUpdates[0].publicReason));
 assert(question.publicReason.includes(reply.output.questionMerges[0].publicReason));
 assert.equal(question.classification,'necessary_fact');
 assert(result.projection.some(p=>p.rule==='lossless_agreeing_question_write_v1'));
 const conflict=structuredClone(reply.output);conflict.questionUpdates[0].classification='decided_here';
 assert(projectRosterAuthorCommandV1({request,output:conflict}).errors.length,'Different classification still requires author decision');
 const sources=structuredClone(reply.output);sources.questionUpdates[0].evidenceNumbers=[1];
 assert(projectRosterAuthorCommandV1({request,output:sources}).errors.length,'Different evidence selection is not auto-unioned');
 const fresh={...request,responseFormat:request.strategyRepairState.originalResponseFormat,promptNodes:request.promptNodes
   .filter(n=>n.kind!=='strategy_semantic_repair').map(n=>n.kind==='local_contract_feedback'?{...n,originalOutput:request.strategyRepairState.originalOutput}:n)};
 const next=prepareRosterAuthorCommandV1(fresh),numbers=next.responseFormat.schema.properties.questionUpdates.items.properties.questionNumber.enum;
 assert(numbers&&!numbers.includes(6)&&!numbers.includes(17),'New command has only one write channel for duplicate identities');
 const work=JSON.parse(bytes.A).work.find(w=>w.operationState?.correction?.originalReplyRef==='db73c09d181f5eb915117d349e5f0e5139a19d145dba287193c6fd943e4eb8fa');
 const recovery=projectRosterWorkflowSavedSchemaRevalidationV1({work,reply,request});
 assert.equal(recovery?.repairKind,'lossless_author_question_writes');assert.equal(recovery.providerReplayed,false);
 assert.equal(projectRosterWorkflowSavedSchemaRevalidationV1({work,reply:{...reply,output:conflict},request}),null);
});
await check('B_derived_menu_diagnostic',async()=>{
 const state=JSON.parse(bytes.B),request=await get('B','1ff6f32fecb8c10d218b8ffce3470dd3dc96b365b881e9e88b2f4c38868f9da7'),reply=await get('B','93169e657474cb20e9416995e6bca5b658a917b567cbd7b3a5f1c1ad80082cc8');
 const mapped=projectRosterExperimentOperationCommandV1({request,output:reply.output});assert.deepEqual(mapped.errors,[]);
 const directory=state.evidence.map((e,i)=>({...e,number:i+1,validity:Object.entries(e.bindings??{}).every(([k,v])=>state.scope[k]===v)?'current':'stale'}));
 const args={conclusion:mapped.output.conclusion,lookup:n=>directory[n-1],lookupById:id=>directory.find(e=>e.id===id),readArtifact:ref=>get('B',ref),isRead:()=>true,currentScope:state.scope};
 const checked=await verifyRosterNativeFactsV1(args);assert.deepEqual(checked.errors.map(e=>({code:e.code,pointer:e.pointer})),[],'Actual derived menu is a source-checked control diagnostic, not a raw Native measurement');
 const diag=checked.diagnostics.find(d=>d.pointer==='/actionEligibility');
 assert(diag);assert.equal(diag.nativeFactEligible,false);assert.equal(diag.questionAnswered,false);
 assert.equal(diag.causalInterpretationApproved,false);assert.equal(diag.diagnosticKind,'native_action_menu_index');
 assert(!checked.facts.some(f=>f.pointer==='/actionEligibility'));
 const falseValue=structuredClone(args.conclusion);falseValue.nativeFacts.find(f=>f.pointer==='/actionEligibility').expectedValueJson='{}';
 assert((await verifyRosterNativeFactsV1({...args,conclusion:falseValue})).errors.some(e=>e.code==='native_fact_value_mismatch'));
 const answered=structuredClone(args.conclusion);answered.status='answered';
 assert((await verifyRosterNativeFactsV1({...args,conclusion:answered})).errors.some(e=>e.code==='native_fact_receipt_view_metadata'));
 assert((await verifyRosterNativeFactsV1({...args,isRead:()=>false})).errors.some(e=>e.code==='evidence_not_read'));
 const stale=directory.map(e=>({...e}));stale.find(e=>e.id===diag.sourceEvidenceId).validity='stale';
 assert((await verifyRosterNativeFactsV1({...args,lookupById:id=>stale.find(e=>e.id===id)})).errors.length);
 const work=state.work.find(w=>w.operationState?.correction?.originalReplyRef==='93169e657474cb20e9416995e6bca5b658a917b567cbd7b3a5f1c1ad80082cc8');
 const recover=await projectRosterControlDiagnosticsRevalidationV1({state,work,reply,request,readArtifact:args.readArtifact});
 assert.equal(recover?.repairKind,'typed_control_diagnostics');assert.equal(recover.providerReplayed,false);
});
for(const [arm,dir]of Object.entries(roots))assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes[arm]);
report.status=process.exitCode?'failed':'passed';report.strategyImprovementProven=false;
const out=await fs.mkdtemp(root+'build/slice272-paid-control-projection-c12-');
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
