import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {createSkillOptOptimizerProviderPortV1} from '../packages/strategy-skills/postgame-skillopt-provider-port-v1.mjs';
import {createSkillOptOriginalRuntimeV1} from '../packages/strategy-skills/postgame-skillopt-original-runtime-v1.mjs';
import {createStarcraftTmgPrivatePayloadCodec} from '../packages/room-store/room-store-v1.mjs';
import {createSandboxInjectedProviderV1} from './support/slice249-injected-provider-v1.mjs';
const [out,source,room,mode]=process.argv.slice(2);await fs.mkdir(out,{recursive:true});
const digest=x=>createHash('sha256').update(x).digest('hex');
const raw=await fs.readFile(source+'/provider/7741eb0e89a3db394f5f565f8a47cec714d955bdb0d69766d8ad541b73df197f.json');
const old=JSON.parse(raw),key=path.basename('7741eb0e89a3db394f5f565f8a47cec714d955bdb0d69766d8ad541b73df197f.json','.json');
const manifest=JSON.parse(await fs.readFile(source+'/manifest.json'));
const call=JSON.parse(await fs.readFile(source+'/calls/'+key+'.json'));
const request={...call.request.payload,requestKey:key,manifest};
const database=new DatabaseSync(room+'/room.sqlite',{readOnly:true});const row=database.prepare('select room_id,aggregate_cipher from sc_rooms').get();database.close();
const secret=JSON.parse(await fs.readFile(room+'/runner-private.json'));const aggregate=createStarcraftTmgPrivatePayloadCodec({key:secret.storeEncryptionKeyBase64,keyId:JSON.parse(row.aggregate_cipher).keyId}).decode(row.aggregate_cipher,'room:'+row.room_id+':aggregate');
const options={roomId:row.room_id,seatKey:old.semantic.seatKey,matchBinding:aggregate.envelope.matchBinding,providerProfile:old.providerProfile,credentialIngress:async()=>({credentialBytes:Buffer.from('injected-not-a-live-credential')})};
assert.equal(options.roomId,old.semantic.roomId);assert.equal(options.matchBinding.bindingHash,old.semantic.bindingHash);
const report={status:'running',checks:[],realModelCalls:0,nativeActions:0,mode};let port;
const save=async()=>fs.writeFile(out+'/'+mode+'.json',JSON.stringify(report,null,2));
let dispatched=0,wires=[],stages=[];
const marker='SKILLOPT_TRANSPORT_ENGINEERING_ONLY: no strategy-effect claim.';
function answer(req){dispatched++;stages.push(req.promptPack);const edits=[{op:'append',content:marker,support_count:1,source_type:'success'}];
 return {channels:{skillopt:req.promptPack.includes('analyst')?{batch_size:1,success_patterns:['Engineering-only injected pattern.'],patch:{reasoning:'Transport proof only.',edits}}:{reasoning:'Engineering-only merge.',edits}}};}
