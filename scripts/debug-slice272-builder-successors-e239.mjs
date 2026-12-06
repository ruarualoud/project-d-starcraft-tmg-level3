import fs from 'node:fs/promises';import assert from 'node:assert/strict';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {ROSTER_PLANNING_WORKSPACE_API_PREFIX as prefix} from '../packages/roster-planning-workspace/roster-planning-workspace-http-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
const out=process.argv[2],read=p=>fs.readFile(p,'utf8').then(JSON.parse),c=await read(out+'/case.json'),env=await read(c.base+'/product-environment.json'),id=c.id,dir=out+'/workspace-r2',meta=await read(c.base+'/workspace/decision-product-journeys/'+id+'/journey.json');
const report={status:'running',checks:[],paidCalls:0,injectedReplies:[],nativeExperiments:0};let p,stop=false;
const opts={root:process.cwd(),fixtureRoot:env.fixtureRoot,mapConfiguration:env.mapConfiguration,dataDirectory:dir,deliberationFactory:{availability:()=>({available:true,paidProvider:false}),createForRun:async()=>({deliberate:async q=>{
const a=q.promptNodes.find(n=>n.kind==='workflow_role_assignment'),coverage=a.workId===c.workId+':source-review:v2';assert.equal(q.roundKind,'roster_workflow_final_review');assert(a.workId===c.workId+':source-review:v2:claim:0'||coverage);
await fs.writeFile(out+'/successor-'+report.injectedReplies.length+'-request.json',JSON.stringify(q));const facts=q.promptNodes.find(n=>n.kind==='builder_audit_numeric_facts');let output;
if(!facts){output={action:'read',publicReason:'读取原生审计正文后再检查。',reads:[{evidenceNumber:121,pointer:'/receipt'}],checks:[]};}
else{const slots=facts.audits.find(a=>a.source.evidenceNumber===121).factGroups.find(g=>g.key==='slots').value;assert.equal(slots.used.Core,6);assert.equal(slots.capacity.Core,6);
const checkSchema=q.responseFormat.schema.properties.checks.items,questions=checkSchema.properties.dataQuestions.items.properties.question.enum??[];
const reason='此审计为同一当前候选，Native给出2000矿/120气、升级完整与专家分配验证；基础槽位加卡牌扩容后Core6/6、Elite2/2、Support3/3。仅回答已委托的预算、槽位及升级合法性，不证明任何战略优越性。';
const check={...(checkSchema.properties.checkId?{checkId:a.inputs.review.value.obligations[0].checkId}:{}),verdict:'supported',publicReason:reason,evidenceNumbers:[121],conditions:['当前冻结规则与候选'],dataQuestions:questions.map(question=>({question,classification:'answered_fact',publicReason:reason,evidenceNumbers:[121]}))};
output={action:'finish',publicReason:reason,reads:[],checks:[check]};
if(coverage)p.handle({method:'POST',pathname:prefix+'/workflows/'+id+'/pause'}).catch(e=>{report.pauseError=e.message;});}
report.injectedReplies.push({workId:a.workId,action:output.action,groupsDelivered:Boolean(facts)});await fs.writeFile(out+'/successor-progress.json',JSON.stringify(report,null,2));
return {output,receipt:{providerKind:'offline_source_handoff_fixture',paidProviderCall:false,contextHash:q.contextHash,roundKind:q.roundKind,sessionId:q.sessionId,roundIndex:q.roundIndex,outputHash:hash(output),outputContractRef:q.responseFormat.outputContractRef}};
}})}};
try{assert.equal((await read(out+'/product.json')).status,'passed');p=await createRosterPlanningProductModuleV1(opts);const http=async(method,suffix)=>{const r=await p.handle({method,pathname:prefix+'/workflows/'+id+suffix});assert(r.response?.ok,JSON.stringify(r));return r.response;};await http('POST','/run');while((await http('GET','')).workflow.running)await new Promise(r=>setTimeout(r,100));await p.closeDecisionWorkflows();p=null;
const state=await read(dir+'/decision-workflows/'+id+'/workflow.json'),claim=state.work.find(w=>w.id===c.workId+':source-review:v2:claim:0'),coverage=state.work.find(w=>w.id===c.workId+':source-review:v2');
assert.equal(claim.status,'evidence_ready',JSON.stringify(claim.failure??claim.operationState?.correction));assert.equal(coverage.status,'evidence_ready',JSON.stringify(coverage.failure??coverage.operationState?.correction));report.checks.push('原来源审确实读取Native后收到4组事实，断言审核和覆盖审核经产品消费');
report.successors=state.work.filter(w=>!w.id.includes('source-review')&&w.inputs?.completedInquiryHandoff).map(w=>({id:w.id,status:w.status}));
p=await createRosterPlanningProductModuleV1({...opts,deliberationFactory:null});const run=await p.openDecisionWorkflow({runId:id,setup:meta.seed.setup,candidateInput:meta.seed.candidateInput});await run.prepareContext();const cold=await run.inspect();assert.equal(cold.work.find(w=>w.id===coverage.id).resultRef,coverage.resultRef);report.afterCold=cold.work.filter(w=>!['evidence_ready','superseded'].includes(w.status)).map(w=>({id:w.id,role:w.role,status:w.status}));assert(report.afterCold.some(w=>w.role==='roster_workflow_strategy_decision'));report.checks.push('父级汇合自动回交作者，冷恢复保持该后继，不生成测试Plan');report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack};process.exitCode=1;}finally{await p?.closeDecisionWorkflows();await fs.writeFile(out+'/successors.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));}
