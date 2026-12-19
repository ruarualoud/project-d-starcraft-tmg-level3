import assert from 'node:assert/strict';
import { indexFrozenStateV1 } from '../packages/authoritative-engine/rules-state-parts-v1.mjs';
import { consumeOfficialBattlefieldAssetMovementLifecycleV1 as settle }
  from '../packages/product-composition/official-battlefield-asset-family-adapter-v1.mjs';

const freeze=x=>{if(x && typeof x==='object'){Object.values(x).forEach(freeze);Object.freeze(x)}return x};
const before=freeze({board:{tokens:[],terrain:[{id:'x'}]},pieces:[{id:'a'}],
  officialCombatProfileBundle:{rows:[1]},log:[{logicalSequence:1},{logicalSequence:2, events:[]}]});
const apply=input=>settle(input,{pieceId:'a',actionType:'run'}).state;
const outside=apply(before);
assert.notEqual(outside.officialCombatProfileBundle,before.officialCombatProfileBundle);
indexFrozenStateV1(before);
const state=apply(before);
assert.deepEqual(state,outside);
assert.equal(state.officialCombatProfileBundle,before.officialCombatProfileBundle);
assert.equal(state.log[0],before.log[0]);
state.pieces[0].moved=true;
state.board.tokens.push({id:'y'});
state.log.at(-1).events.push({moved:true});
assert.deepEqual(before.pieces,[{id:'a'}]);
assert.deepEqual(before.board.tokens,[]);
assert.deepEqual(before.log[1].events,[]);
console.log('PASS movement lifecycle retains verified history and private pieces, tokens, log tail');