try{
 if(mode==='red'){
  port=createSkillOptOptimizerProviderPortV1({...options,directory:out+'/red-transport-provider',spawnProcess:createSandboxInjectedProviderV1({answer,onWire:x=>wires.push(x)})});
  await assert.rejects(port(request),/SKILLOPT_PROVIDER_FAILED:provider_request_contract_rejected/);
  const rejected=JSON.parse(await fs.readFile(out+'/red-transport-provider/'+key+'.json'));
  assert.equal(rejected.providerResult.turn.chargedUnits,0);assert.equal(wires.length,0);
  report.status='reproduced';report.reason=rejected.providerResult.reason;report.userChars=request.user.length;report.checks.push('actual_long_request_rejected_before_http');
 }else{
  const runtime=out+'/runtime',provider=out+'/provider';await fs.mkdir(runtime+'/calls',{recursive:true});await fs.mkdir(provider,{recursive:true});
  const prefixes=[];for(const name of await fs.readdir(source+'/calls')){const bytes=await fs.readFile(source+'/calls/'+name);await fs.writeFile(runtime+'/calls/'+name,bytes);const r=JSON.parse(bytes);if(r.status==='complete')prefixes.push({name,hash:digest(bytes)});}
  await fs.copyFile(source+'/manifest.json',runtime+'/manifest.json');await fs.writeFile(provider+'/'+key+'.json',raw);
  const spawnProcess=createSandboxInjectedProviderV1({answer,onWire:wire=>{const contract=JSON.parse(wire.messages[0].content.slice(wire.messages[0].content.indexOf('{')));const nodes=contract.promptNodes;const originalUser=nodes.find(n=>n.nodeType==='skillopt-original-user')||nodes.find(n=>n.nodeType==='user-message');const originalSystem=nodes.find(n=>n.nodeType==='skillopt-original-system');assert(originalUser);assert(originalSystem);assert(JSON.parse(wire.messages[1].content).message.length<65536);if(wire.messages[0].content.includes(request.system)){assert.equal(originalUser.content.text,request.user);assert.equal(originalSystem.content.text,request.system);}wires.push({userHash:digest(originalUser.content.text),systemHash:digest(originalSystem.content.text)});}});
  let newRollouts=0;const rollout=async req=>{newRollouts++;await fs.writeFile(out+'/native-successor-request.json',JSON.stringify(req,null,2));throw Error('STOP_AT_NATIVE_SUCCESSOR');};
  port=createSkillOptOptimizerProviderPortV1({...options,directory:provider,spawnProcess,hooks:{afterResponseSaved:async()=>{throw Error('INJECTED_AFTER_REPLY_SAVED')}}});
  await assert.rejects(createSkillOptOriginalRuntimeV1({directory:runtime,optimizer:port,rollout}).run(manifest),/INJECTED_AFTER_REPLY_SAVED/);
  assert.equal(dispatched,1);assert.equal(newRollouts,0);assert.equal(wires[0].userHash,digest(request.user));assert.equal(wires[0].systemHash,digest(request.system));
  const saved=JSON.parse(await fs.readFile(provider+'/'+key+'.json'));assert.deepEqual(saved.history[0],old);assert.equal(saved.recovery.kind,'local_encoding_v1_to_v2');assert.equal(saved.providerResult.ok,true);
  report.checks.push('outer_trainer_local_rejection_migrated_once_full_prompt_preserved','saved_reply_interruption_preserves_original_failure');await save();await port.close();
  port=createSkillOptOptimizerProviderPortV1({...options,directory:provider,spawnProcess});
  await assert.rejects(createSkillOptOriginalRuntimeV1({directory:runtime,optimizer:port,rollout}).run(manifest),/STOP_AT_NATIVE_SUCCESSOR/);
  assert.equal(stages.filter(x=>x.includes('analyst')).length,1);assert.equal(newRollouts,1);const successor=JSON.parse(await fs.readFile(out+'/native-successor-request.json'));assert(successor.skillContent.includes(marker));
  assert.equal(JSON.parse(await fs.readFile(runtime+'/calls/'+key+'.json')).status,'complete');for(const p of prefixes)assert.equal(digest(await fs.readFile(runtime+'/calls/'+p.name)),p.hash);
  report.checks.push('cold_trainer_consumed_saved_reply_without_rebuy','original_trainer_reached_edited_skill_rollout_successor','both_saved_rollouts_byte_identical_no_native_reexecution');await save();
  const count=dispatched;await assert.rejects(port({...request,user:request.user+' changed'}),/PROVIDER_REQUEST_CHANGED/);
  for(const kind of ['unknown','v2_rejection']){const k=digest(kind),r=structuredClone(old);if(kind==='unknown'){r.status='failed';delete r.providerResult;r.failure='network_outcome_unknown';r.outcomeMayBeUnknown=true;}else r.artifact.schemaVersion='starcraft_skillopt_provider_artifact_v2';await fs.writeFile(provider+'/'+k+'.json',JSON.stringify(r));try{const v=await port.recover({...request,requestKey:k});assert.equal(v.status,'unresolved');}catch(e){assert.match(e.message,/SKILLOPT_PROVIDER_FAILED:provider_request_contract_rejected/);}}
  assert.equal(dispatched,count);assert.equal(digest(await fs.readFile(source+'/provider/'+key+'.json')),digest(raw));
  report.checks.push('unknown_and_new_encoding_failures_not_reissued','changed_semantics_rejected_original_operation_unchanged');report.status='passed';report.injectedProviderCalls=dispatched;report.stages=stages;
 }
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack};process.exitCode=1;}finally{await port?.close();await save();console.log(JSON.stringify(report));}
