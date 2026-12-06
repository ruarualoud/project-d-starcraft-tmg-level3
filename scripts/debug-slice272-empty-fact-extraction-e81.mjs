import fs from 'node:fs/promises';import assert from 'node:assert/strict';import{createHash}from'node:crypto';
import{assessRosterComparisonValueReviewV1}from'../packages/roster-strategist/roster-comparison-value-review-v1.mjs';
import{blockedRosterComparisonWorkIdsV1}from'../packages/roster-strategist/roster-comparison-participant-preflight-v1.mjs';
import{assessRosterProductHypothesisCycleV1,progressRosterProductComparisonV1}from'../packages/roster-planning-workspace/roster-hypothesis-cycle-v1.mjs';
import{createRosterDecisionWorkspaceRunV1}from'../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
const root=new URL('../',import.meta.url).pathname,source=root+'build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2',out=await fs.mkdtemp(root+'build/slice272-empty-fact-extraction-e81-');
const originalBytes=await fs.readFile(source+'/workflow.json'),original=JSON.parse(originalBytes),copy=structuredClone,memory=new Map();let state=copy(original),stop=false,captured;
const get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(source+'/artifacts/'+ref+'.json','utf8'));
const store={load:async()=>copy(state),save:async v=>{state=copy(v)},get,put:async v=>{const ref=createHash('sha256').update(JSON.stringify(v)).digest('hex');memory.set(ref,copy(v));return ref}};
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
try{
 const purpose=state.work.findLast(w=>w.strategyComparisonDesignCycleId&&w.inputs?.redesignContract?.value?.source),selected=purpose.inputs.redesignContract.value.source,draft=await get(state.draftRef);
 let fact;const resume=process.argv.find(a=>a.includes('slice272-empty-fact-extraction-e81-'));
 if(resume){const prior=JSON.parse(await fs.readFile(resume+'/result.json','utf8'));assert.ok([1,2].includes(prior.checks.length));report.reusedEvidence=resume+'/result.json';report.checks.push(...prior.checks);fact={factId:'builder.unit.player1-goliath-2.occupiedArmySlots'};}
 else{
 const assessed=await assessRosterComparisonValueReviewV1({state,draft,source:selected,readArtifact:get});
 assert.equal(assessed.status,'rejected','Actual empty-extraction paid review must not approve an explicit source-fact contradiction');
 fact=assessed.premiseAssessment.rejectedPremises.find(p=>p.factId==='builder.unit.player1-goliath-2.occupiedArmySlots');assert.equal(fact.claimed,1);assert.equal(fact.actual,2);assert.equal(fact.extraction,'host_explicit_fact_summary');report.checks.push('实际付费空提取回执保留；Host按显式来源摘要确认1槽与原件2槽冲突，不采纳审核supported');
 if(process.argv.includes('--red'))throw Error('RED unexpectedly passed');
 }
 if(report.checks.length<2)assert.ok((await blockedRosterComparisonWorkIdsV1({state,readArtifact:get})).includes(purpose.id));
 const descriptor=state.work.findLast(w=>w.inputs?.tools?.value?.laboratory).inputs.tools.value,participants=await get(state.evidence.findLast(e=>e.id.startsWith('participant-source:')).artifactRef),deny=()=>{report.nativeCalls++;assert.fail('No Native call')},restore=async({receipt})=>assert.equal(typeof receipt.branchStateHash,'string');
 const laboratory={...Object.fromEntries(descriptor.operations.map(o=>[o.method,deny])),labDescriptor:()=>copy(descriptor.laboratory),readParticipantConfigurations:()=>copy(participants),describeComparisonInterventions:()=>copy(descriptor.nativeInterventions),describeMapQueries:()=>copy(descriptor.mapQueries),restoreHypotheticalBranch:restore,restoreNativeActionBranch:restore,restoreFormationSelectionBranch:restore,restoreProjectedScenarioBranch:restore};
 const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e81-fact-extraction',laboratory,builderPort:{evaluateRosterCandidate:deny},createDraftContext:deny,shouldStopReadQuery:()=>stop,onRequest:r=>{captured=copy(r);stop=true},deliberation:{deliberate:async()=>{report.providerCalls++;assert.fail('No Provider call')}}});
 let run=await make();if(report.checks.length<2){const blocked=await run.advance({concurrency:1,priorityComparisonPurposeWorkId:purpose.id});assert.deepEqual(blocked.ran,[]);report.checks.push('同Product advance拒绝已排队旧设计，0模型/Native，旧结果不删');}
 else{stop=true;await run.advance({concurrency:1});stop=false;}
 assert.equal(state.work.find(w=>w.id===purpose.id).status,'superseded');report.checks.push('生产同步仅退休未调用的错误授权设计，保留身份/原审核/原件');
 const cycle=await assessRosterProductHypothesisCycleV1({state,draft,readArtifact:get}),next=await progressRosterProductComparisonV1({run,state,draft,cycle,allowDecision:true});assert.equal(next.scheduled.length,1);const repairId=next.scheduled[0];
 await fs.writeFile(out+'/checkpoint.json',JSON.stringify(state));await fs.mkdir(out+'/artifacts');for(const[ref,v]of memory)await fs.writeFile(out+'/artifacts/'+ref+'.json',JSON.stringify(v));
 state=JSON.parse(await fs.readFile(out+'/checkpoint.json','utf8'));for(const ref of [...memory.keys()])memory.set(ref,JSON.parse(await fs.readFile(out+'/artifacts/'+ref+'.json','utf8')));run=await make();stop=false;await run.advance({concurrency:1,priorityComparisonPurposeWorkId:repairId});
 const feedback=captured.promptNodes.find(n=>n.kind==='comparison_redesign_contract')?.currentReviewFeedback;assert.ok(feedback?.confirmedFactCorrections?.some(c=>c.factId===fact.factId&&c.claimed===1&&c.actual===2&&c.source.artifactRef));report.checks.push('原件确切诊断经产品父级交回作者；落盘重开后实际请求保留纠错，未要求改策略');
 assert.equal(state.draftRef,original.draftRef);const retired=copy(state.work.find(w=>w.id===purpose.id));assert.equal(retired.comparisonAuthorizationSuperseded.status,'confirmed_fact_conflict');delete retired.comparisonAuthorizationSuperseded;retired.status=original.work.find(w=>w.id===purpose.id).status;assert.deepEqual(retired,original.work.find(w=>w.id===purpose.id));report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack?.split('\n').slice(0,5)};process.exitCode=1;}
assert.deepEqual(await fs.readFile(source+'/workflow.json'),originalBytes);await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));if(captured)await fs.writeFile(out+'/request.json',JSON.stringify(captured));console.log(JSON.stringify({directory:out,...report}));
