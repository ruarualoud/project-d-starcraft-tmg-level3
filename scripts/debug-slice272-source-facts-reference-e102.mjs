import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {verifyRosterNativeFactsV1} from '../packages/roster-strategist/roster-native-fact-claims-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
const root=new URL('../',import.meta.url).pathname,copy=structuredClone;
const source=root+'build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3';
const id='review-resolution:r24:plan_continuity',paidRef='dc755eb543a60f0126a42fda3cb4dd5474ae7e36e52efb4641babc7febf4920c';
const out=process.argv[2]??await fs.mkdtemp(root+'build/slice272-source-facts-reference-e102-');
const report=process.argv[2]?JSON.parse(await fs.readFile(out+'/result.json','utf8')):{status:'running',checks:[],providerCalls:0,nativeCalls:0,injectedReplies:0,productionWrites:0};
report.status='running';delete report.error;const memory=new Map();let state,captured,bytes;
const get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(source+'/artifacts/'+ref+'.json','utf8'));
const save=async()=>{if(state)await fs.writeFile(out+'/checkpoint.json',JSON.stringify(state));await fs.mkdir(out+'/artifacts',{recursive:true});for(const[ref,v]of memory)await fs.writeFile(out+'/artifacts/'+ref+'.json',JSON.stringify(v));if(captured)await fs.writeFile(out+'/request.json',JSON.stringify(captured));await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));};
const mark=async name=>{report.checks.push(name);await save();console.log(name);};
try{
 bytes=await fs.readFile(source+'/workflow.json');const original=JSON.parse(bytes),paid=await get(paidRef);
 state=process.argv[2]?JSON.parse(await fs.readFile(out+'/checkpoint.json','utf8')):copy(original);
 if(process.argv[2])for(const f of await fs.readdir(out+'/artifacts'))memory.set(f.slice(0,-5),JSON.parse(await fs.readFile(out+'/artifacts/'+f,'utf8')));
 const directory=original.evidence.map((e,i)=>({...e,number:i+1,validity:Object.entries(e.bindings??{}).every(([k,v])=>original.scope[k]===v)?'current':'stale'}));
 const conclusion=paid.output.command.conclusion;
 const check=async({read=()=>true,lookup=n=>directory[n-1],readArtifact=get,selected=conclusion}={})=>verifyRosterNativeFactsV1({conclusion:selected,lookup,lookupById:id=>directory.find(e=>e.id===id),readArtifact,isRead:read,currentScope:original.scope});
 if(!report.checks.includes('registered-source-reference-and-boundaries')){
  const verified=await check();assert.equal(verified.errors.length,0,'Registered compact facts must resolve to their original Native source: '+JSON.stringify(verified.errors));assert.equal(verified.facts.length,8);
  for(const fact of verified.facts){assert.equal(fact.questionCoverageApproved,false);assert.equal(fact.valueAcquisition,'host_selected_source');assert.ok(fact.sourceResolution.sourceEvidenceNumber<1721);}
  const unread=await check({read:n=>n===1721||n===1722});assert.equal(unread.errors.length,8);assert.ok(unread.errors.every(e=>e.code==='evidence_not_read'&&e.number<1721),'Reading an index must not grant original body delivery');
  const badRef=await check({readArtifact:async ref=>{const b=await get(ref);return b.schema==='roster_experiment_source_facts_v1'?{...b,sourceArtifactRef:'different-source'}:b;}});assert.ok(badRef.errors.length);
  const stale=await check({lookup:n=>({...directory[n-1],validity:'stale'})});assert.ok(stale.errors.length);
  const absent=copy(conclusion);absent.nativeFacts=[{...absent.nativeFacts[0],pointer:'/receipt/nonexistent'}];assert.ok((await check({selected:absent})).errors.length);
  const mismatch=copy(conclusion);mismatch.nativeFacts=[{...mismatch.nativeFacts[0],kind:'assert_value',expectedValueJson:'"fabricated"'}];assert.equal((await check({selected:mismatch})).errors[0].code,'native_fact_value_mismatch');
  const unknown=await check({readArtifact:async ref=>{const b=await get(ref);return b.operation==='bounded_unit_temporal'?{...b,receipt:{...b.receipt,resultStatus:'unknown'}}:b;}});assert.ok(unknown.errors.length);
  await mark('registered-source-reference-and-boundaries');
 }
 const descriptor=state.work.findLast(w=>w.inputs?.tools?.value?.laboratory).inputs.tools.value;
 const participants=await get(state.evidence.findLast(e=>e.id.startsWith('participant-source:')).artifactRef);
 const deny=()=>{report.nativeCalls++;assert.fail('No Native/Builder execution in reference gate');};
 const restore=async({receipt})=>assert.equal(typeof receipt.branchStateHash,'string');
 const laboratory={...Object.fromEntries(descriptor.operations.map(o=>[o.method,deny])),labDescriptor:()=>copy(descriptor.laboratory),readParticipantConfigurations:()=>copy(participants),describeComparisonInterventions:()=>copy(descriptor.nativeInterventions),describeMapQueries:()=>copy(descriptor.mapQueries),restoreHypotheticalBranch:restore,restoreNativeActionBranch:restore,restoreFormationSelectionBranch:restore,restoreProjectedScenarioBranch:restore};
 const store={load:async()=>copy(state),save:async v=>{state=copy(v)},get,put:async v=>{const ref=createHash('sha256').update(JSON.stringify(v)).digest('hex');memory.set(ref,copy(v));return ref;}};
 let stop=false,mode='inject';
 const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e102-source-facts-reference',laboratory,builderPort:{evaluateRosterCandidate:deny},createDraftContext:deny,shouldStopReadQuery:()=>stop,onRequest:r=>{captured=copy(r);if(mode==='capture')stop=true;},onReply:()=>{stop=true;},deliberation:{deliberate:async r=>{assert.equal(mode,'inject');report.injectedReplies++;return {output:copy(paid.output),receipt:{providerKind:'offline_recorded_response',paidProviderCall:false,contextHash:r.contextHash,roundKind:r.roundKind,sessionId:r.sessionId,roundIndex:r.roundIndex,outputHash:hash(paid.output),outputContractRef:r.responseFormat.outputContractRef}};}}});
 let run=await make();
 if(!report.checks.includes('product-fetches-original-leaves-not-index')){
  stop=false;await run.advance({concurrency:1,priorityComparisonPurposeWorkId:id});
  const work=state.work.find(w=>w.id===id),result=await get(work.resultRef);assert.equal(result.value.status,'evidence_reads_pending_recheck');assert.equal(result.value.readCount,8);assert.equal(work.status,'needs_model_choice');assert.equal(state.draftRef,original.draftRef);assert.equal(state.acceptanceGranted,false);assert.equal(work.operationState.consecutiveCorrections,original.work.find(w=>w.id===id).operationState.consecutiveCorrections);
  report.reads=work.operationState.reads.slice(-8).map(r=>({evidenceId:r.evidenceId,pointer:r.pointer}));await mark('product-fetches-original-leaves-not-index');
 }
 if(!report.checks.includes('cold-product-confirms-same-source-conclusion')){
  state=JSON.parse(await fs.readFile(out+'/checkpoint.json','utf8'));run=await make();stop=false;
  await run.advance({concurrency:1,priorityComparisonPurposeWorkId:id});
  const work=state.work.find(w=>w.id===id),result=await get(work.resultRef);assert.equal(work.status,'evidence_ready',JSON.stringify(result.value));assert.equal(result.value.experimentConclusion.status,'blocked');assert.equal(work.operationState.verifiedNativeFacts.length,8);assert.equal(state.draftRef,original.draftRef);assert.equal(state.acceptanceGranted,false);assert.equal(report.injectedReplies,2);await mark('cold-product-confirms-same-source-conclusion');
 }
 report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack?.split('\n').slice(0,7)};process.exitCode=1;}
if(bytes)assert.deepEqual(await fs.readFile(source+'/workflow.json'),bytes);await save();console.log(JSON.stringify({directory:out,...report}));
