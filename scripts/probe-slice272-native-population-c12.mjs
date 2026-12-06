// Engineering usability proof of the new aggregate, NOT execution of r9's
// rejected strategic design. Same frozen state + actual product Runtime/lab.
// Existing D6=4 actions are restored, not replayed. No Provider or live room.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createPregameSceneLaboratoryV1} from '../packages/roster-strategist/pregame-scene-laboratory-v1.mjs';
import {createRosterWorkflowLaboratoryExecutorV1,compileRosterWorkflowExperimentV1} from '../packages/roster-strategist/roster-workflow-laboratory-v1.mjs';
import {createOfficialCurrentProductMatchRuntimeV1} from '../packages/product-composition/official-current-product-match-runtime-v1.mjs';
import {createOfficialCurrentProductMatchRuntimeV6} from '../packages/product-composition/official-current-product-match-runtime-v6.mjs';
import {createOfficialUnitCompositionUpgradeDataBundleV1} from '../packages/source-data/official-unit-composition-upgrade-data-bundle-v1.mjs';
import {createOfficialArmyBuilderQueryPortV1} from '../packages/roster-strategist/army-builder-query-port-v1.mjs';
import {loadOfficialDevelopmentTrancheSourceLockFixtureV1} from './support/official-development-tranche-source-lock-fixture-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const resumeIndex=process.argv.indexOf('--resume-proof');
const resumeDirectory=resumeIndex<0?null:path.resolve(process.argv[resumeIndex+1]||'');
if(resumeDirectory&&!resumeDirectory.startsWith(root+'/build/'))throw Error('PROOF_RESUME_OUTSIDE_BUILD');
const diagnosticsOnly=process.argv.includes('--diagnostics-only');
const base=root+'/build/slice272-native-design-owner-c12-FgFdWQ/workspace/decision-workflows/native-design-owner-c12';
const out=await fs.mkdtemp(root+'/build/slice272-native-population-proof-c12-');
const workflowBytes=await fs.readFile(base+'/workflow.json','utf8');
const read=async file=>JSON.parse(await fs.readFile(file,'utf8'));
const original=async ref=>{const x=await read(base+'/artifacts/'+ref+'.json');return x.value??x;};
const save=async(name,value)=>{await fs.writeFile(out+'/'+name+'.json',JSON.stringify(value,null,2));
  console.log(JSON.stringify({out,step:name}));};
const summary={kind:'engineering_native_population_proof',strategicDesignApproved:false,strategyImprovementProven:false,
  providerCalls:0,liveRoomsCreated:0,originalWorkflowWrites:0,replayedHistoricalActions:0,nativeActions:0,rows:[]};
