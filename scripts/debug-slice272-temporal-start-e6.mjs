// C's actual setup-source/zero-action failure. Exact saved Native inspection,
// not a fabricated move/arrival. Stop at the precondition before any transition.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {evaluateSingleUnitTemporal} from '../packages/roster-strategist/pregame-single-unit-temporal-v1.mjs';
import {projectRosterWorkflowToolRepairV1} from '../packages/roster-strategist/roster-workflow-laboratory-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const source=path.join(root,'build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2');
const get=ref=>fs.readFile(source+'/artifacts/'+ref+'.json','utf8').then(JSON.parse);
const out=await fs.mkdtemp(path.join(root,'build/slice272-temporal-start-e6-'));
const before=await fs.readFile(source+'/workflow.json'),state=JSON.parse(before);
const inspected=await get('8788f4fe9f5e78aa53a38772981a6620ac770f4d5a5fc2aea43fa6937ca44ff0');
const old=await get('ad8ebc870d05543f7691c85be7b1d5f7a78416c9cbcd8957df9a3539a0e467e9');
const query=structuredClone(old.value.request),initial=inspected.receipt;
const report={status:'running',checks:[],providerCalls:0,nativeTransitionCalls:0,productionWrites:0,
  sourceStateHash:initial.sourceStateHash,trainingTruth:false};let reads=0;
if(process.argv.includes('--initialization-handoff')||process.argv.includes('--cold-only')){
  await initializationHandoff();
  process.exit(process.exitCode??0);
}
try{
  assert.equal(initial.sourceStateHash,state.scope.source);assert.equal(initial.phase,'setup');
  assert.equal(old.value.receipt.search.actionAttempts,0);assert.equal(old.value.receipt.search.exploredStates,1);
  assert.equal(old.value.receipt.outcome,'bounded_search_no_witness');
  assert.deepEqual(initial.actionSpace.parameterDomains,[]);assert.deepEqual(initial.actionSpace.finiteActions,[]);
  const ports={inspect:async(base,seat)=>{reads++;assert.equal(base,null);assert.equal(seat,query.seatKey,'no alternate source may be invented for this gate');return structuredClone(initial);},
    apply:()=>assert.fail('no Native action authorized'),formations:()=>assert.fail('no formation query authorized'),control:()=>assert.fail('no control calculation authorized')};
  let failure;try{await evaluateSingleUnitTemporal({query,ports});}catch(e){failure=e;}
  assert.equal(failure?.code,'PREGAME_TEMPORAL_INPUT_INVALID','the uninitialized source must be identified before an empty route search');
  assert.equal(failure.detail.reason,'native_start_not_initialized');assert.equal(reads,1);
  assert.equal(failure.queryRepair.nativeExecuted,false);
  assert.equal(failure.queryRepair.originalQueryNotAnswered,true);
  assert.deepEqual(failure.detail.firstRoundInitialization,initial.scenarioConstruction.firstRoundInitialization);
  assert.equal(failure.detail.sourceStateHash,initial.sourceStateHash);
  const wire={operation:'bounded_unit_temporal',status:'returned_to_model',nativeSuccess:false,
    request:query,code:failure.code,detail:structuredClone(failure.detail),queryRepair:structuredClone(failure.queryRepair)};
  const repair=projectRosterWorkflowToolRepairV1(wire);
  assert.equal(repair.originalQueryNotAnswered,true);assert.equal(repair.detail.reason,'native_start_not_initialized');
  assert.deepEqual(repair.detail.firstRoundInitialization,initial.scenarioConstruction.firstRoundInitialization);
  assert.equal(JSON.stringify(query),JSON.stringify(old.value.request));
  report.checks.push('actual setup result distinguished from bounded path search before any transition',
    'shared repair projection retains exact source/init contract; query and source remain unchanged');
  report.failureWire=wire;report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack?.split('\n').slice(0,7)};process.exitCode=1;}
assert.deepEqual(await fs.readFile(source+'/workflow.json'),before);
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,status:report.status,checks:report.checks,error:report.error}));

