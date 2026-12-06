import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createSkillOptOriginalRuntimeV1} from '../packages/strategy-skills/postgame-skillopt-original-runtime-v1.mjs';
const out=process.argv[2],mode=process.argv[3];
const input=JSON.parse(await fs.readFile(out+'/runtime/manifest.json','utf8'));
let recovered=0,executed=0;
const stop=()=>{executed++;throw Error('STOP_AT_NEXT_UNEXECUTED_BOUNDARY')};
const rollout=Object.assign(stop,{recover:async req=>{recovered++;return {status:'completed',result:{results:req.cases.map(c=>({id:c.id,hard:0,soft:0,conversation:[{content:'Saved engineering response recovered; no new execution.'}]}))}}}});
let error;try{await createSkillOptOriginalRuntimeV1({directory:out+'/runtime',optimizer:stop,rollout}).run(input)}catch(e){error=e.message}
if(mode==='red'){assert.match(error,/EXTERNAL_RESULT_UNRESOLVED/);assert.equal(recovered,0);assert.equal(executed,0)}
else{assert.equal(recovered,1);assert.equal(executed,1);assert.equal(error,'STOP_AT_NEXT_UNEXECUTED_BOUNDARY')}
await fs.writeFile(out+'/'+mode+'.json',JSON.stringify({status:mode==='red'?'reproduced':'passed',error,recovered,executed,realModelCalls:0,nativeActions:0},null,2));
console.log(JSON.stringify({mode,error,recovered,executed}));
