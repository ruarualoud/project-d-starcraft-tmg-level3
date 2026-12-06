// Concrete C error: base 110 was treated as full Medic cost, and 32 -> 29
// was described as four removed by both author and reviewer. Same Product
// request capture using original Native receipts; no new rules/model calls.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone;
const source=root+'/build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2';
const bytes=await fs.readFile(source+'/workflow.json'),original=JSON.parse(bytes);
const out=await fs.mkdtemp(root+'/build/slice272-builder-facts-e40-');
const memory=new Map(),get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(source+'/artifacts/'+ref+'.json','utf8'));
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
let state=copy(original),captured,stop=false;
try{
  const base=state.evidence.find(e=>e.id==='draft:r15:builder');
  const alternative=state.evidence.find(e=>e.id.startsWith('tool:')&&e.id.endsWith(':removal-only-audit'));
  assert(base&&alternative,'Both actual C audit sources must exist');
  const baseReceipt=await get(base.artifactRef),candidate=await get(alternative.artifactRef);
  const beforeOriginal=JSON.stringify(baseReceipt),afterOriginal=JSON.stringify(candidate);
  const descriptor=state.work.findLast(w=>w.inputs?.tools?.value?.laboratory).inputs.tools.value;
  const store={load:async()=>copy(state),save:async next=>{state=copy(next);},get,
    put:async value=>{const ref=createHash('sha256').update(JSON.stringify(value)).digest('hex');memory.set(ref,copy(value));return ref;}};
  const deny=()=>{report.nativeCalls++;assert.fail('No Native/Builder or draft mutation');};
  const participants=await get(state.evidence.findLast(e=>e.id.startsWith('participant-source:')).artifactRef);
  // Hydrate the existing source identities for prompt capture only. This does
  // not execute or fabricate a scene; every executable operation remains deny.
  const restore=async({receipt})=>assert.equal(typeof receipt.branchStateHash,'string');
  const laboratory={...Object.fromEntries(descriptor.operations.map(o=>[o.method,deny])),
    labDescriptor:()=>copy(descriptor.laboratory),readParticipantConfigurations:()=>copy(participants),
    describeComparisonInterventions:()=>copy(descriptor.nativeInterventions),describeMapQueries:()=>copy(descriptor.mapQueries),
    restoreHypotheticalBranch:restore,restoreNativeActionBranch:restore,
    restoreFormationSelectionBranch:restore,restoreProjectedScenarioBranch:restore};
  const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,
    sessionId:'e40-fact-delivery',shouldStopReadQuery:()=>stop,
    laboratory,builderPort:{evaluateRosterCandidate:deny},createDraftContext:deny,
    deliberation:{deliberate(){report.providerCalls++;assert.fail('No Provider');}},
    onRequest:request=>{captured=copy(request);stop=true;}});
  const run=await make(),observed=[];
  const inputs={baseline:{source:'evidence',id:base.id,pointer:''},alternative:{source:'evidence',id:alternative.id,pointer:''}};
  for(const [label,role]of [['author','roster_workflow_strategy_decision'],['method','roster_workflow_experiment_planner'],['review','roster_workflow_final_review']]){
    const id='e40-offline-facts:'+label;
    if(label==='author')await run.requestDecision({id,question:'Engineering capture only: inspect these two exact Native audits; no strategy change.',inputs});
    else await run.enqueue([{id,role,bindings:copy(state.scope),inputs:{...copy(inputs),
      question:{source:'literal',value:'Engineering capture only: these exact Builder quantities, not a strategy judgment.'},
      ...(label==='review'?{review:{source:'literal',value:{obligations:[{checkId:'source_fidelity',criterion:'Compare only the named audit quantities.'}]}}}:{tools:{source:'literal',value:copy(descriptor)}})}}]);
    stop=false;captured=null;await run.advance({concurrency:1,priorityComparisonPurposeWorkId:id});
    assert.equal(captured?.promptNodes.find(n=>n.kind==='workflow_role_assignment')?.workId,id);
    const facts=captured.promptNodes.find(n=>n.kind==='builder_audit_numeric_facts');
    assert(facts,'Product must deliver one shared typed Builder cost/delta contract');
    const current=facts.audits.find(a=>a.candidateHash===state.scope.army);
    const medic=current.units.find(u=>u.unitInstanceId==='player1-branch-9a9a5c9c2009-2');
    assert.equal(medic.baseMineralCost,110);assert.equal(medic.upgradeMineralCost,110);assert.equal(medic.totalMineralCost,220);
    const comparison=facts.comparisons.find(c=>c.afterCandidateHash!==c.beforeCandidateHash);
    assert(comparison);assert.equal(comparison.values.startingModelCount.before,32);
    assert.equal(comparison.values.startingModelCount.after,29);assert.equal(comparison.values.startingModelCount.afterMinusBefore,-3);
    assert.equal(comparison.values.mineralSpent.afterMinusBefore,-220);
    assert.equal(comparison.values.startingSupply.afterMinusBefore,-1);
    assert.equal(comparison.values.selectedUpgradeCount.afterMinusBefore,-3);
    assert.equal(comparison.strategyApproved,false);assert.equal(facts.fullOriginalReadGranted,false);
    observed.push({label,medic,comparison});
    await fs.writeFile(out+'/'+label+'-facts.json',JSON.stringify(facts,null,2)+'\n');
  }
  report.checks.push('同Product作者/方法/审核实际请求共享完整Medic220、模型差−3及具名来源；不改选表/Plan权限');
  const {projectRosterBuilderAuditNumericFactsV1,compareRosterBuilderAuditNumericFactsV1}=await import('../packages/roster-strategist/roster-builder-candidate-facts-v1.mjs');
  const a=projectRosterBuilderAuditNumericFactsV1({value:baseReceipt,evidence:base});
  const b=projectRosterBuilderAuditNumericFactsV1({value:candidate,evidence:alternative});
  const wrongRule=copy(b);wrongRule.rulesBundleHash+='-injected';
  assert.equal(compareRosterBuilderAuditNumericFactsV1(a,wrongRule),null);
  const wrongScale=copy(b);wrongScale.summary.scaleId='injected-other-scale';
  assert.equal(compareRosterBuilderAuditNumericFactsV1(a,wrongScale),null);
  const missing=copy(baseReceipt);delete missing.audit.armyResourceBudgetResult.upgradeRows;
  const partial=projectRosterBuilderAuditNumericFactsV1({value:missing,evidence:base});
  assert.equal(partial.units.find(u=>u.unitInstanceId===medicId()).totalMineralCost,null);
  const partialSummary=copy(b);delete partialSummary.summary.startingModelCount;
  assert.equal(compareRosterBuilderAuditNumericFactsV1(a,partialSummary).values.startingModelCount,null);
  const cold=await make(),coldState=await cold.inspect();assert.equal(coldState.draftRef,original.draftRef);
  assert.equal(coldState.acceptanceGranted,false);
  for(const w of original.work)assert.deepEqual(coldState.work.find(x=>x.id===w.id)?.operationState?.calls,w.operationState?.calls);
  assert.equal(JSON.stringify(await get(base.artifactRef)),beforeOriginal);assert.equal(JSON.stringify(await get(alternative.artifactRef)),afterOriginal);
  assert.equal(report.providerCalls,0);assert.equal(report.nativeCalls,0);
  report.checks.push('缺字段不补0，不同规则/规模不比较；冷读取保留原付费记录、来源与Plan，未批准策略');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,stack:error.stack?.split('\n').slice(0,7)};process.exitCode=1;}
function medicId(){return 'player1-branch-9a9a5c9c2009-2';}
assert.deepEqual(await fs.readFile(source+'/workflow.json'),bytes);
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({out,...report}));
