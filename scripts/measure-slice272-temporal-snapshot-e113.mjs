import fs from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {performance} from 'node:perf_hooks';
import {createPregameSceneLaboratoryV1} from '../packages/roster-strategist/pregame-scene-laboratory-v1.mjs';
import {createOfficialCurrentProductMatchRuntimeV1} from '../packages/product-composition/official-current-product-match-runtime-v1.mjs';
import {createOfficialCurrentProductMatchRuntimeV6} from '../packages/product-composition/official-current-product-match-runtime-v6.mjs';
import {createOfficialUnitCompositionUpgradeDataBundleV1} from '../packages/source-data/official-unit-composition-upgrade-data-bundle-v1.mjs';
import {createOfficialArmyBuilderQueryPortV1} from '../packages/roster-strategist/army-builder-query-port-v1.mjs';
import {loadOfficialDevelopmentTrancheSourceLockFixtureV1} from './support/official-development-tranche-source-lock-fixture-v1.mjs';
const root=new URL('../',import.meta.url).pathname;
const config=JSON.parse(await fs.readFile(root+'build/ticket-23-three-arm-performance-baseline-20261010-v1/common-v79-plan-recovery-config.private.json','utf8'));
const fixture=await loadOfficialDevelopmentTrancheSourceLockFixtureV1({root:config.fixtureRoot});
const saved=JSON.parse(gunzipSync(await fs.readFile(root+'build/slice272-product-generation-v645-SHfF8N/workspace/laboratory-sources/cad2be2ea9cf5c5f723a662aafdff2f960e3ccef6d356f810d20dec187fd7c81.json.gz')));
const sourceState=saved.authority.state;
const builder=createOfficialArmyBuilderQueryPortV1({unitCompositionUpgradeDataBundle:createOfficialUnitCompositionUpgradeDataBundleV1({dataset:fixture.dataset})});
const runtime=createOfficialCurrentProductMatchRuntimeV6({legacyRuntime:createOfficialCurrentProductMatchRuntimeV1({dataset:fixture.dataset,state:structuredClone(sourceState)})});
const lab=createPregameSceneLaboratoryV1({laboratoryId:'e113-snapshot-cost-observation',sourceState,rulesRuntime:runtime,armyBuilderPort:builder});
const times=[];let snapshot;for(let n=0;n<5;n++){const start=performance.now();snapshot=lab.captureComparisonSnapshot({});times.push(performance.now()-start);}
const sorted=[...times].sort((a,b)=>a-b);
const report={kind:'single_component_measurement_not_full_query_benchmark',concurrentNativeProcess:37760,
 sourceStateBytes:Buffer.byteLength(JSON.stringify(sourceState)),sourceHash:snapshot.sourceStateHash,
 captureComparisonSnapshotMs:times,medianMs:sorted[2],totalMs:times.reduce((a,b)=>a+b,0),
 hypothetical398CaptureSeconds:sorted[2]*398/1000,extrapolation:'199 transitions times two captures; not a measured full-query fraction',
 nativeTransitionsRequested:0,providerCalls:0,productionWrites:0};
await fs.writeFile(root+'build/e113-temporal-snapshot-cost.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
