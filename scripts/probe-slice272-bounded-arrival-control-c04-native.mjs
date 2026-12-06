// Product-path experiment, run in ordinary Node (not a cross-realm REPL).
// Uses a named saved source, not a resumed workflow or a hand-built Rules state.
import fs from 'node:fs/promises';
import path from 'node:path';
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
const output=await fs.mkdtemp(path.join(root,'build/slice272-convergence-c04-native-product-'));
const steps=[];
async function record(name,value){
  await fs.writeFile(path.join(output,name+'.json'),JSON.stringify(value,null,2)+'\n');
  steps.push({name,at:new Date().toISOString()});
  await fs.writeFile(path.join(output,'steps.json'),JSON.stringify(steps,null,2)+'\n');
  console.log(JSON.stringify({step:name,output}));
}
const report={status:'running',providerCalls:0,productionWrites:0,liveRoomsCreated:0,
  nativeSetupActions:0,trainingTruth:false,canAffectRules:false};
try{
  const config=JSON.parse(await fs.readFile(path.join(root,'build/ticket-23-three-arm-performance-baseline-20261010-v1/common-v79-plan-recovery-config.private.json'),'utf8'));
  const fixture=await loadOfficialDevelopmentTrancheSourceLockFixtureV1({root:config.fixtureRoot});
  const sourceFile='build/slice272-product-generation-v645-8aBuEV/workspace/laboratory-sources/efbaf6c1b41dda111e5f9d01be82e932b6c1d6ea3c73b58e0c6e07b19fd4a060.json.gz';
  const saved=JSON.parse(gunzipSync(await fs.readFile(path.join(root,sourceFile))));
  const sourceState=saved.authority.state,sourceHash=hash(sourceState);
  const builder=createOfficialArmyBuilderQueryPortV1({unitCompositionUpgradeDataBundle:
    createOfficialUnitCompositionUpgradeDataBundleV1({dataset:fixture.dataset})});
  const lab=createPregameSceneLaboratoryV1({laboratoryId:'c04-native-product-probe',sourceState,armyBuilderPort:builder,
    rulesRuntime:createOfficialCurrentProductMatchRuntimeV6({legacyRuntime:
      createOfficialCurrentProductMatchRuntimeV1({dataset:fixture.dataset,state:structuredClone(sourceState)})})});
  await record('01-source',{sourceFile,sourceHash,datasetHash:fixture.dataset.datasetHash,
    snapshotHash:fixture.snapshot.snapshotHash,descriptor:lab.labDescriptor(),
    premise:'Isolated fixed-scene entry query; player1 chosen for this diagnostic, not a model strategy or actual game'});
  const phaseSpec={kind:'hypothetical_geometry',preservePositions:true,phase:'start_of_round',
    activeSideKey:sourceState.firstPlayerSideKey,placements:[]};
  let branch,context;
  async function applyFinite(selected,name){
    const request={branchId:'c04-'+name,base:{kind:'branch',branchStateHash:branch.branchStateHash},seatKey:'player1',
      spec:{kind:'native_action'},argumentsJson:JSON.stringify({actionKey:selected.proposal.actionKey})};
    await record(name+'-request',request);
    branch=lab.runScenarioBranch(request);report.nativeSetupActions++;
    await record(name+'-result',branch);
    context=lab.describeQueryContext({base:{kind:'branch',branchStateHash:branch.branchStateHash},seatKey:'player1'});
    await record(name+'-menu',context);
  }
  if(process.argv[2]){
    const previous=path.resolve(process.argv[2]);
    if(!previous.startsWith(path.join(root,'build/slice272-convergence-c04-native-product-')))
      throw Error('PROBE_RESUME_PATH_OUTSIDE_OWN_OUTPUTS');
    const read=name=>fs.readFile(path.join(previous,name+'.json'),'utf8').then(JSON.parse);
    branch=await read('02-phase-premise');lab.restoreHypotheticalBranch({receipt:branch,spec:phaseSpec});
    for(const name of ['04-round-start','05-first-actor']){
      const request=await read(name+'-request');branch=await read(name+'-result');
      lab.restoreNativeActionBranch({receipt:branch,base:request.base});
    }
    context=await read('05-first-actor-menu');
    report.restoredNativeSetupActions=2;
    await record('02-restored-setup',{previous,branchStateHash:branch.branchStateHash,
      sourceStateHash:sourceHash,nativeActionsReplayed:0});
  }else{
    branch=lab.runScenarioBranch({branchId:'c04-phase-premise',spec:phaseSpec});
    await record('02-phase-premise',branch);
    context=lab.describeQueryContext({base:{kind:'branch',branchStateHash:branch.branchStateHash},seatKey:'player1'});
    await record('03-initial-menu',context);
    const start=context.actionSpace.finiteActions.find(a=>a.action.actionType==='resolve_mission_start_of_round');
    if(!start)throw Error('PROBE_EXPECTED_NATIVE_START_NOT_IN_MENU');
    await applyFinite(start,'04-round-start');
    const firstActor=context.actionSpace.finiteActions.find(a=>a.action.chosenFirstActorSideKey==='player1');
    if(firstActor)await applyFinite(firstActor,'05-first-actor');
  }
  let actionType='deploy';
  if(process.argv[3]){
    if(!process.argv[2])throw Error('PROBE_POSITIVE_CASE_REQUIRES_SAVED_PREFIX');
    const candidatesFrom=path.resolve(process.argv[3]);
    if(!candidatesFrom.startsWith(path.join(root,'build/slice272-convergence-c04-native-product-')))
      throw Error('PROBE_CANDIDATE_PATH_OUTSIDE_OWN_OUTPUTS');
    const fixedScene=process.argv[4]==='fixed-scene-positive';
    if(process.argv[4]&&!fixedScene)throw Error('PROBE_UNKNOWN_CASE');
    if(fixedScene){
      const deployRequest=JSON.parse(await fs.readFile(path.join(candidatesFrom,'05a-deploy-request.json'),'utf8'));
      branch=JSON.parse(await fs.readFile(path.join(candidatesFrom,'05b-deploy-result.json'),'utf8'));
      lab.restoreNativeActionBranch({receipt:branch,base:deployRequest.base});
      report.restoredNativeDiagnosticActions=1;report.nativeDiagnosticActions=0;
      await record('05b-restored-deployment',{candidatesFrom,branchStateHash:branch.branchStateHash,nativeActionsReplayed:0});
    }else{
      const measured=JSON.parse(await fs.readFile(path.join(candidatesFrom,'08-product-result.json'),'utf8'));
      const receipt=measured.value.receipt,candidate=receipt.candidates[0];
      if(receipt.sourceStateHash!==sourceHash||receipt.baseStateHash!==branch.branchStateHash||!candidate)
        throw Error('PROBE_SAVED_CANDIDATE_PARENT_MISMATCH');
      const deployRequest={branchId:'c04-selected-deployment',base:{kind:'branch',branchStateHash:branch.branchStateHash},
        seatKey:'player1',spec:{kind:'native_action'},argumentsJson:JSON.stringify({domainId:candidate.domainId,
          parameters:candidate.canonicalParameters})};
      await record('05a-deploy-request',deployRequest);
      branch=lab.runScenarioBranch(deployRequest);report.nativeDiagnosticActions=1;
      await record('05b-deploy-result',branch);
    }
    const fixtureMarker=context.board.missionMarkers.find(m=>m.id==='mission-marker-1');
    const assaultRequest={branchId:'c04-conditional-assault',base:{kind:'branch',branchStateHash:branch.branchStateHash},
      spec:fixedScene?{kind:'hypothetical_geometry',phase:'assault',activeSideKey:'player1',
        placements:[{pieceId:'goliath-1',xInches:fixtureMarker.xInches,yInches:fixtureMarker.yInches}]}:
        {kind:'hypothetical_geometry',preservePositions:true,phase:'assault',activeSideKey:'player1',placements:[]}};
    await record('05c-assault-premise-request',assaultRequest);
    branch=lab.runScenarioBranch(assaultRequest);
    await record('05d-assault-premise-result',branch);
    context=lab.describeQueryContext({base:{kind:'branch',branchStateHash:branch.branchStateHash},seatKey:'player1'});
    await record('05e-assault-menu',context);
    actionType='run';
    report.scenePremise={phase:'assault',preservePositions:!fixedScene,nativeDeploymentApplied:true,
      interveningPhaseHistoryProven:false,futureArrivalProven:false,
      description:fixedScene?'Explicit positive-branch fixture: Goliath hypothetically at marker 1 in assault; placement assessed by Native, NOT evidence of legal arrival from reserves':
        'Explicit fixed-scene assault assumption after one native deployment; not a simulated round or demonstrated legal phase history'};
  }
  const domain=context.actionSpace.parameterDomains.find(d=>d.pieceId==='goliath-1'&&d.actionType===actionType);
  if(!domain)throw Error('PROBE_EXPECTED_GOLIATH_'+actionType.toUpperCase()+'_NOT_IN_MENU');
  const marker=context.board.missionMarkers.find(m=>m.id==='mission-marker-1');
  if(!marker)throw Error('PROBE_EXPECTED_MARKER_NOT_IN_SNAPSHOT');
  const args={stateRef:{schema:'roster_workflow_state_ref_v1',contextRef:null,sourceStateHash:sourceHash,
    stateHash:context.baseStateHash},seatKey:'player1',unitId:domain.pieceId,domainId:domain.domainId,
    markerId:marker.id,throughRound:context.round,
    formationIntent:{preferredAnchor:{xMilliInches:Math.round(marker.xInches*1000),yMilliInches:Math.round(marker.yInches*1000)},maximumOptions:2}};
  const memory=new Map(),state={version:1,scope:saved.scope??{},draftRevision:0,work:[],evidence:[],events:[]};
  const store={load:async()=>structuredClone(state),put:async value=>{const ref=hash(value);memory.set(ref,structuredClone(value));return ref;},
    get:async ref=>{if(!memory.has(ref))throw Error('PROBE_ARTIFACT_NOT_SAVED:'+ref);return structuredClone(memory.get(ref));}};
  const executor=createRosterWorkflowLaboratoryExecutorV1({laboratory:lab,store});
  const tools=executor.descriptor();
  await record('06-product-tools',tools);
  const [work]=compileRosterWorkflowExperimentV1({scope:state.scope,namespace:'c04-current-action',evidenceDirectory:[],
    order:{orderId:'c04-current-action',purpose:'Measure one declared current-domain candidate and its own control result',
      experimentScope:{kind:'route_feasibility',decisionQuestion:`Can a current Goliath ${actionType} candidate qualify at marker 1?`,
        decisionImpact:'Evidence for a current arrival/control premise, not a future guarantee or strategy choice',
        participantUnitIds:[domain.pieceId],participantConfigurations:[],
        scenarioDescription:report.scenePremise?.description??'Saved source, native round start and selected first actor; all terrain and other units unchanged',
        stopPredicate:'One bounded query result; no action application or round advance',collectScenarioExperience:false,
        hypothesisTest:null,comparisonBinding:null},
      scenarioAssumptions:['Same saved army/map; player1 first actor; no opponent moves or future round',
        ...(report.scenePremise?[report.scenePremise.description]:[])],
      stopAndReturnToModelWhen:'Current candidates returned, or exact unsupported/incomplete result; never advance round',
      steps:[{stepId:'arrival',operation:'bounded_arrival_control',argumentsJson:JSON.stringify(args),bindings:[],guards:[],
        publicReason:'Diagnostic query joining native placement and native control without changing state'}]}});
  state.work.push({...work,status:'running'});
  await record('07-product-request',{work,args});
  let operationState=null;
  const result=await executor.execute({workId:work.id,scope:state.scope,inputs:{request:{value:work.inputs.request.value}}},{
    get operationState(){return operationState;},checkpointOperation:async value=>{operationState=structuredClone(value);
      await fs.writeFile(path.join(output,'operation-checkpoint.json'),JSON.stringify(value,null,2)+'\n');}});
  await record('08-product-result',result);
  await record('09-source-immutability',lab.proveMutationZero());
  for(const [ref,value]of memory)await fs.writeFile(path.join(output,'artifact-'+ref+'.json'),JSON.stringify(value,null,2)+'\n');
  const receipt=result.value?.receipt;
  Object.assign(report,{status:'observed',productStatus:result.value?.status,outcome:receipt?.outcome,
    code:result.value?.code??null,failureStage:receipt?.failureStage??null,
    nativeQueries:receipt?.nativeEvidence?.length??0,candidates:receipt?.candidates?.map(c=>({optionIndex:c.optionIndex,
      unitQualifies:c.unitQualifies,sideControls:c.sideControls,conditionalArrivalRound:c.conditionalArrivalRound})),
    sourceUnchanged:hash(sourceState)===sourceHash,applied:receipt?.applied,
    futureArrivalProven:receipt?.futureArrivalProven,provesEarliestArrival:receipt?.provesEarliestArrival});
}catch(error){report.status='failed';report.error={message:error.message,code:error.code??null,detail:error.detail??null};process.exitCode=1;}
await record('report',report);
console.log(JSON.stringify(report));
