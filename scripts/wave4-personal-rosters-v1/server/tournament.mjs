import assert from 'node:assert/strict'
import {isDeepStrictEqual} from 'node:util'
import {MEETING} from './deployments.mjs'
import {lowWalls} from './table.mjs'

// Freeze the same reviewed records available to Standard players in the map browser.
// Retain legacy spelling and ordering for the existing cards.
export function tournamentCards(legacy,missions,deployments){
  const pool=(old,source)=>{
    for(const id of Object.keys(old))assert(Object.hasOwn(source,id))
    const rows={...old}
    for(const [id,card] of Object.entries(source))rows[id]??=card.name
    assert.equal(Object.keys(rows).length,7)
    return rows
  }
  const meetingHash=deployments[MEETING]?.releaseHash
  assert(meetingHash)
  return {maps:legacy.maps,missions:pool(legacy.missions,missions),deployments:pool(legacy.deployments,deployments),meetingHash}
}
export function frozenCards(saved,legacy,current){
  if(current&&isDeepStrictEqual(saved,current))return current
  if(current&&isDeepStrictEqual(saved,legacy))return legacy
  return null
}
export function agreement(d){
  if(!d.cards.meetingHash)return []
  return lowWalls[d.selected?.deployments]?.[d.seedId]??[]
}
export function tournamentOpening(first,setup,legacy,scope,extra){
  const d=first.draft
  if(!d)return {}
  const cards=frozenCards(d.cards,legacy,setup?.draftCards)
  if(!cards||first.ai||first.aiJob||setup.scale!=='Standard'||first.abilityScope!==scope||
     !Object.hasOwn(cards.maps,d.seedId)||!Object.hasOwn(cards.missions,d.selected.missions)||
     !Object.hasOwn(cards.deployments,d.selected.deployments))throw Error('DRAFT_CARD_UNAVAILABLE')
  if(cards===legacy)return {}
  const walls=agreement(d)
  if(walls.length&&!isDeepStrictEqual(d.agreedLowWalls,walls))throw Error('DRAFT_WALL_AGREEMENT_REQUIRED')
  // The official draft kernel also verifies cards eliminated after both secret picks.
  const useMeeting=['player1','player2'].some(side=>d.offers[side][d.picks[side]].deployments.includes(MEETING))
  if(useMeeting&&(!extra||cards.meetingHash!==extra.card.releaseHash))throw Error('DEPLOYMENT_UNAVAILABLE')
  return {expanded:true,inputs:useMeeting?extra.candidate:undefined}
}
