// Engineering fixture, NOT a Planner proposal or new D history. Actual frozen
// D army/map, saved initialization (restored, not replayed), shared Native only.
import fs from 'node:fs/promises';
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
const root=new URL('../',import.meta.url).pathname;
const original=root+'build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3';
const out=await fs.mkdtemp(root+'build/slice272-joint-cards-e109-');
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,originalWrites:0,engineeringSelectedSchedule:true};
const read=async p=>JSON.parse(await fs.readFile(p,'utf8'));
const originalBytes=await fs.readFile(original+'/workflow.json');
const memory=new Map();let operationState=null,state;
const save=async(name,value)=>fs.writeFile(out+'/'+name+'.json',JSON.stringify(value));
try{
  const config=await read(root+'build/ticket-23-three-arm-performance-baseline-20261010-v1/common-v79-plan-recovery-config.private.json');
  const fixture=await loadOfficialDevelopmentTrancheSourceLockFixtureV1({root:config.fixtureRoot});
  const saved=JSON.parse(gunzipSync(await fs.readFile(root+'build/slice272-product-generation-v645-SHfF8N/workspace/laboratory-sources/cad2be2ea9cf5c5f723a662aafdff2f960e3ccef6d356f810d20dec187fd7c81.json.gz')));
  const sourceState=saved.authority.state,sourceHash=hash(sourceState);
  const init=(await read(original+'/artifacts/a693387d06be863bd0cde4eb500a762338ce4a736ce4b20ade573a665ebeea70.json')).value;
  const builder=createOfficialArmyBuilderQueryPortV1({unitCompositionUpgradeDataBundle:createOfficialUnitCompositionUpgradeDataBundleV1({dataset:fixture.dataset})});
  const runtime=createOfficialCurrentProductMatchRuntimeV6({legacyRuntime:createOfficialCurrentProductMatchRuntimeV1({dataset:fixture.dataset,state:structuredClone(sourceState)})});
  const makeLab=()=>{const lab=createPregameSceneLaboratoryV1({laboratoryId:'e109-joint-native',sourceState,rulesRuntime:runtime,armyBuilderPort:builder,
    onTemporalStep:step=>{report.nativeCalls++;if(report.nativeCalls%10===0)console.log(JSON.stringify({out,steps:report.nativeCalls,round:step.round,phase:step.phase}));}});
    lab.restoreHypotheticalBranch({receipt:init.receipt,spec:init.request.spec});return lab;};
  const lab=makeLab();

  const retained=await read(root+'build/slice272-joint-cards-e109-BS3kh5/prefix.json');
  let base={kind:'branch',branchStateHash:init.receipt.branchStateHash};
  for(const step of retained){lab.restoreNativeActionBranch({receipt:step.receipt,base});base={kind:'branch',branchStateHash:step.receipt.branchStateHash};}
  const prefix=retained;
  const c=lab.describeQueryContext({base,seatKey:'player1'});
  await save('prefix',prefix);await save('prefix-snapshot',lab.captureComparisonSnapshot({base}));await save('menu',c);
  const unit='player1-branch-1a15f2f25a04',other='player1-branch-1a15f2f25a04-2';
  const abilityDomain=c.actionSpace.parameterDomains.find(d=>d.pieceId===unit&&d.effectKind==='extra_move'&&d.sourceInstanceId==='player1-tactical-2');assert.ok(abilityDomain);
  const ability={definitionId:abilityDomain.definitionId,sourceInstanceId:abilityDomain.sourceInstanceId};
  const formationIntent={preferredAnchor:{xMilliInches:12000,yMilliInches:24000},maximumOptions:1,tacticalPurpose:'Engineering shared-card exhaustion check, not a strategic proposal'};
  const args={base,seatKey:'player1',participants:[{unitId:unit,markerId:'mission-marker-1'},{unitId:other,markerId:'mission-marker-1'}],actionSchedule:[
    {round:1,phase:'movement',unitId:unit,actionType:'resolve_relocation_ability',ability,formationIntent},
    {round:1,phase:'movement',unitId:other,actionType:'deploy',entrySegmentId:'red-entry-1',formationIntent},
    {round:1,phase:'movement',unitId:other,actionType:'resolve_relocation_ability',ability,formationIntent}],
    evaluation:{kind:'native_control_checkpoint',round:1},throughRound:1,maximumStates:16,maximumActionsPerPath:15,phaseFirstActorSideKey:'player1',opponentAssumption:'no_actions_except_legal_pass_and_phase_choices'};
  const experimentScope={kind:'route_feasibility',decisionQuestion:'Can the SAME card be reused by another squad in shared state?',decisionImpact:'Reject resource double spending, no strategy decision',participantUnitIds:[unit,other],participantConfigurations:[],scenarioDescription:'Actual saved six-action Native prefix, no replay; explicit diagnostic request attempts same card twice',stopPredicate:'Unavailable declared action or R1 Native control',collectScenarioExperience:false,hypothesisTest:null,comparisonBinding:null};
  state={scope:saved.scope,draftRevision:0,work:[],evidence:[],events:[]};
  const store={load:async()=>structuredClone(state),get:async ref=>structuredClone(memory.get(ref)),put:async value=>{const ref=hash(value);memory.set(ref,structuredClone(value));return ref;}};
  const [work]=compileRosterWorkflowExperimentV1({scope:state.scope,namespace:'e109-shared-card',evidenceDirectory:[],order:{orderId:'card',purpose:'Shared card rejection diagnostic',experimentScope,scenarioAssumptions:[args.opponentAssumption],stopAndReturnToModelWhen:'Same card unavailable',steps:[{stepId:'card',operation:'bounded_joint_temporal',argumentsJson:JSON.stringify(args),bindings:[],guards:[],publicReason:'Explicit engineering double-spend attempt'}]}});
  state.work.push({...work,status:'running'});await save('input',{args,work});
  const control={get operationState(){return operationState;},checkpointOperation:async v=>{operationState=structuredClone(v);await save('operation-checkpoint',v);}};
  const assignment={workId:work.id,scope:state.scope,inputs:{request:{value:work.inputs.request.value}}};
  const started=performance.now();const result=await createRosterWorkflowLaboratoryExecutorV1({laboratory:lab,store}).execute(assignment,control);await save('product-result',result);await save('stored-artifacts',[...memory]);report.seconds=(performance.now()-started)/1000;
  const r=result.value.receipt;assert.equal(r.outcome,'bounded_search_no_witness');
  const abilities=r.nativeTransitions.filter(t=>t.nativeAction.actionType==='resolve_relocation_ability');assert.equal(abilities.length,1,'One shared card may apply only once');
  assert.equal(abilities[0].nativeAction.pieceId,unit);assert.ok(r.failures.some(f=>f.reason==='no_legal_action_for_declared_schedule'&&f.scheduleIndex===2),'Second squad must be stopped at the already-spent selected ability');
  assert.ok(r.nativeTransitions.some(t=>t.nativeAction.actionType==='deploy'&&t.nativeAction.pieceId===other));assert.equal(r.witnesses.length,0);lab.proveMutationZero();
  report.checks.push('Actual Native first extra-move succeeds, next squad deploys, same selected shared card cannot be used again');
  const calls=report.nativeCalls;const cold={...lab,queryJointTemporal:()=>assert.fail('No repeated native')};const recovered=await createRosterWorkflowLaboratoryExecutorV1({laboratory:cold,store}).execute(assignment,control);assert.deepEqual(recovered,result);assert.equal(report.nativeCalls,calls);report.checks.push('Saved shared-card failure survives product cold recovery without reexecution');
  report.outcome=r.outcome;report.failures=r.failures;report.status='passed';

}catch(error){report.status='failed';report.error={message:error.message,detail:error.detail??null,stack:error.stack?.split('\n').slice(0,5)};process.exitCode=1;}
assert.deepEqual(await fs.readFile(original+'/workflow.json'),originalBytes);await save('result',report);console.log(JSON.stringify({out,status:report.status,error:report.error}));
