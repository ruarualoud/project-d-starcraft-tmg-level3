export const OFFICIAL_TERRAN_CHARGE_ID='card:barracks__reactor_/terran-charge-any@1';
export const OFFICIAL_TERRAN_CHARGE_COMPONENTS_V1=Object.freeze({
  [OFFICIAL_TERRAN_CHARGE_ID]:Object.freeze({recordKey:'tactical_cards:barracks__reactor_',sourceKind:'card_feature',
    resourceType:null,resourceCost:0,phase:'assault',abilityName:'Terran Charge',
    sourceText:'Terran Charge <Reaction> <Assault Phase>: Immediately after a Friendly Biological Unit completes a successful Charge, resolve the IMPACT (1) 4+ effect.',
    spec:Object.freeze({effectKind:'successful_charge_impact',triggerKind:'after_successful_charge',
      nativeChargeImpactOwner:true,requiredTargetTag:'biological',impactDicePerEligibleModel:1,hitThreshold:4,effectDuration:'immediate'})}),
});
