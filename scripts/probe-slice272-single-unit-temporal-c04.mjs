// Actual Native probe of the newly authorized TG06 scope. Saved setup is
// restored byte-for-byte, not replayed; the original workflow remains paused.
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
const out=await fs.mkdtemp(path.join(root,'build/slice272-c04-temporal-native-'));
async function save(name,value){await fs.writeFile(path.join(out,name+'.json'),JSON.stringify(value,null,2));
  console.log(JSON.stringify({output:out,step:name}));}
let status='running';
try{
  const config=JSON.parse(await fs.readFile(path.join(root,'build/ticket-23-three-arm-performance-baseline-20261010-v1/common-v79-plan-recovery-config.private.json'),'utf8'));
  const fixture=await loadOfficialDevelopmentTrancheSourceLockFixtureV1({root:config.fixtureRoot});
  const sourceFile='build/slice272-product-generation-v645-8aBuEV/workspace/laboratory-sources/efbaf6c1b41dda111e5f9d01be82e932b6c1d6ea3c73b58e0c6e07b19fd4a060.json.gz';
  const saved=JSON.parse(gunzipSync(await fs.readFile(path.join(root,sourceFile))));
  const sourceState=saved.authority.state,sourceHash=hash(sourceState);
  let transitionNumber=0;
  const lab=createPregameSceneLaboratoryV1({laboratoryId:'c04-temporal-native',sourceState,
    onTemporalStep:step=>save('native-step-'+String(++transitionNumber).padStart(3,'0'),step),
    armyBuilderPort:createOfficialArmyBuilderQueryPortV1({unitCompositionUpgradeDataBundle:
      createOfficialUnitCompositionUpgradeDataBundleV1({dataset:fixture.dataset})}),
    rulesRuntime:createOfficialCurrentProductMatchRuntimeV6({legacyRuntime:
      createOfficialCurrentProductMatchRuntimeV1({dataset:fixture.dataset,state:structuredClone(sourceState)})})});
  const read=async(dir,name)=>JSON.parse(await fs.readFile(path.join(root,'build',dir,name+'.json'),'utf8'));
  const prefix='slice272-convergence-c04-native-product-AEkAPT';
  let branch=await read(prefix,'02-phase-premise');
  lab.restoreHypotheticalBranch({receipt:branch,spec:{kind:'hypothetical_geometry',preservePositions:true,
    phase:'start_of_round',activeSideKey:sourceState.firstPlayerSideKey,placements:[]}});
  for(const name of ['04-round-start','05-first-actor']){
    const request=await read(prefix,name+'-request');branch=await read(prefix,name+'-result');
    lab.restoreNativeActionBranch({receipt:branch,base:request.base});
  }
  const deployed='slice272-convergence-c04-native-product-Qj1IGs';
  const deployRequest=await read(deployed,'05a-deploy-request');branch=await read(deployed,'05b-deploy-result');
  lab.restoreNativeActionBranch({receipt:branch,base:deployRequest.base});
  const base={kind:'branch',branchStateHash:branch.branchStateHash};
  const context=lab.describeQueryContext({base,seatKey:'player1'});
  await save('01-source',{sourceFile,sourceHash,baseStateHash:branch.branchStateHash,round:context.round,phase:context.phase,
    restoredNativeActions:3,replayedNativeActions:0,initialPhasePremise:'saved round-one startup premise, not live game history'});
  const routeSearch=process.argv.includes('--route-search');
  const args={base,seatKey:'player1',unitId:'goliath-1',markerId:'mission-marker-1',start:{kind:'current_snapshot'},
    throughRound:2,maximumStates:40,...(routeSearch?{maximumUnitActionsPerPath:4}:{maximumActionsPerPath:24}),phaseFirstActorSideKey:'player1',
    opponentAssumption:'no_actions_except_legal_pass_and_phase_choices',
    initiativeOutcome:{chanceReveals:[6,6,1,1].map(outcome=>({outcome}))},
    formationIntent:{preferredAnchor:{xMilliInches:12000,yMilliInches:24000},maximumOptions:routeSearch?4:1,
      ...(routeSearch||process.argv.includes('--control-intent')?{formationObjectives:[{
        kind:'control_objective',weight:5,targetIds:['mission-marker-1']}],
        tacticalPurpose:'Find a conditional marker-1 arrival witness, not a balanced battlefield formation'}:{})}};
  const state={version:1,scope:saved.scope??{},draftRevision:0,work:[],evidence:[],events:[]},memory=new Map();
  const store={load:async()=>structuredClone(state),get:async ref=>structuredClone(memory.get(ref)),
    put:async value=>{const ref=hash(value);memory.set(ref,structuredClone(value));return ref;}};
  const executor=createRosterWorkflowLaboratoryExecutorV1({laboratory:lab,store});
  const [work]=compileRosterWorkflowExperimentV1({scope:state.scope,namespace:'temporal-native',evidenceDirectory:[],
    order:{orderId:'single-goliath',purpose:'Measure a legal conditional path within round two',
      experimentScope:{kind:'route_feasibility',decisionQuestion:'Can this Goliath reach marker 1 by round 2?',
        decisionImpact:'Only bounded conditional arrival; not earliest arrival or strategy approval',participantUnitIds:['goliath-1'],
        participantConfigurations:[],scenarioDescription:'Saved genuine Native deployment successor, all other units/terrain preserved',
        stopPredicate:'Witness or finite bound',collectScenarioExperience:false,hypothesisTest:null,comparisonBinding:null},
      scenarioAssumptions:[args.opponentAssumption,'Only player1 first-actor choices, conditional not guaranteed'],
      stopAndReturnToModelWhen:'Bounded result; no whole-match continuation',steps:[{stepId:'arrival',operation:'bounded_unit_temporal',
        argumentsJson:JSON.stringify(args),bindings:[],guards:[],publicReason:'TG06 diagnostic with actual Native only'}]}});
  state.work.push({...work,status:'running'});await save('02-request',{args,work});
  let operationState=null;
  const start=performance.now();
  const result=await executor.execute({workId:work.id,scope:state.scope,inputs:{request:{value:work.inputs.request.value}}},
    {get operationState(){return operationState;},checkpointOperation:async value=>{operationState=structuredClone(value);
      await fs.writeFile(path.join(out,'operation-checkpoint.json'),JSON.stringify(value));}});
  await save('03-product-result',result);await save('04-mutation-proof',lab.proveMutationZero());
  const receipt=result.value?.receipt;
  status=receipt?.outcome==='witness_found'?'witness_found':'observed_unresolved';
  await save('summary',{status,productStatus:result.value?.status,code:result.value?.code??null,
    seconds:(performance.now()-start)/1000,search:receipt?.search,witness:receipt?.witness,
    routeSearch,formationSearches:receipt?.observations?.filter(o=>o.kind==='formation').map(o=>({
      baseStateHash:o.receipt.baseStateHash,searchCoverage:o.receipt.queryReceipt?.result?.searchCoverage,
      failureCounts:o.receipt.queryReceipt?.result?.failureCounts,
      options:o.receipt.queryReceipt?.result?.formationOptions?.map(c=>({anchor:c.anchor,path:c.canonicalParameters?.path}))})),
    failures:receipt?.failures,providerCalls:0,productionWrites:0,liveRoomsCreated:0,
    sourceUnchanged:hash(sourceState)===sourceHash});
}catch(error){status='failed';await save('summary',{status,message:error.message,detail:error.detail??null});process.exitCode=1;}
console.log(JSON.stringify({output:out,status}));
