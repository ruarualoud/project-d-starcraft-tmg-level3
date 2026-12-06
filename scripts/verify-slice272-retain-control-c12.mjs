// Actual A retained its intent but did not close or renew the experiment.
// Replay the production role and routing seams using immutable saved artifacts.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {rosterComparisonClosureErrorsV1,projectRosterComparisonClosureHandoffV1} from '../packages/roster-strategist/roster-comparison-closure-v1.mjs';
import {prepareRosterStrategyRepairRequestV1,projectRosterStrategyRepairOutputV1,rosterStrategyOriginalResponseFormatV1} from '../packages/roster-strategist/roster-workflow-semantic-repair-v1.mjs';
import {createRosterWorkflowReadRoleExecutorV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
import {resolveRosterWorkflowFrontierSettlementV1} from '../packages/roster-strategist/roster-workflow-frontier-settlement-v1.mjs';
const root=new URL('../',import.meta.url).pathname;
const dir=root+'build/slice272-product-generation-v645-t3ajbN/workspace/decision-workflows/decision-462f5bda-8a48-4637-b720-e106a6d4edc0';
const bytes=await fs.readFile(dir+'/workflow.json','utf8'),state=JSON.parse(bytes),memory=new Map();
const get=async ref=>memory.has(ref)?structuredClone(memory.get(ref)):JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const put=async value=>{const ref=hash(value);memory.set(ref,structuredClone(value));return ref;};
const resultRef='7fbfc7d9aeaf230b1e8c7305096512f16b96c363c60a9496fc1792fba224aa0e';
const result=await get(resultRef),work=state.work.find(w=>w.resultRef===resultRef);
const call=work.operationState.calls.find(c=>c.replyRef===result.value.originalReplyRef),request=await get(call.requestRef);
const contract=request.promptNodes.find(n=>n.kind==='comparison_closure_contract'),decision=result.value.decisions[0];
const report={providerCalls:0,nativeCalls:0,productionWrites:0,sourceRequest:call.requestRef,sourceReply:call.replyRef};
try{
  const errors=rosterComparisonClosureErrorsV1({contract,decision});
  assert(errors.some(e=>e.code==='comparison_retention_requires_resolution'),
    'Actual retain + declined original measurements must request a control resolution, not reopen the unchanged fact question');
  const assignment={...await get(work.inputRef),...request.promptNodes.find(n=>n.kind==='workflow_role_assignment')};
  let operation={...structuredClone(work.operationState),revalidateReplyRef:call.replyRef,savedRevalidationRequestRef:call.requestRef,pending:null};
  const execute=createRosterWorkflowReadRoleExecutorV1({sessionId:request.sessionId,store:{get,put,load:async()=>structuredClone(state)},
    deliberation:{deliberate:async()=>{report.providerCalls++;throw Error('NO_PROVIDER');}}});
  const control={get operationState(){return structuredClone(operation);},checkpointOperation:async v=>{operation=structuredClone(v);},
    readEvidence:async(id,pointer)=>{const e=state.evidence.find(e=>e.id===id);assert(e);let value=await get(e.artifactRef);
      for(const t of pointer.split('/').slice(1))value=value[t.replaceAll('~1','/').replaceAll('~0','~')];
      return {status:'read',evidenceId:id,pointer,kind:e.kind,conditions:e.conditions??[],validity:'current',value};},
    publishContext:async()=>{throw Error('NO_CONTEXT_WRITE');}};
  const rejected=await execute(assignment,control);
  assert.equal(rejected.value.status,'needs_local_correction',JSON.stringify(rejected));
  assert.equal(rejected.continuation,true,'Invalid retention stays in its local correction role');
  assert(operation.correction.errors.some(e=>e.code==='comparison_retention_requires_resolution'));
  report.actualRoleRejectedUnroutedRetention=true;

  // A simulated, explicitly selected closure exercises the EXISTING repair
  // command. It is only a request for independent review, not a fake approval.
  const originalFormat=rosterStrategyOriginalResponseFormatV1(request);
  const input={...structuredClone(request),responseFormat:originalFormat,
    promptNodes:request.promptNodes.filter(n=>!['strategy_semantic_repair','local_contract_feedback'].includes(n.kind))};
  input.promptNodes.push({kind:'local_contract_feedback',errors,originalReplyRef:call.replyRef,
    originalOutput:{action:'finish',publicReason:result.value.publicReason,reads:[],catalogueQueries:[],decisions:[structuredClone(decision)]}});
  const next=prepareRosterStrategyRepairRequestV1(input);
  assert(next.promptNodes.some(n=>n.kind==='strategy_semantic_repair'&&n.version===5));
  const closure={questionNumbers:decision.dataQuestions.map((_,i)=>i+1),evidenceNumbers:decision.evidenceNumbers,
    selectedOption:'保留前压，未测风险不能当作安全证明。',declinedAlternative:'后撤站位',
    decisionBasis:decision.publicReason,whyNoFurtherEvidenceNeeded:'模拟作者提出停止申请，交独立审核判断理由；不宣称审核通过。',
    unverifiedClaims:['凯瑞甘12寸暴露数未测','Creep6寸暴露数未测','未证明首回合到达或未来得分'],
    conditions:['仅静态假设场景'],reopenWhen:'新的风险证据改变原取舍时重新比较'};
  const wire={action:'operate',publicReason:'模拟注入：请求审核停止比较。',reads:[],catalogueQueries:[],questionUpdates:[],newQuestions:[],
    evidenceNumbers:decision.evidenceNumbers,alternatives:decision.alternatives,
    operation:{kind:'request_closure',request:closure,mutation:null,strategicChanges:[]}};
  const projected=projectRosterStrategyRepairOutputV1({request:next,output:wire});assert.deepEqual(projected.errors,[]);
  const requested=projected.output.decisions[0];assert.deepEqual(requested.dataQuestions,decision.dataQuestions);
  assert.deepEqual(rosterComparisonClosureErrorsV1({contract,decision:requested}),[]);
  const handoff=projectRosterComparisonClosureHandoffV1({contract,decision:requested,replyRef:'injected-model-choice'});
  assert.equal(handoff.comparisonClosed,false);assert.equal(handoff.factApprovalGranted,false);assert.equal(handoff.planApprovalGranted,false);
  const outcome=await get(work.draftOutcomeRef);
  const settlement=await resolveRosterWorkflowFrontierSettlementV1({state,frontier:work,response:work,outcome,
    result:{value:{...result.value,decisions:[requested],comparisonClosureHandoff:handoff}},readArtifact:get});
  assert.equal(settlement,null,'A closure request belongs to independent closure review, never another unchanged experiment');
  assert.equal(await resolveRosterWorkflowFrontierSettlementV1({state,frontier:work,response:work,outcome,result,readArtifact:get}),null,
    'Saved old bare retention must not schedule another factual loop');
  const factual={...structuredClone(decision),dataQuestions:decision.dataQuestions.map(q=>({...q,classification:'answered_fact'}))};
  assert.deepEqual(rosterComparisonClosureErrorsV1({contract,decision:factual}),[],'Actual answered facts still have the ordinary source-review path');
  assert.deepEqual(rosterComparisonClosureErrorsV1({contract:null,decision}),[],'No comparison assigned: no new closure requirement');
  assert.deepEqual(rosterComparisonClosureErrorsV1({contract,decision:{...decision,nextInvestigation:{testOnly:true}}}),[],
    'A selected inquiry is checked by its existing authorization contract, not mistaken for retention');
  assert.equal(report.providerCalls,0);assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);
  report.status='passed';report.unmeasuredQuestionsRetained=decision.dataQuestions.length;report.strategyChosenByHost=false;
}catch(error){report.status='failed';report.error=error.stack;process.exitCode=1;}
const out=await fs.mkdtemp(root+'build/slice272-retain-control-c12-');
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
