import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';import {DatabaseSync} from 'node:sqlite';
import {createSlice249LearningProductHostV1} from './support/slice249-learning-product-host-v1.mjs';
import {createSandboxInjectedProviderV1} from './support/slice249-injected-provider-v1.mjs';
import {createStarcraftTmgPrivatePayloadCodec} from '../packages/room-store/room-store-v1.mjs';
import {hash} from '../packages/skill-production/common.mjs';
const trial=path.resolve(process.argv[2]),out=trial+'/saved-reply-gate';await fs.mkdir(out,{recursive:true});
const report={status:'running',checks:[],realModelCalls:0,providerInjections:0,nativeActions:0};let host;
try{
 const src=new DatabaseSync(trial+'/host/learning.sqlite',{readOnly:true});const rows=src.prepare('select * from sc_postgame_review_v2').all();const schema=src.prepare("select sql from sqlite_master where name='sc_postgame_review_v2'").get().sql;src.close();
 const old=rows.map(r=>JSON.parse(r.record_json)).find(r=>r.schemaVersion==='postgame_learning_provider_call_v1'&&r.role==='propose'&&r.status==='failed');assert.equal(old.status,'failed');assert(old.providerResult.turn.chargedUnits>0);
 const payload=old.artifact.nodes.find(n=>n.nodeType==='learning-role-input').content;
 const db=new DatabaseSync(out+'/learning.sqlite');const exists=db.prepare("select name from sqlite_master where name='sc_postgame_review_v2'").get();if(!exists)db.exec(schema);
 if(!exists)for(const row of rows){const v=JSON.parse(row.record_json);db.prepare('insert into sc_postgame_review_v2 values(?,?,?,?)').run(row.review_id,v.revision,row.record_json,row.updated_at);}db.close();
 const definition=JSON.parse(await fs.readFile(trial+'/definition.json'));
 const original="/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/ticket-23-slice-248-standard-2000-aa-live-v1/repair-20261109-r1-known-enemy-a1";const secret=JSON.parse(await fs.readFile(original+'/runner-private.json'));
 const rdb=new DatabaseSync(original+'/room.sqlite',{readOnly:true});const rr=rdb.prepare('select room_id,aggregate_cipher from sc_rooms').get();rdb.close();
 const codec=createStarcraftTmgPrivatePayloadCodec({key:secret.storeEncryptionKeyBase64,keyId:JSON.parse(rr.aggregate_cipher).keyId});const agg=codec.decode(rr.aggregate_cipher,'room:'+rr.room_id+':aggregate');
 let wires=0;const spawnProcess=createSandboxInjectedProviderV1({answer:async request=>{
  report.providerInjections++;assert(request.userMessage.length<64*1024);const role=request.promptNodes.find(n=>n.nodeType==='learning-role-boundary').content.role;
  const material=request.promptNodes.find(n=>n.nodeType==='learning-role-input').content;
  assert.equal(role,'propose');
  if(report.providerInjections===1){assert.equal(material.correction.code,'POSTGAME_WIKI_CHOICE_TARGET_NOT_READ');return {channels:{learning:{operation:'read',handles:['skill-6','topic-1','topic-2','topic-3','topic-4','topic-5'],reason:'工程注入：先读原答所选内容'}}};}
  assert(material.delivered.some(p=>p.handle==='skill-6'));return {channels:{learning:{operation:'retain',reason:'工程注入：无策略提升主张。'}}};
 },onWire:wire=>{wires++;assert(JSON.stringify(wire).includes('learning-role-input'));}});
 const options={directory:out,fixtureRoot:process.cwd(),registeredDefinitions:[definition],bindingsBySeat:Object.fromEntries(['player1','player2'].map(s=>[s,{roomId:rr.room_id,matchBinding:agg.envelope.matchBinding}])),credentialIngress:async()=>({credentialBytes:Buffer.from('injected-not-a-live-key')}),authorize:()=>true,spawnProcess};
 host=await createSlice249LearningProductHostV1(options);const id='warreport2-rw-live-v1';let result=await host.product.read(id);for(let remaining=0;result.stageIndex===0&&result.status==='running'&&remaining<5;remaining++)result=await host.product.advance(id);
 assert.equal(result.status,'running');assert.equal(result.stages.length,1);assert.equal(result.stageIndex,1);assert.equal(wires,2);
 const saved=await host.store.load(old.reviewId);assert.equal(saved.status,'completed');assert.equal(saved.history.length,1);assert.deepEqual(saved.history[0],old);assert.equal(saved.requestHash,old.requestHash);
 const child=await host.store.load(id+':round:0:player1:wiki');assert.equal(child.status,'completed_review_ready');assert.equal(child.budgets.reviewCallsUsed,5);assert.equal(saved.normalization.evidence.scalarContentUnchanged,true);
 report.checks.push('paid malformed reply -> lossless normalizer -> original unread-target guard -> model reads -> final decision -> outer candidate successor; no repayment for saved reply');
 await fs.writeFile(out+'/successor.json',JSON.stringify(host.product.status(result)));await host.close();host=null;
 host=await createSlice249LearningProductHostV1({...options,spawnProcess:()=>{throw Error('NO_NEW_PROVIDER_ON_COLD_READ')}});
 assert.equal(hash(await host.product.read(id)),hash(result));assert.equal((await host.store.load(old.reviewId)).history.length,1);report.checks.push('cold persisted candidate/previous failed request unchanged; no model resend');report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack};process.exitCode=1;}finally{await host?.close();await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));}
