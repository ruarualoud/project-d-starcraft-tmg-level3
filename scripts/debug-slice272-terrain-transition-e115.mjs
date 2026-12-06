import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {gunzipSync,gzipSync} from 'node:zlib';
import {isDeepStrictEqual} from 'node:util';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createPregameSceneLaboratoryV1} from '../packages/roster-strategist/pregame-scene-laboratory-v1.mjs';
import {assertJointTemporalTransitionV1} from '../packages/roster-strategist/pregame-joint-temporal-v1.mjs';
import {compilePregameNativeChanceOutcomeV1} from '../packages/roster-strategist/pregame-native-chance-input-v1.mjs';
import {initiativeRollOffDistributionV1} from '../packages/rule-atoms/initiative-roll-off-kernel-v1.mjs';
import {createOfficialCurrentProductMatchRuntimeV1} from '../packages/product-composition/official-current-product-match-runtime-v1.mjs';
import {createOfficialCurrentProductMatchRuntimeV6} from '../packages/product-composition/official-current-product-match-runtime-v6.mjs';
import {createOfficialUnitCompositionUpgradeDataBundleV1} from '../packages/source-data/official-unit-composition-upgrade-data-bundle-v1.mjs';
import {createOfficialArmyBuilderQueryPortV1} from '../packages/roster-strategist/army-builder-query-port-v1.mjs';
import {loadOfficialDevelopmentTrancheSourceLockFixtureV1} from './support/official-development-tranche-source-lock-fixture-v1.mjs';
const root=new URL('../',import.meta.url).pathname;
const original=root+'build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3';
const out=process.argv[2]||await fs.mkdtemp(root+'build/slice272-terrain-e115-');
const read=async p=>JSON.parse(await fs.readFile(p,'utf8'));
const artifact=async ref=>(await read(original+'/artifacts/'+ref+'.json')).value;
const save=async(n,v)=>fs.writeFile(out+'/'+n+'.json',JSON.stringify(v,null,2));
const report={status:'running',providerCalls:0,originalWrites:0,steps:[]};
console.log(JSON.stringify({out}));
try{
const value=await artifact('87cedbb023a81abcf912a6742febe94f5d3804ca239e034f0594f7e5bde51f8b');
const receipt=value.receipt,failure=receipt.failures[0];
const target=receipt.observations[failure.selected.formationEvidenceIndex].receipt.baseStateHash;
const byHash=new Map(receipt.nativeTransitions.map(t=>[t.stateHash,t]));
const path=[];let cursor=target;while(cursor!==receipt.baseStateHash){const t=byHash.get(cursor);assert.ok(t,'missing predecessor '+cursor);path.unshift(t);cursor=t.parentStateHash;assert.ok(path.length<100);}
await save('path',{source:receipt.baseStateHash,target,selected:failure.selected,query:value.request,path});
const cfg=await read(root+'build/ticket-23-three-arm-performance-baseline-20261010-v1/common-v79-plan-recovery-config.private.json');
const fixture=await loadOfficialDevelopmentTrancheSourceLockFixtureV1({root:cfg.fixtureRoot});
const saved=JSON.parse(gunzipSync(await fs.readFile(root+'build/slice272-product-generation-v645-SHfF8N/workspace/laboratory-sources/cad2be2ea9cf5c5f723a662aafdff2f960e3ccef6d356f810d20dec187fd7c81.json.gz')));
const runtime=createOfficialCurrentProductMatchRuntimeV6({legacyRuntime:createOfficialCurrentProductMatchRuntimeV1({dataset:fixture.dataset,state:structuredClone(saved.authority.state)})});
const builder=createOfficialArmyBuilderQueryPortV1({unitCompositionUpgradeDataBundle:createOfficialUnitCompositionUpgradeDataBundleV1({dataset:fixture.dataset})});
const binding={schema:'pregame_native_runtime_context_v1',liveRoomBinding:false,rulesRuntimeBinding:{runtimeId:runtime.descriptor.runtimeId,runtimeVersion:runtime.descriptor.runtimeVersion,runtimeHash:runtime.descriptor.runtimeHash}};
let state,start=0;
try{const ck=await read(out+'/checkpoint.json');state=JSON.parse(gunzipSync(await fs.readFile(out+'/checkpoint-state.json.gz')));assert.equal(hash(state),ck.stateHash);start=ck.next;report.steps=ck.steps;}catch(e){if(e.code!=='ENOENT')throw e;}
if(!state){const lab=createPregameSceneLaboratoryV1({laboratoryId:'e115-initial',sourceState:saved.authority.state,rulesRuntime:runtime,armyBuilderPort:builder});
const init=await artifact('edd37161fa2c500fe514b5b52f31b9b2fb8cee0bd3834164c46fd877bba47d84');lab.restoreHypotheticalBranch({receipt:init.receipt,spec:init.request.spec});
const mission=await artifact('40e666ba6f0754d72757f16c7d795921edbe7ff07d60cb0862d6c6cddaaef6c8');lab.restoreNativeActionBranch({receipt:mission.receipt,base:mission.request.base});
const choose=await artifact('2b8431463ef0235fd9861a9b74a3b6fd84e3359a2c8ae4442404173cd6c628a4');lab.restoreNativeActionBranch({receipt:choose.receipt,base:choose.request.base});
state=lab.captureComparisonSnapshot({base:{kind:'branch',branchStateHash:receipt.baseStateHash}}).state;assert.equal(hash(state),receipt.baseStateHash);}
for(let i=start;i<path.length;i++){
const t=path[i];assert.equal(hash(state),t.parentStateHash);let outcome={};
if(t.nativeAction.chance){const condition=failure.conditions.find(c=>JSON.parse(c.chancePointId)[0]===t.parentStateHash);assert.ok(condition);const distribution=initiativeRollOffDistributionV1(t.nativeAction.chance);const branch=distribution.branches.find(b=>b.winnerSideKey===condition.winnerSideKey);assert.ok(branch);outcome=compilePregameNativeChanceOutcomeV1({chanceReveals:branch.representativeRolls},t.nativeAction.chance);}
const started=performance.now();const applied=runtime.apply(structuredClone(state),t.nativeAction,{matchBinding:binding,...outcome});
assert.equal(hash(applied.state),t.stateHash,'Native replay differs at '+i);assert.deepEqual(applied.events||[],t.nativeEvents);
state=applied.state;report.steps.push({index:i+1,actionType:t.nativeAction.actionType,stateHash:t.stateHash,milliseconds:performance.now()-started});
await fs.writeFile(out+'/checkpoint-state.json.gz',gzipSync(JSON.stringify(state)));await save('checkpoint',{next:i+1,stateHash:t.stateHash,steps:report.steps});console.log(JSON.stringify(report.steps.at(-1)));
}
assert.equal(hash(state),target);const parent=state;
const lab=createPregameSceneLaboratoryV1({laboratoryId:'e115-failed-action',sourceState:parent,rulesRuntime:runtime,armyBuilderPort:builder,matchBinding:binding});
const native=lab.runScenarioBranch({branchId:'e115-exact-failed-action',seatKey:failure.selected.sideKey,spec:{kind:'native_action'},argumentsJson:JSON.stringify(failure.selected.action)});
const successor=lab.captureComparisonSnapshot({base:{kind:'branch',branchStateHash:native.branchStateHash}}).state;
await save('native-receipt',native);await fs.writeFile(out+'/successor-state.json.gz',gzipSync(JSON.stringify(successor)));
const diff=[];for(const k of ['terrain','accessPoints'])if(!isDeepStrictEqual(parent.board?.[k],successor.board?.[k]))diff.push({field:k,before:parent.board?.[k],after:successor.board?.[k]});
await save('terrain-difference',{diff,nativeAction:native.nativeAction,nativeEvents:native.nativeEvents});
try{assertJointTemporalTransitionV1({parent,successor,query:value.request});report.guard='accepted';}catch(e){report.guard={code:e.code??e.message,detail:e.detail??null};}
report.status='diagnosed';report.pathLength=path.length;report.parentHash=target;report.successorHash=native.branchStateHash;report.changedFields=diff.map(d=>d.field);report.nativeEvents=native.nativeEvents;
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack};}
await save('result',report);console.log(JSON.stringify({out,status:report.status,guard:report.guard,error:report.error,changedFields:report.changedFields,nativeEvents:report.nativeEvents}));if(report.status==='failed')process.exitCode=1;
