import fs from 'node:fs/promises';import {join} from 'node:path';import {pathToFileURL} from 'node:url';import {registerHooks} from 'node:module';import assert from 'node:assert/strict';
const [w,c]=process.argv.slice(2),load=p=>import(pathToFileURL(join(w,p))),read=p=>fs.readFile(join(c,p),'utf8').then(JSON.parse);
const src=await read('restored.public.json'),[outer]=await read('domains.private.json'),d=outer.constraints.delegateDomain??outer;
const path='scripts/support/starcraft-ppo-spatial-candidates-v4.mjs',url=pathToFileURL(join(w,path)).href,trial=await fs.readFile(join(c,'spatial-trial.mjs'),'utf8');
registerHooks({load(id,ct,next){const r=next(id,ct);return id===url?{...r,source:trial}:r;}});
const {openWave3EngineeringStoreV1:open}=await load('scripts/support/wave3-room-boundary-fixture-v1.mjs');
const {createOfficialUnitLifecycleFamilyAdapterV1:create}=await load('packages/product-composition/official-unit-lifecycle-family-adapter-v1.mjs');
const {spatialParameters,MOVEMENT_CANDIDATES}=await load(path);
const db=open({directory:src.restoredRoom,filename:'room.sqlite',readOnly:true});let e;try{({envelope:e}=await db.loadOwnedRoom(src.room));}finally{db.close();}
const state=e.state,adapter=create(state.officialUnitLifecycleFamilySourceBundle);
const native=adapter.legalSpace(state,{sideKey:d.sideKey}).parameterDomains.find(p=>p.definitionId===d.definitionId&&p.pieceId===d.pieceId);assert.ok(native);
const hits=new Map(),rejected={};let attempts=0;
for(const candidate of spatialParameters(outer,state,null,MOVEMENT_CANDIDATES)){
 if(++attempts>20)break;
 try{
  const result=adapter.preview(state,{domain:native,parameters:candidate});
  assert.ok(result.ok!==false);
  const count=candidate.placementPlan.placements.length;
  if(!hits.has(count))hits.set(count,{parameters:candidate,previewKeys:Object.keys(result)});
 }catch(err){rejected[err.message]=(rejected[err.message]??0)+1;}
 if(hits.has(1)&&hits.has(2))break;
}
console.log(JSON.stringify({attempts,accepted:[...hits.keys()],rejected}));
await fs.writeFile(join(c,'native-contact-probes.private.json'),JSON.stringify([...hits.values()]),{mode:0o600,flag:'wx'});
await fs.writeFile(join(c,'native-contact-probes.public.json'),JSON.stringify({revision:317,attempts,acceptedCounts:[...hits.keys()],rejected,trainingTruth:false},null,2)+'\n',{flag:'wx'});
