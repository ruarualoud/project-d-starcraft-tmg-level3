import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {gunzipSync,gzipSync} from 'node:zlib';
import {performance} from 'node:perf_hooks';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createPregameSceneLaboratoryV1} from '../packages/roster-strategist/pregame-scene-laboratory-v1.mjs';
import {createStarcraftTmgSnapshotSceneQueryServiceV1} from '../packages/online-agent-session/scene-query-service-v1.mjs';
import {createOfficialCurrentProductMatchRuntimeV1} from '../packages/product-composition/official-current-product-match-runtime-v1.mjs';
import {createOfficialCurrentProductMatchRuntimeV6} from '../packages/product-composition/official-current-product-match-runtime-v6.mjs';
import {createOfficialUnitCompositionUpgradeDataBundleV1} from '../packages/source-data/official-unit-composition-upgrade-data-bundle-v1.mjs';
import {createOfficialArmyBuilderQueryPortV1} from '../packages/roster-strategist/army-builder-query-port-v1.mjs';
import {loadOfficialDevelopmentTrancheSourceLockFixtureV1} from './support/official-development-tranche-source-lock-fixture-v1.mjs';
const root=new URL('../',import.meta.url).pathname,out=await fs.mkdtemp(root+'build/slice272-scene-snapshot-e120-');
const baselineArg=process.argv.find(a=>a.startsWith('--baseline='));
const resumeArg=process.argv.find(a=>a.startsWith('--resume='));
const read=async f=>JSON.parse(await fs.readFile(f,'utf8')),copy=structuredClone;
const report={status:'running',checks:[],providerCalls:0,nativeActionReplays:0,originalWrites:0};
const save=()=>fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
const mark=async label=>{report.checks.push(label);await save();console.log(label);};
try{
 const base=root+'build/slice272-terrain-e115-eOgOzM',receipt=await read(base+'/native-receipt.json');
 const parent=JSON.parse(gunzipSync(await fs.readFile(base+'/checkpoint-state.json.gz')));
 const cfg=await read(root+'build/ticket-23-three-arm-performance-baseline-20261010-v1/common-v79-plan-recovery-config.private.json');
 const fixture=await loadOfficialDevelopmentTrancheSourceLockFixtureV1({root:cfg.fixtureRoot});
 const frozen=JSON.parse(gunzipSync(await fs.readFile(root+'build/slice272-product-generation-v645-SHfF8N/workspace/laboratory-sources/cad2be2ea9cf5c5f723a662aafdff2f960e3ccef6d356f810d20dec187fd7c81.json.gz')));
 const runtime=createOfficialCurrentProductMatchRuntimeV6({legacyRuntime:createOfficialCurrentProductMatchRuntimeV1({dataset:fixture.dataset,state:copy(frozen.authority.state)})});
 const builder=createOfficialArmyBuilderQueryPortV1({unitCompositionUpgradeDataBundle:createOfficialUnitCompositionUpgradeDataBundleV1({dataset:fixture.dataset})});
 const make=()=>{const lab=createPregameSceneLaboratoryV1({laboratoryId:'e120-snapshot-ownership',sourceState:parent,rulesRuntime:runtime,armyBuilderPort:builder,maximumCachedSceneServices:2});lab.restoreNativeActionBranch({receipt});return lab;};
 const lab=make(),branch={kind:'branch',branchStateHash:receipt.branchStateHash};
 const retained=new Set([lab.captureNativeTemporalInvariantView().state,lab.captureNativeTemporalInvariantView({base:branch}).state]);
 let fullSnapshotCopies=0,copiedBytes=0;const initialHash=hash(parent);let records=[];const start=performance.now();
 if(resumeArg){
  const from=resumeArg.slice('--resume='.length),prior=await read(from+'/result.json');
  assert.equal(prior.fullSnapshotCopies,0);assert.ok(prior.checks.includes('same-source-and-retained-branch-two-seats-zero-redundant-full-state-copies'));
  records=JSON.parse(gunzipSync(await fs.readFile(from+'/native-outputs.json.gz')));
  Object.assign(report,{checks:copy(prior.checks),totalMs:prior.totalMs,timings:prior.timings,fullSnapshotCopies:0,copiedBytes:0,reusedCompletedQueryEvidence:from});
 }else{
 globalThis.structuredClone=(value,...rest)=>{if(retained.has(value)){fullSnapshotCopies++;copiedBytes+=Buffer.byteLength(JSON.stringify(value));}return copy(value,...rest);};
 try{for(const [source,baseRef]of [['source',undefined],['branch',branch]])for(const seatKey of ['player1','player2']){
  const t=performance.now();const menu=lab.describeQueryContext({base:baseRef,seatKey});
  const control=await lab.querySpatial({base:baseRef,seatKey,queryId:'e120-'+source+'-'+seatKey,queryKind:'mission_marker_control',argumentsJson:JSON.stringify({markerIds:['mission-marker-1'],unitIds:[]})});
  records.push({source,seatKey,menu,control});(report.timings??=[]).push({source,seatKey,ms:performance.now()-t});
 }}finally{globalThis.structuredClone=copy;}
 report.totalMs=performance.now()-start;report.fullSnapshotCopies=fullSnapshotCopies;report.copiedBytes=copiedBytes;
 await fs.writeFile(out+'/native-outputs.json.gz',gzipSync(JSON.stringify(records)));
 assert.equal(fullSnapshotCopies,0,'Same deeply frozen Native states are copied for each seat');
 await mark('same-source-and-retained-branch-two-seats-zero-redundant-full-state-copies');
 }
 if(!baselineArg)throw Error('GREEN requires exact RED baseline; do not invent expected Native outputs');
 const baseline=baselineArg.slice('--baseline='.length),old=JSON.parse(gunzipSync(await fs.readFile(baseline+'/native-outputs.json.gz')));
 assert.deepEqual(JSON.parse(JSON.stringify(records)),old);report.baseline=baseline;report.baselineMetrics=await read(baseline+'/result.json');
 assert.equal(hash(parent),initialHash);lab.proveMutationZero();
 await mark('all-four-product-menus-and-native-control-receipts-identical-to-red-baseline');
 const cold=make();const last=records.at(-1);const menu=cold.describeQueryContext({base:branch,seatKey:last.seatKey});
 const control=await cold.querySpatial({base:branch,seatKey:last.seatKey,queryId:'e120-branch-player2',queryKind:'mission_marker_control',argumentsJson:JSON.stringify({markerIds:['mission-marker-1'],unitIds:[]})});
 assert.deepEqual(JSON.parse(JSON.stringify({menu,control})),{menu:last.menu,control:last.control});cold.proveMutationZero();
 await mark('cold-native-branch-restore-preserves-exact-menu-and-control');
 const scope={kind:'pregame_reference',sourceStateHash:initialHash,baseStateHash:initialHash};let enumerated;
 const capturing={...runtime,enumerate:(s,opts)=>{enumerated=s;return runtime.enumerate(s,opts);}};
 const immutable=lab.captureNativeTemporalInvariantView().state;
 createStarcraftTmgSnapshotSceneQueryServiceV1({state:immutable,rulesRuntime:capturing,seatKey:'player1',sceneScope:scope});
 assert.strictEqual(enumerated,immutable);assert.throws(()=>{enumerated.pieces[0].id='invalid';},TypeError);
 const mutable=copy(parent);createStarcraftTmgSnapshotSceneQueryServiceV1({state:mutable,rulesRuntime:capturing,seatKey:'player1',sceneScope:scope});
 assert.notStrictEqual(enumerated,mutable);const id=enumerated.pieces[0].id;mutable.pieces[0].id='caller-mutation';assert.equal(enumerated.pieces[0].id,id);
 const shallow=Object.freeze(copy(parent));createStarcraftTmgSnapshotSceneQueryServiceV1({state:shallow,rulesRuntime:capturing,seatKey:'player1',sceneScope:scope});
 assert.notStrictEqual(enumerated,shallow);shallow.pieces[0].id='nested-mutation';assert.equal(enumerated.pieces[0].id,id);
 assert.throws(()=>createStarcraftTmgSnapshotSceneQueryServiceV1({state:immutable,rulesRuntime:capturing,seatKey:'player1',sceneScope:{...scope,baseStateHash:'0'.repeat(64)}}),/SCENE_QUERY_IMMUTABLE_SOURCE_REQUIRED/);
 await mark('borrow-only-proven-deep-frozen-json-mutable-and-shallow-caller-states-stay-isolated-hash-rejection-preserved');
 report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message.slice(0,2000),stack:error.stack?.split('\n').slice(0,6)};process.exitCode=1;}finally{globalThis.structuredClone=copy;}
await save();console.log(JSON.stringify({out,...report}));
