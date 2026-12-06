// Fault injection at the REAL workflow/file-store boundary, never original B.
// Native Builder prepares legal transitions once; pass the first output path
// on GREEN to reuse those exact inputs without rerunning successful preparation.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterDecisionWorkflowV1} from '../packages/roster-strategist/roster-decision-workflow-v1.mjs';
import {createRosterDecisionWorkflowStoreV1} from '../packages/roster-planning-workspace/roster-decision-workflow-store-v1.mjs';
import {createRosterWorkflowDraftV1,applyRosterWorkflowDraftV1,ROSTER_WORKFLOW_DRAFT_MUTATION_SCHEMA_V1} from '../packages/roster-strategist/roster-workflow-draft-v1.mjs';
import {createOfficialArmyBuilderQueryPortV1} from '../packages/roster-strategist/army-builder-query-port-v1.mjs';
import {createOfficialUnitCompositionUpgradeDataBundleV1} from '../packages/source-data/official-unit-composition-upgrade-data-bundle-v1.mjs';
import {loadOfficialDevelopmentTrancheSourceLockFixtureV1} from './support/official-development-tranche-source-lock-fixture-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const output=await fs.mkdtemp(path.join(root,'build/slice272-convergence-c06-commit-'));
const report={status:'running',providerCalls:0,nativeGameActions:0,productionWrites:0,builderCalls:0,checks:[]};
async function prepare(){
  if(process.argv[2]){
    const previous=path.resolve(process.argv[2]);
    if(!previous.startsWith(path.join(root,'build/slice272-convergence-c06-commit-')))throw Error('C06_PREPARED_PATH_INVALID');
    return JSON.parse(await fs.readFile(path.join(previous,'prepared.json'),'utf8'));
  }
  const original=JSON.parse(await fs.readFile(path.join(root,'docs/handoffs/2026-10-24-roster-plan-optimization/evidence/current-draft-r23.json'),'utf8'));
  const initial=createRosterWorkflowDraftV1({candidateInput:original.candidateInput,plan:original.plan,mode:'editable'});
  const config=JSON.parse(await fs.readFile(path.join(root,'build/ticket-23-three-arm-performance-baseline-20261010-v1/common-v79-plan-recovery-config.private.json'),'utf8'));
  const {dataset}=await loadOfficialDevelopmentTrancheSourceLockFixtureV1({root:config.fixtureRoot});
  const native=createOfficialArmyBuilderQueryPortV1({unitCompositionUpgradeDataBundle:createOfficialUnitCompositionUpgradeDataBundleV1({dataset})});
  const builderPort={evaluateRosterCandidate:c=>{report.builderCalls++;return native.evaluateRosterCandidate(c);}};
  const base={unitsToUpsert:[],unitIdsToRemove:[],tacticalCardRecordKeys:null,rosterBranchSelection:null,rosterCandidateSelection:null,
    plan:Object.fromEntries(Object.keys(ROSTER_WORKFLOW_DRAFT_MUTATION_SCHEMA_V1.properties.plan.properties).map(k=>[k,null])),retainedSectionReasons:[]};
  const planOnly=structuredClone(base);planOnly.plan.publicSummaryText=initial.plan.publicSummaryText+' [C06持久化测试输入，非新策略]';
  const fixed={...structuredClone(initial),mode:'fixed'};
  const fixedTransition=applyRosterWorkflowDraftV1({draft:fixed,expectedRevision:0,mutation:planOnly,
    publicReason:'C06 injection: fixed army, editable Plan.',builderPort});
  assert.equal(fixedTransition.applied,true);assert.equal(fixedTransition.receipt.armyChanged,false);
  assert.deepEqual(fixedTransition.draft.candidateInput,fixed.candidateInput);
  for(const section of ['scoreRoute','componentPurposes','deploymentConcept','opponentHypotheses','counterResponses','invalidationTriggers'])
    assert.deepEqual(fixedTransition.draft.plan[section],fixed.plan[section],section+' retained exactly');
  const mutation=structuredClone(planOnly),unit=initial.candidateInput.units.find(u=>u.unitInstanceId==='goliath-1');
  assert.ok(unit.upgrades.length,'real fixture must contain the selected upgrade');
  mutation.unitsToUpsert=[{unitInstanceId:unit.unitInstanceId,recordKey:unit.recordKey,compositionKind:unit.compositionKind,upgradeSelections:[]}];
  mutation.plan.componentPurposeEdits={upsert:[],remove:initial.plan.componentPurposes
    .filter(p=>p.componentKind==='upgrade'&&p.instanceId===unit.unitInstanceId)
    .map(({componentKind,recordKey,instanceId})=>({componentKind,recordKey,instanceId}))};
  assert.throws(()=>applyRosterWorkflowDraftV1({draft:fixed,expectedRevision:0,mutation,publicReason:'C06 fixed-army rejection injection',builderPort}),
    e=>e.code==='ROSTER_WORKFLOW_FIXED_ARMY_MUTATION_FORBIDDEN');
  const joint=applyRosterWorkflowDraftV1({draft:initial,expectedRevision:0,mutation,
    publicReason:'C06 injection: explicitly remove one upgrade and revise Plan together; not a strategic recommendation.',builderPort});
  assert.equal(joint.applied,true);assert.equal(joint.receipt.armyChanged,true);
  assert.equal(joint.draft.revision,1);assert.equal(joint.draft.rosterRevision,1);
  assert.equal(joint.draft.plan.planVersion,initial.plan.planVersion+1);
  assert.deepEqual(initial.candidateInput,original.candidateInput);
  const prepared={initial,joint,fixedTransition,mutation,preparationChecks:['Native legal editable joint transition','fixed army rejects same roster edit but accepts Plan edit','untouched strategic sections preserved'],
    historicalFixtureNotNewGeneration:true};
  await fs.writeFile(path.join(output,'prepared.json'),JSON.stringify(prepared,null,2)+'\n');
  return prepared;
}
let injectedAuthors=0;
async function setup(name,prepared){
  const disk=createRosterDecisionWorkflowStoreV1({directory:path.join(output,name)});let fault=null,readFault=null;
  const store={...disk,load:async()=>{
    if(readFault==='unreadable')throw Object.assign(Error('C06_INJECTED_READ_FAILURE'),{code:'EIO'});
    const state=await disk.load();
    return readFault==='changed'?{...state,unexpectedWriter:true}:state;
  },save:async state=>{
    const mode=fault;
    if(state.draftRevision===1&&mode){fault=null;
      if(mode.startsWith('after'))await disk.save(state);
      if(mode.endsWith('-unreadable'))readFault='unreadable';
      if(mode.endsWith('-changed'))readFault='changed';
      throw Object.assign(Error('C06_INJECTED_'+mode),{code:mode==='before'?'ENOSPC':'EIO'});
    }
    return disk.save(state);
  }};
  const execute=async()=>{injectedAuthors++;return {kind:'proposal',value:{injectedPersistenceTest:true},conditions:['Explicit injection, no Provider or strategic proof']};};
  const make=()=>createRosterDecisionWorkflowV1({store,execute});
  const workflow=await make(),draft=prepared.initial;
  const scope={army:hash(draft.candidateInput),plan:draft.plan.planHash,rules:'c06-frozen-rules',map:'c06-frozen-map',source:'c06-isolated-source'};
  await workflow.dispatch({type:'initialize',scope});
  await workflow.dispatch({type:'commit_draft',expectedRevision:null,draft,scope});
  await workflow.dispatch({type:'enqueue',work:[{id:'writer',role:'roster_workflow_strategy_decision',draftRevision:0,bindings:scope,inputs:{}}]});
  await workflow.dispatch({type:'run_ready',concurrency:1});
  const command={type:'commit_draft',expectedRevision:0,draft:prepared.joint.draft,receipt:prepared.joint.receipt,workId:'writer',
    scope:{...scope,army:hash(prepared.joint.draft.candidateInput),plan:prepared.joint.draft.plan.planHash,source:'c06-joint-source'}};
  return {workflow,disk,make,command,setFault:value=>{fault=value;},clearReadFault:()=>{readFault=null;}};
}
try{
  const prepared=await prepare();report.preparationChecks=prepared.preparationChecks;
  const before=await setup('before-write',prepared),snapshot=await before.disk.load();
  before.setFault('before');
  await assert.rejects(()=>before.workflow.dispatch(before.command));
  const observed=await before.workflow.inspect();
  assert.equal(observed.draftRevision,0,'failed durable commit must not expose the new joint draft in memory');
  assert.equal(observed.draftRef,snapshot.draftRef);
  assert.deepEqual(observed.scope,snapshot.scope);
  assert.deepEqual(await before.disk.load(),snapshot);
  assert.equal(observed.work.find(w=>w.id==='writer').draftOutcomeRef,undefined);
  const committed=await before.workflow.dispatch(before.command);
  assert.equal(committed.revision,1,'same-session retry must not inherit a poisoned save queue');
  assert.deepEqual(await before.disk.get(committed.draftRef),prepared.joint.draft);
  report.checks.push('before-write failure preserves old complete state; same-session retry publishes both halves');
  const afterFirst=await before.disk.load(),again=await before.workflow.dispatch(before.command);
  assert.equal(again.alreadyCommitted,true);assert.deepEqual(await before.disk.load(),afterFirst);
  const cold=await before.make(),coldAgain=await cold.dispatch(before.command);
  assert.equal(coldAgain.alreadyCommitted,true);assert.deepEqual(await before.disk.load(),afterFirst);
  report.checks.push('exact retry is idempotent in same and cold instances, no duplicate event');
  const changed=structuredClone(before.command);changed.draft.plan.publicSummaryText+=' different';
  await assert.rejects(()=>cold.dispatch(changed));
  assert.deepEqual(await before.disk.load(),afterFirst);
  report.checks.push('same revision with different content is not an idempotent retry');
  const after=await setup('after-write',prepared);after.setFault('after');
  const reconciled=await after.workflow.dispatch(after.command);
  assert.equal(reconciled.reconciledAfterSaveError,true);
  assert.equal((await after.workflow.inspect()).draftRef,(await after.disk.load()).draftRef);
  assert.deepEqual(await after.disk.get(reconciled.draftRef),prepared.joint.draft);
  report.checks.push('lost write acknowledgement reconciles complete durable commit without reapplying mutation');
  for(const mode of ['before-unreadable','after-unreadable','after-changed']){
    const uncertain=await setup(mode,prepared);uncertain.setFault(mode);
    await assert.rejects(()=>uncertain.workflow.dispatch(uncertain.command),e=>e.code==='ROSTER_WORKFLOW_DRAFT_COMMIT_OUTCOME_UNKNOWN');
    assert.equal((await uncertain.workflow.inspect()).draftCommitRecovery.status,'outcome_unknown');
    const calls=injectedAuthors;
    await assert.rejects(()=>uncertain.workflow.dispatch({type:'run_ready'}),e=>e.code==='ROSTER_WORKFLOW_DRAFT_COMMIT_OUTCOME_UNKNOWN');
    assert.equal(injectedAuthors,calls,'uncertain commit cannot dispatch another author/tool');
    await assert.rejects(()=>uncertain.workflow.dispatch(uncertain.command),e=>e.code==='ROSTER_WORKFLOW_DRAFT_COMMIT_OUTCOME_UNKNOWN');
    uncertain.clearReadFault();
    const resolved=await uncertain.workflow.dispatch(uncertain.command);
    assert.equal(resolved.revision,1);
    if(mode.startsWith('after'))assert.equal(resolved.alreadyCommitted,true);
    assert.deepEqual(await uncertain.disk.get(resolved.draftRef),prepared.joint.draft);
    assert.equal((await uncertain.workflow.inspect()).draftCommitRecovery,undefined);
    assert.equal((await uncertain.disk.load()).events.filter(e=>e.type==='draft_committed'&&e.revision===1).length,1);
  }
  report.checks.push('unreadable or unexpected durable checkpoint fences execution; exact retry reconciles without duplicate commit');
  const fixed=await setup('fixed-plan-only',{...prepared,initial:{...prepared.initial,mode:'fixed'},joint:prepared.fixedTransition});
  const fixedCommit=await fixed.workflow.dispatch(fixed.command),fixedSaved=await fixed.disk.get(fixedCommit.draftRef);
  assert.deepEqual(fixedSaved,prepared.fixedTransition.draft);
  assert.deepEqual(fixedSaved.candidateInput,prepared.initial.candidateInput);
  assert.notEqual(fixedSaved.plan.planHash,prepared.initial.plan.planHash);
  report.checks.push('fixed army retains the exact roster while committing the allowed complete Plan revision');
  report.status='passed';report.committedDraftRef=committed.draftRef;
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,detail:error.detail};process.exitCode=1;}
report.injectedAuthors=injectedAuthors;
await fs.writeFile(path.join(output,'result.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({output,...report}));
