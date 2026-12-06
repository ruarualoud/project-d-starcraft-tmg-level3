import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createOfficialAbilityEffectIrCatalogueV1,createOfficialAbilitySourcePhasePolicyV1} from '../../packages/source-data/official-ability-effect-ir-v1.mjs';
import {createOfficialSelectedRosterAbilityCoverageV2} from '../../packages/product-composition/official-selected-roster-ability-coverage-v2.mjs';
import {inspectOfficialReleaseRoomRosterCoverageV2,inspectOfficialReleaseRoomFamilyCoverageV2} from '../../packages/product-composition/official-release-room-native-actions-v2.mjs';
import {directory,writeJson} from './poland-budget-root.mjs';
import {read} from './poland-runtime.mjs';
import {createPolandEquippedRelease,polandRosterOpening} from './poland-equipped-release.mjs';

const {context,scene,audit,recipes}=read('input.json');
const records=new Set(context.resources.armyBuilder.catalogueSelection.selectedRecordKeys);
const identityCatalogue=context.resources.abilityIdentities;
const sourceDefinitionIds=identityCatalogue.definitions.filter(d=>records.has(d.recordKey)).map(d=>d.definitionId);
const sourcePhasePolicy=createOfficialAbilitySourcePhasePolicyV1({dataset:context.dataset,includeInlineCardPhases:true,wave4PlayerRulings:true});
const catalogue=createOfficialAbilityEffectIrCatalogueV1({dataset:context.dataset,identityCatalogue,sourceDefinitionIds,sourcePhasePolicy});
const inventory=createOfficialSelectedRosterAbilityCoverageV2({context,state:scene.state,catalogue,useEquippedWeapons:true});
const names=new Map(catalogue.definitions.map(d=>[d.definitionId,d.definitionName]));
const legacy=new Set(scene.sourceDefinitionIds);
const definitions=inventory.definitions.map(({definitionId,recordKey,owners})=>({definitionId,name:names.get(definitionId),recordKey,owners,listedInReplayScope:legacy.has(definitionId)}));
const raven=definitions.filter(row=>row.recordKey==='army_units:raven');
assert.equal(definitions.length,88);
assert.equal(raven.length,6);
assert.ok(raven.some(r=>r.name==='Seeker Missile'&&r.owners.some(o=>o.scope==='purchased_upgrade')));
const timingWitnesses=[];
for(const filename of ['native-armour-timing','native-other-timing']){
  const path='docs/development/wave4/evidence/'+filename+'.public.json';
  const receipt=JSON.parse(fs.readFileSync(new URL('../../'+path,import.meta.url)));
  assert.equal(receipt.status,'passed');
  for(const r of receipt.results.filter(r=>definitions.some(d=>d.definitionId===r.definitionId))){
    assert.ok(r.signedReceipts>0&&r.stateHash);
    timingWitnesses.push({path,definitionId:r.definitionId,branch:r.branch??null,room:r.roomId,signedReceipts:r.signedReceipts,stateHash:r.stateHash});
  }
}
assert.equal(new Set(timingWitnesses.map(r=>r.definitionId)).size,4);
const publicFile=new URL('equipped-roster-audit.public.json',directory);
const routeEvidence=new URL('roster-route-evidence.public.json',directory);
const witness=fs.existsSync(routeEvidence)?JSON.parse(fs.readFileSync(routeEvidence)):null;
const result={schema:'poland-equipped-roster-audit/v1',release:context.manifest.releaseId,
  sourceManifest:context.manifest.manifestHash,registry:inventory.rosterRegistryHash,
  existingMatchOptions:'2.99.12',sides:Object.fromEntries(Object.entries(audit).map(([k,v])=>[k,{player:v.player,minerals:v.minerals,gas:v.gas,units:v.rows.length}])),
  selectedDefinitions:definitions.length,legacyExplicit:legacy.size,legacyIntersection:definitions.filter(r=>r.listedInReplayScope).length,
  witnessedRoutes:witness?.counts??null,definitions,timingWitnesses,
  caveat:'Starting units, effective equipment and selected cards. Summoned pieces, alternate modes, timing, geometry and opponent responses require separate runtime evidence.',
  fullMatchProved:false};
const equipped=await createPolandEquippedRelease(context);
result.candidateManifest=equipped.manifest.manifestHash;
result.forceWall=equipped.resources.battlefieldAssets.componentEvidence.force_wall;
result.inheritedAliases=equipped.resources.abilityIdentities.aliases.length-identityCatalogue.aliases.length;
const openings=new Map();
async function inspect(label,ctx,reader=inspectOfficialReleaseRoomRosterCoverageV2){
  try{
    if(!openings.has(ctx))openings.set(ctx,polandRosterOpening(ctx,recipes));
    const state=structuredClone(openings.get(ctx));
    const coverage=reader({context:ctx,state,releaseMatchVersion:result.existingMatchOptions});
    assert.deepEqual(coverage.definitions.map(d=>d.definitionId),definitions.map(d=>d.definitionId));
    result[label]={status:'inspected',coverageHash:coverage.coverageHash,exact:coverage.definitions.length-coverage.pendingDefinitionCount,
      rows:coverage.definitions.map(({definitionId,registrationStatus,componentActionTypes})=>({definitionId,registrationStatus,componentActionTypes}))};
  }catch(e){
    result[label]={status:'assembly_blocked',reason:e.message,detail:e.detail,site:e.stack?.split('\n')[1]?.trim().split(' (')[0]};
    console.error(label,e.stack?.split('\n').slice(0,5).join('\n'));
  }
}
await inspect('equippedFamilyRegistrations',equipped,inspectOfficialReleaseRoomFamilyCoverageV2);
if(result.equippedFamilyRegistrations.status==='inspected'){
  const registration=result.equippedFamilyRegistrations;
  writeJson(new URL('equipped-family-registration.public.json',directory),{manifest:result.candidateManifest,
    scope:'Equipped official release options before combined Match composition',selected:definitions.length,...registration});
}
await inspect('equippedContextAssembly',equipped);
await inspect('legacyContextAssembly',context);
writeJson(publicFile,result);
console.log(JSON.stringify({selected:definitions.length,familyExact:result.equippedFamilyRegistrations.exact,legacyIntersection:result.legacyIntersection,legacy:result.legacyContextAssembly.status,
  candidate:result.equippedContextAssembly.status,exact:result.equippedContextAssembly.exact,reason:result.equippedContextAssembly.reason}));
for(const admission of [result.equippedFamilyRegistrations,result.equippedContextAssembly]){
  assert.equal(admission.status,'inspected',admission.reason);
  assert.equal(admission.exact,definitions.length);
}
