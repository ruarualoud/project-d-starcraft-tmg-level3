import {hashStarcraftTmgContract as hash} from '../authoritative-engine/referee-crypto-v1.mjs';
import {OFFICIAL_TERRAN_CHARGE_ID} from '../source-data/official-terran-charge-source-v1.mjs';
import {isDeepStrictEqual} from 'node:util';
export const OFFICIAL_TERRAN_CHARGE_PARENT_KEY='pendingOfficialTerranChargeImpact';
export const OFFICIAL_TERRAN_CHARGE_IMPACT_POLICY_V1=Object.freeze({
  schema:'starcraft_tmg_terran_charge_impact_policy_v1',version:'1.0.0',definitionId:OFFICIAL_TERRAN_CHARGE_ID,
  conditionalImpactCatalogueRoute:true,reusesSharedImpact:true,effectDoesNotCompleteAnotherAction:true,newGameAtoms:0,trainingTruth:false,
});
export function hasOfficialTerranChargeImpactPolicyV1(state){
  if(state.officialTerranChargeImpactPolicy===undefined)return false;
  if(!isDeepStrictEqual(state.officialTerranChargeImpactPolicy,OFFICIAL_TERRAN_CHARGE_IMPACT_POLICY_V1))throw Error('TERRAN_CHARGE_IMPACT_POLICY_INVALID');
  return true;
}
export function inspectOfficialTerranChargeWitnessV1(state,witness){
  if(!witness)return null;
  const {witnessHash,...body}=witness,actor=state.pieces.find(p=>p.id===witness.actorPieceId);
  if(witnessHash!==hash(body)||witness.round!==Number(state.round)||witness.phase!==state.phase||state.phase!=='assault'
    ||!actor||actor.sideKey!==witness.sideKey||!Array.isArray(witness.declaredTargetUnitIds)||!witness.declaredTargetUnitIds.length
    ||!state.chargeActionHistory?.some(h=>h.round===witness.round&&h.pieceId===actor.id&&h.outcome==='success'
      &&h.chargeResolutionPlanHash===witness.chargeResolutionPlanHash))throw Error('TERRAN_CHARGE_WITNESS_INVALID');
  return witness;
}
// This grant contains source identity and an already-committed Charge, never
// caller-provided IMPACT dice, damage, target sets or chance results.
export function readOfficialTerranChargeImpactGrantV1(state){
  const parent=state[OFFICIAL_TERRAN_CHARGE_PARENT_KEY];if(!parent||parent.stage!=='impact')return null;
  const {parentHash,...body}=parent,bundle=state.officialReactionFamilySourceBundle,
    route=bundle?.routes.find(r=>r.definitionId===OFFICIAL_TERRAN_CHARGE_ID),
    resolution=state.officialReactionResolutionHistory?.find(r=>r.triggerHash===parent.triggerHash),
    effect=resolution?.effects.find(e=>e.definitionId===OFFICIAL_TERRAN_CHARGE_ID&&e.effectKind==='successful_charge_impact');
  if(parentHash!==hash(body)||parent.sourceBundleHash!==bundle?.bundleHash||!route||route.routeHash!==parent.routeHash
    ||!resolution?.consumedByHost||resolution.resolutionHash!==parent.resolutionHash
    ||resolution.triggerKind!=='after_successful_charge'||!effect||effect.sourceFeatureHash!==route.sourceFeatureHash
    ||effect.targetPieceId!==parent.witness.actorPieceId||effect.sideKey!==parent.witness.sideKey
    ||effect.chargeResolutionPlanHash!==parent.witness.chargeResolutionPlanHash)
    throw Error('TERRAN_CHARGE_IMPACT_GRANT_INVALID');
  inspectOfficialTerranChargeWitnessV1(state,parent.witness);
  return{actorPieceId:parent.witness.actorPieceId,sideKey:parent.witness.sideKey,
    declaredTargetUnitIds:[...parent.witness.declaredTargetUnitIds],chargeResolutionPlanHash:parent.witness.chargeResolutionPlanHash,
    impactHitModifier:parent.witness.impactHitModifier,definitionId:route.definitionId,sourceFeatureHash:route.sourceFeatureHash,
    abilityName:route.abilityName,impactDicePerEligibleModel:route.impactDicePerEligibleModel,hitThreshold:route.hitThreshold,
    triggerHash:parent.triggerHash,parentHash};
}
