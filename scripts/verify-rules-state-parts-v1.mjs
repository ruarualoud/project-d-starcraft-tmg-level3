import assert from 'node:assert/strict';
import { indexFrozenStateV1, copyRulesStateV1, normalizeRulesCopyV1, canReusePartV1, prepareTerrainWriteV1 }
  from '../packages/authoritative-engine/rules-state-parts-v1.mjs';
import { hashStarcraftTmgContract as hash } from '../packages/authoritative-engine/referee-crypto-v1.mjs';

const freeze=x=>{if (x && typeof x==='object') {Object.values(x).forEach(freeze);Object.freeze(x)}return x};
const make=()=>({
  officialRosterDisclosureDataBundle: {catalogue:[{id:'unit', points:2}]},
  officialCompetitiveMapRoomFreeze: {version:1},
  board:{terrain:[{height:2}],effectMarkers:[{id:1}]},
  log:[{logicalSequence:1, events:[{turn:1}]},{logicalSequence:2,events:[{turn:2}]}],
  pieces:[{id:'a',damage:0}],cardResources:{one:[{ready:true}]}, scores:{one:2}
});
const before=make(),state=freeze(make());
const initialHash=hash(state);
assert.equal(hash(before),initialHash);
indexFrozenStateV1(state);
const draft=copyRulesStateV1(state);
assert.deepEqual(draft,before);
assert.equal(draft.officialRosterDisclosureDataBundle,state.officialRosterDisclosureDataBundle);
assert.equal(draft.board.terrain,state.board.terrain);
assert.equal(draft.log[0],state.log[0]);
assert.notEqual(draft.log,state.log);
assert.notEqual(draft.log[1],state.log[1]);
assert.throws(()=>{draft.log[0].events[0].turn=3},TypeError);
draft.log.at(-1).events[0].turn=4;
draft.log.push({events:[]});
draft.board.effectMarkers[0].id=2;
draft.pieces[0].damage++;draft.cardResources.one[0].ready=false;
draft.scores.one=4;
assert.deepEqual(state,before);
assert.equal(hash(state),initialHash);
assert.notEqual(hash(draft),initialHash);
assert.equal(hash(draft),hash(structuredClone(draft)));
draft.officialRosterDisclosureDataBundle={catalogue:[{points:90}]};
const again=copyRulesStateV1(draft);
again.officialRosterDisclosureDataBundle.catalogue[0].points=1;
assert.equal(draft.officialRosterDisclosureDataBundle.catalogue[0].points,90);
const json=x=>JSON.parse(JSON.stringify(x));
const normalized=normalizeRulesCopyV1(draft,json);
assert.deepEqual(normalized,draft);
assert.equal(normalized.log[0],state.log[0]);
assert.equal(normalized.board.terrain,state.board.terrain);
assert.equal(normalizeRulesCopyV1(draft,json).board.terrain,state.board.terrain);
const changed = normalizeRulesCopyV1(draft,x=>{const y=json(x);y.board.terrain[0].height++;return y});
assert.equal(changed.board.terrain[0].height,3);
assert.equal(state.board.terrain[0].height,2);
const boardSource=freeze({board:{terrain:[{id:'a'},{id:'b'}]},pieces:[]});
indexFrozenStateV1(boardSource);
const run=copyRulesStateV1(boardSource);
prepareTerrainWriteV1(run,[]);
assert.equal(run.board.terrain,boardSource.board.terrain);
prepareTerrainWriteV1(run,['a']);
run.board.terrain[0].isRemoved=true;
assert.equal(run.board.terrain[1],boardSource.board.terrain[1]);
prepareTerrainWriteV1(run,new Set(['b']));
run.board.terrain[1].removedBy='test';
assert.deepEqual(boardSource.board.terrain,[{id:'a'},{id:'b'}]);
assert.equal(run.board.terrain[0].isRemoved,true);
assert.notEqual(hash(run),hash(boardSource));
const renumber = x=>({...json(x),log:x.log.map((entry,i)=>entry && {...entry,logicalSequence:i+1})});
assert.deepEqual(normalizeRulesCopyV1(draft,renumber),renumber(draft));
const mutable=make();indexFrozenStateV1(Object.freeze(mutable));
const plain=copyRulesStateV1(mutable);
plain.board.terrain[0].height++;
plain.log[0].events.length=0;
assert.deepEqual(mutable,before);
let n=0;
const dynamic=Object.freeze({get name(){return ++n}});
const fake=Object.freeze({officialRosterDisclosureDataBundle:dynamic});
indexFrozenStateV1(fake);
assert(!canReusePartV1(dynamic));assert.notEqual(hash(fake),hash(fake));
const nested=Object.freeze({shallow:{value:1}});
const proxy=new Proxy(Object.freeze({ok:true}),{});
for (const part of [nested,proxy]) {
  indexFrozenStateV1(Object.freeze({officialRosterDisclosureDataBundle:part}));
  assert(!canReusePartV1(part));
}
const shifted={...state,log:[state.log[1],state.log[0]]};
const ordered=normalizeRulesCopyV1(shifted,json);assert.deepEqual(ordered,shifted);
assert.notEqual(ordered.log[0],state.log[1]);
console.log('PASS shared catalogue, terrain, sealed history, mutable tail, changed state, aliases and hashes');
