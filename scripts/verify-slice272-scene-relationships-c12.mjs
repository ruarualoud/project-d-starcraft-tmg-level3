// Actual85–111: statically valid Raptor layouts did not meet the experiment's
// eight-inch/unengaged conditions. Exercise the SAME Native spatial query,
// restoring saved branches without replaying actions or invoking a Provider.
import fs from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createPregameSceneLaboratoryV1} from '../packages/roster-strategist/pregame-scene-laboratory-v1.mjs';
import {createOfficialCurrentProductMatchRuntimeV1} from '../packages/product-composition/official-current-product-match-runtime-v1.mjs';
import {createOfficialCurrentProductMatchRuntimeV6} from '../packages/product-composition/official-current-product-match-runtime-v6.mjs';
import {createOfficialArmyBuilderQueryPortV1} from '../packages/roster-strategist/army-builder-query-port-v1.mjs';
import {createOfficialUnitCompositionUpgradeDataBundleV1} from '../packages/source-data/official-unit-composition-upgrade-data-bundle-v1.mjs';
import {loadOfficialDevelopmentTrancheSourceLockFixtureV1} from './support/official-development-tranche-source-lock-fixture-v1.mjs';
const root=process.cwd(),run=root+'/build/slice272-native-design-owner-c12-FgFdWQ';
const directory=run+'/workspace/decision-workflows/native-design-owner-c12';
const out=await fs.mkdtemp(root+'/build/slice272-scene-relationships-c12-');
const report={providerCalls:0,nativeActionsReplayed:0,originalWrites:0,checks:[]};
const read=p=>fs.readFile(p,'utf8').then(JSON.parse);
try{
  const original=await fs.readFile(directory+'/workflow.json','utf8'),workflow=JSON.parse(original);
  let authority;
  for(const file of await fs.readdir(run+'/workspace/laboratory-sources')){
    if(!file.endsWith('.json.gz'))continue;
    const saved=JSON.parse(gunzipSync(await fs.readFile(run+'/workspace/laboratory-sources/'+file)));
    if(hash(saved.authority.state)===workflow.scope.source){authority=saved.authority;break;}
  }
  assert(authority,'exact frozen source required');
  const sourceHash=hash(authority.state),records=new Map();
  // A corrected work.resultRef points at its later result. Restore this actual
  // intermediate receipt by its immutable identity, not by today's work head.
  const originalScene=(await read(directory+'/artifacts/a49af4db7d21e79a3a6ca37c5ce605c910b44701ec19070bcba5b292bbf1834b.json')).value;
  assert.equal(originalScene.receipt.sourceStateHash,sourceHash);
  records.set(originalScene.receipt.branchStateHash,originalScene);
  for(const work of workflow.work.filter(w=>w.role==='roster_workflow_tool'&&w.resultRef)){
    const value=(await read(directory+'/artifacts/'+work.resultRef+'.json')).value;
    const receipt=value?.receipt;
    if(receipt?.sourceStateHash===sourceHash&&receipt.branchStateHash&&!records.has(receipt.branchStateHash))
      records.set(receipt.branchStateHash,value);
  }
  const config=await read(root+'/build/ticket-23-three-arm-performance-baseline-20261010-v1/common-v79-plan-recovery-config.private.json');
  const fixture=await loadOfficialDevelopmentTrancheSourceLockFixtureV1({root:config.fixtureRoot});
  const lab=createPregameSceneLaboratoryV1({laboratoryId:'ticket27-s271-roster-workspace-lab',
    sourceRoomRef:{roomId:'ticket27-slice-271-roster-workspace-isolated-lab',stateRevision:0},
    sourceState:authority.state,matchBinding:authority.matchBinding,
    armyBuilderPort:createOfficialArmyBuilderQueryPortV1({unitCompositionUpgradeDataBundle:createOfficialUnitCompositionUpgradeDataBundleV1({dataset:fixture.dataset})}),
    rulesRuntime:createOfficialCurrentProductMatchRuntimeV6({legacyRuntime:createOfficialCurrentProductMatchRuntimeV1({dataset:fixture.dataset,state:structuredClone(authority.state)})})});
  const restored=new Set([sourceHash]);
  function restore(id){
    if(restored.has(id))return;
    const value=records.get(id);assert(value,'saved scene required: '+id);
    const receipt=value.receipt;restore(receipt.parentStateHash);
    const base=receipt.parentStateHash===sourceHash?undefined:{kind:'branch',branchStateHash:receipt.parentStateHash};
    if(receipt.branchKind==='native_action')lab.restoreNativeActionBranch({receipt,base});
    else if(receipt.formationSelection)lab.restoreFormationSelectionBranch({receipt,base});
    else if(receipt.sceneProjection)lab.restoreProjectedScenarioBranch({receipt,base});
    else lab.restoreHypotheticalBranch({receipt,base,spec:value.request.spec});
    restored.add(id);
  }
  const parent='572efb191cc751705b21ee09d302c7fe554b616bb399fea3e4a4d1a444b4cc76';
  restore(parent);const base={kind:'branch',branchStateHash:parent};
  const before=lab.captureSceneLayout({base});
  const constraints={baseEdgeDistances:[{unitId:'player2-raptor',targetUnitId:'marine-1',minimumMilliInches:8000,maximumMilliInches:8000}],unengagedUnitIds:['player2-raptor']};
  const input={unitId:'player2-raptor',anchorRegions:[{minimumXInches:32,maximumXInches:48,minimumYInches:8,maximumYInches:28,stepInches:1,preferredAnchor:{xInches:36,yInches:19.5}}],
    formationObjectives:[{kind:'compact',weight:3,targetIds:[]}],relationshipConstraints:constraints,
    maximumJointOptions:1,maximumJointEvaluations:128};
  let calls=0;
  async function query(args,id){calls++;const start=performance.now();const r=await lab.querySpatial({queryId:id,seatKey:'player2',base,queryKind:'space.solve_static_formation',argumentsJson:JSON.stringify(args)});
    report[id]={elapsedMs:Math.round(performance.now()-start),resultStatus:r.resultStatus,result:r.queryReceipt?.result,repair:r.queryReceipt?.repairContext};return r;}
  const result=await query(input,'actual_conditional_region');
  assert.equal(result.resultStatus,'ok','Native query must accept explicit distance/unengaged constraints instead of prose-only coordinates');
  const answer=result.queryReceipt.result;
  assert(answer.optionCount>0,'bounded real scene search must produce an eight-inch unengaged witness, not just a new schema');
  const option=answer.formationOptions[0],checks=option.relationshipAssessment;
  assert.equal(checks.passed,true);
  assert.equal(checks.baseEdgeDistances[0].distanceMilliInches,8000);
  assert.equal(checks.unengagedUnits[0].engaged,false);
  assert.equal(option.canonicalPlacement.modelPositions.length,18);
  assert.equal(answer.hostSelectedOption,false);assert.equal(answer.arrivalOrMovementLegalityProven,false);
  const anchor=option.anchor;assert(anchor.xInches>=32&&anchor.xInches<=48&&anchor.yInches>=8&&anchor.yInches<=28);
  report.checks.push('real18_model_witness_exact_native_edge_distance_unengaged_inside_requested_region');
  // Requery a returned exact anchor: it must remain exact, not be shifted to
  // rescue an incompatible constraint. The assertion is on every option.
  const exact=await query({...input,anchorRegions:undefined,anchors:[anchor]},'exact_anchor');
  assert.equal(exact.resultStatus,'ok');
  for(const candidate of exact.queryReceipt.result.formationOptions)assert.deepEqual(candidate.anchor,anchor);
  const impossible=await query({...input,anchorRegions:undefined,anchors:[anchor],relationshipConstraints:{...constraints,
    baseEdgeDistances:[{...constraints.baseEdgeDistances[0],minimumMilliInches:90000,maximumMilliInches:90000}]}},'incompatible_exact_constraint');
  assert.equal(impossible.resultStatus,'ok');assert.equal(impossible.queryReceipt.result.optionCount,0);
  assert.equal(impossible.queryReceipt.result.noLegalFormationProven,false);
  const invalid=await query({...input,relationshipConstraints:{...constraints,baseEdgeDistances:[{...constraints.baseEdgeDistances[0],targetUnitId:'missing-unit'}]}},'invalid_reference');
  assert.equal(invalid.resultStatus,'unknown');
  assert.deepEqual(lab.captureSceneLayout({base}),before);assert.equal(hash(authority.state),sourceHash);
  assert.equal(await fs.readFile(directory+'/workflow.json','utf8'),original);
  assert(lab.proveMutationZero().sourceStateHashUnchanged);
  report.checks.push('explicit_anchor_not_moved_incompatible_conditions_not_certified_unknown_target_rejected_originals_unchanged');
  report.realNativeQueries=calls;report.status='passed';
}catch(error){report.status='failed';report.failure=error.message;report.stack=error.stack;process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
console.log(JSON.stringify({out,status:report.status,checks:report.checks,failure:report.failure}));
