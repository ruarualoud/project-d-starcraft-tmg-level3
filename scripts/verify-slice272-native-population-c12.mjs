// Concrete gap: r9 needs a charge-success comparison, while the registered
// measurements contain only a conditional boolean and settled IMPACT. The
// saved D6=4 charge is NOT a population. No Provider/Native/production writes.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {describeRosterMeasuredComparisonV1,compareRosterMeasuredObservationsV1} from '../packages/roster-strategist/roster-measured-comparison-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {compileRosterWorkflowExperimentV1,createRosterWorkflowLaboratoryExecutorV1} from '../packages/roster-strategist/roster-workflow-laboratory-v1.mjs';
import {rosterToolCapabilityCatalogueV1} from '../packages/roster-strategist/roster-tool-proof-scope-v1.mjs';
import {compileRosterComparisonExecutionQuestionV1} from '../packages/roster-strategist/roster-comparison-execution-question-v1.mjs';
const root=new URL('../',import.meta.url).pathname;
const base=root+'build/slice272-native-design-owner-c12-FgFdWQ/workspace/decision-workflows/native-design-owner-c12';
const original=await fs.readFile(base+'/workflow.json','utf8');
const read=async ref=>{const saved=JSON.parse(await fs.readFile(base+'/artifacts/'+ref+'.json','utf8'));
  return saved.value?saved:{value:saved,artifactRef:ref};};
