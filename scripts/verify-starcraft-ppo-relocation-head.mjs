import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {openWave3EngineeringStoreV1} from './support/wave3-room-boundary-fixture-v1.mjs';
import {spatialParameters} from './support/starcraft-ppo-spatial-candidates-v4.mjs';
import {createOfficialRelocationFamilyAdapterV1} from '../packages/product-composition/official-relocation-family-adapter-v1.mjs';
import {atomicWrite} from './lib/development-context.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const directory=path.resolve(process.argv[2]);
const roomId=path.basename(directory);
const store=openWave3EngineeringStoreV1({directory,filename:'room.sqlite',readOnly:true});
try {
  const {envelope}=await store.loadRoom(roomId);
  const {state,stateRevision,stateHash}=envelope;
  const gap=JSON.parse(await fs.readFile(path.join(directory,'candidate-gap-r'+stateRevision+'.public.json'),'utf8'));
  assert.equal(gap.stateHash,stateHash);
  const blocked=gap.missing.find(row=>row.actionType==='resolve_relocation_ability');
  assert.ok(blocked);
  const adapter=createOfficialRelocationFamilyAdapterV1(state.officialRelocationFamilySourceBundle);
  const menu=adapter.legalSpace(state,{sideKey:gap.seat});
  const domain=menu.parameterDomains.find(d=>d.definitionId===blocked.definitionId && d.pieceId===blocked.pieceId);
  assert.ok(domain && ['direct_place','extra_move'].includes(domain.effectKind));
  const examples=[],rejects={};
  for(const parameters of spatialParameters(domain,state)) {
    let preview;
    try {preview=adapter.preview(state,{domain,parameters});}
    catch(error) {const code=error.message.split(':')[0];rejects[code]=(rejects[code]??0)+1;continue;}
    const plan=preview.action.relocationPlan.geometryPlan;
    assert.deepEqual(plan.finalModelPositions.map(m=>m.modelId).sort(),domain.parameterSchema.placements.exactModelIds.slice().sort());
    if(domain.effectKind==='extra_move') {
      assert.ok(plan.distanceTravelledMilliInches>0 && plan.distanceTravelledMilliInches<=domain.constraints.maxDistanceMilliInches);
      assert.equal(plan.fullRoundBaseSweptPathChecked,true);
      assert.throws(()=>adapter.preview(state,{domain,parameters:{...parameters,path:[]}}),/PATH_DENOMINATOR_INVALID/);
    }
    assert.throws(()=>adapter.preview(state,{domain,parameters:{...parameters,placements:parameters.placements.slice(1)}}),/DENOMINATOR_INVALID/);
    const applied=adapter.apply(state,{action:preview.action});
    const piece=applied.state.pieces.find(p=>p.id===plan.pieceId);
    for(const target of plan.finalModelPositions) {
      const model=piece.models.find(m=>m.id===target.modelId);
      assert.equal(Math.round(model.xInches*1000),target.xMilliInches);
      assert.equal(Math.round(model.yInches*1000),target.yMilliInches);
      assert.equal(model.baseRotationDegrees,target.rotationDegrees);
    }
    examples.push({parameters,previewHash:preview.previewHash,distanceMilliInches:plan.distanceTravelledMilliInches,
      checkedSweptBase:plan.fullRoundBaseSweptPathChecked,events:applied.events.map(e=>e.type)});
    if(examples.length===2)break;
  }
  assert.equal(examples.length,2,JSON.stringify(rejects));
  assert.equal((await store.loadRoom(roomId)).envelope.stateHash,stateHash);
  const report={roomId,stateRevision,stateHash,definition:domain.definitionId,piece:domain.pieceId,
    maxDistanceMilliInches:domain.constraints.maxDistanceMilliInches,modelCount:domain.parameterSchema.placements.exactModelIds.length,
    examples,rejects,branchMode:'in_memory_from_read_only_room',eligibleForTraining:false,trainingTruth:false};
  await atomicWrite(path.join(root,'docs/development/ppo/evidence/relocation-r'+stateRevision+'.public.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify({revision:stateRevision,definition:domain.definitionId,models:report.modelCount,accepted:examples.length}));
} finally {store.close();}
