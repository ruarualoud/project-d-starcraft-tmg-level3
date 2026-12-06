import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {gunzipSync} from 'node:zlib';
import {pathToFileURL} from 'node:url';
const [root,folder,mode]=process.argv.slice(2), load=rel=>import(pathToFileURL(path.join(root,rel)));
const {enumerateOfficialCombatPassV3Actions:list,applyOfficialCombatPassV3:apply}=await load('packages/rule-atoms/official-combat-pass-executor-v3.mjs');
const {officialStructureDefinitionForPieceV1:structure}=await load('packages/rule-atoms/official-structure-rules-v1.mjs');
const env=JSON.parse(gunzipSync(await fs.readFile(path.join(folder,'r303-envelope.private.json.gz'))));
const state=env.state,seat='player2',id='special:1:infested_missile_turret:1',mob='player1-exact-repair-1';
const row=(s,key=seat)=>list(s,{sideKey:key,includeDisabled:true})[0];
const stripped=({score,disabledReason,isEnabled,details,...action})=>action;
const turret=state.pieces.find(p=>p.id===id);const def=structure(state,turret);assert.equal(def.recordKey,'army_units:infested_missile_turret');
const result=row(state),alive=state.pieces.find(p=>p.id===mob);
assert.equal(alive.activatedPhases.combat,true);assert.equal(turret.activatedPhases.combat,false);assert.equal(state.players.player1.passedPhases.combat,true);
const withOrdinary=structuredClone(state);withOrdinary.pieces.find(p=>p.id===mob).activatedPhases.combat=false;
const legacy={...state};delete legacy.officialStructureSourceBundle;
const changed=structuredClone(state);changed.pieces.find(p=>p.id===id).officialPayloadHash='0'.repeat(64);
if(mode==='before'){
 assert.equal(result.isEnabled,false);assert.equal(result.disabledReason,'COMBAT_PASS_ENGAGED_UNIT_REMAINS');assert.deepEqual(result.details.remainingEngagedUnitIds,[id]);
 assert.deepEqual(list(state,{sideKey:seat}),[]);assert.deepEqual(row(withOrdinary).details.remainingEngagedUnitIds,[mob,id].sort());
}else{
 assert.equal(result.isEnabled,true);assert.deepEqual(result.details.remainingEngagedUnitIds,[]);
 assert.ok(result.details.engagedUnitIds.includes(id));assert.deepEqual(row(withOrdinary).details.remainingEngagedUnitIds,[mob]);assert.equal(row(withOrdinary).isEnabled,false);
 assert.throws(()=>apply(withOrdinary,stripped(result)));assert.equal(row(state,'player1').isEnabled,false);
 assert.throws(()=>row(changed),/STRUCTURE_UNIT_SOURCE_MISMATCH/);
 const after=apply(state,stripped(result)).state;assert.equal(after.phase,'cleanup');assert.equal(after.pieces.find(p=>p.id===id).activatedPhases.combat,false);
 // A structure remains an engagement target for the other side.
 const enemy=structuredClone(state);enemy.activeSideKey='player1';enemy.players.player1.passedPhases.combat=false;enemy.pieces.find(p=>p.id==='sentry').activatedPhases.combat=false;
 assert.ok(row(enemy,'player1').details.remainingEngagedUnitIds.includes('sentry'));assert.equal(row(enemy,'player1').isEnabled,false);
}
assert.deepEqual(row(legacy).details.remainingEngagedUnitIds,[id]);
console.log(JSON.stringify({mode,revision:env.stateRevision,reason:result.disabledReason,enabled:result.isEnabled,engaged:result.details.engagedUnitIds,remaining:result.details.remainingEngagedUnitIds,definition:def.definitionId}));