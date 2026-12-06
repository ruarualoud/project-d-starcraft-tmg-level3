// Concrete isolation regression: movement must not silently alter wounds.
import fs from 'node:fs/promises';import assert from 'node:assert/strict';import{gunzipSync}from'node:zlib';
import{assertJointTemporalTransitionV1}from'../packages/roster-strategist/pregame-joint-temporal-v1.mjs';
const root=new URL('../',import.meta.url).pathname,out=await fs.mkdtemp(root+'build/slice272-joint-scope-e109-');
const parent=JSON.parse(gunzipSync(await fs.readFile(root+'build/slice272-product-generation-v645-SHfF8N/workspace/laboratory-sources/cad2be2ea9cf5c5f723a662aafdff2f960e3ccef6d356f810d20dec187fd7c81.json.gz'))).authority.state;
const query={participants:[{unitId:'player1-marine-1',markerId:'mission-marker-1'}]},r={checks:[],providerCalls:0,nativeCalls:0,injectedCorruptSuccessor:true};
try{
 const corrupted=structuredClone(parent);corrupted.pieces.find(p=>p.id==='player1-marine-1').models[0].remainingWounds--;
 assert.throws(()=>assertJointTemporalTransitionV1({parent,successor:corrupted,query}),/OUT_OF_SCOPE_EFFECT/,'Selected unit damage must not be ignored by the joint isolation check');r.checks.push('selected-unit wound mutation rejected');
 const foreign=structuredClone(parent);foreign.pieces.find(p=>p.id!=='player1-marine-1').models[0].xInches=3;
 assert.throws(()=>assertJointTemporalTransitionV1({parent,successor:foreign,query}),/OUT_OF_SCOPE_EFFECT/);r.checks.push('unselected unit movement rejected');
 const legitimate=structuredClone(parent);legitimate.pieces.find(p=>p.id==='player1-marine-1').models[0].xInches=3;assertJointTemporalTransitionV1({parent,successor:legitimate,query});r.checks.push('selected positional change remains allowed; Native still separately validates geometry');r.status='passed';
}catch(e){r.status='failed';r.error=e.message;process.exitCode=1;}await fs.writeFile(out+'/result.json',JSON.stringify(r,null,2));console.log(JSON.stringify({out,...r}));
