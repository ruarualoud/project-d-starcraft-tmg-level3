import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const root=new URL('../wave4-offline-resume-20261204/',import.meta.url);
const lab=new URL('first-movement-model-validation/r3-reserve-contract-retest/',root);
process.chdir(fileURLToPath(lab));
const {first,c,loadFrame,read,dbFor,pause}=await import(new URL('fixture.mjs',lab));
const {labNormalize,projectStarcraftTmgSubmittedPlanningV1:project}=await import(new URL('code/packages/online-agent-session/live-flash-decision-port-v1.mjs',root));
const {input,qr}=loadFrame(first), original=read('verified/turn-3.response.json').output.providerTurn.toolCalls[0].arguments;
const control=read('verified/result.public.json'), knownFalse=['Only this Siege Tank placement is legal; none of the other reserve units can legally deploy from this entry.','The referee confirmed that the enemy Raptor can already charge our Stalker after this deployment, while the alternative completely prevents that charge.'];
assert.equal(control.stateHash,c.authority.stateHash);
const check=raw=>labNormalize(project(raw,input,{terminal:true}),input,qr);
assert.equal(check(original).recommendedCandidateId,control.selected);
const errors=knownFalse.map(reason=>{
 const raw=structuredClone(original);raw.reserveComparison.choiceReason=reason;
 let caught;
 try{check(raw)}catch(e){caught=e}
 assert.equal(caught?.reserveRepairField,'choiceReason');
 return {reason,code:caught.code,detail:caught.message};
});
const maybe=structuredClone(original);maybe.reserveComparison.choiceReason='If an opposing unit enters this lane on a later turn, the Siege Tank might help defend the approach. The placement now adds a friendly model.';
assert.equal(check(maybe).recommendedCandidateId,control.selected);
const db=dbFor('','room.sqlite');assert.equal(db.prepare('select state_revision from sc_rooms').get().state_revision,pause.revision);db.close();
const result={before:c.authority.stateRevision,signedHead:pause.revision,stateHash:c.authority.stateHash,original:control.unit,visibleModels:input.spatialObservation.coverage.visibleModelCount,exactRows:c.deploymentComparison.rows.filter(a=>a.status==='exact').length,acceptedOriginal:true,acceptedConditional:true,errors,roomWrites:0,providerRequests:0};
if(process.argv[2])fs.writeFileSync(path.join(fileURLToPath(new URL('.',import.meta.url)),path.basename(process.argv[2])),JSON.stringify(result,null,2)+'\n');
console.log(result.original,result.before,result.exactRows,result.errors.map(e=>e.code),result.roomWrites);
