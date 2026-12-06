// Isolated diagnosis of E7Jbhw's real SIGABRT. Restores saved Native receipts;
// no model call, production checkpoint change, or successful-prefix replay.
import fs from 'node:fs/promises';
import path from 'node:path';
import {gunzipSync} from 'node:zlib';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createPregameSceneLaboratoryV1} from '../packages/roster-strategist/pregame-scene-laboratory-v1.mjs';
import {createOfficialCurrentProductMatchRuntimeV1} from '../packages/product-composition/official-current-product-match-runtime-v1.mjs';
import {createOfficialCurrentProductMatchRuntimeV6} from '../packages/product-composition/official-current-product-match-runtime-v6.mjs';
import {createOfficialUnitCompositionUpgradeDataBundleV1} from '../packages/source-data/official-unit-composition-upgrade-data-bundle-v1.mjs';
import {createOfficialArmyBuilderQueryPortV1} from '../packages/roster-strategist/army-builder-query-port-v1.mjs';
import {loadOfficialDevelopmentTrancheSourceLockFixtureV1} from './support/official-development-tranche-source-lock-fixture-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const run=path.join(root,'build/slice272-product-generation-v645-E7Jbhw');
const artifacts=path.join(run,'workspace/decision-workflows/decision-7a110025-576b-4df8-985a-a34bf3b23226/artifacts');
const out=await fs.mkdtemp(path.join(root,'build/slice272-temporal-memory-c12-'));
const read=async ref=>JSON.parse(await fs.readFile(path.join(artifacts,ref+'.json'),'utf8'));
const started=performance.now();let steps=0,queries=0,maxHeap=0,stopForMemory=false;
let collectionChecks=0,maxRetainedHeap=0;
const calls={};
const report=(stage,extra={})=>{const m=process.memoryUsage();maxHeap=Math.max(maxHeap,m.heapUsed);
  console.log(JSON.stringify({stage,seconds:(performance.now()-started)/1000,heapMiB:m.heapUsed/2**20,
    rssMiB:m.rss/2**20,steps,queries,...extra}));};
