import assert from 'node:assert/strict';
import test from 'node:test';
import {inspectOfficialRelocationPlacementIdsV1} from '../../packages/product-composition/official-relocation-parameter-contract-v1.mjs';
import {relocationCandidate} from './poland-coordinate-budget.mjs';

const pose=(x,y)=>({xMilliInches:x,yMilliInches:y,elevation:'ground',supportTerrainIds:[],rotationDegrees:0});
const start=pose(10800,31300),member={modelId:'marine-2',...pose(9000,30900)};
const prior={action:{actionType:'deploy'},proposal:{parameters:{leadingModelId:'marine-1',path:[start],placements:[member]}}};
const ids=['marine-1','marine-2'];
const domains=['card-2','card-3'].map(domainId=>({domainId,parameterSchema:{
  leadingModelId:{enum:ids},placements:{exactModelIds:ids},path:{maxDistanceMilliInches:2000,maxPoints:64}
}}));
const move=i=>relocationCandidate(prior,domains,i).proposal;
const xy=p=>[p.xMilliInches,p.yMilliInches];

test('movement includes its starting waypoint and the leader in the signed formation',()=>{
  const [first,second,bent,nextCard]=[0,1,2,3].map(move);
  assert.equal(first.domainId,bent.domainId);assert.notEqual(first.domainId,nextCard.domainId);
  for(const p of [first,second,bent]){
    const {placements,leadingModelId,path}=p.parameters;
    assert(inspectOfficialRelocationPlacementIdsV1(ids,placements).valid);
    assert.deepEqual(xy(path[0]),xy(start));assert(path.every(w=>!('rotationDegrees' in w)));
    assert.deepEqual(xy(placements.find(m=>m.modelId===leadingModelId)),xy(path.at(-1)));
  }
  assert.notDeepEqual(xy(first.parameters.path.at(-1)),xy(second.parameters.path.at(-1)));
  assert.deepEqual(first.parameters.placements,bent.parameters.placements);
  assert.equal(first.parameters.path.length,2);assert.equal(bent.parameters.path.length,3);
});

test('each leader reaches the distance limit and also samples individual follower placements',()=>{
  for(let lead=0;lead<ids.length;lead++){
    const base=lead===0?start:member;
    const full=move((ids.length+lead)*domains.length*3).parameters;
    assert.equal(full.leadingModelId,ids[lead]);const [x,y]=xy(full.path.at(-1));
    assert(Math.abs(Math.hypot(x-base.xMilliInches,y-base.yMilliInches)-2000)<=1);
    const group=(2*ids.length+lead)*domains.length*3;
    const baseline=move(group).parameters,changed=move(group+2).parameters;
    assert.deepEqual(changed.path,baseline.path);
    const differences=changed.placements.filter((m,i)=>JSON.stringify(m)!==JSON.stringify(baseline.placements[i]));
    assert.equal(differences.length,1);assert.notEqual(differences[0].modelId,changed.leadingModelId);
  }
});