async function initializationHandoff(){
  const {gunzipSync}=await import('node:zlib');
  const {hashStarcraftTmgContract:hash}=await import('../packages/authoritative-engine/referee-crypto-v1.mjs');
  const {loadOfficialDevelopmentTrancheSourceLockFixtureV1:loadSource}=await import('./support/official-development-tranche-source-lock-fixture-v1.mjs');
  const {createOfficialUnitCompositionUpgradeDataBundleV1:createBundle}=await import('../packages/source-data/official-unit-composition-upgrade-data-bundle-v1.mjs');
  const {createOfficialArmyBuilderQueryPortV1:createBuilder}=await import('../packages/roster-strategist/army-builder-query-port-v1.mjs');
  const {createOfficialCurrentProductMatchRuntimeV1:runtimeV1}=await import('../packages/product-composition/official-current-product-match-runtime-v1.mjs');
  const {createOfficialCurrentProductMatchRuntimeV6:runtimeV6}=await import('../packages/product-composition/official-current-product-match-runtime-v6.mjs');
  const {createPregameSceneLaboratoryV1:createLab}=await import('../packages/roster-strategist/pregame-scene-laboratory-v1.mjs');
  const {createRosterDecisionWorkflowStoreV1:createStore}=await import('../packages/roster-planning-workspace/roster-decision-workflow-store-v1.mjs');
  const {createRosterDecisionWorkflowV1:createCore}=await import('../packages/roster-strategist/roster-decision-workflow-v1.mjs');
  const {compileRosterWorkflowExperimentV1:compile,createRosterWorkflowLaboratoryExecutorV1:createTool}=await import('../packages/roster-strategist/roster-workflow-laboratory-v1.mjs');
  const sourceRun=path.dirname(path.dirname(path.dirname(source)));
  const environment=JSON.parse(await fs.readFile(sourceRun+'/product-environment.json','utf8'));
  const prior=JSON.parse(await fs.readFile(root+'/build/slice272-temporal-start-e6-leO5me/result.json','utf8'));
  const envelope=JSON.parse(gunzipSync(await fs.readFile(sourceRun+'/workspace/laboratory-sources/24d5cd1fe987230c476514b2ae39a6489b664c980a9709610226ed01a8715f79.json.gz')));
  const authority=envelope.authority,draft=await get(state.draftRef),store=createStore({directory:out+'/workflow'});
  const continueDirectory=process.argv[3]?path.resolve(process.argv[3]):null;
  if(continueDirectory){
    await fs.mkdir(out+'/workflow/artifacts',{recursive:true});
    await fs.copyFile(continueDirectory+'/workflow/workflow.json',out+'/workflow/workflow.json');
    for(const name of await fs.readdir(continueDirectory+'/workflow/artifacts'))
      await fs.link(continueDirectory+'/workflow/artifacts/'+name,out+'/workflow/artifacts/'+name);
    report.continuedFrom=continueDirectory;
  }
  const events=[],steps=[];let stop=false,lab,tool,core;
  report.reusedPassedGate='slice272-temporal-start-e6-leO5me/result.json';
  report.boundary='explicit injected method order -> shared compiler/core/tool -> actual frozen Native -> stateRef consumer -> cold restore';
  report.exclusions=['No actual model choice or arrival witness proved','No production parent tasks or Plan modified'];
  try{
    assert.equal(prior.status,'passed');assert.equal(hash(authority.state),state.scope.source);
    assert.deepEqual(prior.failureWire.detail.firstRoundInitialization,initial.scenarioConstruction.firstRoundInitialization);
    const frozen=await loadSource({root:environment.fixtureRoot});
    const builder=createBuilder({unitCompositionUpgradeDataBundle:createBundle({dataset:frozen.dataset})});
    const runtime=runtimeV6({legacyRuntime:runtimeV1({dataset:frozen.dataset,state:structuredClone(authority.state)})});
    const makeLab=()=>createLab({laboratoryId:'e6-c-native-handoff',sourceState:authority.state,
      rulesRuntime:runtime,armyBuilderPort:builder,onTemporalStep:transition=>{events.push(transition);stop=true;}});
    lab=makeLab();assert.equal(lab.labDescriptor().sourceStateHash,initial.sourceStateHash);
    const currentInitialization=lab.describeQueryContext({seatKey:query.seatKey}).scenarioConstruction.firstRoundInitialization;
    assert.equal(currentInitialization.version,'shared_official_first_round_setup_v2');
    assert.equal(currentInitialization.sourceEligible,true);
    assert.equal(currentInitialization.firstPlayerSideKey,initial.scenarioConstruction.firstRoundInitialization.firstPlayerSideKey);
    tool=createTool({laboratory:lab,store,builderPort:builder,getCandidateInput:()=>draft.candidateInput,shouldStopReadQuery:()=>stop});
    core=await createCore({store,execute:(assignment,control)=>tool.execute(assignment,control)});
    if(!continueDirectory)await core.dispatch({type:'initialize',scope:state.scope});
    else await tool.restore({workflowState:await core.inspect()});
    if(process.argv.includes('--cold-only')){
      assert.ok(continueDirectory);
      const previousReport=JSON.parse(await fs.readFile(continueDirectory+'/result.json','utf8'));
      assert.equal(previousReport.nativeTransitionCalls,1);
      assert.equal(previousReport.checks.length,2,'resume only the completed Native prefix');
      const retained=JSON.parse(await fs.readFile(continueDirectory+'/workflow/workflow.json','utf8'));
      const current=await core.inspect();
      assert.equal(current.acceptanceGranted,false);assert.ok(current.draftRef==null);
      assert.deepEqual(current.work.map(w=>w.resultRef),retained.work.map(w=>w.resultRef));
      const start=current.work.find(w=>w.id==='e6-c-initialization:start');
      const prepared=(await store.get(start.resultRef)).value.receipt;
      assert.equal(lab.describeQueryContext({base:{kind:'branch',branchStateHash:prepared.branchStateHash},seatKey:query.seatKey}).phase,'start_of_round');
      assert.equal(events.length,0,'restoration must not replay the successful Native prefix');
      lab.proveMutationZero();
      const reopened=await createCore({store,execute:()=>assert.fail('cold core must not dispatch')});
      assert.deepEqual((await reopened.inspect()).work.map(w=>w.resultRef),retained.work.map(w=>w.resultRef));
      report.passedNativePrefix=continueDirectory+'/result.json';
      report.checks=['cold product core/tool restores saved private branch and result queue; zero new Native transitions; no draft/release'];
      report.status='passed';
      assert.deepEqual(await fs.readFile(source+'/workflow.json'),before);
      await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,status:report.status,checks:report.checks}));
      return;
    }
    const previous=await get('ec487cea5752e89198e25ddf0712a1f29fedeeeedff1dd0553aecc2ee6d7b1dd');
    const order=structuredClone(previous.value.workOrders[0]);
    order.orderId='e6-explicit-private-initialization';
    order.purpose='工程注入的明确方法选择：按当前源的初始化合同准备私有起点；不证明到达。';
    order.completionStepId='temporal';
    const bindStart={argumentPointer:'/stateRef',fromStepId:'start',fromEvidenceNumber:0,resultPointer:'/stateRef'};
    const originalArgs=JSON.parse(order.steps[0].argumentsJson);
    order.steps=[
      {stepId:'inspect-source',operation:'inspect',argumentsJson:JSON.stringify({seatKey:query.seatKey}),bindings:[],guards:[],
        publicReason:'读取真实源及当前可执行初始化合同；不从旧说明手写状态。'},
      {stepId:'start',operation:currentInitialization.workflowOperation,argumentsJson:JSON.stringify(currentInitialization.workflowArguments),
        bindings:[{argumentPointer:currentInitialization.workflowStateBinding.argumentPointer,fromStepId:'inspect-source',fromEvidenceNumber:0,
          resultPointer:currentInitialization.workflowStateBinding.resultPointer}],guards:[],
        publicReason:'工程注入，不是假称模型已选：仅采用inspect明确提供的同源私有初始化前置。'},
      {stepId:'inspect-start',operation:'inspect',argumentsJson:JSON.stringify({seatKey:query.seatKey}),bindings:[bindStart],guards:[],
        publicReason:'读取准备后的实际Native菜单、军表、资源和坐标，不能以起点准备代替生命周期执行。'},
      {stepId:'temporal',operation:'bounded_unit_temporal',argumentsJson:JSON.stringify(originalArgs),bindings:[bindStart],guards:[],
        publicReason:'保留原单位、目标、边界和对手假设；从明确选择的私有起点查。工程门在第一条真实Native转换后安全暂停。'},
    ];
    await fs.writeFile(out+'/injected-method-order.json',JSON.stringify(order,null,2));
    const jobs=compile({scope:state.scope,namespace:'e6-c-initialization',order});
    if(!continueDirectory)await core.dispatch({type:'enqueue',work:jobs});
    for(const job of jobs){
      const existing=(await core.inspect()).work.find(w=>w.id===job.id);
      if(existing.status!=='evidence_ready')await core.dispatch({type:'run_ready',workIds:[job.id],concurrency:1});
      const current=await core.inspect(),work=current.work.find(w=>w.id===job.id);
      const result=work.resultRef?await store.get(work.resultRef):null;
      steps.push({id:work.id,status:work.status,resultRef:work.resultRef,failure:work.failure});
      assert.ok(result,JSON.stringify(steps.at(-1)));
      if(job.id.endsWith(':inspect-source')){
        assert.equal(result.value.status,'completed',JSON.stringify(result.value));
        assert.deepEqual(result.value.receipt.scenarioConstruction.firstRoundInitialization,currentInitialization);
      }else if(job.id.endsWith(':start')){
        assert.equal(result.value.status,'completed',JSON.stringify(result.value));
        assert.equal(result.value.receipt.sourceStateHash,initial.sourceStateHash);
        report.preparedStateRef=result.value.stateRef;
      }else if(job.id.endsWith(':inspect-start')){
        assert.equal(result.value.status,'completed',JSON.stringify(result.value));
        assert.equal(result.value.receipt.phase,'start_of_round');
        assert.ok(result.value.receipt.actionSpace.finiteActions.some(a=>a.action.actionType==='resolve_mission_start_of_round'));
        report.preparedContextRef=work.resultRef;
      }else{
        assert.equal(result.value.receipt?.outcome,'search_interrupted',JSON.stringify({status:result.value.status,code:result.value.code,detail:result.value.detail,failures:result.value.receipt?.failures}));
        assert.equal(events.length,1);assert.equal(result.value.receipt.nativeTransitions.length,1);
        assert.deepEqual(result.value.receipt.failures,[]);
        assert.equal(result.value.receipt.futureVictoryPointsProven,false);
        assert.equal(result.value.receipt.witness,null);
        assert.equal(result.value.receipt.termination.completedSearch,false);
      }
    }
    report.checks.push('explicit same-source initialization compiled and executed; stateRef delivered to inspect and temporal tool',
      'real Native lifecycle executes once then safe pause; no false arrival/score/conclusion');
    report.steps=steps;report.nativeTransitionCalls=events.length;
    report.nativeTransitions=events;
    const current=await core.inspect();assert.equal(current.acceptanceGranted,false);assert.ok(current.draftRef==null);
    lab.proveMutationZero();stop=false;lab=makeLab();
    tool=createTool({laboratory:lab,store,builderPort:builder,getCandidateInput:()=>draft.candidateInput});
    await tool.restore({workflowState:current});
    assert.equal(events.length,1,'cold restore must not execute the saved Native transition again');
    const cold=await createCore({store,execute:()=>assert.fail('cold load must not dispatch')});
    assert.deepEqual((await cold.inspect()).work.map(w=>w.resultRef),current.work.map(w=>w.resultRef));
    lab.proveMutationZero();report.checks.push('cold core/tool restore keeps original results and private branch; no Native replay');
    report.status='passed';
  }catch(error){report.status='failed';report.steps=steps;report.error={message:error.message,stack:error.stack?.split('\n').slice(0,8)};process.exitCode=1;}
  assert.deepEqual(await fs.readFile(source+'/workflow.json'),before);
  await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,status:report.status,checks:report.checks,error:report.error}));
}
