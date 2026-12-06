// Saved v999 Marine capability/current-menu confusion. No Native or Provider calls.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {projectRosterWorkflowReceiptViewV1,projectRosterCurrentReceiptReadViewV1} from '../packages/roster-strategist/roster-workflow-receipt-view-v1.mjs';
import {projectRosterExperimentSourceFactsV1} from '../packages/roster-strategist/roster-experiment-source-facts-v1.mjs';
import {projectRosterWorkflowReadContextV1} from '../packages/roster-strategist/roster-workflow-read-context-v1.mjs';

const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone;
const workflow=process.argv[2]??path.join(root,'build/slice272-product-generation-v645-8aBuEV/workspace/decision-workflows/decision-7f410254-23ff-42dd-8470-e63d4e2c3dac');
const requestPath=path.join(root,'docs/handoffs/2026-10-24-roster-plan-optimization/evidence/latest-request.json');
const request=JSON.parse(await fs.readFile(requestPath,'utf8'));
const saved=request.promptNodes.find(n=>n.kind==='registered_native_measurement_supplements').sources.find(s=>s.sourceEvidenceNumber===2358);
const sourcePath=path.join(workflow,'artifacts',saved.sourceArtifactRef+'.json');
const before=await fs.readFile(sourcePath),source=JSON.parse(before),sourceCopy=copy(source);
const evidence={id:saved.sourceEvidenceId,artifactRef:saved.sourceArtifactRef,number:2358,kind:'tool_receipt',validity:'current',conditions:[]};
const output=await fs.mkdtemp(path.join(root,'build/slice272-convergence-c03-'));
const result={pass:false,checks:[],fixture:'actual_saved_v999_inspect_2358_with_explicit_variant_injections',
  originalSha256:createHash('sha256').update(before).digest('hex'),actualProviderCalls:0,nativeExecutions:0,productionWrites:0,trainingTruth:false};
try{
  const view=projectRosterWorkflowReceiptViewV1({evidenceId:evidence.id,value:source});
  const joined=view.actionEligibility;
  assert(joined,'Saved current menu and general capability must have one state-bound eligibility projection');
  const action=(projection,type,pieceId='marine-1')=>projection.actions.find(a=>a.pieceId===pieceId&&a.actionType===type);
  const move=action(joined,'move');
  assert.equal(move.availability,'not_listed_in_named_state');
  assert.equal(move.currentOptions.length,0);assert.equal(move.disabledOptions.length,0);
  assert.equal(move.capabilityReferences.length,1);
  assert.equal(move.capabilityReferences[0].routeStatus,'executable_exact');
  assert.equal(joined.stateRef.stateHash,source.receipt.baseStateHash);
  assert.equal(joined.bindingStatus,'same_native_state');
  assert.equal(joined.executionGranted,false);
  assert.equal(joined.provesGlobalImpossibility,false);
  assert.equal(action(joined,'finish_activation').availability,'listed_in_named_state');
  result.checks.push('actual_move_capability_does_not_become_current_menu_or_impossibility');

  const facts=projectRosterExperimentSourceFactsV1({evidence,value:source});
  assert.deepEqual(facts.actionEligibility,joined);
  const legacy=copy(view);delete legacy.actionEligibility;const legacyBefore=copy(legacy);
  const refreshed=projectRosterCurrentReceiptReadViewV1({view:legacy,source,sourceArtifactRef:evidence.artifactRef});
  assert.deepEqual(refreshed.actionEligibility,joined);assert.deepEqual(legacy,legacyBefore);
  result.checks.push('new_view_facts_and_immutable_legacy_read_share_one_projection');

  const store={get:async ref=>{assert.equal(ref,evidence.artifactRef);return copy(source);}};
  const read={evidenceId:evidence.id,evidenceNumber:2358,pointer:'/receipt/actionSpace/actionCapabilityReference/routes/17',
    status:'read',validity:'current',conditions:[],value:copy(source.receipt.actionSpace.actionCapabilityReference.routes[17])};
  const context=await projectRosterWorkflowReadContextV1({collected:[read],operation:{calls:[],reads:[],deliveredReads:[]},directory:[evidence],store});
  const supplement=context.nativeMeasurements.find(row=>row.sourceEvidenceId===evidence.id);
  assert.deepEqual(supplement?.projection.actionEligibility,joined);
  assert.equal(supplement.originalViewUnchanged,true);
  assert.equal(context.exactReads.some(row=>row.pointer===''),false,'A targeted capability read does not become a whole-body read');
  result.checks.push('actual_read_context_pairs_targeted_capability_with_same_source_current_menu');

  const variant=copy(source),oldState=joined.stateRef.stateHash;
  variant.receipt.baseStateHash='b'.repeat(64);variant.receipt.actionSpace.authority.stateHash='b'.repeat(64);
  variant.receipt.actionSpace.parameterDomains.push({pieceId:'marine-1',actionType:'move',domainId:'INJECTED-NOT-NATIVE-MOVE',weaponName:null,abilityName:null});
  const other=projectRosterWorkflowReceiptViewV1({evidenceId:'injected_other_state',value:variant}).actionEligibility;
  assert.equal(action(other,'move').availability,'listed_in_named_state');
  assert.equal(action(joined,'move').availability,'not_listed_in_named_state');
  assert.notEqual(other.stateRef.stateHash,oldState);
  variant.receipt.actionSpace.authority.stateHash=oldState;
  const mismatch=projectRosterWorkflowReceiptViewV1({evidenceId:'injected_mismatch',value:variant}).actionEligibility;
  assert.equal(mismatch.bindingStatus,'state_identity_mismatch');
  assert.equal(action(mismatch,'move').availability,'state_unverified');
  result.checks.push('other_state_cannot_override_original_and_mismatched_identity_never_grants_menu');

  const diagnostic=copy(source);
  diagnostic.receipt.actionSpace.actionAvailability.disabledActions.push({pieceId:'marine-1',actionType:'move',disabledReason:'INJECTED-ALREADY-MOVED'});
  const disabled=projectRosterWorkflowReceiptViewV1({evidenceId:'injected_disabled',value:diagnostic}).actionEligibility;
  assert.equal(action(disabled,'move').availability,'disabled_in_named_state');
  assert.equal(action(disabled,'move').disabledOptions[0].disabledReason,'INJECTED-ALREADY-MOVED');
  assert.equal(disabled.provesGlobalImpossibility,false);
  const incomplete=copy(source);delete incomplete.receipt.actionSpace.parameterDomains;
  const missing=projectRosterWorkflowReceiptViewV1({evidenceId:'injected_missing_array',value:incomplete}).actionEligibility;
  assert.equal(action(missing,'move').availability,'menu_incomplete');
  result.checks.push('explicit_disable_and_missing_menu_are_not_global_unsupported_facts');

  assert.deepEqual(source,sourceCopy);assert.deepEqual(await fs.readFile(sourcePath),before);
  result.checks.push('saved_source_and_original_state_unchanged');result.pass=true;
}catch(error){result.error={name:error.name,message:error.message};process.exitCode=1;}
await fs.writeFile(path.join(output,'result.json'),JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({output,...result}));
