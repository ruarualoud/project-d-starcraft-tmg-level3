import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';
import {performance} from 'node:perf_hooks';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createPregameNativeTemporalPortsV1} from '../packages/roster-strategist/pregame-native-temporal-ports-v1.mjs';
import {createPregameSceneLaboratoryV1} from '../packages/roster-strategist/pregame-scene-laboratory-v1.mjs';
import {assertJointTemporalTransitionV1} from '../packages/roster-strategist/pregame-joint-temporal-v1.mjs';
import {assertTemporalTransition} from '../packages/roster-strategist/pregame-single-unit-temporal-v1.mjs';
import {createOfficialCurrentProductMatchRuntimeV1} from '../packages/product-composition/official-current-product-match-runtime-v1.mjs';
import {createOfficialCurrentProductMatchRuntimeV6} from '../packages/product-composition/official-current-product-match-runtime-v6.mjs';
import {createOfficialUnitCompositionUpgradeDataBundleV1} from '../packages/source-data/official-unit-composition-upgrade-data-bundle-v1.mjs';
import {createOfficialArmyBuilderQueryPortV1} from '../packages/roster-strategist/army-builder-query-port-v1.mjs';
import {loadOfficialDevelopmentTrancheSourceLockFixtureV1} from './support/official-development-tranche-source-lock-fixture-v1.mjs';
const root=new URL('../',import.meta.url).pathname,out=await fs.mkdtemp(root+'build/slice272-temporal-view-e116-'),base=root+'build/slice272-terrain-e115-eOgOzM';
const read=async p=>JSON.parse(await fs.readFile(p,'utf8'));
const report={checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
try{
 const {query,selected}=await read(base+'/path.json'),receipt=await read(base+'/native-receipt.json');
 const parent=JSON.parse(gunzipSync(await fs.readFile(base+'/checkpoint-state.json.gz'))),successor=JSON.parse(gunzipSync(await fs.readFile(base+'/successor-state.json.gz')));
 const cfg=await read(root+'build/ticket-23-three-arm-performance-baseline-20261010-v1/common-v79-plan-recovery-config.private.json');
 const fixture=await loadOfficialDevelopmentTrancheSourceLockFixtureV1({root:cfg.fixtureRoot});
 const frozen=JSON.parse(gunzipSync(await fs.readFile(root+'build/slice272-product-generation-v645-SHfF8N/workspace/laboratory-sources/cad2be2ea9cf5c5f723a662aafdff2f960e3ccef6d356f810d20dec187fd7c81.json.gz')));
 const runtime=createOfficialCurrentProductMatchRuntimeV6({legacyRuntime:createOfficialCurrentProductMatchRuntimeV1({dataset:fixture.dataset,state:structuredClone(frozen.authority.state)})});
 const builder=createOfficialArmyBuilderQueryPortV1({unitCompositionUpgradeDataBundle:createOfficialUnitCompositionUpgradeDataBundleV1({dataset:fixture.dataset})});
 const create=()=>{const lab=createPregameSceneLaboratoryV1({laboratoryId:'e116-retained-native-port',sourceState:parent,rulesRuntime:runtime,armyBuilderPort:builder});lab.restoreNativeActionBranch({receipt});return lab;};
 const lab=create(),beforeHash=hash(parent);let snapshots=0,reads=0,retainedActions=0;
 const child={...lab,captureComparisonSnapshot:r=>{snapshots++;return lab.captureComparisonSnapshot(r);},
  ...(lab.captureNativeTemporalInvariantView?{captureNativeTemporalInvariantView:r=>{reads++;return lab.captureNativeTemporalInvariantView(r);}}:{}),
  runScenarioBranch:r=>{assert.deepEqual(JSON.parse(r.argumentsJson),selected.action);retainedActions++;return receipt;}};
 const port=createPregameNativeTemporalPortsV1({child,query,actionAllowed:()=>true,assertTransition:assertJointTemporalTransitionV1,controlArguments:()=>({})});
 const started=performance.now(),result=await port.apply(null,selected,query);report.portElapsedMs=performance.now()-started;
 report.fullSnapshotCopies=snapshots;report.readonlyViews=reads;assert.equal(result.stateHash,receipt.branchStateHash);assert.equal(retainedActions,1);
 assert.equal(snapshots,0,'Concrete performance defect: read-only invariant path clones two complete states');
 assert.equal(reads,2);report.checks.push('actual shared Native port consumes two immutable views and zero full snapshot copies');
 const view=lab.captureNativeTemporalInvariantView(),next=lab.captureNativeTemporalInvariantView({base:{kind:'branch',branchStateHash:receipt.branchStateHash}});
 assert.deepEqual(view.state,parent);assert.deepEqual(next.state,successor);assert.strictEqual(view.state,lab.captureNativeTemporalInvariantView().state);
 assert.equal(hash(view.state),beforeHash);assert.equal(hash(next.state),receipt.branchStateHash);
 assert.throws(()=>{view.state.pieces[0].id='corrupt';},TypeError);assert.throws(()=>{next.state.board.terrain[0].id='corrupt';},TypeError);
 report.checks.push('source and restored branch equal exact saved snapshots; repeated views share deeply frozen state');
 assertTemporalTransition({parent:view.state,successor:next.state,query:{unitId:selected.pieceId},nativeAction:receipt.nativeAction,nativeEvents:receipt.nativeEvents});
 assert.deepEqual(result.nativeEvents,receipt.nativeEvents);assert.deepEqual(result.nativeAction,receipt.nativeAction);lab.proveMutationZero();
 report.checks.push('single/joint guards and exact Native action/events preserved without source mutation');
 const cold=create(),coldView=cold.captureNativeTemporalInvariantView({base:{kind:'branch',branchStateHash:receipt.branchStateHash}});
 assert.deepEqual(coldView.state,next.state);assert.equal(coldView.baseStateHash,next.baseStateHash);cold.proveMutationZero();
 report.checks.push('cold real Lab restored from retained Native receipt returns the identical read-only successor');
 report.pass=true;
}catch(e){report.pass=false;report.error=e.message;report.stack=e.stack?.split('\n').slice(0,5);process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
