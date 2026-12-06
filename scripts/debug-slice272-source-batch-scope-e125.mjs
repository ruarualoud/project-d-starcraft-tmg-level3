import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {gzipSync,gunzipSync} from 'node:zlib';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {prepareRosterSourceReviewRequestV1} from '../packages/roster-strategist/roster-source-review-presentation-v1.mjs';
import {validateStarcraftTmgProviderJsonSchemaValueV1 as validate} from '../packages/structured-generation/output-contract-registry-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),nav=JSON.parse(await fs.readFile(root+'/build/e125-live-current.json'));
const source=nav.workflowDirectory,out=process.argv[2]??await fs.mkdtemp(root+'/build/slice272-source-batch-scope-e125-');
const resume=Boolean(process.argv[2]);
const report=resume?JSON.parse(await fs.readFile(out+'/result.json')):{checks:[],providerCalls:0,nativeCalls:0,originalWrites:0};
if(resume){report.previousErrors=[...(report.previousErrors??[]),report.error];delete report.error;delete report.stack;delete report.pass;}
const original=async ref=>JSON.parse(await fs.readFile(source+'/artifacts/'+ref+'.json','utf8'));
const raw=await original('a924b00d82b05164931658afb16cbe7b47e406781f7233c48b018564ed1b9d20');
const prohibited=['authoritative_decision_facts','builder_audit_numeric_facts','builder_menu_source_coverage','draft_lifecycle_contract'];
const assignment=r=>r.promptNodes.find(n=>n.kind==='workflow_role_assignment');
const check=r=>{
 assert.ok(!r.promptNodes.some(n=>prohibited.includes(n.kind)),'Batch source role still receives the whole-army author packet');
 assert.ok(!Object.hasOwn(assignment(r).inputs,'authoritativeDecisionFacts'));
 assert.equal(r.sourceAssertionRoleBoundaryVersion,1);
 assert.equal(r.sourceQuestionAuthorityVersion,1);
 assert.equal(r.responseFormat.schema.properties.checks.items.properties.dataQuestions.maxItems,0);
};
const mark=async name=>{report.checks.push(name);await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(name);};
try{
 if(!resume){
 const focused=prepareRosterSourceReviewRequestV1(raw);check(focused);
 assert.deepEqual(assignment(focused).inputs.claimBatch,assignment(raw).inputs.claimBatch);
 assert.deepEqual(assignment(focused).inputs.sourceDirectory,assignment(raw).inputs.sourceDirectory);
 assert.deepEqual(focused.promptNodes.filter(n=>n.kind==='exact_read_results'),raw.promptNodes.filter(n=>n.kind==='exact_read_results'));
 const rowsSchema=focused.responseFormat.schema.properties.checks.items.properties.dataQuestions;
 const rootSchema={type:'object',additionalProperties:false,properties:{dataQuestions:rowsSchema},required:['dataQuestions']};
 assert.equal(validate(rootSchema,{dataQuestions:[]}).ok,true);
 assert.equal(validate(rootSchema,{dataQuestions:[{question:'任意未来回合是否获胜？',classification:'necessary_fact',publicReason:'explicit bug fixture',evidenceNumbers:[]}]}).ok,false);
 await mark('saved-real-batch-facts-and-reads-preserved-unrelated-packet-and-new-questions-excluded');
 }
 const sourceBytes=await fs.readFile(source+'/workflow.json'),originalHash=hash(sourceBytes.toString());
 let state=JSON.parse(sourceBytes),memory=new Map(),captured=null,stop=false;
 state.events=state.events.filter(e=>e.type==='dispatch');
 const store={load:async()=>structuredClone(state),save:async s=>{state=structuredClone(s);},get:async ref=>memory.has(ref)?structuredClone(memory.get(ref)):original(ref),put:async v=>{const ref=hash(v);memory.set(ref,structuredClone(v));return ref;}};
 const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e125-source-scope-isolated',laboratory:{labDescriptor:()=>({sourceStateHash:state.scope.source,rulesRuntimeHash:state.scope.rules})},shouldStopReadQuery:()=>stop,onRequest:r=>{captured=structuredClone(r);stop=true;},deliberation:{deliberate:async()=>{report.providerCalls++;assert.fail('Provider forbidden in this engineering gate');}}});
 let run=await make();const src=state.work.find(w=>w.id===nav.workPrefix+':source-batch:0'),id='e125-batch-scope-probe';
 assert.ok(src);await run.enqueue([{id,role:src.role,bindings:state.scope,dependencies:[],inputs:structuredClone(src.inputs)}]);
 await run.advance({concurrency:1,priorityComparisonPurposeWorkId:id});
 // The actual Product uses assignment.workId here; localObligation is only
 // present for delegated nested inquiries, not this independent source batch.
 // Shape/source preservation already passed before the erroneous fixture assertion.
 assert.equal(assignment(captured).workId,id);
 assert.equal(report.providerCalls,0);const first=structuredClone(captured),draft=state.draftRef;
 await fs.writeFile(out+'/product-request.json.gz',gzipSync(JSON.stringify(first)));
 await fs.writeFile(out+'/checkpoint.json.gz',gzipSync(JSON.stringify({state,memory:[...memory]})));
 await mark('same-product-batch-request-has-only-assigned-source-duty-and-no-provider-dispatch');
 const cold=JSON.parse(gunzipSync(await fs.readFile(out+'/checkpoint.json.gz')));state=cold.state;memory=new Map(cold.memory);
 stop=false;captured=null;run=await make();await run.advance({concurrency:1,priorityComparisonPurposeWorkId:id});
 assert.equal(captured.contextHash,first.contextHash);assert.equal(state.draftRef,draft);assert.equal(report.providerCalls,0);
 assert.equal(hash((await fs.readFile(source+'/workflow.json')).toString()),originalHash);
 await mark('cold-product-keeps-same-scoped-request-draft-and-original-D');report.pass=true;
}catch(e){report.pass=false;report.error=e.message;report.stack=e.stack?.split('\n').slice(0,6);process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
