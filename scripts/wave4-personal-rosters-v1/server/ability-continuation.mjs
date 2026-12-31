import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {isDeepStrictEqual as equal} from 'node:util'
import {bindOfficialReleaseRulesRuntimeV2} from '../../packages/source-data/official-release-context-v2.mjs'
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs'
import {createOfficialPsionicTransferRuntimeV1} from '../../packages/product-composition/official-psionic-transfer-runtime-v1.mjs'

// The scope change adds cards to the catalogue. A Shade already on the table
// is bound to the old catalogue through its source bundle. Carry it forward
// only if the entire source (rules, definitions, routes, dataset) is identical.
function transferProjection(base,next,prior,expanded){
  const before=base.officialPsionicTransferSourceBundle,after=next.officialPsionicTransferSourceBundle
  if(!before||before.bundleHash===after?.bundleHash)return
  const rules=({sourceCatalogueHash,bundleHash,...definition})=>definition
  const checker=(context,state)=>createOfficialPsionicTransferRuntimeV1({
    context,state,source:state.officialPsionicTransferSourceBundle
  }).validatedEffects
  let validateOld,validateNew
  return (state,view)=>{
    const pending=state.pendingPsionicTransferEffects
    if(!pending?.some(e=>!e.consumed))return
    assert(state.phase==='movement'&&!state.pendingPsionicTransferRoundEnd,'PSIONIC_TRANSFER_CONTINUATION_WINDOW_INVALID')
    assert(after&&equal(rules(before),rules(after)),'PSIONIC_TRANSFER_CONTINUATION_SOURCE_CHANGED')
    validateOld??=checker(prior.context,base)
    validateNew??=checker(expanded.context,next)
    const active=validateOld(state)
    const replacements=new Map()
    view.pendingPsionicTransferEffects=pending.map(effect=>{
      if(effect.consumed)return effect
      const {effectHash,...body}=effect
      assert(!replacements.has(effectHash)&&effect.round===Number(state.round),'PSIONIC_TRANSFER_CONTINUATION_DUPLICATE')
      const updated={...body,sourceBundleHash:after.bundleHash}
      const newHash=hash(updated)
      replacements.set(effectHash,newHash)
      return {...updated,effectHash:newHash}
    })
    // Retain the original sourcePlanHash, log, token, payment and usage limit.
    // Only the matching reference in the projected use history follows the effect.
    view.psionicTransferUseHistory=state.psionicTransferUseHistory.map(row=>{
      const effectHash=replacements.get(row.effectHash)
      if(!effectHash)return row
      replacements.delete(row.effectHash)
      return {...row,effectHash}
    })
    assert.equal(replacements.size,0)
    assert.equal(validateNew(view).length,active.length)
  }
}

// Only the invited test game that requested this continuation. The public ID is not a seat credential.
// Keep r0..r11, all signatures, dependencies, leases and seat identities. On the first new command
// record the supplemental rules identity in the signed successor. Never rewrite stored envelopes.
export const resumeAt=roomId=>createHash('sha256').update(roomId).digest('hex')===
  '20162c4741f4d6c9de62d4f73b13a68dc6b85c0f1acde160c98750bf75c479cb'?11:null

export function abilityContinuation({roomId,revision,base,next,prior,expanded}){
  assert(Number.isSafeInteger(revision)&&revision>0)
  const runtime=bindOfficialReleaseRulesRuntimeV2({context:expanded.context,runtime:expanded.runtime})
  const previous=bindOfficialReleaseRulesRuntimeV2({context:prior.context,runtime:prior.runtime})
  const binding=runtime.releaseBinding
  assert.equal(binding.releaseId,previous.releaseBinding.releaseId)
  assert.equal(binding.normalizedDatasetHash,previous.releaseBinding.normalizedDatasetHash)
  assert.equal(binding.sourceSnapshotHash,previous.releaseBinding.sourceSnapshotHash)
  assert.equal(runtime.descriptor.productionRoomEligible,false)
  const diff=[]
  for(const field of new Set([...Object.keys(base),...Object.keys(next)])){
    if(equal(base[field],next[field]))continue
    assert(/^official[A-Za-z0-9]+(Bundle|Policy|Descriptor|Profile|Version|Timing|Routes|RoundEnd|Beacons|Enabled)$/.test(field),
      'Unexpected change outside static rules: '+field)
    assert(Object.hasOwn(next,field),'Cannot remove a bound source')
    diff.push(field)
  }
  const supplement=Object.freeze({fromRevision:revision,sourceRuntimeHash:previous.descriptor.runtimeHash,
    runtimeHash:binding.runtimeHash,manifestHash:binding.manifestHash,scope:'wave4_roster_v8'})
  const carry=transferProjection(base,next,prior,expanded)
  const project=(state,envelope)=>{
    assert.equal(envelope.roomId,roomId)
    assert.equal(envelope.matchBinding.rulesRuntimeBinding.runtimeHash,supplement.sourceRuntimeHash)
    if(envelope.stateRevision>revision){
      assert.deepEqual(state.officialRosterSupplement,supplement)
      return state
    }
    assert.equal(envelope.stateRevision,revision)
    const view={...state,officialRosterSupplement:supplement}
    for(const field of diff){
      assert.deepEqual(state[field],base[field],field+' changed during play')
      view[field]=next[field]
    }
    carry?.(state,view)
    return view
  }
  return Object.freeze({roomId,revision,project,runtime,supplement})
}