const charge=await read('c044f7e4b876666b1af0459182fc73e6dc4cdf1df99536f677ce1ea659ce04c3');
const resolve=await read('2d8db6a46023dca9b774ddf39a0fff7c621a1d5e9174b17693c8af6c07f894a2');
const out=await fs.mkdtemp(root+'build/slice272-native-population-c12-');
const report={checks:[],providerCalls:0,nativeCalls:0,originalWorkflowWrites:0};
try{
  assert.equal(charge.value.receipt.branchStateHash,resolve.value.receipt.parentStateHash);
  assert.equal(charge.value.receipt.nativeChanceContract.count,1);
  assert.ok(describeRosterMeasuredComparisonV1().metrics.some(m=>m.id==='chargeSuccessProbability'),
    'Actual r9 needs charge probability, but the product has no saved-outcome population adapter');
  const {summarizeRosterNativePopulationV1}=await import('../packages/roster-strategist/roster-native-population-v1.mjs');
  const spec={rootStateHash:charge.value.receipt.parentStateHash,
    attackerUnitId:'player2-raptor',targetUnitId:'marine-1',sources:[{fromEvidenceNumber:1},{fromEvidenceNumber:2}]};
  const result=summarizeRosterNativePopulationV1({spec,sources:[charge,resolve]});
  assert.equal(result.resultStatus,'unknown');
  assert.equal(result.unknownReason,'native_population_incomplete_chance_coverage');
  assert.equal(result.diagnostic.expectedOutcomeCount,'6');
  assert.equal(result.diagnostic.observedOutcomeCount,1);
  assert.equal(result.measurement,null);
  report.checks.push('actual D6=4 success cannot become 100% probability or five inferred failures');

  // Deliberate transport/arithmetic fault injections, NOT actual Native
  // execution, geometry proof or evidence of a strategically useful design.
  const reseal=receipt=>{delete receipt.receiptHash;receipt.receiptHash=hash(receipt);return receipt;};
  const population=(successFrom=4)=>Array.from({length:6},(_,i)=>{
    const die=i+1,a=structuredClone(charge),b=structuredClone(resolve);
    a.value.receipt.branchStateHash=hash({injection:'roll',die});
    a.value.receipt.nativeOutcomeAssumption.chanceReveals=[die];
    a.value.receipt.nativeEvents[0].chargeRoll=die;
    a.value.receipt.nativeEvents[0].chargeRolls=[die];
    b.value.receipt.parentStateHash=a.value.receipt.branchStateHash;
    b.value.receipt.baseStateHash=a.value.receipt.branchStateHash;
    b.value.receipt.branchStateHash=hash({injection:'end',die,successFrom});
    const success=die>=successFrom,plan=b.value.receipt.nativeAction.sourceAction?.chargeResolutionPlan
      ??b.value.receipt.nativeAction.chargeResolutionPlan;
    plan.outcome=success?'success':'failure';
    b.value.receipt.nativeEvents=b.value.receipt.nativeEvents.filter(e=>e.type==='charge_succeeded');
    b.value.receipt.nativeEvents[0].type=success?'charge_succeeded':'charge_failed';
    b.value.receipt.nativeEvents[0].modelPositionsChanged=success;
    for(const [kind,row]of [['declaration',a],['resolution',b]]){
      reseal(row.value.receipt);row.artifactRef=hash({injection:kind,die,successFrom});
    }
    return [a,b];
  }).flat();
  const sources=population(),fullSpec={...spec,sources:sources.map((_,i)=>({fromEvidenceNumber:i+1}))};
  const complete=summarizeRosterNativePopulationV1({spec:fullSpec,sources});
  assert.equal(complete.resultStatus,'ok',JSON.stringify(complete.diagnostic));
  assert.deepEqual(complete.measurement.exactFraction,{numerator:'1',denominator:'2'});
  assert.equal(complete.measurement.value,.5);assert.equal(complete.strategyApprovalGranted,false);
  assert.equal(complete.terminalObservations.length,6);
  report.checks.push('synthetic complete D6 tree: exact 3/6=1/2, no strategy approval');
  const check=(values,reason,extra={})=>{
    const r=summarizeRosterNativePopulationV1({spec:{...fullSpec,sources:values.map((_,i)=>({fromEvidenceNumber:i+1})),...extra},sources:values});
    assert.equal(r.unknownReason,reason,JSON.stringify(r));assert.equal(r.measurement,null);
  };
  check(sources.slice(0,-2),'native_population_incomplete_chance_coverage');
  check([...sources,sources[0]],'native_population_duplicate_source');
  check(sources.filter((_,i)=>i!==3),'native_population_unresolved_leaf');
  check([sources[1]],'native_population_missing_or_ambiguous_declaration',{rootStateHash:sources[1].value.receipt.parentStateHash});
  const corrupt=structuredClone(sources);corrupt[0].value.receipt.nativeOutcomeAssumption.chanceReveals=[6];
  check(corrupt,'native_population_receipt_invalid');
  const wrongContext=structuredClone(sources);wrongContext[0].value.contextRef='another-candidate';
  check(wrongContext,'native_population_source_identity_mismatch');
  const ambiguous=structuredClone(sources);ambiguous[2].value.receipt.nativeAction.pieceId='another-unit';reseal(ambiguous[2].value.receipt);
  check(ambiguous,'native_population_policy_ambiguous');
  const duplicateRoll=structuredClone(sources);duplicateRoll[2].value.receipt.nativeOutcomeAssumption.chanceReveals=[1];reseal(duplicateRoll[2].value.receipt);
  check(duplicateRoll,'native_population_duplicate_outcome');
  const unrelated=structuredClone(sources[1]);unrelated.value.receipt.parentStateHash=hash('disconnected');
  unrelated.value.receipt.baseStateHash=unrelated.value.receipt.parentStateHash;reseal(unrelated.value.receipt);
  check([...sources,unrelated],'native_population_disconnected_sources');
  report.checks.push('missing dice/leaf, duplicate source/roll, after-roll root, wrong context, edited receipt, changing policy and disconnected chain all remain unmeasured');

  const wrap=r=>({value:{operation:'summarize_native_outcomes',status:'completed',receipt:r}});
  const selector={attackerUnitId:spec.attackerUnitId,targetUnitId:spec.targetUnitId,fromEvidenceNumber:1};
  const less=summarizeRosterNativePopulationV1({spec:fullSpec,sources:population(5)});
  const comparison=compareRosterMeasuredObservationsV1({spec:{metric:'chargeSuccessProbability',operator:'less_than',minimumDifference:0,
    left:selector,right:selector},sources:{left:wrap(complete),right:wrap(less)}});
  assert.equal(comparison.resultStatus,'ok');assert.equal(comparison.sources.right.value,1/3);
  assert.equal(comparison.predicate.satisfied,true);assert.equal(comparison.strategyApprovalGranted,false);
  const conditional=compareRosterMeasuredObservationsV1({spec:comparison.specification,sources:{left:resolve,right:wrap(complete)}});
  assert.equal(conditional.resultStatus,'unknown');
  report.checks.push('product comparator accepts complete population only; conditional boolean cannot impersonate probability');

  const memories=new Map(),store={load:async()=>({work:[],evidence:[]}),get:async ref=>memories.get(ref),
    put:async value=>{const ref=hash(value);memories.set(ref,structuredClone(value));return ref;}};
  const descriptor={version:1,sourceStateHash:charge.value.receipt.sourceStateHash,
    rulesRuntimeHash:charge.value.receipt.rulesRuntimeHash,builderBundleHash:charge.value.receipt.builderBundleHash};
  const executor=createRosterWorkflowLaboratoryExecutorV1({laboratory:{labDescriptor:()=>descriptor},store});
  const catalogue=rosterToolCapabilityCatalogueV1(executor.descriptor());
  const metric=catalogue.capabilities.find(c=>c.operation==='summarize_native_outcomes').decisionMeasurements.find(m=>m.observable==='chargeSuccessProbability');
  assert.equal(metric.unit,'probability');
  const question={measurements:[{id:'p',observable:metric.observable,toolOperation:'summarize_native_outcomes',queryKind:null,
    unit:metric.unit,valueType:metric.valueType}],comparisonRule:{measurementId:'p'},executionQuestion:{
    observationDomain:metric.observationDomain.id,inference:metric.supportedInference,fixedMeasurements:[]}};
  assert.equal(compileRosterComparisonExecutionQuestionV1({test:question,catalogue}).status,'compiled');
  const experimentScope={kind:'fixed_scenario_tactic',decisionQuestion:'INJECTED interface test',decisionImpact:'No strategic decision',
    participantUnitIds:[spec.attackerUnitId,spec.targetUnitId],participantConfigurations:[],scenarioDescription:'Injected finite receipt tree',
    stopPredicate:'One read-only aggregation',collectScenarioExperience:false,hypothesisTest:null,comparisonBinding:null};
  const args={...fullSpec,sources:sources.map((_,i)=>({fromStepId:'native-'+i}))};
  const work=compileRosterWorkflowExperimentV1({scope:{},namespace:'injected-population',priorSteps:sources.map((_,i)=>({
    stepId:'native-'+i,workId:'native-work-'+i,operation:'native_action'})),order:{orderId:'one',purpose:'New adapter seam',
    experimentScope,stopAndReturnToModelWhen:'After summary',steps:[{stepId:'summary',operation:'summarize_native_outcomes',
      argumentsJson:JSON.stringify(args),publicReason:'Injected wiring check',bindings:[],guards:[]}]}})[0];
  assert.equal(work.inputs.population_0.id,'native-work-0');
  const inputs={request:work.inputs.request,...Object.fromEntries(sources.map((s,i)=>['population_'+i,s]))};
  const control={operationState:{},checkpointOperation:async state=>{control.operationState=structuredClone(state);}};
  const output=await executor.execute({workId:work.id,scope:{},inputs},control);
  assert.equal(output.value.status,'completed',JSON.stringify(output.value));
  assert.equal(output.value.receipt.measurement.value,.5);
  assert.ok(control.operationState.completedRef);
  report.checks.push('same product compiler resolves exact dependencies; executor persists result; capability catalogue and decision compiler expose same measurement');
  assert.equal(await fs.readFile(base+'/workflow.json','utf8'),original);
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,stack:error.stack};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
console.log(JSON.stringify({out,...report}));
