import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import fs from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const [root,dir,mode]=process.argv.slice(2), load=f=>import(pathToFileURL(join(root,f)));
const coveragePath='packages/product-composition/official-blast-template-coverage-runtime-v1.mjs';
let calls=0;globalThis.countTargetGeometry=()=>{calls++;};
const configured=['baseline','production'].includes(mode)?null:await fs.readFile(join(dir,'coverage-trial.mjs'),'utf8');
registerHooks({load(url,context,next){
  const result=next(url,context);
  if(url!==pathToFileURL(join(root,coveragePath)).href)return result;
  const source=configured??String(result.source);
  const needle='source = inspectOfficialSelectedRosterRangedTargetGeometryV1(';
  assert.equal(source.split(needle).length,2);
  return {...result,source:source.replace(needle,'globalThis.countTargetGeometry(); '+needle)};
}});
const read=p=>fs.readFile(join(dir,p),'utf8').then(JSON.parse);
const src=await read('restore.public.json'), pre=await read('cold-profile-preflight.public.json');
assert.equal(src.stateHash,pre.hash);
const {openWave3EngineeringStoreV1}=await load('scripts/support/wave3-room-boundary-fixture-v1.mjs');
const {wave4RulesRecordKey}=await load('packages/source-data/wave4-player-source-rulings-v1.mjs');
const {createOfficialBlastTemplateCoverageRuntimeV1:create}=await load(coveragePath);
const {hashStarcraftTmgContract:hash}=await load('packages/authoritative-engine/referee-crypto-v1.mjs');
const store=openWave3EngineeringStoreV1({directory:src.restoredRoom,filename:'room.sqlite',readOnly:true});
let envelope;try{({envelope}=await store.loadOwnedRoom(src.room));}finally{store.close();}
assert.equal(envelope.stateHash,src.stateHash);assert.equal(envelope.journalHeadHash,src.receiptHash);
const state=envelope.state,asset=state.officialBlastTemplateGeometryAsset;
const live=p=>p.isOnField&&!p.isDestroyed;
const actor=state.pieces.find(p=>live(p)&&p.sideKey===state.activeSideKey&&wave4RulesRecordKey(p.officialUnitRecordKey)===asset.scope.recordKey);
assert.ok(actor);
const alive=p=>p.models.filter(m=>m.isOnField!==false&&!m.isDestroyed);
const ref=alive(actor)[0],distance=p=>Math.min(...alive(p).map(m=>Math.hypot(m.xInches-ref.xInches,m.yInches-ref.yInches)));
const units=state.pieces.filter(p=>p.sideKey!==actor.sideKey&&live(p)&&alive(p).length>=2).sort((a,b)=>distance(b)-distance(a));
const batch=create({state,unitTargetEligibility:true}).createQueryBatch(state),rows=[];
for(const unit of units){
  for(const model of alive(unit).slice(0,2)){
    const n=calls,start=process.cpuUsage(); let outcome;
    try{const result=batch({queryKind:'blast_template_coverage',pieceId:actor.id,weaponName:asset.scope.weaponName,primaryTargetUnitId:unit.id,primaryTargetModelId:model.id});outcome={hash:hash(result),ok:true};}
    catch(e){outcome={ok:false,type:e.constructor.name,reason:e.message};}
    const elapsed=process.cpuUsage(start);
    rows.push({unit:unit.id,model:model.id,geometryCalls:calls-n,...outcome,cpuMs:(elapsed.user+elapsed.system)/1000});
  }
  if(rows.some(r=>r.reason?.startsWith('SELECTED_RANGED_NO_VISIBLE_TARGET_IN_RANGE'))||rows.length>=6)break;
}
const proof={revision:src.revision,stateHash:src.stateHash,receiptHash:src.receiptHash,rows};
console.log(JSON.stringify(rows));
await fs.writeFile(join(dir,'target-repeat-'+mode+'.public.json'),JSON.stringify(proof,null,2)+'\n',{flag:'wx'});
