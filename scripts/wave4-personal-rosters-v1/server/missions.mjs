// Only the tested PvE catalogue. Ordinary seats and tournament drafts keep their own card pools.
import {OFFICIAL_MISSION_ROUND_START_POLICY_V13 as dropPolicy} from '../../packages/rule-atoms/official-mission-round-start-policy-v13.mjs'
import {createOfficialMissionSupplyProfileV2} from '../../packages/source-data/official-mission-supply-profile-v2.mjs'
import assert from 'node:assert/strict'
const families=['hold_position','fire_in_the_sky','artefact_hunt','gather_the_resources','frontlines','divide_and_conquer','supply_drop']
const key=(family,scale)=>'faction_cards:mission_'+family+(scale==='Skirmish'?'__skirmish_':'')
export function missionCards(context,scale){
  return Object.fromEntries(families.map(family=>{
    const recordKey=key(family,scale)
    const profile=createOfficialMissionSupplyProfileV2({context,missionRecordKey:recordKey})
    assert.equal(profile.engagementScale,scale)
    const {name,gameLength,startingSupply,extraSupply,missionParams,scoringConditions,additionalConditions}=context.dataset.recordsByKey[recordKey].payload
    const lead=additionalConditions.match(/(\d+)\+ VPs/i)?.[1]
    assert(lead||family==='artefact_hunt')
    return [recordKey,{family,scale,name:name.replace(/\s*\(Skirmish\)/,'').trim(),rounds:Number(gameLength),startingSupply:Number(startingSupply),
      extraSupply:parseInt(extraSupply,10),lead:lead?Number(lead):null,missionParams,scoringConditions,additionalConditions}]
  }))
}
export async function missionOptions(setup,mission,source){
  const card=setup.aiMissionCards?.[mission]
  assert(card&&key(card.family,setup.scale)===mission,'MISSION_UNAVAILABLE')
  if(['fire_in_the_sky','artefact_hunt'].includes(card.family)||card.family==='gather_the_resources'&&setup.scale==='Skirmish'){
    return {wave3MissionSourceContext:await source()}
  }
  if(card.family==='hold_position')return {}
  return {engineeringMissionKey:mission,...(card.family==='supply_drop'?{missionRoundStartPolicy:dropPolicy}:{})}
}
export function verifyOpening(state,setup,mission){
  const card=setup.aiMissionCards[mission]
  const runtime=state.officialMissionRuntimeState
  const profile=state.officialGameplayDataBundle?.missionScoringProfile
  assert(card&&state.mission?.recordKey===mission&&runtime?.missionRecordKey===mission&&runtime.missionFamily===card.family&&profile?.recordKey===mission,'MISSION_BINDING_MISMATCH')
  assert.equal(profile.specialLeadWinThreshold,card.lead,'MISSION_LEAD_MISMATCH')
  assert.equal(Number(profile.gameLengthRounds),card.rounds,'MISSION_ROUNDS_MISMATCH')
  assert.equal(profile.startingSupply,card.startingSupply,'MISSION_SUPPLY_MISMATCH')
  assert.equal(profile.extraSupplyPerRound,card.extraSupply,'MISSION_EXTRA_MISMATCH')
  assert.equal(profile.engagementScale,card.scale,'MISSION_SCALE_MISMATCH')
  if(card.family==='supply_drop')assert.deepEqual(state.officialMissionRoundStartPolicy,dropPolicy)
}
