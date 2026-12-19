import assert from 'node:assert/strict';
import { immutableEnumerationV1 } from '../packages/product-composition/immutable-enumeration-v1.mjs';

let calls = 0;
const run = (state, options = {}) => {
  calls++;
  if (options.sideKey === 'error') throw Error('denied');
  return { parameterDomains: [{ side: options.sideKey ?? state.side, value: state.piece.value,
    disabled: options.includeDisabled, web: options.seatOwnedWebMenu }] };
};
const read = immutableEnumerationV1(run);
const state = Object.freeze({ side: 'p1', piece: Object.freeze({ value: 3 }) });
const a = read(state, { sideKey: 'p1' });
a.parameterDomains[0].value = 6;
const b = read(state, { sideKey: 'p1' });
assert.equal(b.parameterDomains[0].value, 3);
assert.equal(calls, 1);
b.parameterDomains.length = 0;
assert.equal(read(state, { sideKey: 'p1' }).parameterDomains.length, 1);
assert.equal(read(state, { sideKey: 'p2' }).parameterDomains[0].side, 'p2');
assert(read(state, { sideKey: 'p1', includeDisabled: true }).parameterDomains[0].disabled);
assert(read(state, { sideKey: 'p1', seatOwnedWebMenu: true }).parameterDomains[0].web);
read(Object.freeze({ ...state }), { sideKey: 'p1' });
immutableEnumerationV1(run)(state, { sideKey: 'p1' });
assert.equal(calls, 6);
const mutable = Object.freeze({ piece: { value: 0 } });
read(mutable);
mutable.piece.value = 2;
assert.equal(read(mutable).parameterDomains[0].value, 2);
let value = 1;
const accessor = Object.freeze({ piece: Object.freeze({ get value() { return ++value; } }) });
assert.notDeepEqual(read(accessor), read(accessor));
const proxy = new Proxy(state, {});
read(proxy); read(proxy);
read(state, { matchBinding: {} }); read(state, { matchBinding: {} });
read(state, { get sideKey() { return 'p1'; } });
read(state, { get sideKey() { return 'p1'; } });
assert.throws(() => read(state, { sideKey: 'error' }), /denied/);
assert.throws(() => read(state, { sideKey: 'error' }), /denied/);
assert.equal(calls, 18);
console.log('independent snapshots, flags, bindings, mutations and errors checked');

let projections=0;
const normalized=immutableEnumerationV1((state,o)=>{
  projections++;
  return {enabled:o.includeDisabled!==true,web:o.seatOwnedWebMenu===true};
},{falseFlagsAreDefaults:true});
const enabled=normalized(state,{sideKey:'p1'});
assert.deepEqual(normalized(state,{sideKey:'p1',includeDisabled:false,seatOwnedWebMenu:false}),enabled);
assert.equal(projections,1);
assert(!normalized(state,{sideKey:'p1',includeDisabled:true}).enabled);
assert(normalized(state,{sideKey:'p1',seatOwnedWebMenu:true}).web);
assert.equal(projections,3);
assert.equal(read(state,{sideKey:'p1',includeDisabled:false}).parameterDomains[0].disabled,false);
console.log("PASS explicit false defaults opt-in only, disabled and web lanes isolated");
