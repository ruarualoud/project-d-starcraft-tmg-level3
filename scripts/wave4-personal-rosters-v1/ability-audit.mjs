import {readFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import assert from 'node:assert/strict'
const root=resolve(process.argv[2])
if(!root.startsWith(resolve(import.meta.dirname,'../../build/personal-server-'))||readFileSync(join(root,'.personal-staging'),'utf8')!=='local')throw Error('Local test stage required')
const load=path=>import(join(root,path+'.mjs'))
const prod=n=>load('packages/product-composition/'+n)
const {loadWave4V31FrozenReleaseV1}=await load('scripts/support/wave4-v31-frozen-release-v1')
const inputs=await loadWave4V31FrozenReleaseV1(root)
const {context,dataset,snapshot}=inputs
const {freezeArmyBuilderReleaseValueV2}=await load('packages/source-data/official-army-builder-release-bundle-v2')
freezeArmyBuilderReleaseValueV2(context.resources.armyBuilder)
// Structural audit only. Run in its own local process. Stop before building any room:
 // the synthetic union enumerates even mutually exclusive cards and upgrades.
import {registerHooks} from 'node:module'
registerHooks({load(url,ctx,next){const r=next(url,ctx);if(!url.endsWith('/wave4-pvp-scoped-table-v1.mjs'))return r;return {...r,source:String(r.source).replace("const scoped=createOfficialReleaseRosterStateV2","return {sourceDefinitionIds,rosterSources,sets};const scoped=createOfficialReleaseRosterStateV2")}}})
const {createWave4PvpScopedTableV1:build,WAVE4_ALARAK_SCOPE:abilityScope}=await load('scripts/support/wave4-pvp-scoped-table-v1')
const keys=context.resources.armyBuilder.catalogueSelection.selectedRecordKeys
const cards=keys.filter(k=>k.startsWith("tactical_cards:"))
const pieces=keys.filter(k=>k.startsWith("army_units:")).map(k=>({officialUnitRecordKey:k,equipment:[],selectedUpgradeNames:dataset.recordsByKey[k].payload.upgrades.map(v=>v.name)}))
const candidates=cards.map(factionRecordKey=>({factionRecordKey,units:pieces.map(p=>({recordKey:p.officialUnitRecordKey})),tacticalCardRecordKeys:cards}))
const opts={inputs,opening:{pieces,engagementScale:'Standard'},candidates,abilityScope,playerRepairs:true,rosterImpactRoutes:true,rosterSourceVersion:8}
const {sourceDefinitionIds:bound}=build(opts)
assert.equal(cards.length,59)
assert.equal(pieces.length,59)
const {createOfficialAttackProfileCatalogueV3}=await load('packages/source-data/official-attack-profile-catalogue-v1')
const prof=createOfficialAttackProfileCatalogueV3({context,recordKeys:pieces.map(p=>p.officialUnitRecordKey).filter(k=>k!=='army_units:archon')})
const profiles=[...prof.profiles,...prof.templateProfiles]
const missing={}
let weaponCount=0
for(const d of context.resources.abilityIdentities.definitions) {
 if(!keys.includes(d.recordKey)||inputs.sourceAdmission.heldDefinitionIds.includes(d.definitionId)||bound.includes(d.definitionId))continue;
 const f=dataset.recordsByKey[d.recordKey].payload, u=f.upgrades?.[d.sourceIndex]
 if(u?.description?.startsWith('RANGE:')&&profiles.some(p=>p.recordKey===d.recordKey&&p.weaponName===u.name)){weaponCount++;continue}
 const a=u?.activation??'cards'
 ;(missing[a]??=[]).push(d.definitionId.replace(/-((assault|combat|movement|any)-phase|any)@\d$/,'').split(':')[1])
}
// These five passives constrain army building and have no activation on a table.
assert.deepEqual(missing,{cards:['kerrigan_s_swarm/zerg-creep','stukov_s_forces/ashes-of-the-ued',
  'stukov_s_forces/infestation','zagara_s_swarm/zerg-creep','zerg_swarm/zerg-creep']})
assert.equal(weaponCount,81)
console.log({cards:cards.length,unitRecords:pieces.length,scopeIds:bound.length,weaponProfiles:weaponCount,
  armyBuilding:missing.cards.length,held:inputs.sourceAdmission.heldDefinitionIds.length})
