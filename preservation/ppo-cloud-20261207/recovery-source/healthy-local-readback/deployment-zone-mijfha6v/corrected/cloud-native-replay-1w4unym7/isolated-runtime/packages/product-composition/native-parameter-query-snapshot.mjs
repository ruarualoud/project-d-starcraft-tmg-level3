import {isDeepStrictEqual} from 'node:util';
import {hashStarcraftTmgContract as hash} from '../authoritative-engine/referee-crypto-v1.mjs';

// Only privately cloned, recursively frozen game data can reuse a native menu.
const snapshots=new WeakMap();
const stateHashes=new WeakMap();

export function isNativeParameterQuerySnapshot(state) {
  return snapshots.has(state);
}

export function hashNativeParameterQueryState(state) {
  if (!snapshots.has(state)) return hash(state);
  if (!stateHashes.has(state)) stateHashes.set(state,hash(state));
  return stateHashes.get(state);
}

export function createNativeParameterQuerySnapshot(state) {
  const snapshot=structuredClone(state);
  function freeze(value) {
    if(!value || typeof value!=='object' || Object.isFrozen(value))return;
    if(!Array.isArray(value) && Object.getPrototypeOf(value)!==Object.prototype && Object.getPrototypeOf(value)!==null)
      throw TypeError('parameter query state must be plain game data');
    Object.freeze(value);
    for(const child of Object.values(value))freeze(child);
  }
  freeze(snapshot);
  snapshots.set(snapshot,new Map());
  return snapshot;
}

export function matchesNativeParameterDomain(enumerate,state,domain) {
  const sideKey=domain.sideKey;
  const cache=snapshots.get(state);
  let domains;
  if(cache) {
    let bySeat=cache.get(enumerate);
    if(!bySeat) {bySeat=new Map();cache.set(enumerate,bySeat);}
    if(!bySeat.has(sideKey)) {
      const rows=enumerate(state,{sideKey}).parameterDomains;
      bySeat.set(sideKey,structuredClone(rows));
    }
    domains=bySeat.get(sideKey);
  } else domains=enumerate(state,{sideKey}).parameterDomains;
  const current=domains.find(row=>row.domainId===domain.domainId);
  return Boolean(current && isDeepStrictEqual(current,domain));
}
