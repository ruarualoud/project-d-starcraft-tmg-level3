// Recalculate the two ACTUAL B requests after the effective-HP fix. Restore
// existing geometry, never replay successful actions or change original files.
import fs from 'node:fs/promises';import {gunzipSync} from 'node:zlib';import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createPregameSceneLaboratoryV1} from '../packages/roster-strategist/pregame-scene-laboratory-v1.mjs';
import {createOfficialCurrentProductMatchRuntimeV1} from '../packages/product-composition/official-current-product-match-runtime-v1.mjs';
import {createOfficialCurrentProductMatchRuntimeV6} from '../packages/product-composition/official-current-product-match-runtime-v6.mjs';
import {createOfficialUnitCompositionUpgradeDataBundleV1} from '../packages/source-data/official-unit-composition-upgrade-data-bundle-v1.mjs';
import {createOfficialArmyBuilderQueryPortV1} from '../packages/roster-strategist/army-builder-query-port-v1.mjs';
import {loadOfficialDevelopmentTrancheSourceLockFixtureV1} from './support/official-development-tranche-source-lock-fixture-v1.mjs';
const root=process.cwd(),run=root+'/build/slice272-product-generation-v645-UqljZ4';
const dir=run+'/workspace/decision-workflows/decision-a171b8e1-b2f6-480d-a74b-20cd9ea86ef7';
const bytes=await fs.readFile(dir+'/workflow.json','utf8'),workflow=JSON.parse(bytes);
const get=async ref=>JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const out=await fs.mkdtemp(root+'/build/slice272-repaired-probability-c12-');
const report={providerCalls:0,productionWrites:0,trainingTruth:false,formalPlanAccepted:false,measurements:[]};
try{
  const baselineRef='3bece9446b6baf3adb7f8a23373a5f06d0ebd44cab80fa2607b03d41fb7547e5',
    pairedRef='76eca150cf714c73f62efc91e79b0ee41c2a2411c7abc36b7e61abac0c36556e';
  const baseline=(await get(baselineRef)).value,paired=(await get(pairedRef)).value;
  const candidate=await get('fcfdc9a466c4931041a5c04c879c5863d2f776f118497d360d50591d320752af');
  const sources=new Map();
  for(const file of await fs.readdir(run+'/workspace/laboratory-sources'))if(file.endsWith('.json.gz')){
    const source=JSON.parse(gunzipSync(await fs.readFile(run+'/workspace/laboratory-sources/'+file)));
    sources.set(hash(source.authority.state),source.authority);
  }
  const {fixtureRoot}=JSON.parse(await fs.readFile(root+'/build/ticket-23-three-arm-performance-baseline-20261010-v1/common-v79-plan-recovery-config.private.json','utf8'));
  const fixture=await loadOfficialDevelopmentTrancheSourceLockFixtureV1({root:fixtureRoot});
  const builder=createOfficialArmyBuilderQueryPortV1({unitCompositionUpgradeDataBundle:createOfficialUnitCompositionUpgradeDataBundleV1({dataset:fixture.dataset})});
  const makeLab=d=>{const authority=sources.get(d.sourceStateHash);assert(authority);
    return createPregameSceneLaboratoryV1({laboratoryId:d.laboratoryId,sourceRoomRef:d.sourceRoomRef,
      sourceState:authority.state,matchBinding:authority.matchBinding,armyBuilderPort:builder,
      rulesRuntime:createOfficialCurrentProductMatchRuntimeV6({legacyRuntime:createOfficialCurrentProductMatchRuntimeV1({dataset:fixture.dataset,state:structuredClone(authority.state)})})});};
  const reference=makeLab(baseline.receipt),alternative=makeLab(paired.receipt),saved=new Map();
  const toolIds=new Set(workflow.work.filter(w=>w.role==='roster_workflow_tool').map(w=>w.id));
  for(const e of workflow.events.filter(e=>e.type==='result_saved'&&toolIds.has(e.workId))){
    const v=(await get(e.resultRef)).value;
    if(v?.contextRef==null&&v.receipt?.branchStateHash&&v.receipt.sourceStateHash===baseline.receipt.sourceStateHash)saved.set(v.receipt.branchStateHash,v);
  }
  const restored=new Set();
  async function restore(h){if(restored.has(h))return;const v=saved.get(h);assert(v,'Missing saved branch');
    if(v.request.base?.kind==='branch')await restore(v.request.base.branchStateHash);
    if(v.operation==='formation_scene')reference.restoreFormationSelectionBranch({receipt:v.receipt,base:v.request.base});
    else if(v.operation==='native_action')reference.restoreNativeActionBranch({receipt:v.receipt,base:v.request.base});
    else if(v.operation==='project_scene')reference.restoreProjectedScenarioBranch({receipt:v.receipt,base:v.request.base});
    else reference.restoreHypotheticalBranch({receipt:v.receipt,spec:v.request.spec,base:v.request.base});restored.add(h);
  }
  await restore(baseline.request.base.branchStateHash);
  alternative.restoreProjectedScenarioBranch({receipt:candidate.receipt.sceneProjectionReceipt,base:{kind:'source'}});
  for(const [arm,lab,old,oldResultRef] of [['Laser Targeting Systems',reference,baseline,baselineRef],['Kinetic Foam',alternative,paired,pairedRef]]){
    const started=performance.now(),receipt=await lab.queryProbability(structuredClone(old.request));
    assert.equal(receipt.resultStatus,'ok',receipt.unknownReason);
    await fs.writeFile(out+'/'+(arm==='Kinetic Foam'?'foam':'laser')+'-receipt.json',JSON.stringify(receipt,null,2));
    report.measurements.push({arm,oldResultRef,queryImplementationVersion:receipt.queryImplementationVersion,
      elapsedMs:Math.round(performance.now()-started),oldOutcomes:old.receipt.estimate.outcomes,
      newOutcomes:receipt.estimate.outcomes,sampleCount:receipt.estimate.sampleCount??receipt.estimate.samples,
      assumptions:receipt.estimate.assumptions,uncertainty:receipt.estimate.uncertainty,receiptHash:receipt.receiptHash});
    console.log(JSON.stringify({phase:'measured',arm,elapsedMs:report.measurements.at(-1).elapsedMs}));
  }
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);
  report.status='completed';report.boundary='Real Native recalculation in restored private scenes, not product author adoption or live match history; does not establish overall upgrade superiority.';
}catch(error){report.status='failed';report.error=error.stack;process.exitCode=1;}
await fs.writeFile(out+'/report.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,status:report.status,error:report.error??null}));
