import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';import {DatabaseSync} from 'node:sqlite';
import {createSlice249LearningProductHostV1} from './support/slice249-learning-product-host-v1.mjs';
import {createSandboxInjectedProviderV1} from './support/slice249-injected-provider-v1.mjs';
import {createStarcraftTmgPrivatePayloadCodec} from '../packages/room-store/room-store-v1.mjs';
import {hash} from '../packages/skill-production/common.mjs';
const trial=path.resolve(process.argv[2]),out=trial+'/incremental-edit-gate/recovery';await fs.mkdir(out,{recursive:true});
const report={status:'running',checks:[],realModelCalls:0,providerInjections:0,nativeActions:0};let host;
try{
 const src=new DatabaseSync(trial+'/host/learning.sqlite',{readOnly:true});const rows=src.prepare('select * from sc_postgame_review_v2').all();const schema=src.prepare("select sql from sqlite_master where name='sc_postgame_review_v2'").get().sql;src.close();
 const savedChild=rows.map(r=>JSON.parse(r.record_json)).find(r=>r.wikiNavigation);assert.equal(savedChild.wikiNavigation.turn,4);
 const db=new DatabaseSync(out+'/learning.sqlite');db.exec(schema);for(const row of rows)db.prepare('insert into sc_postgame_review_v2 values(?,?,?,?)').run(row.review_id,row.revision,row.record_json,row.updated_at);db.close();
 const definition=JSON.parse(await fs.readFile(trial+'/definition.json'));
 const original=path.resolve('build/ticket-23-slice-248-standard-2000-aa-live-v1/repair-20261109-r1-known-enemy-a1');const secret=JSON.parse(await fs.readFile(original+'/runner-private.json'));
 const rdb=new DatabaseSync(original+'/room.sqlite',{readOnly:true});const rr=rdb.prepare('select room_id,aggregate_cipher from sc_rooms').get();rdb.close();
 const codec=createStarcraftTmgPrivatePayloadCodec({key:secret.storeEncryptionKeyBase64,keyId:JSON.parse(rr.aggregate_cipher).keyId});const agg=codec.decode(rr.aggregate_cipher,'room:'+rr.room_id+':aggregate');
 let oldProcedure,expected;
 const spawnProcess=createSandboxInjectedProviderV1({answer:async request=>{
  report.providerInjections++;const payload=request.promptNodes.find(n=>n.nodeType==='learning-role-input').content;
  assert.equal(payload.editMode,'semantic_section_patches_v1');assert(payload.callId.endsWith('wiki_navigation_5'));assert(!payload.pendingProposal);
  const material=payload.delivered.find(p=>p.handle==='skill-6').body;oldProcedure=structuredClone(material.content.procedure);expected=structuredClone(oldProcedure);expected[0].steps[0]+='【恢复工程注入】';
  const choice={operation:'edit',skillHandle:'skill-6',edits:[{sectionHandle:'procedure',patches:[{op:'insert_after',target:oldProcedure[0].steps[0],content:'【恢复工程注入】'}]}],wikiTopicHandles:['topic-1'],applicableWhen:['仅工程样例'],reviseIf:['独立验证不支持'],expectedBenefit:'仅验证恢复交接',knownRisk:'不发布注入样例'};
  await fs.writeFile(out+'/request.json',JSON.stringify(payload));await fs.writeFile(out+'/reply.json',JSON.stringify(choice));return {channels:{learning:choice}};
 }});
 const options={directory:out,fixtureRoot:process.cwd(),registeredDefinitions:[definition],bindingsBySeat:Object.fromEntries(['player1','player2'].map(s=>[s,{roomId:rr.room_id,matchBinding:agg.envelope.matchBinding}])),credentialIngress:async()=>({credentialBytes:Buffer.from('injected-not-a-live-key')}),authorize:()=>true,spawnProcess};
 host=await createSlice249LearningProductHostV1(options);const id='warreport2-rw-live-v1';const result=await host.product.advance(id);
 assert.equal(result.stageIndex,1);assert.equal(report.providerInjections,1);
 const child=await host.store.load(savedChild.reviewId);assert.equal(child.status,'completed_review_ready');assert.equal(child.wikiNavigation.correctionFailures,3);assert.equal(child.budgets.reviewCallsUsed,savedChild.budgets.reviewCallsUsed+1);
 assert.deepEqual(child.calls.wiki_navigation_4.request,savedChild.calls.wiki_navigation_4.request);assert.equal(child.calls.wiki_navigation_4.status,'failed_output_truncated');
 for(const row of rows){const value=JSON.parse(row.record_json);if(value.schemaVersion==='postgame_learning_provider_call_v1')assert.deepEqual(await host.store.load(row.review_id),value);}
 const asset=await host.store.load(child.learningAssetRef.assetId);assert.deepEqual(asset.materializedSkills[0].procedure,expected);
 report.checks.push('actual paid truncated record -> explicit new patch request -> candidate/parent successor; one injected request, original paid calls and 3 failures preserved');
 await fs.writeFile(out+'/successor.json',JSON.stringify(host.product.status(result)));await host.close();host=null;
 host=await createSlice249LearningProductHostV1({...options,spawnProcess:()=>{throw Error('NO_PROVIDER_ON_COLD_READ')}});assert.equal(hash(await host.product.read(id)),hash(result));
 const check=new DatabaseSync(trial+'/host/learning.sqlite',{readOnly:true});assert.equal(check.prepare('select record_json from sc_postgame_review_v2 where review_id=?').get(savedChild.reviewId).record_json,rows.find(r=>r.review_id===savedChild.reviewId).record_json);check.close();
 report.checks.push('cold successor identical; no repeated request and live study unchanged');report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack};process.exitCode=1;}finally{await host?.close();await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));}
