// Fresh B event936: explicit second Factory incorrectly rejected before Native.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import * as edits from '../packages/roster-strategist/roster-workflow-candidate-context-v1.mjs';
import {createRosterWorkflowLaboratoryExecutorV1} from '../packages/roster-strategist/roster-workflow-laboratory-v1.mjs';
import {createOfficialArmyBuilderQueryPortV1} from '../packages/roster-strategist/army-builder-query-port-v1.mjs';
import {createOfficialUnitCompositionUpgradeDataBundleV1} from '../packages/source-data/official-unit-composition-upgrade-data-bundle-v1.mjs';
import {loadOfficialDevelopmentTrancheSourceLockFixtureV1} from './support/official-development-tranche-source-lock-fixture-v1.mjs';
const [root,fixtureRoot]=process.argv.slice(2),bytes=await fs.readFile(path.join(root,'workflow.json')),state=JSON.parse(bytes);
const load=ref=>fs.readFile(path.join(root,'artifacts',ref+'.json'),'utf8').then(JSON.parse);
const work=state.work.findLast(w=>w.status==='needs_model_choice'&&w.repairGeneration===3);
const failed=await load(work.resultRef),savedInput=await load(work.inputRef),{candidateInput,candidateEdits}=failed.value.request;
assert.equal(failed.value.code,'ROSTER_WORKFLOW_CANDIDATE_CARD_ADD_INVALID');
assert.equal(failed.value.detail,'tactical_cards:factory');
const checks=[],observations={};let nativeAudits=0;
const failedFrom=process.argv.indexOf('--failed-from');
const selected=failedFrom<0?null:new Set(JSON.parse(await fs.readFile(process.argv[failedFrom+1],'utf8')).checks.filter(c=>!c.pass).map(c=>c.name));
const removalOnly=process.argv.includes('--removal-only');
async function check(name,fn){if(removalOnly&&name!=='explicit_card_copy_removal_preserves_multiplicity'||selected&&!selected.has(name))return;try{await fn();checks.push({name,pass:true});}catch(e){checks.push({name,pass:false,message:e.message,code:e.code});}}
await check('actual_second_factory_passes_delta_and_same_native_builder',async()=>{
  const projected=edits.projectRosterCandidateEditsV1(candidateInput,candidateEdits);
  assert.deepEqual(projected.tacticalCardRecordKeys,[...candidateInput.tacticalCardRecordKeys,...candidateEdits.tacticalCardEdits.add]);
  assert.equal(projected.tacticalCardRecordKeys.filter(k=>k==='tactical_cards:factory').length,2);
  const source=await loadOfficialDevelopmentTrancheSourceLockFixtureV1({root:fixtureRoot});
  const port=createOfficialArmyBuilderQueryPortV1({unitCompositionUpgradeDataBundle:createOfficialUnitCompositionUpgradeDataBundleV1({dataset:source.dataset})});
  const direct=port.evaluateRosterCandidate(projected);nativeAudits++;
  const memory=new Map();
  const executor=createRosterWorkflowLaboratoryExecutorV1({laboratory:{labDescriptor:()=>({sourceStateHash:state.scope.source})},
    store:{load:async()=>({scope:state.scope,work:[],events:[]}),get:async ref=>memory.has(ref)?memory.get(ref):load(ref),
      put:async value=>{const ref='offline-card-'+memory.size;memory.set(ref,structuredClone(value));return ref;}},
    builderPort:{evaluateRosterCandidate:input=>{nativeAudits++;return port.evaluateRosterCandidate(input);}},
    getCandidateInput:()=>{throw Error('No fallback to formal empty draft');}});
  const result=await executor.execute(savedInput,{operationState:{},checkpointOperation:async()=>{}});
  assert.deepEqual(result.value.request.candidateInput,projected);
  assert.deepEqual(result.value.receipt,direct);
  observations.native={status:direct.status,summary:direct.summary,rulesErrorCode:direct.rulesErrorCode};
});
await check('explicit_card_copy_removal_preserves_multiplicity',()=>{
  const repeated=edits.projectRosterCandidateEditsV1(candidateInput,{tacticalCardEdits:{add:['tactical_cards:factory','tactical_cards:factory']}});
  assert.equal(repeated.tacticalCardRecordKeys.filter(k=>k==='tactical_cards:factory').length,3);
  const removed=edits.projectRosterCandidateEditsV1(repeated,{tacticalCardEdits:{remove:['tactical_cards:factory','tactical_cards:factory']}});
  // Removals consume the first matching copy; remaining list order is retained,
  // not silently reordered to make the original positions look identical.
  assert.deepEqual(removed.units,candidateInput.units);
  assert.deepEqual([...removed.tacticalCardRecordKeys].sort(),[...candidateInput.tacticalCardRecordKeys].sort());
  assert.throws(()=>edits.projectRosterCandidateEditsV1(candidateInput,{tacticalCardEdits:{remove:['tactical_cards:factory','tactical_cards:factory']}}),/CARD_REMOVE_INVALID/);
});
await check('one_post_fix_recovery_requires_same_undispatched_saved_request',()=>{
  assert.equal(typeof edits.projectRosterCandidateMultiplicityRecoveryV1,'function');
  const args={work,failedResult:failed,savedInput};
  assert.equal(edits.projectRosterCandidateMultiplicityRecoveryV1(args)?.engineeringChangeId,'candidate_card_multiplicity_v1');
  assert.equal(edits.projectRosterCandidateMultiplicityRecoveryV1({...args,failedResult:{...failed,value:{...failed.value,executed:true}}}),null);
  assert.equal(edits.projectRosterCandidateMultiplicityRecoveryV1({...args,work:{...work,repairGeneration:2}}),null);
  const changed=structuredClone(savedInput);changed.inputs.request.value.args.candidateEdits.unitsToUpsert=[];
  assert.equal(edits.projectRosterCandidateMultiplicityRecoveryV1({...args,savedInput:changed}),null);
});
assert.deepEqual(await fs.readFile(path.join(root,'workflow.json')),bytes);
const report={status:checks.every(c=>c.pass)?'passed':'failed',checks,observations,nativeAudits,providerCalls:0,productionWrites:0};
const out=await fs.mkdtemp(path.resolve('build/slice272-card-multiplicity-c12-'));
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({out,...report}));process.exitCode=report.status==='passed'?0:1;
