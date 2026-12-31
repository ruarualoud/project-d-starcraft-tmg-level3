import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {isDeepStrictEqual as equal} from 'node:util'
import {bindOfficialReleaseRulesRuntimeV2} from '../../packages/source-data/official-release-context-v2.mjs'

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
    return view
  }
  return Object.freeze({roomId,revision,project,runtime,supplement})
}
