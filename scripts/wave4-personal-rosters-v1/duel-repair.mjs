// Resume the same interactive test session after inspecting a new legal-space shape.
import {randomUUID} from 'node:crypto'
import assert from 'node:assert/strict'
export async function repair({api,bot,save,moves}){
  const prior=await bot()
  assert.equal(prior.acting,'player1')
  const {legalSpace}=await api('/legal-space',{})
  const domain=legalSpace.parameterDomains.find(d=>d.actionType==='finish_activation')
  assert(domain&&domain.parameterSchema.required.length===0)
  const proposal={kind:'parameterized',domainId:domain.domainId,parameters:{}}
  const {preview:p}=await api('/preview',{proposal})
  const {controlLease:l}=await api('/control-lease',{sessionId:randomUUID()})
  await api('/commit',{previewId:p.previewId,previewToken:p.previewToken,previewContentHash:p.previewSeal.contentHash,
    leaseId:l.leaseId,leaseFence:l.leaseFence,expectedStateRevision:prior.revision,idempotencyKey:randomUUID()})
  const n=await bot()
  assert.equal(n.revision,prior.revision+1)
  const move={actor:prior.acting,action:p.core.action.actionType,revision:n.revision,stateHash:n.stateHash,next:n.acting}
  save('move-'+n.revision,move);moves.push(move);console.log('accepted',move)
}
