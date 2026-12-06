// Concrete regressions from the three failed evaluator calibrations. The
// Provider reply below is injected; this does NOT certify model judgments.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterLossResourceBudgetV1,verifyRosterLossResourceBudgetV1} from '../packages/roster-strategist/roster-plan-contracts-v1.mjs';
import {ROSTER_WORKFLOW_DRAFT_MUTATION_SCHEMA_V1} from '../packages/roster-strategist/roster-workflow-draft-v1.mjs';
import {validateStarcraftTmgProviderJsonSchemaValueV1 as validate} from '../packages/structured-generation/output-contract-registry-v1.mjs';
import {projectRosterParticipantSourceV2} from '../packages/roster-strategist/roster-participant-configuration-v1.mjs';
import {createRosterWorkflowReadRoleExecutorV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const run=path.join(root,'build/slice272-product-generation-v645-E7Jbhw');
const base=path.join(run,'workspace/decision-workflows/decision-7a110025-576b-4df8-985a-a34bf3b23226');
const out=await fs.mkdtemp(path.join(root,'build/slice272-evaluation-facts-c12-'));
const workflowBytes=await fs.readFile(path.join(base,'workflow.json')),state=JSON.parse(workflowBytes);
const read=async ref=>JSON.parse(await fs.readFile(path.join(base,'artifacts',ref+'.json'),'utf8'));
const original=await read('d6341f0120b7ff3c104ebbf82807d3c87fb31ea457bc43f0fb66f08d6f248b30');
const assignment=original.promptNodes.find(n=>n.kind==='workflow_role_assignment');
const originalBudget=original.promptNodes.find(n=>n.kind==='exact_read_results').results.find(r=>r.evidenceNumber===255).value;
const checks=[];
const remainingBudgetOnly=process.argv.includes('--remaining-budget-only');
async function check(name,fn){try{await fn();checks.push({name,status:'passed'});}catch(e){checks.push({name,status:'failed',reason:e.message});}}
await check('explicit_author_quantity_convention_survives_constructor_and_wire_schema',()=>{
  const value=createRosterLossResourceBudgetV1({...originalBudget,lossWindowConvention:'cumulative_through_window'});
  assert.equal(value.lossWindowConvention,'cumulative_through_window','Constructor silently drops an explicit author convention');
  assert.equal(verifyRosterLossResourceBudgetV1(value),true);
  assert.deepEqual(createRosterLossResourceBudgetV1(originalBudget),originalBudget,'Historical bytes/hash must not gain a guessed convention');
  assert.throws(()=>createRosterLossResourceBudgetV1({...originalBudget,lossWindowConvention:'guess_from_labels'}));
  const schema=ROSTER_WORKFLOW_DRAFT_MUTATION_SCHEMA_V1.properties.plan.properties.lossResourceBudget.anyOf[0];
  assert.equal(validate(schema,{lossBudgetStatus:'declared',plannedLossBudget:originalBudget.plannedLossBudget,
    lossWindowConvention:'cumulative_through_window'}).ok,true);
});
if(!remainingBudgetOnly)await check('participant_projection_preserves_exact_native_traits_and_absence',async()=>{
  const source=JSON.parse(gunzipSync(await fs.readFile(path.join(run,'workspace/laboratory-sources/af0b117b8c2659d9a2113971e7d98fd39a7d1c1f4f7ba67a911c67c4e2bbba72.json.gz'))));
  const snapshot={sourceStateHash:hash(source.authority.state),baseStateHash:hash(source.authority.state),state:source.authority.state};
  const selected=assignment.inputs.frozenParticipantSource.value.units;
  const referenceArmyRecipes=Object.fromEntries(['player1','player2'].map(side=>[side,{nativeCandidateInput:{units:selected.filter(u=>u.sideKey===side).map(u=>u.selection)}}]));
  const candidateInput=referenceArmyRecipes.player1.nativeCandidateInput;
  const projected=projectRosterParticipantSourceV2({candidateInput,referenceArmyRecipes,ownSide:'player1',snapshot});
  const native=snapshot.state.pieces.find(p=>p.id==='player2-raptor'),unit=projected.sceneUnits.find(p=>p.unitId===native.id);
  assert.deepEqual(unit.combatTags,native.combatTags,'Native tags were omitted while composition large was delivered');
  assert.equal(unit.sizeCharacteristic,native.sizeCharacteristic);
  assert.equal(unit.compositionKind,'large');
  assert.equal(unit.isStructure,native.isStructure);
  const missing=structuredClone(snapshot);delete missing.state.pieces.find(p=>p.id===native.id).combatTags;
  assert.equal(projectRosterParticipantSourceV2({candidateInput,referenceArmyRecipes,ownSide:'player1',snapshot:missing})
    .sceneUnits.find(p=>p.unitId===native.id).combatTags,null,'Absent traits must not become an empty/negative fact');
});
if(!remainingBudgetOnly)await check('actual_product_role_receives_typed_budget_basis_without_guessing',async()=>{
  const work=state.work.find(w=>w.id==='product:teach:r1:subject-v1');
  const memory=new Map(),store={load:async()=>structuredClone(state),get:async ref=>memory.has(ref)?structuredClone(memory.get(ref)):read(ref),
    put:async value=>{const ref=hash(value);memory.set(ref,structuredClone(value));return ref;}};
  let captured,calls=0;
  const execute=createRosterWorkflowReadRoleExecutorV1({store,sessionId:path.basename(out),onRequest:async r=>{captured=r;},
    deliberation:{deliberate:async r=>{calls++;const output={action:'finish',publicReason:'Injected transport probe, not a strategy evaluation.',reads:[],catalogueQueries:[],proposals:[]};
      return {output,receipt:{contextHash:r.contextHash,roundKind:r.roundKind,roundIndex:r.roundIndex,sessionId:r.sessionId,
        outputHash:hash(output),outputContractRef:r.responseFormat.outputContractRef,paidProviderCall:false}};}}});
  await execute({...assignment,evidenceDirectory:state.evidence},{operationState:{...structuredClone(work.operationState),pending:null,correction:null,consecutiveCorrections:0},
    checkpointOperation:async()=>{},readEvidence:async()=>{throw Error('UNEXPECTED_NEW_READ');}});
  const node=captured.promptNodes.find(n=>n.kind==='loss_budget_quantity_basis');
  assert.ok(node,'The actual role input lacks a source-owned quantity basis');
  const basis=node.sources.find(s=>s.evidenceNumber===255);
  assert.equal(basis.lossWindowConvention,'unspecified');
  assert.equal(basis.resolutionOwner,'plan_author');
  assert.equal(basis.groups[0].aggregateCap,null);
  assert.equal(basis.groups[0].arithmeticSupported,false);
  assert.equal(calls,1);
});
if(!remainingBudgetOnly)await check('declared_cumulative_and_disjoint_arithmetic_are_not_confused',async()=>{
  const {projectRosterLossBudgetBasisV1}=await import('../packages/roster-strategist/roster-loss-budget-basis-v1.mjs');
  const cumulative=projectRosterLossBudgetBasisV1({...originalBudget,lossWindowConvention:'cumulative_through_window'});
  const disjoint=projectRosterLossBudgetBasisV1({...originalBudget,lossWindowConvention:'disjoint_window_increment'});
  assert.equal(cumulative.groups[0].aggregateCap,18);
  assert.equal(disjoint.groups[0].aggregateCap,32);
  assert.equal(cumulative.strategicApproval,false);
  assert.equal(disjoint.strategicApproval,false);
});
assert.ok((await fs.readFile(path.join(base,'workflow.json'))).equals(workflowBytes));
const passed=checks.every(c=>c.status==='passed');
await fs.writeFile(path.join(out,'result.json'),JSON.stringify({status:passed?'passed':'failed',checks,
  remainingBudgetOnly,
  providerCalls:0,nativeActions:0,productionWrites:0,modelReplyInjected:true,strategyEvaluationProven:false},null,2));
console.log(JSON.stringify({status:passed?'passed':'failed',out,checks}));
if(!passed)process.exitCode=1;
