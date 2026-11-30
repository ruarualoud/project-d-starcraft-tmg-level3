import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {loadWave4AddedCardInputs} from './compile-wave4-added-cards.mjs';
import {bindWave4TurretRoom} from './support/wave4-turret-room-v1.mjs';
import {createOfficialReactionFamilyAdapterV1,verifyOfficialReactionFamilySourceBundleV1} from '../packages/product-composition/official-reaction-family-adapter-v1.mjs';
import {openOfficialSelectedRosterReactionImpactV1} from '../packages/product-composition/official-selected-roster-melee-action-runtime-v1.mjs';
import {readOfficialTerranChargeImpactGrantV1,hasOfficialTerranChargeImpactPolicyV1} from '../packages/rule-atoms/official-terran-charge-impact-grant-v1.mjs';
import {OFFICIAL_TERRAN_CHARGE_ID as id} from '../packages/source-data/official-terran-charge-source-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {atomicWrite} from './lib/development-context.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),inputs=await loadWave4AddedCardInputs(root),
  read=async ref=>JSON.parse(await fs.readFile(path.join(root,ref),'utf8')),proof=await read('docs/development/wave4/evidence/terran-charge-native.public.json'),checks=[];
async function prefixes(kind){const row=proof.results.find(r=>r.kind===kind),authority=await read(row.directoryRef+'/authority.json'),scope=await read(row.directoryRef+'/scope.json'),
  descriptor=await read(row.directoryRef+'/runtime.json'),bound=await bindWave4TurretRoom({inputs,state:authority.state,...scope,
    directory:path.join(root,'build/wave4-web/terran-charge/boundary-bindings',kind)}),native=bound.open({readOnly:true,directory:path.join(root,row.directoryRef)});
  assert.deepEqual(bound.runtime.descriptor,descriptor);
  try{await native.restoreDependencies(row.roomId,authority);const b=await native.store.loadReplayBundle(row.roomId),journal=b.privateJournal.filter(r=>r.payload.type==='accepted_transition').map(r=>r.payload.payload.receipt);
    const envelope=n=>{const r=native.engine.replay({initialEnvelope:b.initialEnvelope,journal:journal.slice(0,n)});assert.equal(r.ok,true);return r.envelope;};
    return{row,journal,envelope,state:n=>envelope(n).state,runtime:bound.runtime,descriptor};
  }finally{native.close();}
}
function check(name,fn){fn();checks.push({id:name,passed:true,scope:'component_boundary_from_signed_native_prefix'});}
function reseal(value,key){delete value[key];value[key]=hash(value);return value;}
const use=await prefixes('use'),s=use.state(7),adapter=createOfficialReactionFamilyAdapterV1(s.officialReactionFamilySourceBundle),
  ability=(state)=>adapter.legalSpace(state).parameterDomains.find(d=>d.definitionId===id);
check('exact-source-and-single-die-per-eligible-model',()=>{const route=s.officialReactionFamilySourceBundle.routes.find(r=>r.definitionId===id);
  assert.equal(route.impactDicePerEligibleModel,1);assert.equal(route.hitThreshold,4);assert.equal(route.resourceType,null);assert.equal(route.resourceCost,0);});
check('source-spec-tampering-rejected',()=>{const bundle=structuredClone(s.officialReactionFamilySourceBundle),route=bundle.routes.find(r=>r.definitionId===id);
  route.impactDicePerEligibleModel=2;reseal(route,'routeHash');reseal(bundle,'bundleHash');assert.throws(()=>verifyOfficialReactionFamilySourceBundleV1(bundle));});
check('no-reaction-before-committed-successful-charge',()=>{assert.equal(use.state(6).pendingOfficialReactionWindow,undefined);
  assert.ok(!use.runtime.enumerate(use.state(6)).parameterDomains.some(d=>d.definitionId===id));});
check('after-success-trigger-and-read-only-selection',()=>{const before=hash(s),d=ability(s);assert.ok(d);
  assert.equal(s.pendingOfficialReactionWindow.triggerKind,'after_successful_charge');assert.equal(hash(s),before);});
check('biological-recipient-required',()=>{const state=structuredClone(s),actor=state.pieces.find(p=>p.id==='actor');
  actor.combatTags=actor.combatTags.filter(t=>String(t).toLowerCase()!=='biological');assert.equal(ability(state),undefined);});
check('source-card-readiness-required',()=>{const state=structuredClone(s);state.cardResources.player1.find(c=>c.officialCardRecordKey==='tactical_cards:barracks__reactor_').readiness='exhausted';
  assert.equal(ability(state),undefined);});
check('successful-history-required-not-merely-witness-text',()=>{const state=structuredClone(s);state.chargeActionHistory[0].outcome='failure';
  assert.throws(()=>ability(state),/TERRAN_CHARGE_WITNESS_INVALID/);});
check('forged-witness-rejected',()=>{const state=structuredClone(s),w=state.pendingOfficialReactionWindow;
  w.context.terranChargeWitness.chargeResolutionPlanHash='0'.repeat(64);reseal(w.context.terranChargeWitness,'witnessHash');reseal(w,'windowHash');
  assert.throws(()=>ability(state),/TERRAN_CHARGE_WITNESS_INVALID/);});
