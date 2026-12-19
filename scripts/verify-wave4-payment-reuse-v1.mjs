// Replay real released card profiles through the payment kernel, including mutable input.
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { syncBuiltinESMExports } from 'node:module';
import { readFileSync } from 'node:fs';
import { freezeArmyBuilderReleaseValueV2 as freeze } from '../packages/source-data/official-army-builder-release-bundle-v2.mjs';
import { verifyOfficialCardBuildPaymentDataBundleV1 as verify } from '../packages/source-data/official-card-build-payment-data-bundle-v1.mjs';
import { enumerateOfficialAbilityResourcePaymentsV1 as enumerate,
  resolveOfficialAbilityResourcePaymentFromCardsV1 as resolve } from '../packages/rule-atoms/official-card-build-payment-rules-kernel-v1.mjs';

const catalogue = JSON.parse(readFileSync(new URL('../content/source-releases/wave3-20261112-army-builder-v2.json', import.meta.url)));
const source = catalogue.armyResourceBudgetDataBundle.factionArmyEligibilityDataBundle.cardDataBundle;
const cards = source.cardProfiles.filter(p => p.resourceType === 'CP' && p.resourceValue === 1)
  .slice(0, 3).map((p, i) => ({ cardInstanceId: String(i), officialCardRecordKey: p.recordKey,
    sourceRecordHash: p.sourceRecordHash, officialPayloadHash: p.payloadHash, readiness: 'ready' }));
const input = { cardDataBundle: source, cardInstances: cards, resourceType: 'CP', resourceCost: 2 };
function counted(run) {
  const original = crypto.createHash;
  let hashes = 0;
  try {
    crypto.createHash = (...args) => { hashes++; return original(...args); };
    syncBuiltinESMExports();
    return { value: run(), hashes };
  } finally {
    crypto.createHash = original;
    syncBuiltinESMExports();
  }
}
if (process.argv[2] !== 'unsafe') {
  const cold = counted(() => verify(structuredClone(source)));
  const menu = counted(() => enumerate(input));
  const immutable = freeze(structuredClone(source));
  verify(immutable);
  const warm = counted(() => enumerate({ ...input, cardDataBundle: immutable }));
  assert.deepEqual(menu.value, [['0', '1'], ['0', '1', '2'], ['0', '2'], ['1', '2']]);
  assert.deepEqual(menu.value, warm.value);
  console.log({ cold: cold.hashes, menu: menu.hashes, warm: warm.hashes });
  assert(cold.hashes >= source.cardProfiles.length);
  assert.equal(menu.hashes, cold.hashes + warm.hashes, 'only one release verification per menu');
  assert(!Object.isFrozen(source) && !Object.isFrozen(source.cardProfiles[0]));
  assert.equal(resolve(input).totalGenerated, 3);
  cards[0].readiness = 'exhausted';
  assert.deepEqual(enumerate(input), [['1', '2']]);
  assert.throws(() => resolve(input), /NOT_READY/);
  assert.deepEqual(enumerate({ ...input, resourceCost: 3 }), []);
  assert.deepEqual(enumerate({ ...input, resourceType: 'BM' }), []);
  cards[1].sourceRecordHash = 'bad';
  assert.throws(() => enumerate(input), /SOURCE_PROFILE_INVALID/);
  const altered = structuredClone(source);
  verify(altered);
  altered.cardProfiles[0].resourceValue++;
  assert.throws(() => enumerate({ ...input, cardDataBundle: altered }), /bundle_hash/);
}
if (process.argv[2] !== 'menu') {
  const shallow = Object.freeze(structuredClone(source));
  verify(shallow);
  shallow.cardProfiles[0].resourceValue++;
  assert.throws(() => verify(shallow), /bundle_hash/);
  let rows = freeze(structuredClone(source.cardProfiles));
  const getter = { ...structuredClone(source), get cardProfiles() { return rows; } };
  freeze(getter);
  verify(getter);
  rows = structuredClone(rows);
  rows[0].resourceValue++;
  assert.throws(() => verify(getter), /bundle_hash/, 'a frozen accessor may return new data');
  const proxy = new Proxy(freeze(structuredClone(source)), {});
  assert(counted(() => verify(proxy)).hashes > 0);
  assert(counted(() => verify(proxy)).hashes > 0);
}
console.log('payment checks passed');
