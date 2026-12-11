import assert from 'node:assert/strict';
import {matchesStarcraftTmgParameterizedPreviewActionV1 as matches} from '../packages/client-domain/staged-ranged-preview-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';

const actor = {pieceId:'tank', sideKey:'player2', phase:'assault'};
const target = {unitId:'primary', modelId:'model', targetPoint:{xMilliInches:12000,yMilliInches:21000},
  spotterModelId:'spotter', defaultBatchOrderUnitIds:['primary','other']};
const entry = {...actor, weaponName:'Shock Cannon', actionType:'blast_template_attack',
  parameterKind:'official_blast_template_declaration_v1', constraints:{targets:[target]}};
const selected = {primaryTargetUnitId:target.unitId, primaryTargetModelId:target.modelId, spotterModelId:target.spotterModelId};
function stage(choice) {
  const targetId = choice.batchOrderUnitIds[0];
  const plan = {templateBatch:{unitId:targetId}, attackPlanHash:hash('native plan')};
  const shot = {...actor, actionType:entry.actionType, executorId:'starcraft-tmg-blast-template-attack-v1', batchIndex:0,
    weaponName:entry.weaponName, targetId, canonicalParameters:choice, rangedPlan:{...plan,rangedPlanHash:hash(plan)}};
  const hit = {...actor, actionType:'roll_ranged_attack_hit_pool', executorId:'starcraft-tmg-ranged-precision-choice-v1',
    delegateKind:'template', precisionValue:0, targetId, weaponName:shot.weaponName,
    attackPlanHash:plan.attackPlanHash, attackAction:shot, attackActionHash:hash(shot)};
  return {...actor, actionType:hit.actionType, executorId:'starcraft-tmg-characteristic-status-component-v2',
    sourceRuntimeKind:'precision', sourceAction:hit, sourceActionHash:hash(hit)};
}
const defaults = stage({...selected,templateCenter:{xInches:12,yInches:21},batchOrderUnitIds:target.defaultBatchOrderUnitIds});
assert.equal(matches(defaults,entry,selected),true);
const offset = {...selected,templateCenter:{xInches:12.123,yInches:21},batchOrderUnitIds:['other','primary']};
const shifted = stage(offset);
assert.equal(matches(shifted,entry,offset),true);
assert.equal(matches(shifted,entry,{...offset,templateCenter:{xInches:12.1231,yInches:21}}),true);
for(const edit of [{primaryTargetModelId:'wrong'},{primaryTargetUnitId:'wrong'},{spotterModelId:'wrong'},
  {templateCenter:{xInches:12,yInches:21}},{batchOrderUnitIds:target.defaultBatchOrderUnitIds},{batchOrderUnitIds:null}]) {
  assert.equal(matches(shifted,entry,{...offset,...edit}),false);
}
assert.equal(matches({...shifted,sourceRuntimeKind:'wrong'},entry,offset),false);
assert.equal(matches({...shifted,sourceActionHash:hash('other')},entry,offset),false);
assert.equal(matches(shifted,{...entry,weaponName:'other'},offset),false);
console.log('PASS template preview, spotter, primary target and model, default and shifted centres, batch order, stage owner and seals');
