import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const [root,dir]=process.argv.slice(2),target='packages/product-composition/official-blast-template-coverage-runtime-v1.mjs',url=pathToFileURL(join(root,target)).href;
const trial=await fs.readFile(join(dir,'coverage-trial.mjs'),'utf8');
let hits=0,calls=0;globalThis.hit=()=>{hits++};globalThis.lookup=()=>{calls++};
registerHooks({load(id,context,next){const out=next(id,context);return id===url+'?trial'?{...out,source:trial
 .replace('if (source === null) fail(noVisibleTarget);','if (source === null) { globalThis.hit();fail(noVisibleTarget); }')
 .replace('source = inspectOfficialSelectedRosterRangedTargetGeometryV1(', 'globalThis.lookup();source = inspectOfficialSelectedRosterRangedTargetGeometryV1(')}:out;}});
const load=f=>import(pathToFileURL(join(root,f)));const read=p=>fs.readFile(join(dir,p),'utf8').then(JSON.parse);
const src=await read('restore.public.json'),prior=await read('target-repeat-baseline.public.json');
const {openWave3EngineeringStoreV1}=await load('scripts/support/wave3-room-boundary-fixture-v1.mjs');
const {wave4RulesRecordKey}=await load('packages/source-data/wave4-player-source-rulings-v1.mjs');
const {hashStarcraftTmgContract:hash}=await load('packages/authoritative-engine/referee-crypto-v1.mjs');
const {listOfficialCoordinatedStrikeOriginsV1}=await load('packages/rule-atoms/official-coordinated-strike-policy-v1.mjs');
const store=openWave3EngineeringStoreV1({directory:src.restoredRoom,filename:'room.sqlite',readOnly:true});let e;
try{({envelope:e}=await store.loadOwnedRoom(src.room));}finally{store.close();}
assert.equal(e.stateHash,src.stateHash);const state=e.state,scope=state.officialBlastTemplateGeometryAsset.scope;
const api=await import(url+'?trial');const create=()=>api.createOfficialBlastTemplateCoverageRuntimeV1({state,unitTargetEligibility:true}).createQueryBatch(state);
const old=(await import(url)).createOfficialBlastTemplateCoverageRuntimeV1({state,unitTargetEligibility:true}).createQueryBatch(state);
const batch=create();const actor=state.pieces.find(p=>p.isOnField&&!p.isDestroyed&&p.sideKey===state.activeSideKey&&wave4RulesRecordKey(p.officialUnitRecordKey)===scope.recordKey);
const base={queryKind:'blast_template_coverage',pieceId:actor.id,weaponName:scope.weaponName,primaryTargetUnitId:prior.rows[0].unit,primaryTargetModelId:prior.rows[0].model};
function outcome(lookup,request){try{return {ok:true,hash:hash(lookup(request))};}catch(err){return {ok:false,error:err.message,type:err.constructor.name};}}
const results=[];
function check(name,fn,req,expectedCalls,expectedHits) {
 const before=calls,seen=hits;const oracle=outcome(old,req), actual=outcome(fn,req);
 assert.deepEqual(actual,oracle);if(expectedCalls!==null)assert.equal(calls-before,expectedCalls);if(expectedHits!==null)assert.equal(hits-seen,expectedHits);
 results.push({name,...oracle,geometryCalls:calls-before,reused:hits-seen});return actual;
}
check('first rejection',batch,base,1,0);
check('same origin, second model',batch,{...base,primaryTargetModelId:prior.rows[1].model},0,1);
check('unknown model still fails validation',batch,{...base,primaryTargetModelId:'missing-in-this-room'},0,0);
check('different batch recomputes',create(),base,1,0);
const origins=listOfficialCoordinatedStrikeOriginsV1(state,actor.id);
if(origins.length)check('different spotter',batch,{...base,spotterModelId:origins[0].modelId},1,0);
const others=state.pieces.filter(p=>p.id!==base.primaryTargetUnitId&&p.sideKey!==actor.sideKey&&p.isOnField&&!p.isDestroyed);
const ref=actor.models.find(m=>m.isOnField!==false&&!m.isDestroyed);const models=others.flatMap(p=>p.models.filter(m=>m.isOnField!==false&&!m.isDestroyed).map(m=>({unit:p.id,id:m.id,distance:Math.hypot(m.xInches-ref.xInches,m.yInches-ref.yInches)}))).sort((x,y)=>x.distance-y.distance);
for(const m of models.slice(0,12)){
 const req={...base,primaryTargetUnitId:m.unit,primaryTargetModelId:m.id};
 const outcome=check('another target '+m.id,batch,req,null,null);
 if(outcome.ok){check('successful source reused',batch,req,0,0);break;}
}
assert.ok(results.some(r=>r.name.startsWith('another target')&&r.geometryCalls===1));
await fs.writeFile(join(dir,'target-repeat-boundaries.public.json'),JSON.stringify({revision:src.revision,stateHash:src.stateHash,matchedAll:results.length,results},null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({matched:results.length,positive:results.some(r=>r.ok),origins:origins.length}));
