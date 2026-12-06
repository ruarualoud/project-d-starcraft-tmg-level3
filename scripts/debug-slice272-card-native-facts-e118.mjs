import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {projectRosterDecisionFactSlotsV1,confirmRosterFactClaimsV1} from '../packages/roster-strategist/roster-decision-fact-slots-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
const root=new URL('../',import.meta.url).pathname;
const source=root+'build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2';
const complete=process.argv.find(a=>a.startsWith('--complete-saved='))?.slice(17);
if(complete){
 const prior=JSON.parse(await fs.readFile(complete+'/result.json','utf8'));
 assert.deepEqual(prior.checks,['actual-selected-card-values-directions-and-native-pointers','capacity-quantity-not-occupancy-or-narrative-approval-and-no-invented-zero','same-product-actual-author-request-with-current-card-facts-and-plan','saved-cold-author-request-preserves-source-semantics-and-draft']);
 assert.equal(prior.providerCalls,0);assert.equal(prior.nativeCalls,0);assert.equal(prior.productionWrites,0);assert.ok(!prior.error);
 const initial=JSON.parse(await fs.readFile(root+'build/slice272-card-native-facts-e118-oxng3k/checkpoint.json','utf8'));
 assert.deepEqual(JSON.parse(await fs.readFile(source+'/workflow.json','utf8')),initial);
 const checkpoint=JSON.parse(await fs.readFile(complete+'/checkpoint.json','utf8'));
 assert.equal(checkpoint.draftRef,initial.draftRef);assert.equal(checkpoint.draftRevision,initial.draftRevision);
 const request=JSON.parse(await fs.readFile(complete+'/request.json','utf8'));assert.equal(request.roleCommunication.workId,'engineering-e118-card-facts');
 const completion={status:'passed_saved_gates_completion',reusedResult:'result.json',checksReexecuted:0,finalChecks:['source-workflow-equals-pretest-snapshot','saved-request-and-checkpoint-present'],providerCalls:0,nativeCalls:0,productionWrites:0,observationInterruption:'Original observer kernel reset while command was running; four gate receipts persisted, final status was not. Original result retained unchanged; process exit cause not proven.'};
 await fs.writeFile(complete+'/completion.json',JSON.stringify(completion,null,2));console.log(JSON.stringify(completion));process.exit(0);
}
const out=await fs.mkdtemp(root+'build/slice272-card-native-facts-e118-');
const copy=structuredClone,memory=new Map(),report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
let state,captured,stop=false,bytes;
const get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(source+'/artifacts/'+ref+'.json','utf8'));
const save=async()=>{await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));if(state)await fs.writeFile(out+'/checkpoint.json',JSON.stringify(state));if(captured)await fs.writeFile(out+'/request.json',JSON.stringify(captured));await fs.mkdir(out+'/artifacts',{recursive:true});for(const[ref,v]of memory)await fs.writeFile(out+'/artifacts/'+ref+'.json',JSON.stringify(v));};
const mark=async text=>{report.checks.push(text);await save();console.log(text)};
try{
 bytes=await fs.readFile(source+'/workflow.json');state=JSON.parse(bytes);
 const originalDraft=state.draftRef,originalRevision=state.draftRevision;
 const entry=state.evidence.find(e=>e.id==='draft:r'+originalRevision+':builder');const audit=await get(entry.artifactRef);
 const rows=audit.audit.armyResourceBudgetResult.tacticalCardRows;
 const packet=await projectRosterDecisionFactSlotsV1({state,readArtifact:get});
 const cardFacts=packet.slots.filter(s=>s.cardIdentity);
 assert.ok(cardFacts.length,'Current native tactical-card costs and capacity semantics are absent from Host facts');
 const pointerValue=(o,p)=>p.slice(1).split('/').reduce((v,k)=>v[k.replace(/~1/g,'/').replace(/~0/g,'~')],o);
 for(const card of rows){
  const prefix='builder.card.'+card.cardInstanceId+'.';
  const cost=cardFacts.find(f=>f.factId===prefix+'vespeneGasCost');assert.equal(cost.value,card.vespeneGasCost);assert.equal(cost.resourceEffect,'purchase_cost');assert.equal(cost.unit,'vespene');
  for(const [category,value]of Object.entries(card.armySlotsAdded)){
   const f=cardFacts.find(f=>f.factId===prefix+'slotCapacityGranted.'+category);
   assert.equal(f.value,value);assert.equal(f.unit,'army slot capacity');assert.equal(f.resourceEffect,'provides_capacity');assert.equal(f.slotCategory,category);assert.equal(f.cardIdentity.cardName,card.cardName);
  }
 }
 for(const f of cardFacts){assert.equal(f.source.artifactRef,entry.artifactRef);assert.deepEqual(pointerValue(audit,f.source.pointer),f.value);}
 assert.equal(cardFacts.length,rows.reduce((n,c)=>n+1+Object.keys(c.armySlotsAdded).length,0));
 await mark('actual-selected-card-values-directions-and-native-pointers');
 const core=cardFacts.find(f=>f.cardIdentity.recordKey==='tactical_cards:engineering_bay'&&f.slotCategory==='Core');assert.equal(core.value,1);
 const check=(text,token)=>confirmRosterFactClaimsV1({packet,premise:{premiseId:'quantity-only',text},claims:[{factId:core.factId,quote:text,token}]});
 const correct=check('Engineering Bay provides 1 Core slot','1 Core slot');assert.equal(correct.errors.length,0);assert.equal(correct.confirmed[0].contradiction,false);assert.equal(correct.confirmed[0].interpretationApproved,false);assert.equal(correct.confirmed[0].comparisonScope,'numeric_quantity_only');
 const wrong=check('Engineering Bay provides 2 Core slots','2 Core slots');assert.equal(wrong.confirmed[0].contradiction,true);
 assert.ok(check('Engineering Bay provides 1 Elite slot','1 Elite slot').errors.length);
 const costWording=check('it costs 25 vespene and 1 Core slot','1 Core slot');assert.equal(costWording.confirmed[0].interpretationApproved,false,'Quantity equality must not approve the expense interpretation');
 const missingAudit=copy(audit);delete missingAudit.audit.armyResourceBudgetResult.tacticalCardRows[4].armySlotsAdded.Core;
 const missing=await projectRosterDecisionFactSlotsV1({state,readArtifact:async ref=>ref===entry.artifactRef?missingAudit:get(ref)});
 assert.ok(!missing.slots.some(f=>f.factId===core.factId));assert.ok(missing.missing.some(f=>f.subject===core.subject));
 await mark('capacity-quantity-not-occupancy-or-narrative-approval-and-no-invented-zero');
 const descriptor=state.work.findLast(w=>w.inputs?.tools?.value?.laboratory).inputs.tools.value;
 const participants=await get(state.evidence.findLast(e=>e.id.startsWith('participant-source:')).artifactRef);
 const deny=()=>{report.nativeCalls++;assert.fail('No Native/Builder execution');};
 const restore=async({receipt})=>assert.equal(typeof receipt.branchStateHash,'string');
 const laboratory={...Object.fromEntries(descriptor.operations.map(o=>[o.method,deny])),labDescriptor:()=>copy(descriptor.laboratory),readParticipantConfigurations:()=>copy(participants),describeComparisonInterventions:()=>copy(descriptor.nativeInterventions),describeMapQueries:()=>copy(descriptor.mapQueries),restoreHypotheticalBranch:restore,restoreNativeActionBranch:restore,restoreFormationSelectionBranch:restore,restoreProjectedScenarioBranch:restore};
 const store={load:async()=>copy(state),save:async v=>{state=copy(v)},get,put:async v=>{const ref=createHash('sha256').update(JSON.stringify(v)).digest('hex');memory.set(ref,copy(v));return ref;}};
 const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e118-card-facts',laboratory,builderPort:{evaluateRosterCandidate:deny},createDraftContext:deny,shouldStopReadQuery:()=>stop,onRequest:r=>{captured=copy(r);stop=true},deliberation:{deliberate:()=>{report.providerCalls++;assert.fail('No Provider')}}});
 let run=await make();const id='engineering-e118-card-facts';
 await run.requestDecision({id,question:'ENGINEERING INPUT DELIVERY ONLY: read the current selected-card purchase cost and capacity provided. Do not change the roster or Plan.'});
 await run.advance({concurrency:1,priorityComparisonPurposeWorkId:id});assert.equal(captured?.roleCommunication.workId,id);
 const delivered=captured.promptNodes.find(n=>n.kind==='authoritative_decision_facts');assert.deepEqual(delivered.slots.filter(s=>s.cardIdentity),cardFacts);
 const full=captured.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs.wholeDraft;assert.ok(full,'Current full draft remains delivered');assert.equal(state.draftRef,originalDraft);assert.equal(state.draftRevision,originalRevision);
 await mark('same-product-actual-author-request-with-current-card-facts-and-plan');
 state=JSON.parse(await fs.readFile(out+'/checkpoint.json','utf8'));run=await make();stop=false;captured=null;await run.advance({concurrency:1,priorityComparisonPurposeWorkId:id});
 assert.equal(captured.roleCommunication.workId,id);assert.deepEqual(captured.promptNodes.find(n=>n.kind==='authoritative_decision_facts').slots.filter(s=>s.cardIdentity),cardFacts);assert.equal(state.draftRef,originalDraft);assert.equal(state.draftRevision,originalRevision);
 await mark('saved-cold-author-request-preserves-source-semantics-and-draft');report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack?.split(String.fromCharCode(10)).slice(0,6)};process.exitCode=1;}
if(bytes)assert.deepEqual(await fs.readFile(source+'/workflow.json'),bytes);await save();console.log(JSON.stringify({directory:out,...report}));
