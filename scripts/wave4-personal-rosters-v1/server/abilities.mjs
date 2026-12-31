// This manifest selects existing source-backed handlers. Never synthesize effects from the title.
const beacons=['card:warp_prism/warp-conduit-any@1','card:dropship/ready-for-dust-off-any@1','card:overlord/ventral-sacs-any@1']
const list=text=>text.trim().split(/\s+/).map(name=>'card:'+name+'-any@1')
const routes={
  battlefieldModifierDefinitionIds:list(`
    observer/surveillance orbital_command/scanner-sweep overseer/oversight-mode
    accelerating_creep/living-glob-of-tissue accelerating_creep/creep-removal
    malignant_creep/living-glob-of-tissue malignant_creep/creep-removal
    reactive_creep/living-glob-of-tissue reactive_creep/creep-removal reactive_creep/reactive-tissue`),
  relocationDefinitionIds:list(`
    barracks/go-go-go barracks__proxy_/go-go-go barracks__proxy_/armed-and-ready
    barracks__tech_lab_/go-go-go orbital_command/comsat-station
    raynor_s_raiders/ready-for-pickup spawning_pool__six_pool_/timing-push`),
  reactionDefinitionIds:list(`
    academy/advanced-training daelaam/dae-uhl overcharged_nexus/photon-overcharge
    templar_archives/ancestral-wisdom`),
  unitLifecycleDefinitionIds:list(`
    daelaam/mass-recall defiler_mound/tunnel-network dropship/strap-in
    nexus/strategic-recall overcharged_nexus/strategic-recall`)
}
const characteristics=list(`
  armory/vehicle-weapons barracks__tech_lab_/let-s-have-a-blast defiler_mound/poisonous-essence
  engineering_bay/infantry-weapons factory/field-repair factory__tech_lab_/field-repair
  factory__tech_lab_/pound-em-flat forge/ground-weapons gate_chronoboosted/quick-strikes
  gate_chronoboosted/zealous-charge gateway/quick-strikes hatchery/lie-in-wait
  healing_pathogen/universal-carrier hydralisk_den/missile-attacks nerazim/darkness-descends
  nova_covert_ops/mark-for-death roach_warren/nasty-surprise spawning_pool/feral-rage
  spawning_pool__six_pool_/feral-rage templar_caste/our-duty-is-unending twilight_council/weapons-of-the-firstborn
  void_seeker/anakh-su-n warp_gate/quick-strikes zerg_swarm/rapid-burrowing zagara_s_swarm/scourge-queen`)
const unique=list('khalai/bound-by-the-khala nexus/ancient-pride warp_gate/warp-in lair/predation supply_depot/additional-supply-depots')
const selected=list(`terran_armed_forces/tactical-retreat terran_armed_forces/terran-tenacity kerrigan_s_swarm/wild-mutation
  accelerating_creep/speed-on-creep kerrigan_s_swarm/zerg-creep zagara_s_swarm/zerg-creep zerg_swarm/zerg-creep`)
export function addCardAbilities({inputs,candidates,sets,characteristicDefinitionIds,dependencies,support}){
  const owned=new Set(candidates.flatMap(c=>[c.factionRecordKey,...c.tacticalCardRecordKeys]))
  const definitions=inputs.context.resources.abilityIdentities.definitions.filter(d=>owned.has(d.recordKey))
  const onTable=id=>definitions.some(d=>d.definitionId===id)
  const add=(key,ids)=>{if(ids.length)sets[key]=[...new Set([...(sets[key]??[]),...ids])]}
  const landing=beacons.filter(onTable)
  add('battlefieldModifierDefinitionIds',landing)
  const roster={},runtime={}
  const has=name=>owned.has('tactical_cards:'+name)
  for(const [key,ids] of Object.entries(routes))add(key,ids.filter(onTable))
  for(const id of characteristics.filter(onTable))if(!characteristicDefinitionIds.includes(id))characteristicDefinitionIds.push(id)
  for(const id of unique.filter(onTable))support.support.push(id)
  for(const id of selected.filter(onTable))if(!support.selected.includes(id))support.selected.push(id)
  dependencies.push(...support.selected,...support.support)
  if(has('observer')||has('orbital_command')||has('overseer'))roster.includeIndicatorDetectionHiddenLoss=true
  if(has('lair'))runtime.includeReleaseLairPredation=true
  if(has('warp_gate'))runtime.includeFireWallWarpGateSet=true
  if(has('void_seeker')){
    dependencies.push('card:void_seeker/personal-transport-any@1')
    roster.includePersonalTransport=roster.includeActionPerformedStatusLifecycle=true
  }
  if(has('defiler_mound'))runtime.includeReleaseMoundAssaultOrder=true
  if(has('nerazim'))roster.includeHiddenExpiryCleanup=true
  if(has('reactive_creep'))runtime.includeReleaseReactiveCreep=true
  if(has('malignant_creep'))runtime.includeReleaseMalignantCreep=true
  if(has('templar_caste')){
    dependencies.push('card:templar_caste/khassar-de-templari-any@1')
    roster.includeKhassarMovement=true
    // The movement owner cannot suspend a delegated action for a hidden-loss reaction.
    if(!has('nerazim'))Object.assign(runtime,{includeReleaseKhassar:true,includeKhassarMovement:true,includeKhassarRun:true,
      includeKhassarEndActivationOverwatch:true,includeKhassarSupplyLoss:true})
  }
  if(has('overcharged_nexus')&&landing.length)runtime.includeExternalBeaconEntryObservation=true
  return {roster,runtime,beacon:landing.length?landing:undefined}
}
