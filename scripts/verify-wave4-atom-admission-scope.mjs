import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {atomicWrite} from './lib/development-context.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),read=async ref=>JSON.parse(await fs.readFile(path.join(root,ref),'utf8'));
const inventory=await read('content/source-releases/wave4-20261127/abilities/ability-diff.json'),progress=await read('coordination/wave4/ability-wiring-progress.json');
assert.equal(inventory.inventoryHash,progress.inventoryHash);
const builderRef='build/wave4-web/pvp-data-candidate-v3/armyBuilder.json',builder=await read(builderRef);
const heldIds=new Set(progress.sourceHeldDefinitions.map(d=>d.definitionId));
const heldRecords=[...new Set([...heldIds].map(id=>inventory.definitions.find(d=>d.definitionId===id).recordKey))].sort();
assert.equal(heldIds.size,39);assert.equal(heldRecords.length,4);
for(const key of heldRecords){assert.ok(builder.catalogueSelection.excludedRecordKeys.includes(key));assert.ok(!builder.catalogueSelection.selectedRecordKeys.includes(key));}
const indirect=inventory.definitions.filter(d=>heldRecords.includes(d.recordKey)&&!heldIds.has(d.definitionId)).map(d=>d.definitionId);
assert.equal(indirect.length,7);assert.ok(indirect.every(id=>id.startsWith('unit:alarak/')));
const atoms=inventory.newAtoms.filter(a=>!a.withdrawnOnly),blockedOnly=atoms.filter(a=>a.requiredByDefinitionIds.every(id=>heldRecords.includes(inventory.definitions.find(d=>d.definitionId===id).recordKey)));
assert.equal(atoms.length,18);assert.equal(blockedOnly.length,2);
const pendingRecords=builder.catalogueSelection.excludedRecordKeys.filter(key=>!heldRecords.includes(key));assert.deepEqual(pendingRecords,[]);
const admitted=atoms.filter(atom=>!blockedOnly.includes(atom));
const current = progress.activePlayerSourceAdmission;
const historicalAtoms = progress.implementedAtoms.filter(atom => atom.abilityScope !== current.abilityScope);
assert.deepEqual(historicalAtoms.map(atom=>atom.atomId).sort(),admitted.map(atom=>atom.atomId).sort());
const implemented=historicalAtoms.length;
assert.equal(progress.atomAdmissionScope.byAbilityScope[progress.combinedHumanAbilityCloseout.abilityScope].implementedCumulativeAtoms,implemented);
assert.deepEqual(progress.implementedAtoms.map(atom=>atom.atomId).sort(), atoms.map(atom=>atom.atomId).sort());
assert.equal(progress.analysis.implementedNewGameAtoms,progress.implementedAtoms.length);
assert.equal(progress.atomAdmissionScope.implementedCumulativeAtoms,progress.implementedAtoms.length);
const receipt = await read('docs/development/wave4/evidence/alarak-room.public.json');
assert.deepEqual(current.definitionConsumers.map(row=>row.definitionId).sort(), [...receipt.definitionIds].sort());
for (const atom of blockedOnly) {
  assert.deepEqual([...current.actualConsumers[atom.atomId]].sort(), [...atom.requiredByDefinitionIds].sort());
  assert.ok(atom.requiredByDefinitionIds.every(id=>receipt.payments.some(payment=>payment.definitionId===id)));
}
for (const row of current.definitionConsumers) {
  const source = inventory.definitions.find(definition=>definition.definitionId===row.definitionId);
  assert.equal(row.sourceFeatureHash,source.sourceRef.sourceFeatureHash);
  for (const ref of row.consumerRefs) {
    const module = await import(new URL('../' + ref.file, import.meta.url));
    assert.equal(typeof module[ref.exportName], 'function', ref.file + '#' + ref.exportName);
  }
}
assert.deepEqual(progress.atomAdmissionScope.remainingNonHeldAtomIds,[]);
const closeout=progress.combinedHumanAbilityCloseout;
for(const atomId of closeout.newlyCompletedAtomIds){
 const entry=progress.implementedAtoms.find(atom=>atom.atomId===atomId);
 assert.deepEqual(entry.definitionIds,admitted.find(atom=>atom.atomId===atomId).requiredByDefinitionIds);
 for(const id of entry.definitionIds){
  const mapping=progress.runtimeVerificationByDefinition.find(row=>row.definitionId===id);
  assert.ok(mapping?.allConsumersVerified && mapping.atomAdmissionScope===closeout.abilityScope,id);
 }
 assert.ok(entry.consumerRefs.length && entry.evidenceRefs.length);
 for(const file of entry.evidenceRefs)await read(file);
}

const result={schema:'starcraft_tmg_wave4_atom_admission_scope_v1',status:'passed_read_only_analysis',scope:'scoped_wave4_human_engineering_with_held_records_excluded',
 inventoryHash:inventory.inventoryHash,sourceReviewHash:progress.sourceReviewHash,builderRef,builderHash:builder.bundleHash,
 currentBuilderSelectedRecords:builder.catalogueSelection.selectedRecordKeys.length,fullSourceRecords:builder.catalogueSelection.sourceRecordCount,
 sourceHeldDefinitions:39,sourceHeldRecordKeys:heldRecords,indirectlyUnavailableDefinitionIds:indirect,
 reviewedPendingRuntimeRecordKeys:pendingRecords,allRequiredNewAtoms:18,requiredByNonHeldRecords:16,heldRecordOnlyAtoms:blockedOnly.map(a=>({atomId:a.atomId,requiredByDefinitionIds:a.requiredByDefinitionIds})),
 abilityScope:closeout.abilityScope,implementedNewGameAtoms:implemented,remainingNonHeldAtoms:admitted.length-implemented,
 frozenDenominatorUnchanged:true,nativeActionsAdded:0,fullMatchAdmission:false,modelCalls:0,trainingTruth:false};
await atomicWrite(path.join(root,'docs/development/wave4/evidence/atom-admission-scope.public.json'),JSON.stringify(result,null,2));
console.log(JSON.stringify({status:result.status, historical:{scope:closeout.abilityScope,implemented},
  current:{scope:current.abilityScope,implemented:progress.implementedAtoms.length,
    required:atoms.length,remainingHeldDefinitions:current.remainingHeldDefinitions}}));
