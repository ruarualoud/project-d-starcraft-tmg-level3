import { canReusePartV1 } from '../authoritative-engine/rules-state-parts-v1.mjs';
import { types } from 'node:util';

// A mutable descendant, proxy or accessor can change without changing the
// root identity. Only remember successful checks. Keep just roots in the set.
const verified = new WeakSet();
function immutable(value, seen) {
  if (value === null || typeof value !== 'object') {
    return value === null || typeof value === 'string' || typeof value === 'boolean'
      || typeof value === 'undefined' || Number.isFinite(value);
  }
  if (canReusePartV1(value) || verified.has(value)) return true;
  if (types.isProxy(value) || !Object.isFrozen(value) || seen.has(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  const array = Array.isArray(value);
  if (array ? prototype !== Array.prototype : prototype !== Object.prototype && prototype !== null) return false;
  const keys = Reflect.ownKeys(value);
  if (array && keys.length !== value.length + 1) return false;
  seen.add(value);
  for (const key of keys) {
    if (typeof key !== 'string') return false;
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (!Object.hasOwn(descriptor, 'value') || !immutable(descriptor.value, seen)) return false;
  }
  seen.delete(value);
  return true;
}

function menuKey(options, falseFlagsAreDefaults) {
  if (!options || types.isProxy(options) || Object.getPrototypeOf(options) !== Object.prototype) return null;
  const keys = Reflect.ownKeys(options);
  for (const key of keys) {
    if (!['sideKey', 'includeDisabled', 'seatOwnedWebMenu'].includes(key)) return null;
    const field = Object.getOwnPropertyDescriptor(options, key);
    if (!field.enumerable || !Object.hasOwn(field, 'value')
      || typeof field.value !== (key === 'sideKey' ? 'string' : 'boolean')) return null;
  }
  // Some native readers interpret only strict true. Other adapters can
  // distinguish a missing flag from false, so the default keeps exact keys.
  return falseFlagsAreDefaults
    ? JSON.stringify([Object.hasOwn(options,'sideKey') ? options.sideKey : null,
        options.includeDisabled === true, options.seatOwnedWebMenu === true])
    : JSON.stringify(options);
}

// One cache per runtime. No caller-supplied revision, digest or domain can
// vouch for a menu. Parameters, transitions and payment still run every time.
export function immutableEnumerationV1(read, { falseFlagsAreDefaults = false } = {}) {
  const menus = new WeakMap();
  return function enumerate(state, options = {}) {
    const key = menuKey(options, falseFlagsAreDefaults);
    if (key === null || !state || typeof state !== 'object'
      || !immutable(state, new WeakSet())) return read(state, options);
    verified.add(state);
    let entries = menus.get(state);
    const hit = entries?.get(key);
    if (hit) return hit();
    const menu = read(state, options);
    if (!entries) menus.set(state, entries = new Map());
    if (entries.size >= 8) entries.delete(entries.keys().next().value);
    if (immutable(menu, new WeakSet())) entries.set(key, () => menu);
    else if (!Object.isFrozen(menu)) {
      const copy = structuredClone(menu);
      entries.set(key, () => structuredClone(copy));
    }
    return menu;
  };
}
