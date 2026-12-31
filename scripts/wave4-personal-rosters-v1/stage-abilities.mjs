import {readFileSync,writeFileSync,copyFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import assert from 'node:assert/strict'

// Apply to the frozen test pool only. An upstream change requires reviewing the exact hook again.
export function stageAbilities(out){
  const product='packages/product-composition/'
  function edit(name, changes){
    const path=join(out,name)
    let text=readFileSync(path,'utf8')
    for(const [before,after] of changes){
      assert.equal(text.split(before).length,2,name+' '+before.slice(0,64))
      text=text.replace(before,()=>after)
    }
    writeFileSync(path,text)
  }
  copyFileSync(join(import.meta.dirname,'server/abilities.mjs'),join(out,'scripts/personal/abilities.mjs'))
  edit('scripts/support/wave4-pvp-scoped-table-v1.mjs',[
    ['const unitBattlefieldModifiers', "import {addCardAbilities} from '../personal/abilities.mjs'\nconst unitBattlefieldModifiers"],
    ['[1,2,3,4,5,6,7].includes(rosterSourceVersion)','[1,2,3,4,5,6,7,8].includes(rosterSourceVersion)'],
    ['const includeNativeCreepDisplacement = hasCreepCardPair', "const includeNativeCreepDisplacement = (rosterSourceVersion===8&&(creepPlacement.length>0||lifecycle?.tumor)&&['accelerating_creep','reactive_creep','malignant_creep'].some(ownsCard))||hasCreepCardPair"],
    ['...(area.bile ? {officialReleaseBileAssaultTiming:', '...(cards.runtime?.includeReleaseMoundAssaultOrder?{officialReleaseMoundAssaultTiming:scoped.state.officialPoisonousEssencePolicy.policyHash}:{}),\n    ...(area.bile ? {officialReleaseBileAssaultTiming:'],
    ['  const requestedSourceIds=', '  const cards=rosterSourceVersion===8?addCardAbilities({inputs,candidates,sets,characteristicDefinitionIds,dependencies,support}):{};\n  const requestedSourceIds='],
    ['    ...area.roster,','    ...area.roster,...cards.roster,'],
    ["...(area.storm.length && (area.bile", "...(area.storm.length && scoped.state.officialPoisonousEssencePolicy?{includeReleaseMoundAssaultOrder:false}:{}),\n      ...(area.storm.length && (area.bile"],
    ['    ...(reaver?{officialEngineeringBeaconRoundEnd:', '    ...(cards.beacon?{officialPvpReserveBeacons:cards.beacon}:{}),\n    ...(reaver||cards.beacon?{officialEngineeringBeaconRoundEnd:'],
    ['      ...area.runtime,','      ...area.runtime,...cards.runtime,'],
    ['...(reaver?{includeReleaseBeaconLifecycle:true}:{}),','...(reaver||cards.beacon?{includeReleaseBeaconLifecycle:true}:{}),']
  ])
  edit(product+'official-current-product-match-runtime-v1.mjs',[
    ['    if(beaconRoundEnd!==state.', [
      '    const reserveReady=state.officialPvpReserveBeacons?.length>0',
      '      &&state.officialPvpReserveBeacons.every(id=>definitionIds.includes(id)',
      '        &&[OFFICIAL_WARP_PRISM_WARP_CONDUIT_DEFINITION_ID,OFFICIAL_DROPSHIP_DUST_OFF_DEFINITION_ID,OFFICIAL_VENTRAL_SACS_DEFINITION_ID].includes(id)',
      '        &&state.officialBattlefieldAssetFamilySourceBundle.routes.some(route=>route.definitionId===id',
      '          &&(route.reserveBeaconLanding===true||route.ventralSacsLanding===true)))',
      "      &&nativeActions.descriptor.executorManifest.some(e=>e.actionTypes.includes('resolve_unit_lifecycle_consumer'));",
      '    if(beaconRoundEnd!==state.'
    ].join('\n')],
    ['||!shuttleReady&&nativeActions.', '||!shuttleReady&&!reserveReady&&nativeActions.']
  ])
  edit(product+'official-unit-lifecycle-family-adapter-v1.mjs',[
    ['function isCurrentDropshipReturn(bundle, route) {',[
      'function isCurrentDropshipReturn(bundle, route) {',
      '  if(bundle?.compilerScope===rosterLifecycleScope&&[OFFICIAL_DROPSHIP_STRAP_IN_DEFINITION_ID,...strategicRecallIds].includes(route?.definitionId))return true;'
    ].join('\n')],
    ['  const wave4PhasePrismIds =', '  const reserveCards=[massRecallId,...strategicRecallIds,OFFICIAL_DEFILER_TUNNEL_NETWORK_ID,OFFICIAL_DROPSHIP_STRAP_IN_DEFINITION_ID];\n  const wave4PhasePrismIds ='],
    ['.some(id => OFFICIAL_ROSTER_LIFECYCLE_PRODUCERS_V2.includes(id)', '.some(id => reserveCards.includes(id)||OFFICIAL_ROSTER_LIFECYCLE_PRODUCERS_V2.includes(id)'],
    ['const admitted = [...wave4PhasePrismIds,', 'const admitted = [...reserveCards,...wave4PhasePrismIds,']
  ])
  edit(product+'official-pvp-roster-support-v1.mjs',[
    ['const freedom =', [
      "import {createOfficialProtossSupportBundleV2,createOfficialKhalaiActivationSourceBundleV2,OFFICIAL_KHALAI_ACTIVATION_CHAIN_DEFINITION_ID as chain} from './official-protoss-unique-family-adapter-v1.mjs'",
      "import {OFFICIAL_ADDITIONAL_SUPPLY_DEPOTS_DEFINITION_ID as depot} from './official-terran-unique-family-adapter-v1.mjs'",
      "import {createOfficialLairPredationSourceBundleV1,OFFICIAL_LAIR_PREDATION_ID as predation} from './official-zerg-unique-family-adapter-v1.mjs'",
      "const freedom ="
    ].join('\n')],
    ["  if(ids.includes(ARTANIS_COMMANDER_ID)){\n    const bundle=createOfficialArtanisCommanderBundleV2(catalogue,false);",[
      "  const cards=ids.filter(id=>['card:nexus/ancient-pride-any@1','card:warp_gate/warp-in-any@1'].includes(id))",
      "  if(ids.includes(ARTANIS_COMMANDER_ID)||cards.length||ids.includes(chain)){",
      "    const bundle=cards.length?createOfficialProtossSupportBundleV2(catalogue,[...cards,...ids.filter(id=>[ARTANIS_COMMANDER_ID,chain].includes(id))])",
      "      :ids.includes(ARTANIS_COMMANDER_ID)?createOfficialArtanisCommanderBundleV2(catalogue,ids.includes(chain)):createOfficialKhalaiActivationSourceBundleV2(catalogue)"
    ].join('\n')],
    ['routes.push(...bundle.routes);\n  }\n  const terran=', 'routes.push(...bundle.routes.filter(r=>r.definitionId===ARTANIS_COMMANDER_ID));\n  }\n  if(ids.includes(predation))state.officialZergUniqueFamilySourceBundle=createOfficialLairPredationSourceBundleV1(catalogue,{includeQueen:ids.includes(OFFICIAL_DOMINEERING_PRESENCE_DEFINITION_ID)});\n  const terran='],
    ['id=>id===freedom ||', 'id=>id===depot||id===freedom ||'],
    ['const bundle=terran.includes(', 'const bundle=terran.includes(depot)||terran.includes('],
    ['if(ids.includes(OFFICIAL_DOMINEERING_PRESENCE_DEFINITION_ID))','if(!ids.includes(predation)&&ids.includes(OFFICIAL_DOMINEERING_PRESENCE_DEFINITION_ID))'],
    ['  const support = selectedIds.filter', "  if(rosterSourceVersion===8)selected.push(...selectedIds.filter(id=>id.startsWith('unit:nova_')&&id.endsWith('/battle-preparation-any-phase@1')));\n  const support = selectedIds.filter"]
  ])
  // All three v8 beacons use the same verified placement schema. The public form
  // recognizes the common action kind. Retain the exact route and rule-specific receipt.
  edit(product+'official-battlefield-asset-family-adapter-v1.mjs',[
    ['function reserveBeaconActionKind(route) {','function reserveBeaconActionKind(route,state) {\n  if(state?.officialPvpReserveBeacons?.includes(route.definitionId))return reserveBeaconLandingKind;'],
    ['effectKind: reserveBeaconActionKind(route),','effectKind: reserveBeaconActionKind(route,state),'],
    ['domain.effectKind === reserveBeaconActionKind(route)','domain.effectKind === reserveBeaconActionKind(route,state)'],
    ['action.effectKind === reserveBeaconActionKind(route)','action.effectKind === reserveBeaconActionKind(route,state)']
  ])
  edit(product+'official-personal-transport-runtime-v1.mjs',[
    ['import { createOfficialAbilityEffectIrCatalogueV1 }','import { createOfficialAbilityEffectIrCatalogueV1,createOfficialAbilitySourcePhasePolicyV1 }'],
    ['identityCatalogue: context.resources.abilityIdentities });',[
      'identityCatalogue: context.resources.abilityIdentities,sourceDefinitionIds:[definitionId],',
      '    sourcePhasePolicy:createOfficialAbilitySourcePhasePolicyV1({dataset:context.dataset,includeInlineCardPhases:true,wave4PlayerRulings:true}) });'
    ].join('\n')]
  ])
  edit(product+'official-characteristic-status-component-runtime-v2.mjs',[
    ["createOfficialKhassarEligibilityV1({ catalogue: source, enumerate,","createOfficialKhassarEligibilityV1({ catalogue: source, enumerate:(...args)=>enumerate(...args),"]
  ])
  edit(product+'official-release-roster-state-v2.mjs',[
    ['  const explicitSelected =', "  if(pvpSupport?.selected.some(id=>id.endsWith('/battle-preparation-any-phase@1')))state.officialFactionArmyEligibilityDataBundle=bundle.armyResourceBudgetDataBundle.factionArmyEligibilityDataBundle;\n  const explicitSelected ="]
  ])
  edit('scripts/serve-wave4-pvp-engineering-v1.mjs',[
    ['rosterSourceVersion:7','rosterSourceVersion:8'],
    ['async function reopen(roomId,newRecord){', "import {abilityContinuation,resumeAt} from './personal/ability-continuation.mjs'\nasync function reopen(roomId,newRecord){"],
    ['    const native=bound.open({reuseValidatedTransition:true});',[
      '    const revision=!newRecord&&first.rosterSourceVersion===7?resumeAt(roomId):null;',
      '    let continuation;',
      '    if(revision!==null){',
      '      const upgraded=createWave4PvpScopedTableV1({inputs,opening,candidates,abilityScope:first.abilityScope,',
      '        legacyVirusBinding:first.infestationRestrictions!==true,playerRepairs:first.playerRepairs===true,',
      '        rosterImpactRoutes:first.rosterImpactRoutes===true,rosterSourceVersion:8});',
      '      const expanded=await bindWave4TurretRoom({inputs,wave3MissionSourceContext,directory:target,...upgraded,',
      '        humanConfirmed:true,writeArtifacts:false,humanParameterConstraints:true});',
      '      continuation=abilityContinuation({roomId,revision,base:scene.state,next:upgraded.state,prior:bound,expanded});',
      '    }',
      '    const native=bound.open({reuseValidatedTransition:true,continuation});'
    ].join('\n')]
  ])
  edit('scripts/support/wave3-room-boundary-fixture-v1.mjs',[
    ['roomStore, reuseValidatedTransition = false','roomStore, continuation, reuseValidatedTransition = false'],
    ['{ rulesRuntime, reuseValidatedTransition, cryptoOptions:', '{ rulesRuntime, continuation, reuseValidatedTransition, cryptoOptions:']
  ])
  edit('packages/authoritative-engine/transition-v1.mjs',[
    ['  function buildLegalSpace(envelope, sideKey) {',[
      '  // Validate each independent descriptor. The original binding always authenticates the',
      '  // historical envelope. Bind the supplemental manifest into the signed legal-space hash.',
      '  const extension=options.continuation;',
      '  const extended=extension && validateOfficialRulesRuntime(extension.runtime);',
      '  const extExecutors=extended&&new Map(extended.descriptor.executorManifest.map(r=>[r.executorId,r]));',
      '  const extAtoms=extended&&new Set(extended.descriptor.executableRuleAtomIds);',
      '  function extensionAt(e){',
      '    return extension&&e.roomId===extension.roomId&&e.stateRevision>=extension.revision?extension:null;',
      '  }',
      '  function buildLegalSpace(envelope, sideKey) {'
    ].join('\n')],
    ['      enumerated = rulesRuntime.enumerate(state, {',[
      '      const extra=extensionAt(envelope);',
      '      const executors=extra?extExecutors:runtimeExecutors, atoms=extra?extAtoms:runtimeExecutableAtomIds;',
      '      enumerated = (extra?extended:rulesRuntime).enumerate(extra?extra.project(state,envelope):state, {'
    ].join('\n')],
    ['const executor = runtimeExecutors.get(candidate.executorId);','const executor = executors.get(candidate.executorId);'],
    ['const executor = runtimeExecutors.get(domain.executorId);','const executor = executors.get(domain.executorId);'],
    ['candidate.ruleAtomIds.some((atomId) => !runtimeExecutableAtomIds.has(atomId))','candidate.ruleAtomIds.some((atomId) => !atoms.has(atomId))'],
    ['domain.ruleAtomIds.some((atomId) => !runtimeExecutableAtomIds.has(atomId))','domain.ruleAtomIds.some((atomId) => !atoms.has(atomId))'],
    ['      rulesRuntimeBinding: clone(rulesRuntimeBinding),\n      finiteActions,','      rulesRuntimeBinding: clone(rulesRuntimeBinding),\n      ...(extensionAt(envelope)?{rulesSupplement:extension.supplement}:{}),\n      finiteActions,'],
    ['const instantiated = rulesRuntime.instantiate(\n          envelope.state,','const extra=extensionAt(envelope);\n        const instantiated = (extra?extended:rulesRuntime).instantiate(\n          extra?extra.project(envelope.state,envelope):envelope.state,'],
    ['      applied = rulesRuntime.apply(state, resolved.action, {','      const extra=extensionAt(envelope);\n      applied = (extra?extended:rulesRuntime).apply(extra?extra.project(state,envelope):state, resolved.action, {']
  ])
  edit('scripts/personal/host.mjs',[['rosterSourceVersion:7','rosterSourceVersion:8']])
}
if(process.argv[1]===import.meta.filename){
  const target=resolve(process.argv[2])
  assert.match(target,/\/build\/personal-server-\w{6}$/)
  assert.equal(readFileSync(join(target,'.personal-staging'),'utf8'),'local')
  stageAbilities(target)
}
