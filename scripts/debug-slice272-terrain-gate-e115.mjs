import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createPregameNativeTemporalPortsV1} from '../packages/roster-strategist/pregame-native-temporal-ports-v1.mjs';
import {createPregameSceneLaboratoryV1} from '../packages/roster-strategist/pregame-scene-laboratory-v1.mjs';
import {assertJointTemporalTransitionV1,evaluateJointTemporalV1} from '../packages/roster-strategist/pregame-joint-temporal-v1.mjs';
import {assertTemporalTransition} from '../packages/roster-strategist/pregame-single-unit-temporal-v1.mjs';
import {createRosterWorkflowLaboratoryExecutorV1,compileRosterWorkflowExperimentV1} from '../packages/roster-strategist/roster-workflow-laboratory-v1.mjs';
import {createRosterDecisionWorkflowV1} from '../packages/roster-strategist/roster-decision-workflow-v1.mjs';
import {createOfficialCurrentProductMatchRuntimeV1} from '../packages/product-composition/official-current-product-match-runtime-v1.mjs';
import {createOfficialCurrentProductMatchRuntimeV6} from '../packages/product-composition/official-current-product-match-runtime-v6.mjs';
import {createOfficialUnitCompositionUpgradeDataBundleV1} from '../packages/source-data/official-unit-composition-upgrade-data-bundle-v1.mjs';
import {createOfficialArmyBuilderQueryPortV1} from '../packages/roster-strategist/army-builder-query-port-v1.mjs';
import {loadOfficialDevelopmentTrancheSourceLockFixtureV1} from './support/official-development-tranche-source-lock-fixture-v1.mjs';
const root=new URL('../',import.meta.url).pathname,checkpoint=root+'build/slice272-terrain-e115-eOgOzM';
const dir=root+'build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3';
const out=await fs.mkdtemp(root+'build/slice272-terrain-gate-e115-');
const read=async p=>JSON.parse(await fs.readFile(p,'utf8'));
const report={checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
const args=process.argv.slice(2);const failureOnly=args.includes('--failure-only');
try{
const {query,selected}=await read(checkpoint+'/path.json');
const parent=JSON.parse(gunzipSync(await fs.readFile(checkpoint+'/checkpoint-state.json.gz'))),successor=JSON.parse(gunzipSync(await fs.readFile(checkpoint+'/successor-state.json.gz')));
const nativeReceipt=await read(checkpoint+'/native-receipt.json');
if(!failureOnly){
const input={parent,successor,query,nativeAction:nativeReceipt.nativeAction,nativeEvents:nativeReceipt.nativeEvents};
assert.doesNotThrow(()=>assertJointTemporalTransitionV1(input),'Actual Native grass removal must not be rejected as forbidden map editing');
assert.doesNotThrow(()=>assertTemporalTransition({...input,query:{unitId:selected.pieceId}}));
report.checks.push('same saved Native move and 99 grass-cell removals accepted by joint and single transition boundaries');
for(const kind of ['no_native_effect','changed_geometry','access_point','other_unit']){
const changed=structuredClone(successor);const payload={...input,successor:changed};
if(kind==='no_native_effect'){payload.nativeAction=null;payload.nativeEvents=[];}
if(kind==='changed_geometry')changed.board.terrain[0].widthInches=999;
if(kind==='access_point')changed.board.accessPoints=[...(changed.board.accessPoints||[]),{id:'injected'}];
if(kind==='other_unit')changed.pieces.find(p=>!query.participants.some(q=>q.unitId===p.id)&&p.models?.length).models[0].xInches+=1;
assert.throws(()=>assertJointTemporalTransitionV1(payload),undefined,kind);
}report.checks.push('absent Native proof, terrain geometry edit, entry edit and unrelated movement rejected');
}
const cfg=await read(root+'build/ticket-23-three-arm-performance-baseline-20261010-v1/common-v79-plan-recovery-config.private.json');
const fixture=await loadOfficialDevelopmentTrancheSourceLockFixtureV1({root:cfg.fixtureRoot});
const frozen=JSON.parse(gunzipSync(await fs.readFile(root+'build/slice272-product-generation-v645-SHfF8N/workspace/laboratory-sources/cad2be2ea9cf5c5f723a662aafdff2f960e3ccef6d356f810d20dec187fd7c81.json.gz')));
const runtime=createOfficialCurrentProductMatchRuntimeV6({legacyRuntime:createOfficialCurrentProductMatchRuntimeV1({dataset:fixture.dataset,state:structuredClone(frozen.authority.state)})});
const builder=createOfficialArmyBuilderQueryPortV1({unitCompositionUpgradeDataBundle:createOfficialUnitCompositionUpgradeDataBundleV1({dataset:fixture.dataset})});
const lab=createPregameSceneLaboratoryV1({laboratoryId:'e115-engineering-gate',sourceState:frozen.authority.state,rulesRuntime:runtime,armyBuilderPort:builder});
const error=()=>Object.assign(Error('PREGAME_TEMPORAL_INVARIANT_FAILED'),{code:'PREGAME_TEMPORAL_INVARIANT_FAILED',nativeTemporalInvariant:true,detail:{causeCode:'PREGAME_JOINT_TEMPORAL_TERRAIN_CHANGED',parentStateHash:hash(parent),successorStateHash:hash(successor),nativeReceipt}});
if(!failureOnly){
 const retained=createPregameSceneLaboratoryV1({laboratoryId:'e115-retained-port',sourceState:parent,rulesRuntime:runtime,armyBuilderPort:builder});
 retained.restoreNativeActionBranch({receipt:nativeReceipt});
 let replayCalls=0;
 const child={...retained,runScenarioBranch:request=>{assert.deepEqual(JSON.parse(request.argumentsJson),selected.action);replayCalls++;return nativeReceipt;}};
 const ports=createPregameNativeTemporalPortsV1({child,query,actionAllowed:()=>true,assertTransition:assertJointTemporalTransitionV1,controlArguments:()=>({})});
 const result=await ports.apply(null,selected,query);assert.equal(result.stateHash,nativeReceipt.branchStateHash);assert.equal(replayCalls,1);
 report.checks.push('shared Native port passes exact retained action/events to joint guard without re-executing Native');
 const saved=(await read(dir+'/artifacts/87cedbb023a81abcf912a6742febe94f5d3804ca239e034f0594f7e5bde51f8b.json')).value;
 const formation=saved.receipt.observations[selected.formationEvidenceIndex].receipt;
 const q={...query,actionSchedule:query.actionSchedule.slice(9),maximumStates:5};let attempts=0;
 await assert.rejects(()=>evaluateJointTemporalV1({query:q,ports:{
 inspect:async(_base,seatKey)=>({sourceStateHash:formation.sourceStateHash,baseStateHash:formation.baseStateHash,availableUnits:q.participants.map(p=>({unitId:p.unitId,sideKey:q.seatKey})),board:{missionMarkers:q.participants.map(p=>({id:p.markerId}))},round:2,phase:'movement',actionSpace:{finiteActions:[],parameterDomains:seatKey===q.seatKey?[{domainId:selected.action.domainId,actionType:'move',pieceId:selected.pieceId,sideKey:q.seatKey}]:[]}}),
 formations:async()=>formation,apply:async()=>{attempts++;throw error();},control:async()=>{throw Error('No control without a valid Native transition');}
 }}),e=>e.nativeTemporalInvariant===true);assert.equal(attempts,1);
 report.checks.push('joint search stops on first typed invariant instead of exhausting alternative candidates');
}
let calls=0;const injected={...lab,queryJointTemporal:async()=>{calls++;throw error();}};
let state=await read(dir+'/workflow.json');const memory=new Map();
const store={get:async ref=>memory.has(ref)?structuredClone(memory.get(ref)):read(dir+'/artifacts/'+ref+'.json'),put:async value=>{const ref=hash(value);memory.set(ref,structuredClone(value));return ref;},load:async()=>structuredClone(state),save:async value=>{state=structuredClone(value);}};
const experimentScope={kind:'route_feasibility',decisionQuestion:'Injected invariant failure must stay engineering-owned',decisionImpact:'No strategic decision can be supported by an invalid transition',participantUnitIds:query.participants.map(p=>p.unitId),participantConfigurations:[],scenarioDescription:'Engineering-only failure dispatch gate; no Native or Provider call',stopPredicate:'First engineering failure',collectScenarioExperience:false,hypothesisTest:null,comparisonBinding:null};
const q={...query};delete q.base;delete q.queryId;
const [target]=compileRosterWorkflowExperimentV1({scope:state.scope,namespace:'e115-gate',evidenceDirectory:[],order:{orderId:'invariant',purpose:'Concrete Native invariant routing reproduction',experimentScope,scenarioAssumptions:[query.opponentAssumption],stopAndReturnToModelWhen:'No model repair for engineering failure',steps:[{stepId:'joint',operation:'bounded_joint_temporal',argumentsJson:JSON.stringify(q),bindings:[],guards:[],publicReason:'Engineering injection'}]}});
state.work=[{...target,status:'ready'}];state.evidence=[];
let lastAssignment;const executor=createRosterWorkflowLaboratoryExecutorV1({laboratory:injected,store});
const kernel=await createRosterDecisionWorkflowV1({store,execute:async(a,c)=>{lastAssignment=a;return executor.execute(a,c);}});
try{await kernel.dispatch({type:'run_ready',concurrency:1,workIds:[target.id]});}catch(e){report.productError=e.code??e.message;}
const stopped=state.work.find(w=>w.id===target.id);await fs.writeFile(out+'/product-stop.json',JSON.stringify({work:stopped,events:state.events.slice(-12)}));
assert.equal(calls,1);assert.ok(stopped.operationState?.nativeTemporalFailure,'Engineering invariant must persist a stop instead of returning a model-correctable result');assert.equal(stopped.resultRef??null,null);assert.equal(state.work.length,1);
report.checks.push('actual Product dispatcher persists one engineering stop without result/evidence/model-repair successor');
state=JSON.parse(JSON.stringify(state));const cold=createRosterWorkflowLaboratoryExecutorV1({laboratory:injected,store});
await assert.rejects(()=>cold.execute(lastAssignment,{operationState:stopped.operationState,checkpointOperation:async()=>{throw Error('Cold stop must not dispatch');}}),e=>e.code==='PREGAME_TEMPORAL_INVARIANT_FAILED');assert.equal(calls,1);
report.checks.push('cold executor returns retained engineering stop without repeating Native or calling a model');
report.pass=true;
}catch(e){report.pass=false;report.error=e.message;report.stack=e.stack?.split('\n').slice(0,5);process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
