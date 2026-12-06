// Concrete regression: A cannot end optional uncertainty unless it pretends
// missing information cannot change its choice. Inject an honest provisional
// reply at the same saved author/repair seam; never write production artifacts.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {rosterComparisonClosureContractV1,rosterComparisonClosureErrorsV1,
  projectRosterComparisonClosureHandoffV1,ROSTER_COMPARISON_CLOSURE_REQUEST_SCHEMA_V1} from '../packages/roster-strategist/roster-comparison-closure-v1.mjs';
import {prepareRosterStrategyRepairRequestV1,projectRosterStrategyRepairOutputV1,
  rosterStrategyOriginalResponseFormatV1} from '../packages/roster-strategist/roster-workflow-semantic-repair-v1.mjs';
import {validateStarcraftTmgProviderJsonSchemaValueV1 as validate} from '../packages/structured-generation/output-contract-registry-v1.mjs';
const root=new URL('../',import.meta.url).pathname;
const dir=root+'build/slice272-product-generation-v645-t3ajbN/workspace/decision-workflows/decision-462f5bda-8a48-4637-b720-e106a6d4edc0';
const bytes=await fs.readFile(dir+'/workflow.json','utf8'),state=JSON.parse(bytes);
const get=async ref=>JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const resultRef='7fbfc7d9aeaf230b1e8c7305096512f16b96c363c60a9496fc1792fba224aa0e';
const result=await get(resultRef),work=state.work.find(w=>w.resultRef===resultRef);
const call=work.operationState.calls.find(c=>c.replyRef===result.value.originalReplyRef),saved=await get(call.requestRef);
const assignment=saved.promptNodes.find(n=>n.kind==='workflow_role_assignment');
const contract=rosterComparisonClosureContractV1(assignment),decision=structuredClone(result.value.decisions[0]);
const report={providerCalls:0,nativeCalls:0,productionWrites:0,fixture:'actual A author with explicitly injected unreviewed model response',sourceRequest:call.requestRef};
try{
  const closure={kind:'defer_unresolved',questionNumbers:decision.dataQuestions.map((_,i)=>i+1),
    evidenceNumbers:decision.evidenceNumbers,selectedOption:'临时保留前压站位；遇到实际威胁重新选择。',declinedAlternative:'当前立即后撤',
    decisionBasis:'静态控点观察保留为局部证据；它不证明到达或安全，当前先选择前压而非宣称更优。',
    whyDeferred:'实际对手响应未测，未来证据可能改变选择，本次不继续扩展静态实验。',
    unverifiedClaims:['前压与后撤在对手介入后的得分和损失差异未知'],conditions:['仅保存的静态摆放；敌人响应未知'],
    reopenWhen:'同条件对手介入的真实局部记录出现时',
    followupObservation:{scenario:'相同单位、地图区域和争点时机，对手能够介入；保留实际部署与资源条件',
      metric:'实际失去的模型/争点Supply与本次争点结果，分别记录',
      contrastingResults:'无损保持控制支持在该条件下前压；先被削减Supply并失去控制反对该条件下前压；不可比则继续未定',
      decisionRelevance:'用于选择具体争点站位，不推出所有场景应前压或后撤'}};
  decision.comparisonClosureRequest=closure;
  assert.deepEqual(rosterComparisonClosureErrorsV1({contract,decision}),[],
    'An explicit provisional choice must not require proof that unmeasured evidence cannot change it');
  assert.equal(validate({type:'object',additionalProperties:false,properties:{closure:ROSTER_COMPARISON_CLOSURE_REQUEST_SCHEMA_V1},required:['closure']},{closure}).ok,true);
  const originalFormat=structuredClone(rosterStrategyOriginalResponseFormatV1(saved));
  originalFormat.schema.properties.decisions.items.properties.comparisonClosureRequest=ROSTER_COMPARISON_CLOSURE_REQUEST_SCHEMA_V1;
  const input={...structuredClone(saved),responseFormat:originalFormat,
    promptNodes:saved.promptNodes.filter(n=>!['strategy_semantic_repair','local_contract_feedback','comparison_closure_contract'].includes(n.kind))};
  input.promptNodes.push(contract,{kind:'local_contract_feedback',errors:[{code:'comparison_retention_requires_resolution'}],
    originalReplyRef:call.replyRef,originalOutput:{action:'finish',publicReason:result.value.publicReason,reads:[],catalogueQueries:[],decisions:[decision]}});
  const repair=prepareRosterStrategyRepairRequestV1(input);
  const wire={action:'operate',publicReason:'注入测试：明确暂定选择，事实仍未知。',reads:[],catalogueQueries:[],questionUpdates:[],newQuestions:[],
    evidenceNumbers:decision.evidenceNumbers,alternatives:decision.alternatives,
    operation:{kind:'request_closure',request:closure,mutation:null,strategicChanges:[]}};
  const projected=projectRosterStrategyRepairOutputV1({request:repair,output:wire});
  assert.deepEqual(projected.errors,[]);assert.deepEqual(projected.output.decisions[0].comparisonClosureRequest,closure);
  const handoff=projectRosterComparisonClosureHandoffV1({contract,decision,replyRef:'injected-model-response-not-production'});
  assert.equal(handoff.factApprovalGranted,false);assert.equal(handoff.comparisonClosed,false);
  for(const mutate of [d=>{d.dataQuestions[0].classification='necessary_fact';},
    d=>{d.nextInvestigation={question:'another query'};},d=>{d.comparisonClosureRequest.unverifiedClaims=[];},
    d=>{d.comparisonClosureRequest.followupObservation.metric='';},d=>{d.comparisonClosureRequest.conditions=[];}]){
    const invalid=structuredClone(decision);mutate(invalid);
    assert(rosterComparisonClosureErrorsV1({contract,decision:invalid}).length,'Illegal/missing predicates must not become deferrable');
  }
  const {projectRosterDeferredHypothesisV1,queryRosterDeferredHypothesesV1}=await import('../packages/roster-strategist/roster-deferred-hypothesis-v1.mjs');
  const proof={request:{...handoff,authorWorkId:work.id,authorResultRef:resultRef,authorOutcomeRef:work.draftOutcomeRef},
    comparisonResolutionKind:'reviewed_deferred_hypothesis',goalId:'injected-goal',authorWorkId:work.id,
    authorResultRef:resultRef,reviewId:'injected-review',reviewResultRef:'injected-review-result'};
  const entry=projectRosterDeferredHypothesisV1({proof,scope:state.scope});
  assert.equal(entry.value.knowledgeStatus,'unresolved');assert.equal(entry.value.advisorySkillEligible,false);
  assert.equal(entry.value.strategyImprovementProven,false);assert.equal(entry.value.realMatchHistory,false);
  assert.deepEqual(entry.value.questions,handoff.questions);assert.deepEqual(entry.value.followupObservation,closure.followupObservation);
  const queried=await queryRosterDeferredHypothesesV1({state:{scope:{...state.scope,map:'changed-map'},evidence:[{...entry,artifactRef:'injected-asset'}]},
    store:{get:async()=>entry.value},query:'前压'});
  assert.equal(queried.entries.length,1);assert.equal(queried.entries[0].sourceBindingsMatchCurrent,false);
  assert.equal(queried.entries[0].usableAsEstablishedFact,false);
  assert.equal(projectRosterDeferredHypothesisV1({proof:{...proof,comparisonResolutionKind:'reviewed_optional_retention'},scope:state.scope}),null);
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);
  report.status='passed';report.deferredQuestions=handoff.questions.length;report.productionReviewProven=false;
}catch(error){report.status='failed';report.error=error.stack;process.exitCode=1;}
const out=await fs.mkdtemp(root+'build/slice272-deferred-hypothesis-c12-');
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
