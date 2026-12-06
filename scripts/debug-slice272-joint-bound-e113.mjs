import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {evaluateJointTemporalV1} from '../packages/roster-strategist/pregame-joint-temporal-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const artifact=root+'/build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3/artifacts/c31fa31af06476f173844968f6f2f79342dd54c95065fb3d1c3c172d0f789350.json';
const saved=JSON.parse(await fs.readFile(artifact,'utf8')).value;
const formation=saved.receipt.observations.find(o=>o.kind==='formation').receipt;
const first=saved.request.actionSchedule[0],option=formation.queryReceipt.result.formationOptions[0];
const query={...saved.request,maximumStates:1};
let nativeCalls=0;
async function run(withOptions){
 const ports={
  inspect:async(_base,seatKey)=>({sourceStateHash:formation.sourceStateHash,baseStateHash:formation.baseStateHash,
   availableUnits:query.participants.map(p=>({unitId:p.unitId,sideKey:query.seatKey})),
   board:{missionMarkers:query.participants.map(p=>({id:p.markerId}))},round:1,phase:'movement',
   actionSpace:{finiteActions:[],parameterDomains:seatKey===query.seatKey?[{domainId:option.domainId,actionType:'deploy',pieceId:first.unitId,sideKey:query.seatKey}]:[]}}),
  formations:async()=>withOptions?formation:{...formation,queryReceipt:{...formation.queryReceipt,result:{...formation.queryReceipt.result,formationOptions:[]}}},
  apply:async()=>{nativeCalls++;throw Error('No transition permitted in this one-state metadata reproduction');},
  control:async()=>{throw Error('No control query permitted');}
 };
 return evaluateJointTemporalV1({query,ports});
}
const out=await fs.mkdtemp(root+'/build/slice272-joint-bound-e113-');
try{
 const bounded=await run(true);
 assert.equal(bounded.search.exploredStates,1);assert.ok(bounded.search.remainingFrontier>0);
 await fs.writeFile(out+'/bounded-result.json',JSON.stringify(bounded,null,2));
 assert.equal(bounded.search.boundReached,true,'A remaining frontier stopped by maximumStates must report boundReached');
 assert.equal(bounded.outcome,'bounded_search_no_witness');assert.equal(bounded.search.negativeReachabilityProven,false);
 const exhausted=await run(false);assert.equal(exhausted.search.remainingFrontier,0);assert.equal(exhausted.search.boundReached,false);
 assert.equal(nativeCalls,0);
 await fs.writeFile(out+'/result.json',JSON.stringify({status:'passed',checks:['state bound with frontier reported','empty frontier not falsely bounded','unknown and no global proof preserved'],nativeCalls,providerCalls:0,originalWrites:0},null,2));
 console.log(JSON.stringify({out,status:'passed'}));
}catch(error){await fs.writeFile(out+'/result.json',JSON.stringify({status:'failed',error:error.message,nativeCalls,providerCalls:0,originalWrites:0},null,2));console.log(JSON.stringify({out,status:'failed',error:error.message}));process.exitCode=1;}