check('reaction-priority-and-same-activation-quota',()=>{const state=structuredClone(use.state(8));assert.equal(ability(state),undefined);
  state.cardResources.player1.find(c=>c.officialCardRecordKey==='tactical_cards:barracks__reactor_').readiness='ready';
  state.pendingOfficialReactionWindow.priorityIndex=0;reseal(state.pendingOfficialReactionWindow,'windowHash');assert.equal(ability(state),undefined);});
check('conditional-directory-registers-existing-impact-atoms',()=>{const state=use.state(9),e=use.envelope(9),domain=use.runtime.enumerate(state,{matchBinding:e.matchBinding}).parameterDomains.find(d=>d.actionType==='resolve_impact');
  assert.ok(domain);assert.ok(domain.ruleAtomIds.every(atom=>use.descriptor.executableRuleAtomIds.includes(atom)));
  assert.equal(state.pendingAction.impactDice,6);assert.equal(state.pendingAction.sourceDefinitionId,id);});
check('impact-profile-cannot-be-changed-by-allocation',()=>{const e=use.envelope(9),d=use.runtime.enumerate(e.state,{matchBinding:e.matchBinding}).parameterDomains.find(d=>d.actionType==='resolve_impact');let raw=d;while(raw.sourceDomain)raw=raw.sourceDomain;
  assert.throws(()=>use.runtime.instantiate(e.state,d,{allocations:raw.parameterSchema.eligibleModels.map(m=>({modelId:m.modelId,targetUnitId:'enemy',dice:2}))}));});
check('impact-target-must-be-one-of-declared-enemies',()=>{const e=use.envelope(9),d=use.runtime.enumerate(e.state,{matchBinding:e.matchBinding}).parameterDomains.find(d=>d.actionType==='resolve_impact');let raw=d;while(raw.sourceDomain)raw=raw.sourceDomain;
  assert.throws(()=>use.runtime.instantiate(e.state,d,{allocations:raw.parameterSchema.eligibleModels.map(m=>({modelId:m.modelId,targetUnitId:'actor',dice:1}))}));});
check('hidden-enemy-reuses-impact-ineligibility',()=>{const state=structuredClone(use.state(9));delete state.pendingAction;
  state.pieces.find(p=>p.id==='enemy').statuses.push({statusName:'HIDDEN',declaredCounterfactualComponentStatus:true});
  const opened=openOfficialSelectedRosterReactionImpactV1(state);assert.equal(opened.state.pendingAction,undefined);
  assert.ok(opened.events.some(e=>e.type==='terran_charge_no_eligible_impact_models'));});
check('grant-and-policy-forgeries-rejected',()=>{const state=structuredClone(use.state(9));state.pendingOfficialTerranChargeImpact.resolutionHash='0'.repeat(64);
  reseal(state.pendingOfficialTerranChargeImpact,'parentHash');assert.throws(()=>readOfficialTerranChargeImpactGrantV1(state));
  state.officialTerranChargeImpactPolicy.version='99';assert.throws(()=>hasOfficialTerranChargeImpactPolicyV1(state));});
check('effect-preserves-the-original-after-action-window',()=>{assert.deepEqual(use.state(7).selectedRosterActivationWindow,use.state(12).selectedRosterActivationWindow);
  assert.equal(use.state(12).pendingOfficialTerranChargeImpact,undefined);});
const nova=await prefixes('nova');
check('nova-declares-at-charge-trigger-before-own-passive-roll',()=>{const before=nova.state(7),after=nova.state(9);
  assert.equal(before.impactActionHistory?.length||0,0);assert.ok(before.pendingOfficialReactionWindow);
  assert.equal(before.pendingOfficialTerranChargeImpact.suspendedOwnImpact.impactDice,4);
  assert.equal(after.pendingOfficialTerranChargeImpact.stage,'own_impact');assert.equal(after.pendingAction.impactDice,4);
  assert.equal(after.cardResources.player1.find(c=>c.officialCardRecordKey==='tactical_cards:barracks__reactor_').readiness,'exhausted');});
check('nova-native-four-plus-one-are-two-distinct-effects',()=>{assert.equal(nova.row.ownImpactProof.dice,4);assert.equal(nova.row.impactProof.dice,1);
  const final=nova.state(nova.row.signedActions);assert.equal(final.impactActionHistory.length,2);
  assert.ok(!final.pendingOfficialTerranChargeImpact);});
const armour=proof.results.find(r=>r.kind==='armour');
check('actual-native-armour-reaction-and-tough-choice',()=>{assert.ok(armour.armourUsed);
  assert.ok(armour.trace.some(t=>t.actionType==='choose_melee_tough_armour'));});
await atomicWrite(path.join(root,'docs/development/wave4/evidence/terran-charge-boundaries.public.json'),JSON.stringify({
  schema:'starcraft_tmg_wave4_terran_charge_boundaries_v1',status:'passed_scoped',checks,counterfactualInputsAreComponentOnly:true,
  sourceHeldDefinitions:39,newCompleteAtoms:0,implementedCumulativeAtoms:7,fullMatchAdmission:false,modelCalls:0,trainingTruth:false},null,2)+'\n');
console.log(JSON.stringify({status:'passed_scoped',checks:checks.length}));