const checkMemory=()=>{
  const before=process.memoryUsage().heapUsed;
  if(before<=512*2**20)return;
  // A pre-GC allocation peak does not demonstrate retained-state growth.
  // Diagnostic only: production must not depend on forced collection.
  if(typeof globalThis.gc!=='function')throw Error('DIAGNOSTIC_REQUIRES_EXPOSE_GC');
  globalThis.gc();collectionChecks++;
  const retained=process.memoryUsage().heapUsed;maxRetainedHeap=Math.max(maxRetainedHeap,retained);
  report('retained_heap_check',{beforeMiB:before/2**20,retainedMiB:retained/2**20,collectionChecks});
  if(retained>512*2**20){stopForMemory=true;
    throw Object.assign(Error('DIAGNOSTIC_RETAINED_MEMORY_THRESHOLD'),{code:'DIAGNOSTIC_RETAINED_MEMORY_THRESHOLD'});}
};
let result;
try{
  const input=await read('130e472b4fc94eea3fda98d785691e37e85621486a4167e3635e8055b6281061');
  let frozen,sourceFile;
  for(const name of await fs.readdir(path.join(run,'workspace/laboratory-sources'))){
    if(!name.endsWith('.json.gz'))continue;
    const candidate=JSON.parse(gunzipSync(await fs.readFile(path.join(run,'workspace/laboratory-sources',name))));
    if(hash(candidate.authority.state)===input.scope.source){frozen=candidate;sourceFile=name;break;}
  }
  if(!frozen)throw Error('EXACT_FROZEN_SOURCE_MISSING');
  report('source_loaded',{sourceFile,sourceHash:input.scope.source});
  const config=JSON.parse(await fs.readFile(path.join(root,'build/ticket-23-three-arm-performance-baseline-20261010-v1/common-v79-plan-recovery-config.private.json'),'utf8'));
  const fixture=await loadOfficialDevelopmentTrancheSourceLockFixtureV1({root:config.fixtureRoot});
  const native=createOfficialCurrentProductMatchRuntimeV6({legacyRuntime:createOfficialCurrentProductMatchRuntimeV1({
    dataset:fixture.dataset,state:structuredClone(frozen.authority.state)})});
  const runtime={...native};
  for(const key of ['enumerate','instantiate','apply','query']){
    const value=native[key];if(typeof value!=='function')continue;
    runtime[key]=(...args)=>{checkMemory();calls[key]=(calls[key]??0)+1;
      if(calls[key]<=3||calls[key]%50===0)report('native_'+key,{count:calls[key]});
      return value.apply(native,args);};
  }
  const lab=createPregameSceneLaboratoryV1({laboratoryId:'c12-temporal-memory',sourceState:frozen.authority.state,
    rulesRuntime:runtime,armyBuilderPort:createOfficialArmyBuilderQueryPortV1({unitCompositionUpgradeDataBundle:
      createOfficialUnitCompositionUpgradeDataBundleV1({dataset:fixture.dataset})}),
    observeQueryDiagnostic:event=>{queries++;report('query_diagnostic',{event});checkMemory();},
    onTemporalStep:step=>{steps++;report('native_step',{actionType:step.nativeAction?.actionType,
      stateHash:step.stateHash,round:step.round,phase:step.phase});checkMemory();}});
  const init=(await read('000dd407024d245cb1637b62c2b16d9fce7774adecdea4083f5db6a24aaf467e')).value;
  lab.restoreHypotheticalBranch({receipt:init.receipt,spec:init.request.spec});
  const resolved=(await read('81b4a19b33ef68291106cb03a8b13ede77c33e2c17e839f022a3bd9fdfb920b2')).value;
  lab.restoreNativeActionBranch({receipt:resolved.receipt,base:resolved.request.base});
  report('saved_prefix_restored',{nativePrefixReplayed:0,baseStateHash:resolved.receipt.branchStateHash});
  const args={...input.inputs.request.value.args,queryId:'c12-memory-probe',
    base:{kind:'branch',branchStateHash:resolved.receipt.branchStateHash}};
  await fs.writeFile(path.join(out,'request.json'),JSON.stringify({args,originalInputRef:'130e472b4fc94eea3fda98d785691e37e85621486a4167e3635e8055b6281061',
    diagnosticGuardMiB:512,originalSearchBoundsUnchanged:true},null,2));
  const receipt=await lab.querySingleUnitTemporal(args);
  await fs.writeFile(path.join(out,'receipt.json'),JSON.stringify(receipt));
  result={status:stopForMemory?'diagnostic_threshold_observed':receipt.outcome,search:receipt.search,
    witness:receipt.witness,failures:receipt.failures,sourceUnchanged:hash(frozen.authority.state)===input.scope.source};
}catch(error){result={status:'failed',code:error.code??error.message,detail:error.detail??null};process.exitCode=1;}
result={...result,steps,queries,calls,maxObservedHeapMiB:maxHeap/2**20,elapsedSeconds:(performance.now()-started)/1000,
  collectionChecks,maxRetainedHeapMiB:maxRetainedHeap/2**20,
  diagnosticGuardNotProductionPolicy:true,providerCalls:0,productionWrites:0,liveRoomsCreated:0,trainingTruth:false};
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(result,null,2));
console.log(JSON.stringify({stage:'finished',out,status:result.status,code:result.code,search:result.search,
  witnessFound:Boolean(result.witness),failureCount:result.failures?.length,steps,queries,calls,
  elapsedSeconds:result.elapsedSeconds,maxObservedHeapMiB:result.maxObservedHeapMiB,
  collectionChecks,maxRetainedHeapMiB:result.maxRetainedHeapMiB,providerCalls:0,productionWrites:0}));
