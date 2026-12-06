import fs from 'node:fs';
import assert from 'node:assert/strict';
export function loadEntryRecipe(context){
  const recipe=JSON.parse(fs.readFileSync(new URL('../../content/adversarial-search/entry-recipe-v1.json',import.meta.url),'utf8'));
  assert.equal(recipe.releaseId,context.bundle.manifest.releaseId,'Entry recipe release mismatch');
  assert.equal(recipe.rulesRuntimeHash,context.runtime.descriptor.runtimeHash,'Entry recipe runtime mismatch');
  return recipe;
}
export function instantiateEntryStep(context,state,template){
  const owner=context.owner(state),menu=context.enumerate(state,owner);
  const same=row=>row.actionType===template.actionType&&(!template.pieceId||row.pieceId===template.pieceId)
    &&(!template.chosenFirstActorSideKey||row.chosenFirstActorSideKey===template.chosenFirstActorSideKey);
  const domain=template.kind==='parameterized'?menu.parameterDomains.find(same):null;
  const candidate=template.kind==='finite'?menu.candidates.find(row=>row.isEnabled&&same(row)):null;
  assert.ok(domain||candidate,'Entry choice unavailable in Native menu');
  const action=domain?context.runtime.instantiate(state,domain,template.parameters,{matchBinding:context.matchBinding}).action:context.finite(candidate);
  return {owner,domain,parameters:template.parameters,rolls:template.rolls,action};
}
