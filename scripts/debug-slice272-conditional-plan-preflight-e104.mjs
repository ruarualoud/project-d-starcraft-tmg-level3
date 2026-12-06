import fs from 'node:fs/promises';import assert from 'node:assert/strict';import{createHash}from'node:crypto';
import{createRosterDecisionWorkspaceRunV1}from'../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import{assessRosterProductHypothesisCycleV1,progressRosterProductComparisonV1}from'../packages/roster-planning-workspace/roster-hypothesis-cycle-v1.mjs';
import{rosterComparisonGroundingCheckPassedV1}from'../packages/roster-strategist/roster-comparison-grounding-v1.mjs';
import{rosterUnissuedStaleComparisonDesignsV1}from'../packages/roster-strategist/roster-comparison-redesign-v1.mjs';
const root=new URL('../',import.meta.url).pathname,source=root+'build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2';
const purpose='product:strategy-hypothesis:v1:ee1d04857658b4815c06:purpose:v5',review=purpose+':preflight:v1',old=review+':strategic-scope:decision',copy=structuredClone;
const out=process.argv[2]??await fs.mkdtemp(root+'build/slice272-conditional-plan-preflight-e104-'),memory=new Map();
const report=process.argv[2]?JSON.parse(await fs.readFile(out+'/result.json','utf8')):{status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};report.status='running';delete report.error;let state,captured,bytes;
const get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(source+'/artifacts/'+ref+'.json','utf8'));
const save=async()=>{if(state)await fs.writeFile(out+'/checkpoint.json',JSON.stringify(state));await fs.mkdir(out+'/artifacts',{recursive:true});for(const[ref,v]of memory)await fs.writeFile(out+'/artifacts/'+ref+'.json',JSON.stringify(v));if(captured)await fs.writeFile(out+'/request.json',JSON.stringify(captured));await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));};const mark=async name=>{report.checks.push(name);await save();console.log(name)};
try{
 bytes=await fs.readFile(source+'/workflow.json');const original=JSON.parse(bytes);state=process.argv[2]?JSON.parse(await fs.readFile(out+'/checkpoint.json','utf8')):copy(original);
 if(process.argv[2])for(const f of await fs.readdir(out+'/artifacts'))memory.set(f.slice(0,-5),JSON.parse(await fs.readFile(out+'/artifacts/'+f,'utf8')));
 const draft=await get(state.draftRef),assess=s=>assessRosterProductHypothesisCycleV1({state:s,draft,readArtifact:get});
 const checks=(await get(state.work.find(w=>w.id===review).resultRef)).value.checks,limits=checks.filter(c=>c.checkId.startsWith('plan_target_'));
 if(!report.checks.includes('actual-conditional-scope-and-negative-boundaries')){
  const cycle=await assess(state);assert.equal(cycle.comparisonPreflightAccepted,true,'Already-declared conditional Plan limits still block executable comparison');
  assert.equal(limits.length,4);assert.ok(limits.every(rosterComparisonGroundingCheckPassedV1));
  assert.equal(rosterComparisonGroundingCheckPassedV1({...limits[0],verdict:'requires_revision'}),false);
  assert.equal(rosterComparisonGroundingCheckPassedV1({...limits[0],dataQuestions:[{classification:'necessary_fact',question:'missing actual payment'}]}),false);
  assert.equal(rosterComparisonGroundingCheckPassedV1({...limits[0],dataQuestions:[{classification:'author_decision',question:'unselected actual objective'}]}),false);
  for(const checkId of ['scene_conditions_alignment','decision_opportunity_cost'])assert.equal(rosterComparisonGroundingCheckPassedV1({...limits[0],checkId}),false);
  const stale=await rosterUnissuedStaleComparisonDesignsV1({state,readArtifact:get});assert.ok(stale.some(r=>r.workId===old));
  for(const patch of [{operationState:{calls:[{requestRef:'already-dispatched'}]}},{status:'running'},{resultRef:'already-returned'},{bindings:{...state.scope,plan:'different-plan'}}]){
   const s=copy(state),w=s.work.find(w=>w.id===old);Object.assign(w,patch);assert.ok(!(await rosterUnissuedStaleComparisonDesignsV1({state:s,readArtifact:get})).some(r=>r.workId===old));
  }
  await mark('actual-conditional-scope-and-negative-boundaries');
 }
 const descriptor=state.work.findLast(w=>w.inputs?.tools?.value?.laboratory).inputs.tools.value,participants=await get(state.evidence.findLast(e=>e.id.startsWith('participant-source:')).artifactRef);
 const deny=()=>{report.nativeCalls++;assert.fail('No Native/Builder execution')},restore=async({receipt})=>assert.equal(typeof receipt.branchStateHash,'string');
 const laboratory={...Object.fromEntries(descriptor.operations.map(o=>[o.method,deny])),labDescriptor:()=>copy(descriptor.laboratory),readParticipantConfigurations:()=>copy(participants),describeComparisonInterventions:()=>copy(descriptor.nativeInterventions),describeMapQueries:()=>copy(descriptor.mapQueries),restoreHypotheticalBranch:restore,restoreNativeActionBranch:restore,restoreFormationSelectionBranch:restore,restoreProjectedScenarioBranch:restore};
 const store={load:async()=>copy(state),save:async v=>{state=copy(v)},get,put:async v=>{const ref=createHash('sha256').update(JSON.stringify(v)).digest('hex');memory.set(ref,copy(v));return ref;}};let stop=false;
 const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e104-preflight',laboratory,builderPort:{evaluateRosterCandidate:deny},createDraftContext:deny,shouldStopReadQuery:()=>stop,onRequest:r=>{captured=copy(r);stop=true},deliberation:{deliberate:()=>{report.providerCalls++;assert.fail('No real Provider')}}});let run=await make();
 if(!report.checks.includes('product-retirement-and-experiment-handoff')){
  await run.advance({concurrency:1,priorityComparisonPurposeWorkId:old});assert.equal(captured,undefined,'Obsolete strategic scope request still dispatched');assert.equal(state.work.find(w=>w.id===old).status,'superseded');
  const cycle=await assess(state),next=await progressRosterProductComparisonV1({run,state:copy(state),draft,cycle,allowDecision:true});assert.ok(next.scheduled.includes(purpose+':study'));
  await run.advance({concurrency:1,priorityComparisonPurposeWorkId:purpose+':study'});assert.equal(captured.roleCommunication.workId,purpose+':study');
  const inputs=captured.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs;assert.ok(inputs.designPreflight,'Execution lost its reviewed condition source');
  assert.deepEqual((await get(original.work.find(w=>w.id===review).resultRef)).value.checks,checks);assert.equal(state.draftRef,original.draftRef);await mark('product-retirement-and-experiment-handoff');
 }
 if(!report.checks.includes('cold-product-admission-and-no-duplicate-owner')){
  const first=copy(captured.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs.designPreflight);await save();state=JSON.parse(await fs.readFile(out+'/checkpoint.json','utf8'));run=await make();stop=false;
  await run.advance({concurrency:1,priorityComparisonPurposeWorkId:purpose+':study'});assert.deepEqual(captured.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs.designPreflight,first);assert.equal(state.work.find(w=>w.id===old).status,'superseded');assert.equal((await assess(state)).comparisonPreflightAccepted,true);assert.equal(state.acceptanceGranted,false);await mark('cold-product-admission-and-no-duplicate-owner');
 }
 report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack?.split('\n').slice(0,6)};process.exitCode=1;}if(bytes)assert.deepEqual(await fs.readFile(source+'/workflow.json'),bytes);await save();console.log(JSON.stringify({directory:out,...report}));
