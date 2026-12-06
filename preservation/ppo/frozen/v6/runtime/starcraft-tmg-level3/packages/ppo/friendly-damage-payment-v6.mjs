import assert from 'node:assert/strict';
import {isDeepStrictEqual} from 'node:util';
import {hashStarcraftTmgContract as hash} from '../authoritative-engine/referee-crypto-v1.mjs';
import {ALARAK,WAVE,EMPOWER} from '../source-data/official-alarak-source-v1.mjs';
import {alarakPaymentChoices} from '../product-composition/official-alarak-payment-v1.mjs';
import {resolveOfficialCurrentProductCasualtyDomainV1} from '../product-composition/official-selected-roster-ranged-action-runtime-v1.mjs';
export const PAYMENT_ENCODER='starcraft_seat_knowledge_features_v6';
const effects=new Map([[WAVE,'alarak_destruction_wave'],[EMPOWER,'weapon_characteristic_buff']]);
export const isReviewedDamageDefinition=native=>effects.has(native?.definitionId);
function fields(native){return ['activeUnitId','friendlyDamagePayment','paymentCardInstanceIds',...(native.definitionId===WAVE?['targetUnitId']:[])].sort();}
export function isReviewedDamageContract(native){
  return effects.has(native?.definitionId)&&effects.get(native.definitionId)===native.effectKind
    && native.actionType==='resolve_characteristic_status_ability'&&native.phase==='assault'
    && native.parameterKind==='official_characteristic_status_family_plan_v1'
    && native.executorId==='starcraft-tmg-official-current-product-match-runtime-v1'&&native.executorVersion==='1.2.0'
    && isDeepStrictEqual([...(native.parameterSchema?.required??[])].sort(),fields(native))
    && Array.isArray(native.parameterSchema?.friendlyDamagePayment?.enum);
}
// Trusted Host-only validation; the model receives no state, IDs, or rule truth.
export function createDamagePaymentValidator({envelope,legalSpace,rulePort,seat}){
  assert.equal(legalSpace.sideKey,seat);assert.equal(legalSpace.revision,envelope.stateRevision);assert.equal(legalSpace.stateHash,envelope.stateHash);
  const domains=new Map(legalSpace.parameterDomains.map(d=>[d.domainId,d])),query=rulePort.bindParameterQuery(envelope.state,seat),cache=new Map(),actorChoices=new Map();
  return (candidate,native)=>{
    const outer=domains.get(candidate.proposal.domainId),actual=outer?.constraints?.delegateDomain??outer;
    assert.ok(isReviewedDamageContract(actual)&&isDeepStrictEqual(actual,native),'V6_EXACT_NATIVE_CONTRACT');
    assert.equal(actual.sideKey,seat,'V6_WRONG_SEAT');assert.equal(candidate.semantic.actionType,actual.actionType,'V6_ACTION_MISMATCH');assert.equal(candidate.semantic.pieceId,actual.pieceId,'V6_ACTOR_MISMATCH');assert.equal(candidate.semantic.definitionId,actual.definitionId,'V6_DEFINITION_MISMATCH');
    const p=candidate.proposal.parameters;assert.deepEqual(Object.keys(p).sort(),fields(actual),'V6_REQUIRED_FIELDS');assert.equal(p.activeUnitId,actual.pieceId,'V6_ACTIVE_UNIT_MISMATCH');
    const actor=envelope.state.pieces.find(x=>x.id===actual.pieceId);assert.ok(actor?.sideKey===seat&&actor.officialUnitRecordKey===ALARAK,'V6_EXACT_NATIVE_ACTOR');
    const fingerprint=hash(candidate.proposal);if(cache.has(fingerprint))return cache.get(fingerprint);
    try{const canonical=query(outer,p);assert.deepEqual(canonical.canonicalParameters,p);}catch{throw Error('V6_NATIVE_COMBINATION_REJECTED');}
    if(!actorChoices.has(actor.id))actorChoices.set(actor.id,alarakPaymentChoices(envelope.state,actor));
    const choice=actorChoices.get(actor.id).find(x=>x.id===p.friendlyDamagePayment);assert.ok(choice,'V6_NATIVE_PAYMENT_CHOICE');
    const selected=resolveOfficialCurrentProductCasualtyDomainV1(choice.domain,choice.selectionHash),parts=p.friendlyDamagePayment.split(' / ');
    assert.equal(parts[0],choice.donorId);assert.deepEqual(parts.slice(1),selected.casualtyModelIds,'V6_ORDERED_CASUALTIES');
    const proof={donorId:choice.donorId,modelIds:[...selected.casualtyModelIds]};cache.set(fingerprint,proof);return proof;
  };
}
export function projectDamagePayment(candidate,native,knowledge,seat){
  assert.ok(isReviewedDamageContract(native),'V6_EXACT_NATIVE_CONTRACT');assert.equal(native.sideKey,seat,'V6_WRONG_SEAT');
  const p=candidate.proposal.parameters;assert.deepEqual(Object.keys(p??{}).sort(),fields(native),'V6_REQUIRED_FIELDS');
  assert.ok(typeof p.friendlyDamagePayment==='string'&&native.parameterSchema.friendlyDamagePayment.enum.includes(p.friendlyDamagePayment),'V6_PAYMENT_ENUM');
  assert.ok(knowledge.refs.get(native.pieceId)?.startsWith('self/unit/'),'V6_ACTOR_NOT_VISIBLE_OWN');assert.ok(typeof knowledge.validateDamagePaymentCandidate==='function','V6_NATIVE_VALIDATOR_REQUIRED');
  const proof=knowledge.validateDamagePaymentCandidate(candidate,native),donor=knowledge.refs.get(proof.donorId);
  assert.ok(/^self\/unit\/\d+$/.test(donor??''),'V6_DONOR_NOT_VISIBLE_OWN');
  const casualties=proof.modelIds.map(id=>{const ref=knowledge.refs.get(id);assert.ok(ref?.startsWith(donor+'/model/'),'V6_CASUALTY_NOT_VISIBLE_UNDER_DONOR');return ref;});
  // Preserve the original scalar-reference feature bytes for non-casualty payments.
  if(!proof.modelIds.length){assert.equal(p.friendlyDamagePayment,proof.donorId);return donor;}
  return {donor,casualties};
}
