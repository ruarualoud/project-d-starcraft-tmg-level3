import fs from 'node:fs/promises';import assert from 'node:assert/strict';import{createHash}from'node:crypto';
import{createRosterDecisionWorkspaceRunV1}from'../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import{assessRosterComparisonValueReviewV1}from'../packages/roster-strategist/roster-comparison-value-review-v1.mjs';
import{assessRosterProductHypothesisCycleV1,progressRosterProductComparisonV1}from'../packages/roster-planning-workspace/roster-hypothesis-cycle-v1.mjs';
import{confirmRosterFactClaimsV1}from'../packages/roster-strategist/roster-decision-fact-slots-v1.mjs';
import{hashStarcraftTmgContract as hash}from'../packages/authoritative-engine/referee-crypto-v1.mjs';
const root=new URL('../',import.meta.url).pathname,source=root+'build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2',out=await fs.mkdtemp(root+'build/slice272-quantity-claims-e84-');
const bytes=await fs.readFile(source+'/workflow.json'),original=JSON.parse(bytes),copy=structuredClone,memory=new Map();let state=copy(original),stop=false,captured=null,capture=false;
const get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(source+'/artifacts/'+ref+'.json','utf8'));
const store={load:async()=>copy(state),save:async v=>{state=copy(v)},get,put:async v=>{const ref=createHash('sha256').update(JSON.stringify(v)).digest('hex');memory.set(ref,copy(v));return ref}};
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0,injections:0};
try{
const target='product:strategy-hypothesis:v1:ee1d04857658b4815c06:decision-value:bb90d0873b60575218ad',raw=(await get('8d49d941137494aa48e217db4a3e4f5825e8a11333d97357f729aed3477fdd16')).output;
const descriptor=state.work.findLast(w=>w.inputs?.tools?.value?.laboratory).inputs.tools.value,participants=await get(state.evidence.findLast(e=>e.id.startsWith('participant-source:')).artifactRef),deny=()=>{report.nativeCalls++;assert.fail('No Native')},restore=async({receipt})=>assert.equal(typeof receipt.branchStateHash,'string');
const laboratory={...Object.fromEntries(descriptor.operations.map(o=>[o.method,deny])),labDescriptor:()=>copy(descriptor.laboratory),readParticipantConfigurations:()=>copy(participants),describeComparisonInterventions:()=>copy(descriptor.nativeInterventions),describeMapQueries:()=>copy(descriptor.mapQueries),restoreHypotheticalBranch:restore,restoreNativeActionBranch:restore,restoreFormationSelectionBranch:restore,restoreProjectedScenarioBranch:restore};
const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e84-quantity',laboratory,builderPort:{evaluateRosterCandidate:deny},createDraftContext:deny,shouldStopReadQuery:()=>stop,onRequest:r=>{captured=copy(r);if(capture)stop=true;},onReply:()=>{stop=true},deliberation:{deliberate:async r=>{assert.equal(capture,false,'Author request only: no injection');report.injections++;const output=copy(raw);return {output,receipt:{providerKind:'offline_injection',paidProviderCall:false,contextHash:r.contextHash,roundKind:r.roundKind,sessionId:r.sessionId,roundIndex:r.roundIndex,outputHash:hash(output),outputContractRef:r.responseFormat.outputContractRef}};}}});
const resume=process.argv.find(a=>a.startsWith('--resume='))?.slice(9);if(resume){state=JSON.parse(await fs.readFile(resume+'/handoff-checkpoint.json','utf8'));for(const f of await fs.readdir(resume+'/artifacts')){if(f.endsWith('.json'))memory.set(f.slice(0,-5),JSON.parse(await fs.readFile(resume+'/artifacts/'+f,'utf8')));}report.reusedReceiverEvidence=root+'build/slice272-quantity-claims-e84-aiC4sr/result.json';report.reusedHandoffCheckpoint=resume+'/handoff-checkpoint.json';}
let run=await make();if(!resume){stop=false;await run.advance({concurrency:1,priorityComparisonPurposeWorkId:target});}
let work=state.work.find(w=>w.id===target),result=await get(work.resultRef);
if(!process.argv.includes('--handoff-only')&&!resume){assert.equal(work.status,'evidence_ready',JSON.stringify(result.value));report.checks.push('真实审核原回执经同Product消费，不因完整带单位数量误退原句缺失');
const d=await get(state.draftRef),context=work.inputs.decisionValueContext.value,assessment=await assessRosterComparisonValueReviewV1({state,draft:d,source:{...context.source,request:context.proposal},readArtifact:get});
assert.equal(assessment.status,'rejected',JSON.stringify(assessment));const conflicts=assessment.premiseAssessment.rejectedPremises;
assert.ok(conflicts.some(c=>c.factId==='builder.unit.player1-goliath-2.occupiedArmySlots'&&c.claimed===1&&c.actual===2&&c.extraction==='host_selected_quote_quantity'),JSON.stringify(conflicts));
assert.ok(assessment.premiseAssessment.confirmedFacts.some(c=>c.factId.endsWith('totalMineralCost')&&c.claimed===280&&c.actual===280));assert.equal(assessment.strategyApproved,false);
report.checks.push('实际审核supported不能覆盖同原句的1槽/原件2槽；成本280及Supply2正常，策略仍未批准');
const packet={slots:[{factId:'cost',value:280,unit:'minerals',subject:'unit',source:{artifactRef:'source'}}]},premise={premiseId:'p',text:'280-mineral cost; 1280 minerals; -1 minerals; 280 supply; 280 minerals and 2 supply.'};
for(const [token,ok]of [['280-mineral',true],['280 minerals',true],['280 supply',false],['280 minerals and 2 supply',false],['1 minerals',false]]){const check=confirmRosterFactClaimsV1({packet,premise,claims:[{factId:'cost',quote:premise.text,token}]});assert.equal(check.errors.length===0,ok,token);}
report.checks.push('本次带单位数量边界：矿/人口不串义、不可从负数截正数、不可把多数量当一个值');
}
await fs.writeFile(out+'/handoff-checkpoint.json',JSON.stringify(state));await fs.mkdir(out+'/artifacts',{recursive:true});for(const[ref,v]of memory)await fs.writeFile(out+'/artifacts/'+ref+'.json',JSON.stringify(v));
const d=await get(state.draftRef);
const cycle=await assessRosterProductHypothesisCycleV1({state,draft:d,readArtifact:get}),next=await progressRosterProductComparisonV1({run,state,draft:d,cycle,allowDecision:true});report.handoff={cycleStatus:cycle.status,cycleStop:cycle.comparisonStop,next,ready:state.work.filter(w=>['ready','running','needs_model_choice','needs_repair'].includes(w.status)).map(w=>({id:w.id,status:w.status,role:w.role}))};assert.equal(next.scheduled.length,1);const authorId=next.scheduled[0];assert.ok(authorId.endsWith(':decision'));
await fs.writeFile(out+'/checkpoint.json',JSON.stringify(state));await fs.mkdir(out+'/artifacts',{recursive:true});for(const[ref,v]of memory)await fs.writeFile(out+'/artifacts/'+ref+'.json',JSON.stringify(v));
state=JSON.parse(await fs.readFile(out+'/checkpoint.json','utf8'));for(const ref of memory.keys())memory.set(ref,JSON.parse(await fs.readFile(out+'/artifacts/'+ref+'.json','utf8')));run=await make();stop=false;capture=true;await run.advance({concurrency:1,priorityComparisonPurposeWorkId:authorId});
const feedback=captured.promptNodes.find(n=>n.kind==='comparison_redesign_contract')?.currentReviewFeedback;
assert.ok(feedback?.confirmedFactCorrections?.some(c=>c.factId==='builder.unit.player1-goliath-2.occupiedArmySlots'&&c.claimed===1&&c.actual===2&&c.source.artifactRef));assert.equal(state.draftRef,original.draftRef);
await fs.writeFile(out+'/author-feedback.json',JSON.stringify(feedback,null,2));report.checks.push('父级交回作者并保存冷重建实际请求：原句/原值/来源送达，未强迫改表或改策略');report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message.slice(0,10000),stack:error.stack?.split('\n').slice(0,5)};process.exitCode=1;}
assert.deepEqual(await fs.readFile(source+'/workflow.json'),bytes);await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({directory:out,...report}));
