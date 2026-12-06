// Concrete C e4247 product failure: transport-invalid input was passed into
// the Native scene validator while preparing its repair, before any model call.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';
import {createRosterDecisionWorkflowStoreV1 as createStore} from '../packages/roster-planning-workspace/roster-decision-workflow-store-v1.mjs';
import {createRosterDecisionWorkspaceRunV1 as createRun} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import {createPregameSceneLaboratoryV1 as createLab} from '../packages/roster-strategist/pregame-scene-laboratory-v1.mjs';
import {loadOfficialDevelopmentTrancheSourceLockFixtureV1 as loadSource} from './support/official-development-tranche-source-lock-fixture-v1.mjs';
import {createOfficialUnitCompositionUpgradeDataBundleV1 as createBundle} from '../packages/source-data/official-unit-composition-upgrade-data-bundle-v1.mjs';
import {createOfficialArmyBuilderQueryPortV1 as createBuilder} from '../packages/roster-strategist/army-builder-query-port-v1.mjs';
import {createOfficialCurrentProductMatchRuntimeV1 as runtimeV1} from '../packages/product-composition/official-current-product-match-runtime-v1.mjs';
import {createOfficialCurrentProductMatchRuntimeV6 as runtimeV6} from '../packages/product-composition/official-current-product-match-runtime-v6.mjs';
const root=path.resolve(import.meta.dirname,'..');
const runRoot=root+'/build/slice272-product-generation-v645-4NftZx';
const source=runRoot+'/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2';
const sourceStore=createStore({directory:source});
const before=await fs.readFile(source+'/workflow.json'),state=JSON.parse(before);
const work=state.work.find(w=>w.id==='review-resolution:r14:map_and_arrival:method:1dcf206e49852b7e:order-repair0:order0:first-round-init');
assert.equal(work.status,'needs_model_choice');
const failure=await sourceStore.get(work.resultRef);
const out=await fs.mkdtemp(root+'/build/slice272-repair-layer-e8-');
const report={status:'running',checks:[],providerCalls:0,nativeTransitions:0,productionWrites:0,
  originalWorkId:work.id,originalResultRef:work.resultRef,trainingTruth:false,
  boundary:'actual Run repair routing -> role input -> cold recovery; isolated failed work, not entire Plan or arrival'};
