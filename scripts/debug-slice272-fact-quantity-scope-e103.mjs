import fs from 'node:fs/promises';import assert from 'node:assert/strict';import{createHash}from'node:crypto';
import{projectRosterDecisionFactSlotsV1,confirmRosterFactClaimsV1}from'../packages/roster-strategist/roster-decision-fact-slots-v1.mjs';
import{createRosterDecisionWorkspaceRunV1}from'../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
const root=new URL('../',import.meta.url).pathname,source=root+'build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2';
const id='product:strategy-hypothesis:v1:ee1d04857658b4815c06:decision-value:5a89d323a4cac60c3fb0:decision',copy=structuredClone;
const out=process.argv[2]??await fs.mkdtemp(root+'build/slice272-fact-quantity-scope-e103-'),memory=new Map();
const report=process.argv[2]?JSON.parse(await fs.readFile(out+'/result.json','utf8')):{status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};report.status='running';delete report.error;let state,captured,bytes;
const get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(source+'/artifacts/'+ref+'.json','utf8'));
const save=async()=>{if(state)await fs.writeFile(out+'/checkpoint.json',JSON.stringify(state));await fs.mkdir(out+'/artifacts',{recursive:true});for(const[ref,v]of memory)await fs.writeFile(out+'/artifacts/'+ref+'.json',JSON.stringify(v));if(captured)await fs.writeFile(out+'/request.json',JSON.stringify(captured));await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));};const mark=async name=>{report.checks.push(name);await save();console.log(name)};
try{
 bytes=await fs.readFile(source+'/workflow.json');const original=JSON.parse(bytes);state=process.argv[2]?JSON.parse(await fs.readFile(out+'/checkpoint.json','utf8')):copy(original);
 if(process.argv[2])for(const f of await fs.readdir(out+'/artifacts'))memory.set(f.slice(0,-5),JSON.parse(await fs.readFile(out+'/artifacts/'+f,'utf8')));
 const packet=await projectRosterDecisionFactSlotsV1({state:original,readArtifact:get});
 const quote='Retain two fully upgraded Goliaths (current): 560 minerals, 4 supply, 2 Elite slots';
 const claims=[['totalMineralCost','560 minerals'],['startingSupply','4 supply'],['occupiedArmySlots','2 Elite slots']].map(([k,token])=>({factId:'builder.unit.player1-goliath-1.'+k,quote,token}));
 const check=(text,items=claims)=>confirmRosterFactClaimsV1({packet,premise:{premiseId:'actual-two-goliaths',text},claims:items});
 if(!report.checks.includes('actual-aggregate-facts-and-scope-boundaries')){
  const a=check(quote);assert.equal(a.errors.length,0);assert.ok(!a.confirmed.some(c=>c.claimed===560&&c.contradiction),'Two-unit 560 was incorrectly compared with one-unit 280');assert.ok(!a.confirmed.some(c=>c.claimed===4&&c.contradiction),'Two-unit Supply 4 was incorrectly compared with one-unit 2');const slots=a.confirmed.find(c=>c.unit==='army slots');assert.equal(slots.actual,4);assert.equal(slots.contradiction,true);assert.equal(slots.quantityScope.kind,'current_unit_group');
  const one='The Goliath arm costs 280 minerals / 2 supply / 1 Elite slot';const s=check(one,[{factId:claims[2].factId,quote:one,token:'1 Elite slot'}]);assert.equal(s.confirmed[0].actual,2);assert.equal(s.confirmed[0].contradiction,true);
  const each='Retain two Goliaths, each with 2 Elite slots';assert.equal(check(each,[{factId:claims[2].factId,quote:each,token:'2 Elite slots'}]).confirmed[0].actual,2);
  const three='Three Goliaths (current): 840 minerals';const absent=check(three,[{factId:claims[0].factId,quote:three,token:'840 minerals'}]);assert.equal(absent.confirmed.length,0);assert.equal(absent.unconfirmed.length,1);
  assert.equal(a.confirmed.find(c=>c.unit==='minerals').derivation.memberSubjects.length,2);await mark('actual-aggregate-facts-and-scope-boundaries');
 }
 const descriptor=state.work.findLast(w=>w.inputs?.tools?.value?.laboratory).inputs.tools.value,participants=await get(state.evidence.findLast(e=>e.id.startsWith('participant-source:')).artifactRef);
 const deny=()=>{report.nativeCalls++;assert.fail('No Native/Builder execution')},restore=async({receipt})=>assert.equal(typeof receipt.branchStateHash,'string');
 const laboratory={...Object.fromEntries(descriptor.operations.map(o=>[o.method,deny])),labDescriptor:()=>copy(descriptor.laboratory),readParticipantConfigurations:()=>copy(participants),describeComparisonInterventions:()=>copy(descriptor.nativeInterventions),describeMapQueries:()=>copy(descriptor.mapQueries),restoreHypotheticalBranch:restore,restoreNativeActionBranch:restore,restoreFormationSelectionBranch:restore,restoreProjectedScenarioBranch:restore};
 const store={load:async()=>copy(state),save:async v=>{state=copy(v)},get,put:async v=>{const ref=createHash('sha256').update(JSON.stringify(v)).digest('hex');memory.set(ref,copy(v));return ref;}};let stop=false;
 const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e103-fact-scope',laboratory,builderPort:{evaluateRosterCandidate:deny},createDraftContext:deny,shouldStopReadQuery:()=>stop,onRequest:r=>{captured=copy(r);stop=true},deliberation:{deliberate:()=>{report.providerCalls++;assert.fail('No real Provider')}}});
 const feedback=r=>r.promptNodes.find(n=>n.kind==='comparison_redesign_contract').currentReviewFeedback;
 let run=await make();
 if(!report.checks.includes('product-current-author-feedback')){
  await run.advance({concurrency:1,priorityComparisonPurposeWorkId:id});assert.equal(captured.roleCommunication.workId,id);
  const f=feedback(captured),wrong=f.confirmedFactCorrections.filter(c=>c.claimed===560||c.claimed===4);assert.equal(wrong.length,0,'Author still receives false totals correction');assert.ok(f.confirmedFactCorrections.some(c=>c.claimed===1&&c.actual===2));assert.ok(f.confirmedFactCorrections.some(c=>c.claimed===2&&c.actual===4));
  const delivered=captured.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs.comparisonOwnerReturn.value;assert.ok(delivered.quantityScopeReconciliation);assert.ok(!delivered.findings.some(c=>(c.requiredDecisions??[]).some(t=>t.includes('author token 560')||t.includes('author token 4; source value 2'))));assert.deepEqual(state.work.find(w=>w.id===id).inputs,original.work.find(w=>w.id===id).inputs,'Stored old feedback is immutable');assert.equal(state.draftRef,original.draftRef);await mark('product-current-author-feedback');
 }
 if(!report.checks.includes('cold-author-feedback-same-scope')){
  const first=copy(feedback(captured));await save();state=JSON.parse(await fs.readFile(out+'/checkpoint.json','utf8'));run=await make();stop=false;await run.advance({concurrency:1,priorityComparisonPurposeWorkId:id});assert.deepEqual(feedback(captured),first);assert.equal(state.draftRef,original.draftRef);assert.equal(state.acceptanceGranted,false);await mark('cold-author-feedback-same-scope');
 }
 report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack?.split('\n').slice(0,6)};process.exitCode=1;}if(bytes)assert.deepEqual(await fs.readFile(source+'/workflow.json'),bytes);await save();console.log(JSON.stringify({directory:out,...report}));
