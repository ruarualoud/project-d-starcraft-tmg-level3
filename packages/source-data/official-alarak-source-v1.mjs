export const ALARAK = 'army_units:alarak';
export const HIGHLORD = 'unit:alarak/highlord-of-the-tal-darim-any-phase@1';
export const SACRIFICE = 'unit:alarak/sacrifice-any-phase@1';
export const WRATH = 'unit:alarak/wrath-of-the-highlord-assault-phase@1';
export const WAVE = 'unit:alarak/destruction-wave-assault-phase@1';
export const EMPOWER = 'unit:alarak/empower-me-assault-phase@1';
export const ALARAK_PAYMENT_ATOM = 'rule-atom:wave4/friendly-damage-payment@1';
export const ALARAK_SACRIFICE_ATOM = 'rule-atom:wave4/incoming-damage-sacrifice@1';
const active = { actionKind:'active_ability', resourceType:'PE', resourceCost:0, paysFriendlyDamage:true };
const characteristicRoutes = new Map([
  [HIGHLORD, ['5d2f1b2c60d0ddec6a51cde9c25b382f8a7f71aff8eecde0561ff77dc0d0998b',
    { actionKind:'query_modifier', effectKind:'highlord_lost_supply' }]],
  [EMPOWER, ['b84ecf6f8f7ff2c3294fe380a97bc86805bfbea3be5435d9f3bbb23f55a3d28f',
    { ...active, effectKind:'weapon_characteristic_buff', characteristic:'roa', weaponScope:'bane blades', expiresAt:'cleanup_and_refresh' }]],
  [WAVE, ['46928bba12d6b0ddffbfeed4b9ffa151c4abb205e49f253683f10ec39dfa9fca',
    { ...active, effectKind:'alarak_destruction_wave', targetKind:'visible_enemy_within', rangeMilliInches:8000, damagePerHit:1 }]],
]);
export function compileAlarakCharacteristic(definition) {
  const row = characteristicRoutes.get(definition.definitionId);
  if (!row) return null;
  if (definition.recordKey !== ALARAK || definition.sourceFeatureHash !== row[0]) throw Error('ALARAK_SOURCE_CHANGED');
  return { ...row[1] };
}
