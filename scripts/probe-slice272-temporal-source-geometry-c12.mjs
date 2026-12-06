// Isolated Native check of the real model's geometry-aware parameter reply.
// Restore immutable successful prefixes; never import this result into the
// product workflow, replay prefix actions, call a Provider or start a room.
import fs from 'node:fs/promises';
import path from 'node:path';
import {gunzipSync} from 'node:zlib';
import {isDeepStrictEqual} from 'node:util';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createPregameSceneLaboratoryV1} from '../packages/roster-strategist/pregame-scene-laboratory-v1.mjs';
import {createOfficialCurrentProductMatchRuntimeV1} from '../packages/product-composition/official-current-product-match-runtime-v1.mjs';
import {createOfficialCurrentProductMatchRuntimeV6} from '../packages/product-composition/official-current-product-match-runtime-v6.mjs';
import {createOfficialUnitCompositionUpgradeDataBundleV1} from '../packages/source-data/official-unit-composition-upgrade-data-bundle-v1.mjs';
import {createOfficialArmyBuilderQueryPortV1} from '../packages/roster-strategist/army-builder-query-port-v1.mjs';
import {loadOfficialDevelopmentTrancheSourceLockFixtureV1} from './support/official-development-tranche-source-lock-fixture-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),run=path.join(root,'build/slice272-product-generation-v645-E7Jbhw');
const artifacts=path.join(run,'workspace/decision-workflows/decision-7a110025-576b-4df8-985a-a34bf3b23226/artifacts');
const proof=path.join(root,'build/slice272-parameter-input-live-c12-cK7nzj');
const out=await fs.mkdtemp(path.join(root,'build/slice272-temporal-source-geometry-c12-'));
const read=async ref=>JSON.parse(await fs.readFile(path.join(artifacts,ref+'.json'),'utf8'));
const started=performance.now();let steps=0,queries=0;
const log=(stage,extra={})=>console.log(JSON.stringify({stage,out,seconds:(performance.now()-started)/1000,steps,queries,...extra}));
let final;
try{
  const input=await read('c3ed4e51f3482542b60ed61ace0513344e3750725d983c759165e70da97a863b');
  const model=JSON.parse(await fs.readFile(path.join(proof,'result.json'),'utf8'));
  if(model.status!=='returned'||model.result.value.failedWorkOrders.length)throw Error('SAVED_PARAMETER_COMPILATION_REQUIRED');
  const order=model.result.value.workOrders[0],step=order.steps.find(s=>s.stepId==='step-arrival');
  if(step?.operation!=='bounded_unit_temporal')throw Error('SAVED_TEMPORAL_STEP_REQUIRED');
  const args=JSON.parse(step.argumentsJson),original=input.inputs.request.value.args;
  for(const key of Object.keys(original).filter(k=>k!=='formationIntent'))
    if(!isDeepStrictEqual(args[key],original[key]))throw Error('ISOLATED_SCOPE_CHANGED:'+key);
  const first=(await read('0056720e61a4218703597addf6f512c7533bef6f54b044e076f3fd9736c2ab9a')).value;
  if(first.stateRef.stateHash!==input.inputs.binding0.value.stateHash)throw Error('EXACT_PARENT_REQUIRED');
  delete args.stateRef;
  args.base={kind:'branch',branchStateHash:first.stateRef.stateHash};args.queryId='c12-geometry-aware-native-probe';
  let frozen,sourceFile;
  for(const file of await fs.readdir(path.join(run,'workspace/laboratory-sources'))){
    if(!file.endsWith('.json.gz'))continue;
    const candidate=JSON.parse(gunzipSync(await fs.readFile(path.join(run,'workspace/laboratory-sources',file))));
    if(hash(candidate.authority.state)===input.scope.source){frozen=candidate;sourceFile=file;break;}
  }
  if(!frozen)throw Error('EXACT_FROZEN_SOURCE_MISSING');
  log('source_loaded',{sourceFile,sourceHash:input.scope.source});
  const config=JSON.parse(await fs.readFile(path.join(root,'build/ticket-23-three-arm-performance-baseline-20261010-v1/common-v79-plan-recovery-config.private.json'),'utf8'));
  const fixture=await loadOfficialDevelopmentTrancheSourceLockFixtureV1({root:config.fixtureRoot});
  const runtime=createOfficialCurrentProductMatchRuntimeV6({legacyRuntime:createOfficialCurrentProductMatchRuntimeV1({
    dataset:fixture.dataset,state:structuredClone(frozen.authority.state)})});
  const lab=createPregameSceneLaboratoryV1({laboratoryId:'c12-geometry-aware-native-probe',sourceState:frozen.authority.state,
    rulesRuntime:runtime,armyBuilderPort:createOfficialArmyBuilderQueryPortV1({unitCompositionUpgradeDataBundle:
      createOfficialUnitCompositionUpgradeDataBundleV1({dataset:fixture.dataset})}),
    observeQueryDiagnostic:event=>{queries++;log('query_diagnostic',{event});},
    onTemporalStep:step=>{steps++;log('native_step',{actionType:step.nativeAction?.actionType,stateHash:step.stateHash,
      round:step.round,phase:step.phase});}});
  const init=(await read('000dd407024d245cb1637b62c2b16d9fce7774adecdea4083f5db6a24aaf467e')).value;
  const resolved=(await read('81b4a19b33ef68291106cb03a8b13ede77c33e2c17e839f022a3bd9fdfb920b2')).value;
  lab.restoreHypotheticalBranch({receipt:init.receipt,spec:init.request.spec});
  lab.restoreNativeActionBranch({receipt:resolved.receipt,base:resolved.request.base});
  lab.restoreNativeActionBranch({receipt:first.receipt,base:first.request.base});
  await fs.writeFile(path.join(out,'request.json'),JSON.stringify({args,sourceInputRef:'c3ed4e51f3482542b60ed61ace0513344e3750725d983c759165e70da97a863b',
    modelProofDirectory:path.relative(root,proof),modelReplyRef:model.result.value.originalReplyRef,
    originalSearchBoundsUnchanged:true,geometrySelectedBySavedModel:true,successfulPrefixReplayed:0,isolatedNotProduction:true},null,2));
  log('saved_prefix_restored',{parentStateHash:first.stateRef.stateHash,formationIntent:args.formationIntent});
  const receipt=await lab.querySingleUnitTemporal(args);
  await fs.writeFile(path.join(out,'receipt.json'),JSON.stringify(receipt));
  final={status:'returned',outcome:receipt.outcome,search:receipt.search,witnessCount:receipt.witnesses.length,
    randomness:receipt.randomness,failures:receipt.failures,sourceUnchanged:hash(frozen.authority.state)===input.scope.source};
}catch(error){final={status:'failed',code:error.code??error.message,detail:error.detail??null};process.exitCode=1;}
final={...final,steps,queries,elapsedSeconds:(performance.now()-started)/1000,providerCalls:0,productionWrites:0,
  liveRoomsCreated:0,successfulPrefixReplayed:0,trainingTruth:false,productionAdoptionProven:false};
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(final,null,2));log('finished',final);