const diagnostics=[];
summary.resumedFrom=resumeDirectory?path.relative(root,resumeDirectory):null;
try{
  const config=await read(root+'/build/ticket-23-three-arm-performance-baseline-20261010-v1/common-v79-plan-recovery-config.private.json');
  const fixture=await loadOfficialDevelopmentTrancheSourceLockFixtureV1({root:config.fixtureRoot});
  const sourceFile=root+'/build/slice272-product-generation-v645-UqljZ4/workspace/laboratory-sources/d5019f47cf22db0e1549c0a1eab84a6da2d45af5f788dadd787f3ee8d4a86839.json.gz';
  const saved=JSON.parse(gunzipSync(await fs.readFile(sourceFile))),sourceState=saved.authority.state,sourceHash=hash(sourceState);
  const scene=await original('a0c274df68031a400c4dc3c56d1604d46e9126e7e161afbf4d80236b67a921c4');
  const oldCharge=await original('c044f7e4b876666b1af0459182fc73e6dc4cdf1df99536f677ce1ea659ce04c3');
  const oldResolve=await original('2d8db6a46023dca9b774ddf39a0fff7c621a1d5e9174b17693c8af6c07f894a2');
  assert.equal(sourceHash,oldCharge.receipt.sourceStateHash);
  const lab=createPregameSceneLaboratoryV1({laboratoryId:'native-population-proof-c12',sourceState,
    observeQueryDiagnostic:event=>diagnostics.push(structuredClone(event)),
    observeQueryBatchDiagnostic:event=>diagnostics.push(structuredClone(event)),
    armyBuilderPort:createOfficialArmyBuilderQueryPortV1({unitCompositionUpgradeDataBundle:
      createOfficialUnitCompositionUpgradeDataBundleV1({dataset:fixture.dataset})}),
    rulesRuntime:createOfficialCurrentProductMatchRuntimeV6({legacyRuntime:
      createOfficialCurrentProductMatchRuntimeV1({dataset:fixture.dataset,state:structuredClone(sourceState)})})});
  lab.restoreHypotheticalBranch({receipt:scene.receipt,spec:scene.request.spec,base:scene.request.base});
  const rootStateHash=scene.receipt.branchStateHash,rootBase={kind:'branch',branchStateHash:rootStateHash};
  const memory=new Map(),state={scope:{},work:[],evidence:[]};
  const store={load:async()=>structuredClone(state),get:async ref=>structuredClone(memory.get(ref)),
    put:async value=>{const ref=hash(value);memory.set(ref,structuredClone(value));return ref;}};
  const executor=createRosterWorkflowLaboratoryExecutorV1({laboratory:lab,store});
  const scope={kind:'fixed_scenario_tactic',decisionQuestion:'Engineering proof: can the exact saved charge produce a complete Native population?',
    decisionImpact:'No strategic choice is approved by this diagnostic; expose whether the new tool is usable with genuine outcomes.',
    participantUnitIds:['marine-1','marauder-1','player2-raptor'],participantConfigurations:[],
    scenarioDescription:'Exact saved hypothetical root; actual Native counts, positions and Speed, not old prose assumptions.',
    stopPredicate:'At one charge resolution per die outcome; no IMPACT, full match or Plan mutation.',
    collectScenarioExperience:false,hypothesisTest:null,comparisonBinding:null};
  const nativeSources=[],priorSteps=[];let serial=0;
  async function execute(operation,args,{inputs={}}={}){
    const id='step-'+(++serial),[work]=compileRosterWorkflowExperimentV1({scope:state.scope,
      namespace:'population-native',priorSteps,evidenceDirectory:[],order:{orderId:id,purpose:'Engineering Native aggregate proof',
        experimentScope:scope,scenarioAssumptions:['Historical root is a conditional fixture, not r9 design approval'],
        stopAndReturnToModelWhen:scope.stopPredicate,steps:[{stepId:id,operation,argumentsJson:JSON.stringify(args),
          bindings:[],guards:[],publicReason:'Explicit bounded engineering probe with source-owned choices; no model strategic inference'}]}});
    let operationState=null;
    const result=await executor.execute({workId:work.id,scope:state.scope,inputs:{request:work.inputs.request,...inputs}},
      {get operationState(){return operationState;},checkpointOperation:async x=>{operationState=structuredClone(x);}});
    await save(id,{operation,args,result});
    if(operation==='native_action'&&result.value?.receipt?.nativeTransitionsApplied===1)summary.nativeActions++;
    priorSteps.push({stepId:id,workId:work.id,operation});
    return {result,stepId:id};
  }
  const menu=lab.describeQueryContext({base:rootBase,seatKey:'player2'});
  const declaration=menu.actionSpace.parameterDomains.filter(d=>d.actionType==='charge'&&d.pieceId==='player2-raptor');
  assert.equal(declaration.length,1);
  const declarationParameters=oldCharge.receipt.nativeCanonicalParameters;
  let retainedFirstCharge=null;
  if(resumeDirectory){
    const retained=await read(resumeDirectory+'/step-1.json');
    assert.equal(retained.operation,'native_action');
    assert.equal(retained.result.value.status,'completed');
    assert.equal(retained.result.value.receipt.parentStateHash,rootStateHash);
    assert.deepEqual(retained.result.value.receipt.nativeEvents
      .filter(event=>event.type==='charge_declared_and_rolled').map(event=>event.chargeRolls),[[1]]);
    assert.deepEqual(retained.result.value.receipt.nativeCanonicalParameters,declarationParameters);
    lab.restoreNativeActionBranch({receipt:retained.result.value.receipt,base:rootBase});
    retainedFirstCharge=retained.result;
    await save('retained-prefix',{source:path.relative(root,resumeDirectory+'/step-1.json'),
      receiptHash:retained.result.value.receipt.receiptHash,replayed:false});
  }
  await save('source',{sourceFile:path.relative(root,sourceFile),sourceHash,rootStateHash,oldSceneRef:'a0c274df68031a400c4dc3c56d1604d46e9126e7e161afbf4d80236b67a921c4',
    actualChargeConstraints:declaration[0].constraints,actualUnits:menu.availableUnits,
    historicalSuccessfulPathLengthMilliInches:oldResolve.receipt.nativeAction.sourceAction.chargeResolutionPlan.geometry.distanceTravelledMilliInches,
    oldDesignNotExecuted:true});
  function take(value,stepId){nativeSources.push({value,artifactRef:hash(value)});return stepId;}
  for(const die of [1,2,3,4,5,6]){
    console.log(JSON.stringify({stage:'native_charge_outcome',die}));
    let charged,resolved,chargedId,resolvedId;
    if(die===4){
      lab.restoreNativeActionBranch({receipt:oldCharge.receipt,base:rootBase});
      lab.restoreNativeActionBranch({receipt:oldResolve.receipt,base:{kind:'branch',branchStateHash:oldCharge.receipt.branchStateHash}});
      charged={kind:'tool_receipt',value:oldCharge};resolved={kind:'tool_receipt',value:oldResolve};
      chargedId='retained-charge-4';resolvedId='retained-resolution-4';
      priorSteps.push({stepId:chargedId,workId:chargedId,operation:'native_action'},{stepId:resolvedId,workId:resolvedId,operation:'native_action'});
    }else{
      if(die===1&&retainedFirstCharge){
        charged=retainedFirstCharge;chargedId='retained-charge-1';
        priorSteps.push({stepId:chargedId,workId:chargedId,operation:'native_action'});
      }else{
        const c=await execute('native_action',{base:rootBase,seatKey:'player2',action:{domainId:declaration[0].domainId,
          parameters:declarationParameters,outcome:{chanceReveals:[die]}}});charged=c.result;chargedId=c.stepId;
      }
      if(charged.value?.status!=='completed')throw Object.assign(Error('CHARGE_NOT_COMPLETED'),{detail:charged.value});
      const post={kind:'branch',branchStateHash:charged.value.receipt.branchStateHash};
      const postMenu=lab.describeQueryContext({base:post,seatKey:'player2'});
      const domains=postMenu.actionSpace.parameterDomains.filter(d=>d.actionType==='resolve_charge'&&d.pieceId==='player2-raptor');
      assert.equal(domains.length,1,'Unexpected reaction/choice boundary; do not skip or invent a response');
      const domain=domains[0];let parameters;
      // Reuse a frozen successful placement only when its length fits. Native
      // still validates the complete path/formation. Shorter rolls use the
      // existing Native solver, not our own reach or collision approximation.
      if(domain.constraints.maxDistanceMilliInches>=oldResolve.receipt.nativeAction.sourceAction.chargeResolutionPlan.geometry.distanceTravelledMilliInches)
        parameters=oldResolve.receipt.nativeCanonicalParameters;
      else if(domain.parameterSchema.outcome.length===1&&domain.parameterSchema.outcome[0]==='failure')
        parameters={outcome:'failure',failureProof:{kind:domain.parameterSchema.failureProofKind}};
      else{
        const query=await execute('spatial',{base:post,queryKind:'space.solve_formation',argumentsJson:JSON.stringify({
          domainId:domain.domainId,leadingModelId:declarationParameters.leadingModelId,
          targetModelIds:declarationParameters.targets.map(t=>t.modelId),maximumOptions:1})});
        await save('solver-diagnostic-'+die,{die,domain,diagnostics:structuredClone(diagnostics)});
        if(diagnosticsOnly)throw Object.assign(Error('SOLVER_DIAGNOSTIC_CAPTURED'),{detail:{die,queryStep:query.stepId,
          status:query.result.value?.status,replayedSuccessfulActions:false}});
        const options=query.result.value?.receipt?.queryReceipt?.result?.formationOptions??[];
        if(query.result.value?.status==='completed'&&options.length)parameters=options[0].canonicalParameters;
        else{
          // Ask Native to validate its own failure proof. Rejection remains
          // unknown; a solver miss by itself is NEVER a failure outcome.
          parameters={outcome:'failure',failureProof:{kind:'distance_shortfall'}};
        }
      }
      const r=await execute('native_action',{base:post,seatKey:'player2',action:{domainId:domain.domainId,parameters}});
      resolved=r.result;resolvedId=r.stepId;
      if(resolved.value?.status!=='completed')throw Object.assign(Error('CHARGE_RESOLUTION_UNPROVEN'),{
        detail:{die,lastResult:resolved.value,reason:'No inferred failure or probability; need a legitimate path or Native failure certificate'}});
    }
    take(charged.value,chargedId);take(resolved.value,resolvedId);
    summary.rows.push({die,reused:die===4,chargeStepId:chargedId,resolutionStepId:resolvedId,
      action:resolved.value.receipt.nativeEvents.find(e=>['charge_succeeded','charge_failed'].includes(e.type))?.type,
      speed:charged.value.receipt.nativeAction.sourceAction.chargePlan.speedInches,
      distance:resolved.value.receipt.nativeAction.sourceAction.chargeResolutionPlan.maxDistanceMilliInches});
  }
  const sources=summary.rows.flatMap(row=>[{fromStepId:row.chargeStepId},{fromStepId:row.resolutionStepId}]);
  const aggregate=await execute('summarize_native_outcomes',{rootStateHash,attackerUnitId:'player2-raptor',targetUnitId:'marine-1',sources},
    {inputs:Object.fromEntries(nativeSources.map((s,i)=>['population_'+i,s]))});
  assert.equal(aggregate.result.value.status,'completed',JSON.stringify(aggregate.result.value));
  summary.aggregate=aggregate.result.value.receipt;
  summary.status='actual_native_population_measured';
  summary.sourceUnchanged=hash(sourceState)===sourceHash;
  summary.originalWorkflowUnchanged=await fs.readFile(base+'/workflow.json','utf8')===workflowBytes;
  await save('mutation-proof',lab.proveMutationZero());
}catch(error){summary.status='stopped';summary.error={message:error.message,code:error.code,detail:error.detail??null};process.exitCode=1;}
await save('summary',summary);console.log(JSON.stringify({out,status:summary.status,nativeActions:summary.nativeActions,rows:summary.rows,
  measurement:summary.aggregate?.measurement,error:summary.error?.message}));