let stopped=true,inspections=0,captured;
try{
  const environment=JSON.parse(await fs.readFile(runRoot+'/product-environment.json','utf8'));
  const envelope=JSON.parse(gunzipSync(await fs.readFile(runRoot+'/workspace/laboratory-sources/24d5cd1fe987230c476514b2ae39a6489b664c980a9709610226ed01a8715f79.json.gz')));
  const frozen=await loadSource({root:environment.fixtureRoot});
  const builder=createBuilder({unitCompositionUpgradeDataBundle:createBundle({dataset:frozen.dataset})});
  const runtime=runtimeV6({legacyRuntime:runtimeV1({dataset:frozen.dataset,state:structuredClone(envelope.authority.state)})});
  const lab=createLab({laboratoryId:'e8-actual-source',sourceState:envelope.authority.state,rulesRuntime:runtime,armyBuilderPort:builder});
  const laboratory={...lab,inspectScenarioInput:request=>{inspections++;return lab.inspectScenarioInput(request);}};
  assert.equal(lab.labDescriptor().sourceStateHash,state.scope.source);
  const local=createStore({directory:out+'/workflow'});
  // Read immutable originals through the real verified store; writes only go
  // into this new directory. No copied or fabricated Rules receipts.
  const store={...local,get:async ref=>{try{return await local.get(ref);}catch(e){if(e.code!=='ENOENT')throw e;return sourceStore.get(ref);}}};
  const needed=new Set(Object.values(work.inputs).filter(x=>x.source==='evidence').map(x=>x.id));
  for(const e of state.evidence)if(e.id.startsWith('tool-attempt:'+work.id+':'))needed.add(e.id);
  const fixture={...structuredClone(state),work:[structuredClone(work)],events:[],reads:[],
    evidence:state.evidence.filter(e=>needed.has(e.id)),draftRef:null,acceptanceGranted:false};
  await store.save(fixture);
  const create=()=>createRun({workflowStore:store,laboratory,builderPort:builder,scope:state.scope,
    sessionId:'e8-engineering-only',shouldStopReadQuery:()=>stopped,
    deliberation:{deliberate:()=>{report.providerCalls++;assert.fail('live Provider forbidden');}},
    onRequest:async request=>{captured=request;throw Error('E8_REQUEST_CAPTURED');},
    onTool:()=>{report.nativeTransitions++;assert.fail('no new Native execution authorized');}});
  const run=await create();
  await run.advance({concurrency:1});
  assert.equal(inspections,0,'transport failure must not enter Native scene validation');
  let current=await run.inspect();
  const repair=current.work.find(w=>w.id===work.id+':input-repair');
  assert.equal(repair?.status,'ready');assert.equal(repair.repairOf,work.id);
  assert.deepEqual(repair.inputs.task.value.failure,failure.value);
  assert.deepEqual(current.work.find(w=>w.id===work.id).failureHistory,work.failureHistory);
  assert.equal(current.work.find(w=>w.id===work.id).attempt,work.attempt);
  report.checks.push('actual Run.advance creates the bounded repair with exact failure and unchanged attempt/history');
  const cold=await create();await cold.advance({concurrency:1});
  current=await cold.inspect();
  assert.equal(current.work.filter(w=>w.repairOf===work.id).length,1);
  assert.equal(current.work.find(w=>w.id===work.id).resultRef,work.resultRef);
  assert.equal(current.acceptanceGranted,false);
  report.checks.push('cold Run preserves exactly one successor; no tool replay, draft or release');
  // Valid lower-layer requests still use the original Native validator. These
  // calls inspect inputs only; they do not create a scene or execute a move.
  assert.ok(cold.projectToolRepair({operation:'scenario',nativeSuccess:false,
    request:{spec:{kind:'hypothetical_geometry',preservePositions:true,placements:[]}}})==null);
  assert.equal(inspections,1);
  assert.throws(()=>cold.projectToolRepair({operation:'scenario',nativeSuccess:false,
    request:failure.value.request}),/PREGAME_LAB_BASE_INVALID/);
  assert.equal(inspections,2,'unclassified errors are not swallowed or relabelled');
  report.checks.push('Native validation still receives its own inputs; unclassified failure still surfaces');
  stopped=false;await cold.advance({concurrency:1});
  assert.ok(captured,'actual product role must reach its request boundary');
  await fs.writeFile(out+'/request.json',JSON.stringify(captured,null,2));
  const sent=JSON.stringify(captured);
  assert.ok(sent.includes('ROSTER_WORKFLOW_STATE_REF_INVALID'));
  assert.ok(sent.includes('not_dispatched'));
  assert.ok(sent.includes('branchIdRef'));
  assert.ok(sent.includes('roster_workflow_state_ref_v1'));
  const after=await cold.inspect();
  assert.equal(after.work.find(w=>w.id===repair.id).failure?.code,'E8_REQUEST_CAPTURED');
  assert.equal(after.work.find(w=>w.id===work.id).resultRef,work.resultRef);
  assert.equal(report.providerCalls,0);assert.equal(report.nativeTransitions,0);
  report.checks.push('actual role request carries original error/arguments and source repair contract; captured before Provider');
  lab.proveMutationZero();report.status='passed';
}catch(error){report.status='failed';report.error={code:error.code,message:error.message,stack:error.stack?.split('\n').slice(0,9)};process.exitCode=1;}
assert.deepEqual(await fs.readFile(source+'/workflow.json'),before);
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
console.log(JSON.stringify({out,...report}));
