import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'

// Patch the pinned native host before packaging. Never modify live assets in place.
export function stageOrders(root){
 function change(file, edits){
   const target=path.join(root,file)
   let src=fs.readFileSync(target,'utf8')
   for(const [key,value] of edits){
     assert.equal(src.split(key).length,2,file+' / '+key)
     src=src.replace(key,()=>value)
   }
   fs.writeFileSync(target,src)
 }
 change('packages/authoritative-engine/transition-v1.mjs',[
  ['ownedEnvelopes.add(envelope);',`ownedEnvelopes.add(envelope);
    // Only apply can supply a computed hash. This exact normalized, frozen
    // next state was hashed for the receipt. Imported checkpoints still
    // require independent normalization and validation on their first read.
    if (computedStateHash !== undefined && shareParts && isFrozenJsonV1(envelope))
      ownedEnvelopeValidatedStates.set(envelope, state);`],
  ['let preparedTransition = null;',`let preparedTransition = null;
  // At most one short-lived calculation per engine. It contains no authority
  // to execute. Fresh previews still issue distinct seals and recheck bindings.
  let draft = null;`],
  ['const calculated = calculatePreviewCore(envelope, authority.seatKey, input);',`const eligible = reusePreview && input.proposal && !input.candidateId
        && ownedEnvelopeValidatedStates.has(envelope) && isFrozenJsonV1(envelope);
      const hit = !!(eligible && draft && draft.until > performance.now()
        && draft.envelope === envelope && draft.grant === authority.grantId
        && draft.seat === authority.seatKey && draft.recovery === authority.recoveryRevision
        && isDeepStrictEqual(draft.proposal, input.proposal)
        && draft.legal === buildLegalSpace(envelope, authority.seatKey)
        && draft.legal.legalSpaceHash === draft.calculated.core.legalSpaceHash);
      const calculated = hit ? draft.calculated : calculatePreviewCore(envelope, authority.seatKey, input);`],
  ['if (calculated.sourceKey) {',`if (input.checkOnly === true) {
        if (!hit && eligible && calculated.sourceKey) {
          const legal = buildLegalSpace(envelope, authority.seatKey);
          if (isFrozenJsonV1(legal) && legal.legalSpaceHash === core.legalSpaceHash) {
            draft = {envelope, legal, grant:authority.grantId, recovery:authority.recoveryRevision,
              seat:authority.seatKey, proposal:structuredClone(input.proposal),
              calculated:deepFreeze(calculated), until:performance.now()+45000};
          }
        }
      } else if (calculated.sourceKey) {
        draft = null;`],
  ['return deepFreeze({ ok: true, preview: previewArtifact });','return deepFreeze({ ok: true, preview: previewArtifact, reused: hit });'],
  ['preparedTransition = null;\n      return','preparedTransition = null;\n      draft = null;\n      return']
 ])
 change('packages/room-runtime/in-memory-room-v1.mjs',[
  ['const result = authorityEngine.preview({',`const result = authorityEngine.preview({
      checkOnly: input.checkOnly === true,`],
  ['if (!result.ok) return commitRejection(aggregate, grant, "preview", result);',`if (!result.ok) return input.checkOnly === true ? result : commitRejection(aggregate, grant, "preview", result);`],
  ['next.previews[result.preview.previewId] = {',`if (input.checkOnly === true) return deepFreeze({ok:true,checkedOnly:true,
      stateRevision:aggregate.stateRevision,legalSpaceHash:result.preview.core.legalSpaceHash});
    next.previews[result.preview.previewId] = {`],
  ['confirmationRequired: result.preview.core.confirmationPolicy.requiresExplicitHuman, room: roomSummary(next)',`confirmationRequired: result.preview.core.confirmationPolicy.requiresExplicitHuman,
        ...(result.reused ? {reused:true}:{}), room: roomSummary(next)`]
 ])
 change('packages/http-adapter/handler-v1.mjs',[
  ['result = await runtime.previewAction({ roomId, seatToken, proposal: body.proposal, candidateId: body.candidateId });',`const dry = body.checkOnly === true && roomId.startsWith("product-wave4-pvp-");
      if (dry && (!Number.isSafeInteger(body.expectedStateRevision) ||
          ![body.expectedMatchBindingHash,body.expectedLegalSpaceHash,body.expectedStateHash]
            .every(x=>typeof x==="string" && x.length>0 && x.length<256)))
        return failure(400,endpoint,"LEGAL_SPACE_STALE");
      result = await runtime.previewAction({ roomId, seatToken, proposal: body.proposal, candidateId: body.candidateId,
        ...(dry ? {checkOnly:true,expectedStateRevision:body.expectedStateRevision,
          expectedStateHash:body.expectedStateHash,expectedLegalSpaceHash:body.expectedLegalSpaceHash,
          expectedMatchBindingHash:body.expectedMatchBindingHash}:{}) });`],
  ['let proof = null, previewMs = null, firstLease = null;', 'let proof = null, previewMs = null, firstLease = null, reused = false;'],
  ['previewMs=performance.now()-start;', 'previewMs=performance.now()-start; reused=sealed.reused===true;'],
  ['{ const body = submitted;',`{ const {firstSession, ...body} = submitted;
      const firstProof = !proof && Object.hasOwn(submitted,"firstSession");
      if(firstProof && (typeof firstSession!=="string" || !firstSession.trim() || firstSession.length>256 ||
        Object.hasOwn(body,"leaseId") || Object.hasOwn(body,"leaseFence")))
        return failure(400,endpoint,"CLIENT_AUTHORITY_FIELD_REJECTED");`],
  ['body.previewContentHash, body.leaseId, body.idempotencyKey]', 'body.previewContentHash, firstProof ? firstSession : body.leaseId, body.idempotencyKey]'],
  ['!Number.isSafeInteger(body.leaseFence) || body.leaseFence < 1 ||\n          !Number.isSafeInteger(body.expectedStateRevision)', '(!firstProof && (!Number.isSafeInteger(body.leaseFence) || body.leaseFence < 1)) ||\n          !Number.isSafeInteger(body.expectedStateRevision)'],
  ['const split = performance.now();',`if(firstProof){
        const auth=await runtime.legalSpace({roomId,seatToken});
        if(!auth.ok)return response(statusFor(auth),endpoint,auth);
        const issued=await runtime.claimControl({roomId,seatToken,sessionId:firstSession,firstUse:true,
          expectedStateRevision:body.expectedStateRevision,expectedStateHash:auth.legalSpace.stateHash});
        if(!issued.ok)return response(statusFor(issued),endpoint,issued);
        const {leaseFence,leaseId,sessionId}=issued.controlLease;
        if(leaseFence!==1 || sessionId!==firstSession)return failure(409,endpoint,"CONTROL_LEASE_FENCED");
        firstLease={leaseFence,leaseId,sessionId};
        Object.assign(body,{leaseFence,leaseId});
      }
      const split = performance.now();`],
  ['proof && applied.ok ? {response:{...reply.response,listedPreview:proof,','(proof || firstLease) && applied.ok ? {response:{...reply.response,...(proof?{listedPreview:proof}:{}),'],
  ['...(proof?{"x-pd-preview-ms":', '...(reused?{"x-pd-reused":"1"}:{}),...(proof?{"x-pd-preview-ms":']
 ])
 change('scripts/serve-wave4-pvp-engineering-v1.mjs',[
  ["', room;dur='+(begin-waitForRoom).toFixed(2)+acquisition}",`', room;dur='+(begin-waitForRoom).toFixed(2)+acquisition+
            (answer.headers?.['x-pd-reused']==='1'||answer.response?.result?.reused===true?', reused;dur=1':'')+
            (answer.headers?.['x-pd-preview-ms']?', preview;dur='+answer.headers['x-pd-preview-ms']:'')+
            (answer.headers?.['x-pd-commit-ms']?', confirm;dur='+answer.headers['x-pd-commit-ms'].replace(',',', apply;dur='):'')}`]
 ])
}
