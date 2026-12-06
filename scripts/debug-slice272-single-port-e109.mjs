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
const out=await fs.mkdtemp(root+'build/slice272-single-port-e109-');
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,originalWrites:0,singleUnitPriorCase:true};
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
  const old=(await read(original+'/artifacts/51443dc9f2b3627bb908b082931f22769e5fcc41daa1915e0d820cf906a7efb6.json')).value;
  const start=performance.now(),current=await lab.querySingleUnitTemporal(old.request);report.seconds=(performance.now()-start)/1000;await save('new-receipt',current);
  const execution=r=>({outcome:r.outcome,resultStatus:r.resultStatus,conditions:r.conditions,search:r.search,witness:r.witness,witnesses:r.witnesses,randomness:r.randomness,failures:r.failures,
    transitions:r.nativeTransitions.map(({nativeReceiptHash,...rest})=>rest)});
  assert.deepEqual(execution(current),execution(old.receipt),'Shared port extraction must preserve the retained single-unit query execution and witness exactly');
  report.checks.push('same frozen single-unit request preserves all action/state/event/witness/chance/search fields; only receipt identities excluded');
  assert.equal(hash(sourceState),sourceHash);lab.proveMutationZero();report.status='passed';report.originalEvidenceRef='51443dc9f2b3627bb908b082931f22769e5fcc41daa1915e0d820cf906a7efb6';
}catch(error){report.status='failed';report.error={message:error.message.slice(0,8000),detail:error.detail??null,stack:error.stack?.split('\n').slice(0,5)};process.exitCode=1;}
assert.deepEqual(await fs.readFile(original+'/workflow.json'),originalBytes);await save('result',report);console.log(JSON.stringify({out,...report}));
