import assert from 'node:assert/strict';
import {isDeepStrictEqual} from 'node:util';
import {hashStarcraftTmgContract as hash} from '../authoritative-engine/referee-crypto-v1.mjs';
import {OFFICIAL_ADMIRAL_ACTIVATION_EXCHANGE_ID} from '../source-data/official-stukov-infestation-source-v1.mjs';

export const FRIENDLY_UNIT_ENCODER='starcraft_seat_knowledge_features_v5';
const fields=['activeUnitId','friendlyUnitId','paymentCardInstanceIds','targetUnitId'];
export function isFriendlyUnitContract(native) {
  return native?.actionType==='resolve_characteristic_status_ability'
    && native.effectKind==='infestation_activation_exchange'
    && native.definitionId===OFFICIAL_ADMIRAL_ACTIVATION_EXCHANGE_ID
    && native.parameterKind==='official_characteristic_status_family_plan_v1'
    && native.executorId==='starcraft-tmg-official-current-product-match-runtime-v1'
    && native.executorVersion==='1.2.0'
    && isDeepStrictEqual([...native.parameterSchema?.required??[]].sort(),fields)
    && Array.isArray(native.parameterSchema?.friendlyUnitId?.enum);
}

// Trusted Host capability, never a model feature. Reuse the frozen native
// parameter query to check the entire target/payment/friendly combination.
export function createFriendlyUnitValidator({envelope,legalSpace,rulePort,seat}) {
  assert.equal(legalSpace.sideKey,seat);assert.equal(legalSpace.revision,envelope.stateRevision);
  assert.equal(legalSpace.stateHash,envelope.stateHash);
  const domains=new Map(legalSpace.parameterDomains.map(d=>[d.domainId,d]));
  const query=rulePort.bindParameterQuery(envelope.state,seat);
  const approved=new Set();
  return (candidate,native)=>{
    const outer=domains.get(candidate.proposal.domainId),actual=outer?.constraints?.delegateDomain??outer;
    assert.ok(isFriendlyUnitContract(actual)&&isDeepStrictEqual(actual,native),'V5_NATIVE_CONTRACT_REQUIRED');
    assert.equal(actual.sideKey,seat,'V5_WRONG_SEAT');
    assert.equal(candidate.semantic.actionType,actual.actionType,'V5_ACTION_MISMATCH');
    assert.equal(candidate.semantic.pieceId,actual.pieceId,'V5_ACTOR_MISMATCH');
    const fingerprint=hash(candidate.proposal);
    if(approved.has(fingerprint))return true;
    try {
      const value=query(outer,candidate.proposal.parameters);
      assert.deepEqual(value.canonicalParameters,candidate.proposal.parameters);
    } catch {throw Error('V5_NATIVE_COMBINATION_REJECTED');}
    approved.add(fingerprint);return true;
  };
}

export function projectFriendlyUnit(candidate,native,knowledge,seat) {
  assert.ok(isFriendlyUnitContract(native),'V5_NATIVE_CONTRACT_REQUIRED');
  assert.equal(native.sideKey,seat,'V5_WRONG_SEAT');
  const p=candidate.proposal.parameters;
  assert.deepEqual(Object.keys(p).sort(),fields,'V5_PARAMETER_FIELDS');
  assert.equal(p.activeUnitId,native.pieceId,'V5_ACTIVE_UNIT_MISMATCH');
  assert.ok(knowledge.refs.get(native.pieceId)?.startsWith('self/unit/'),'V5_ACTOR_NOT_VISIBLE_OWN');
  assert.ok(typeof p.friendlyUnitId==='string'&&native.parameterSchema.friendlyUnitId.enum.includes(p.friendlyUnitId),'V5_FRIENDLY_VALUE_INVALID');
  assert.ok(typeof knowledge.validateFriendlyUnitCandidate==='function','V5_NATIVE_VALIDATOR_REQUIRED');
  assert.equal(knowledge.validateFriendlyUnitCandidate(candidate,native),true,'V5_NATIVE_COMBINATION_REQUIRED');
  if(p.friendlyUnitId==='skip')return {choice:'skip'};
  const ref=knowledge.refs.get(p.friendlyUnitId);
  assert.ok(/^self\/unit\/\d+$/.test(ref??''),'V5_FRIENDLY_NOT_VISIBLE_OWN');
  return {unit:ref};
}
