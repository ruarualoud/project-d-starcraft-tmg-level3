import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const [root,dir]=process.argv.slice(2),target='packages/product-composition/official-blast-template-coverage-runtime-v1.mjs',url=pathToFileURL(join(root,target)).href;
const adapterUrl=pathToFileURL(join(root,'packages/product-composition/official-characteristic-status-family-adapter-v1.mjs')).href+'?origin_fixture';
registerHooks({load(id,context,next){const out=next(id,context);return id===adapterUrl?{...out,source:String(out.source)+'\nexport {effect as nativeEffectForFixture};\n'}:out;}});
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
check('actual source rejection',batch,base,1,0);
const unavailable=check('unavailable spotter is checked independently',batch,{...base,spotterModelId:'not-a-current-spotter'},1,0);
assert.equal(unavailable.error,'COORDINATED_STRIKE_ACTING_MODEL_UNAVAILABLE');
const controlCount=results.length;
const isolated=structuredClone(state);
const carrier=isolated.pieces.find(p=>p.id===actor.id);
const observer=isolated.pieces.find(p=>p.sideKey===carrier.sideKey&&p.id!==carrier.id&&p.isOnField&&!p.isDestroyed&&p.models.filter(m=>m.isOnField!==false&&!m.isDestroyed).length>=2);
assert.ok(observer);
const route=isolated.officialCharacteristicStatusFamilySourceBundle.routes.find(r=>r.effectKind==='coordinated_strike'&&r.recordKey===carrier.officialUnitRecordKey);
assert.ok(route);
const {nativeEffectForFixture}=await import(adapterUrl);
const {replaceOfficialCoordinatedStrikeEffectV1:install}=await load('packages/rule-atoms/official-coordinated-strike-policy-v1.mjs');
const value=nativeEffectForFixture(route,{...isolated,phase:'movement'},carrier,observer,{weaponScope:route.weaponScope,rangeMilliInches:route.rangeMilliInches});install(isolated,observer,value);
const origins=listOfficialCoordinatedStrikeOriginsV1(isolated,carrier.id);assert.ok(origins.length>=2);
const build=lib=>lib.createOfficialBlastTemplateCoverageRuntimeV1({state:isolated,unitTargetEligibility:true}).createQueryBatch(isolated);
const previous=build(await import(url)),candidate=build(api);
for(const origin of [undefined,...origins.slice(0,2).map(o=>o.modelId)]){
 const req={...base,...(origin===undefined?{}:{spotterModelId:origin})};const before=calls,seen=hits;
 const reference=outcome(previous,req),actual=outcome(candidate,req);assert.deepEqual(actual,reference);assert.equal(calls-before,1);assert.equal(hits-seen,0);
 results.push({name:'isolated origin '+(origin??'printed range'),...actual,geometryCalls:calls-before,reused:hits-seen});
 const n=calls,h=hits,again={...req,primaryTargetModelId:prior.rows[1].model};assert.deepEqual(outcome(candidate,again),outcome(previous,again));
 if(actual.ok||actual.error.startsWith('SELECTED_RANGED_NO_VISIBLE_TARGET_IN_RANGE:'))assert.equal(calls-n,0);
 results.push({name:'isolated origin second target model',geometryCalls:calls-n,reused:hits-h});
}
assert.equal(hash(state),hash(e.state));await fs.writeFile(join(dir,'target-repeat-origins.public.json'),JSON.stringify({sourceRevision:src.revision,actualArchiveControls:controlCount,isolatedEffectFixture:true,sourceStateHash:src.stateHash,originsCompared:2,results,trainingTruth:false},null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({passed:results.length,origins:2}));
