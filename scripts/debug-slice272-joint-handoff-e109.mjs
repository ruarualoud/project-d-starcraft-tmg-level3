import {validateStarcraftTmgProviderJsonSchemaValueV1 as validateInjectedReply} from '../packages/structured-generation/output-contract-registry-v1.mjs';
import {classifyPregameTemporalObservationV1} from '../packages/roster-strategist/pregame-temporal-outcome-v1.mjs';
// Same product source->review->author test. Explicit injected ROLE replies;
// the joint tool value is an untouched saved real Native result, never fabricated.
import fs from 'node:fs/promises';import assert from 'node:assert/strict';
import{hashStarcraftTmgContract as hash}from'../packages/authoritative-engine/referee-crypto-v1.mjs';
import{createRosterDecisionWorkspaceRunV1}from'../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import{createRosterDecisionWorkflowV1}from'../packages/roster-strategist/roster-decision-workflow-v1.mjs';
import{projectRosterWorkflowDraftV1}from'../packages/roster-strategist/roster-workflow-draft-v1.mjs';
import{publishRosterWorkflowPlanBlocksV1}from'../packages/roster-strategist/roster-workflow-plan-blocks-v1.mjs';
const root=new URL('../',import.meta.url).pathname,source=root+'build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3',copy=structuredClone;
const resume=process.argv[3],out=resume??await fs.mkdtemp(root+'build/slice272-joint-handoff-e109-'),bytes=await fs.readFile(source+'/workflow.json'),original=JSON.parse(bytes);
if(resume)assert.ok(resume.startsWith(root+'build/slice272-joint-handoff-e109-'));
const read=async ref=>JSON.parse(await fs.readFile(source+'/artifacts/'+ref+'.json','utf8'));
const inputDir=process.argv[2];assert.ok(inputDir?.startsWith(root+'build/slice272-joint-native-e109-'));
const native=JSON.parse(await fs.readFile(inputDir+'/product-result.json','utf8'));
assert.equal(native.value?.receipt?.schema,'pregame_joint_temporal_receipt_v1');
let state={schema:'roster_decision_workflow_v1',scope:copy(original.scope),draftRef:original.draftRef,draftRevision:original.draftRevision,evidence:[],events:[],reads:[],work:[],acceptanceGranted:false};
if(resume)state=JSON.parse(await fs.readFile(out+'/checkpoint.json','utf8'));
const memory=new Map(resume?JSON.parse(await fs.readFile(out+'/artifacts.json','utf8')):[]),store={load:async()=>copy(state),save:async s=>{state=copy(s)},get:async ref=>memory.has(ref)?copy(memory.get(ref)):read(ref),put:async value=>{const ref=hash(value);memory.set(ref,copy(value));return ref;}};
const report=resume?JSON.parse(await fs.readFile(out+'/result.json','utf8')):{checks:[],steps:[],providerCalls:0,nativeCalls:0,originalWrites:0,injectedRoleReplies:0};
if(resume){report.attempts=[...(report.attempts??[]),{error:report.error,completedSteps:report.steps.length}];delete report.error;report.status='running';}
const draft=await read(original.draftRef),descriptor=original.work.findLast(w=>w.inputs?.tools?.value?.laboratory).inputs.tools.value;
const deny=()=>{report.nativeCalls++;assert.fail('Saved evidence only; no repeated Native query or Builder execution');};
const lab={labDescriptor:()=>copy(descriptor.laboratory),queryJointTemporal:deny,describeQueryContext:deny};
const question='工程交接测试：保存的有限联合查询实际得到了什么结果，适用条件是什么？不宣称它就是原D作者方案或整稿准出。';
const sourceId='e109-real-joint-result';let initial=false,captured=[];
const strategy=(first,number)=>({disposition:first?'investigate':'retain',publicReason:first?'注入作者请求读取既有共同状态结果，不重算、不替换D方案。':'注入作者按已读原件保留现有Plan；只确认本工程查询的真实结果和有限条件，不宣称D准出或策略更优。',evidenceNumbers:first?[]:[number],alternatives:['本测试不比较策略；缺证则保持必要问题未解'],mutation:null,strategicChanges:[],workflowBlocker:null,comparisonDesignRequest:null,comparisonClosureRequest:null,dataQuestions:[{question,classification:first?'necessary_fact':'answered_fact',publicReason:first?'先读取同源保存结果再作有限解释':'原件明确提供有界结果，原D联合部署主张仍需作者安排和实测',evidenceNumbers:first?[]:[number]}],nextInvestigation:first?{candidateQuery:null,questionNumbers:[1],decisionToEnable:'只解释这份真实工具结果及条件',whyExistingEvidenceInsufficient:'尚未读入本角色',expectedNewObservation:'原件outcome及conditions',stopWhen:'原件读入并核验；不执行新实验',proofContract:{version:2,obligations:[{questionNumber:1,planClaimPath:'/plan/deploymentConcept/objectiveControlText',observation:'arrival_round',proofRequirement:'conditional_witness',roundScope:{kind:'bounded_rounds',throughRound:2},spatialScope:{unitIds:native.value.receipt.participants.map(p=>p.unitId),markerIds:[...new Set(native.value.receipt.participants.map(p=>p.markerId))],relation:'joint_state'},conditions:['仅核对保存的明确工程安排；无对手干预'],ifSupported:'仅保留条件化观察',ifRefuted:'不把有界未找到写成不可达'}]}}:null});
const deliberate=async request=>{
 const a=request.promptNodes.find(n=>n.kind==='workflow_role_assignment'),entry=state.evidence.find(e=>e.id===sourceId),number=state.evidence.indexOf(entry)+1;
 const seen=request.promptNodes.find(n=>n.kind==='citation_access')?.directlyReadEvidenceNumbers??[],readIt=()=>({action:'read',publicReason:'注入：读取实际保存原件，不重新查询。',reads:[{evidenceNumber:number,pointer:''}],catalogueQueries:[]});
 let output;
 if(a.workId==='e109-author'){assert.equal(initial,false);initial=true;output={action:'finish',publicReason:'注入首作者交接',reads:[],catalogueQueries:[],decisions:[strategy(true,number)]};}
 else if(a.role==='roster_workflow_experiment_planner'){
  if(!seen.includes(number))output={publicReason:'注入：读取实际保存原件，不重新查询。',unresolvedQuestions:[question],command:{kind:'read',reads:[{evidenceNumber:number,pointer:''}],catalogueQueries:[]}};
  else output={publicReason:'注入：仅从已送达原件选择字段，Host填事实值；不批准Plan。',unresolvedQuestions:[],command:{kind:'conclude',conclusion:{status:'answered',answer:'保存的有限共同状态查询结果为'+native.value.receipt.outcome+'；仅适用于该工程安排和原件条件。',evidenceNumbers:[number],nativeFacts:['outcome','conditions','evaluation','randomness','search'].map(field=>({kind:'source_value',evidenceNumber:number,pointer:'/receipt/'+field,purpose:'保持原件范围与事实，不生成新数值'})),conditions:['Injected role interpretation; real saved Native source; not original D strategy; no future VP or global reachability'],hypothesisAssessments:[]}}};
 }else if(a.role==='roster_workflow_final_review'){
  assert.ok(!state.work.find(w=>w.id===a.workId).reviewDomain,'No final D approval in this fixture');
  if(request.responseFormat.schema.properties.checkPatches){
   const patchSchema=request.responseFormat.schema.properties.checkPatches.items.properties;
   output={action:'repair',publicReason:'注入：仅补当前父覆盖检查要求的观察分类，保留已过来源审。',reads:[],checkPatches:patchSchema.checkId.enum.map(checkId=>({checkId,reasonKind:'reported_error',changeReason:'补齐原件outcome及conditions的已回答分类；不改变原D必要主张。',replacement:{verdict:'supported',publicReason:'原件状态和条件已读取，局部观察已回答；不宣称四队到达或D通过。',evidenceNumbers:[number],conditions:['Explicit injected transport review only; no original D strategy approval'],dataQuestions:patchSchema.replacement.properties.dataQuestions.items.properties.question.enum.map(question=>({question,classification:'answered_fact',publicReason:'仅对应保存原件的局部观察；原D联合见证要求未改变。',evidenceNumbers:[number]}))}}))};
  }else if(!seen.includes(number))output={...readIt(),checks:[]};
  else output={action:'finish',publicReason:'注入来源审核：只核验原件状态和条件，非模型战略验收。',reads:[],catalogueQueries:[],checks:a.inputs.review.value.obligations.map(o=>({checkId:o.checkId,verdict:'supported',publicReason:'只接受实际原件中的有界结果；没有扩大成整场预测。',evidenceNumbers:[number],conditions:['Explicit injected transport review, no strategic proof'],dataQuestions:o.checkId==='question_coverage'?[{question:'原件outcome及conditions',classification:'answered_fact',publicReason:'仅此局部观察的原件状态和条件已读；不替代原D四队联合见证主张。',evidenceNumbers:[number]}]:[]}))};
 }else if(a.role==='roster_workflow_strategy_decision'){
  if(!seen.includes(number))output={...readIt(),decisions:[]};
  else output={action:'finish',publicReason:'注入：作者收到已审原件后有限保留，原D不变。',reads:[],catalogueQueries:[],decisions:[strategy(false,number)]};
 }else assert.fail('Unexpected role '+a.role);
 const wire=validateInjectedReply(request.responseFormat.schema,output);assert.equal(wire.ok,true,'Fixture must use the actual current wire contract: '+JSON.stringify(wire.issues));
 report.injectedRoleReplies++;return {output,receipt:{providerKind:'offline_injection',paidProviderCall:false,trainingTruth:false,contextHash:request.contextHash,roundKind:request.roundKind,sessionId:request.sessionId,roundIndex:request.roundIndex,outputHash:hash(output)}};
};
const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e109-joint-handoff',laboratory:lab,builderPort:{evaluateRosterCandidate:deny},createDraftContext:deny,deliberation:{deliberate},onRequest:async r=>{captured.push(r);await fs.writeFile(out+'/request-'+(resume?'recovery-'+report.attempts.length+'-':'')+captured.length+'.json',JSON.stringify(r));}});
try{
 if(!report.checks.includes('real bounded diagnostics and exact Native endpoints allowed; absent witness and failed inner query remain forbidden')){
 assert.equal(classifyPregameTemporalObservationV1(native.value.receipt,'/receipt/outcome')?.observationClass,'search_execution_and_limits');
 assert.equal(classifyPregameTemporalObservationV1(native.value.receipt,'/receipt/witness'),null);
 const exactIndex=native.value.receipt.observations.findIndex(o=>o.kind==='marker_control');
 assert.equal(classifyPregameTemporalObservationV1(native.value.receipt,'/receipt/observations/'+exactIndex+'/receipt/queryReceipt/result')?.observationClass,'evaluated_native_observation');
 const badReceipt=copy(native.value.receipt);badReceipt.observations[exactIndex].receipt.queryReceipt.ok=false;
 assert.equal(classifyPregameTemporalObservationV1(badReceipt,'/receipt/observations/'+exactIndex+'/receipt/queryReceipt/result'),null);
 report.checks.push('real bounded diagnostics and exact Native endpoints allowed; absent witness and failed inner query remain forbidden');}
 if(!resume){const core=await createRosterDecisionWorkflowV1({store,execute:deny});
 await core.dispatch({type:'publish_evidence',id:'draft:r'+state.draftRevision+':summary',kind:'proposal',title:'Read-only actual D draft',bindings:state.scope,conditions:['Isolated transport test'],value:projectRosterWorkflowDraftV1(draft)});
 await core.dispatch({type:'publish_evidence',id:'draft:r'+state.draftRevision+':builder',kind:'tool_receipt',title:'Actual frozen same-roster Builder audit',bindings:state.scope,conditions:['Read only'],value:await read(draft.builderVerdictRef)});
 await publishRosterWorkflowPlanBlocksV1(core,{plan:draft.plan,bindings:state.scope,prefix:'draft:r'+state.draftRevision+':plan'});
 await core.dispatch({type:'publish_evidence',id:sourceId,kind:'tool_receipt',title:'Actual saved joint temporal receipt from engineering schedule',bindings:state.scope,conditions:['Not a new query; not Planner-selected schedule; no D release'],value:native.value});
 const initialApp=await make();await initialApp.requestDecision({id:'e109-author',question});}let app;
 if(resume&&process.argv[4]==='revalidate'){
  const stopped=state.work.find(w=>w.id==='e109-author:investigation:source-review:v2');
  assert.equal(stopped.status,'needs_repair');assert.deepEqual(stopped.operationState.correction.errors.map(e=>e.code),['review_patch_check_identity']);
  app=await make();await app.revalidateRoleReply({workId:stopped.id,reason:'E109 source fix: schema omits Host-owned replacement checkId; bind explicit retained target. Revalidate the exact stored schema-valid reply once, with no new Provider/Native, preserving every old call/error.'});
  report.revalidatedExistingReply=stopped.operationState.correction.originalReplyRef;
 }
 for(let i=0;i<20&&!report.returnedAuthor;i++){
  app=await make();await app.advance({concurrency:1});
  report.steps.push({step:i+1,work:state.work.map(w=>({id:w.id,role:w.role,status:w.status,resultRef:w.resultRef,draftOutcomeRef:w.draftOutcomeRef,correction:w.operationState?.correction,failure:w.failure}))});
  await fs.writeFile(out+'/checkpoint.json',JSON.stringify(state));await fs.writeFile(out+'/artifacts.json',JSON.stringify([...memory]));
  const bad=state.work.filter(w=>w.status==='needs_repair'||w.operationState?.correction?.errors?.length);assert.equal(bad.length,0,JSON.stringify(bad.map(w=>({id:w.id,failure:w.failure,correction:w.operationState?.correction}))));
  const done=state.work.find(w=>w.role==='roster_workflow_strategy_decision'&&w.id!=='e109-author'&&w.draftOutcomeRef);
  if(done){report.returnedAuthor=done.id;break;}
  state=JSON.parse(JSON.stringify(state));
 }
 assert.ok(report.returnedAuthor,'Source result must actually reach the strategic owner through saved product steps');
 assert.equal(state.draftRef,original.draftRef);assert.equal(state.acceptanceGranted,false);assert.equal(report.nativeCalls,0);
 const roleRequests=resume?await Promise.all((await fs.readdir(out)).filter(name=>/^request-.*\.json$/u.test(name)).map(async name=>JSON.parse(await fs.readFile(out+'/'+name,'utf8')))):captured;
 const factRequest=roleRequests.find(r=>r.promptNodes.find(n=>n.kind==='workflow_role_assignment')?.role==='roster_workflow_experiment_planner'&&r.promptNodes.some(n=>n.kind==='fetched_source_read_navigation'&&n.entries?.some(e=>e.evidenceId===sourceId)));assert.ok(factRequest,'Actual role prompt must retain exact-source navigation');
 const navigation=factRequest.promptNodes.find(n=>n.kind==='fetched_source_read_navigation');for(const section of ['observations','nativeTransitions'])assert.ok(navigation.entries.some(e=>e.evidenceId===sourceId&&e.pointer==='/receipt/'+section&&e.status==='fetched_not_delivered'&&e.read.pointer===e.pointer),'Deferred Native arrays must have exact read pointers, not false read claims');
 const exact=factRequest.promptNodes.find(n=>n.kind==='exact_read_results');assert.ok(exact&&JSON.stringify(exact).includes('pregame_joint_temporal_receipt_v1')&&JSON.stringify(exact).includes(native.value.receipt.outcome),'Exact metadata must be delivered despite deferred arrays');
 assert.equal(state.work.find(w=>w.id===report.returnedAuthor)?.status,'evidence_ready');
 report.checks.push('actual Product author→read→Host fact slots→source review→author return survives per-step cold reload, no Native replay or premature Plan approval');report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,detail:e.detail??null,stack:e.stack?.split('\n').slice(0,5)};process.exitCode=1;}
assert.deepEqual(await fs.readFile(source+'/workflow.json'),bytes);await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report,steps:report.steps.map(s=>({step:s.step,work:s.work.map(w=>({id:w.id,status:w.status}))}))}));
