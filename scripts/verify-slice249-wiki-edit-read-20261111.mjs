import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';import {DatabaseSync} from 'node:sqlite';
import {createSlice249LearningProductHostV1} from './support/slice249-learning-product-host-v1.mjs';
import {createSandboxInjectedProviderV1} from './support/slice249-injected-provider-v1.mjs';
import {createStarcraftTmgPrivatePayloadCodec} from '../packages/room-store/room-store-v1.mjs';
import {hash} from '../packages/skill-production/common.mjs';
const trial=path.resolve(process.argv[2]),out=trial+'/dependency-read-gate';await fs.mkdir(out,{recursive:true});
const report={status:'running',checks:[],realModelCalls:0,providerInjections:0,nativeActions:0};let host;
try{
 const src=new DatabaseSync(trial+'/host/learning.sqlite',{readOnly:true});const rows=src.prepare('select * from sc_postgame_review_v2').all();const schema=src.prepare("select sql from sqlite_master where name='sc_postgame_review_v2'").get().sql;src.close();
 const savedChild=rows.map(r=>JSON.parse(r.record_json)).find(r=>r.wikiNavigation);assert.equal(savedChild.status,'paused_semantic_correction');assert.equal(savedChild.wikiNavigation.correctionFailures,3);
 const db=new DatabaseSync(out+'/learning.sqlite');db.exec(schema);
 for(const row of rows){const v=JSON.parse(row.record_json);db.prepare('insert into sc_postgame_review_v2 values(?,?,?,?)').run(row.review_id,v.revision,row.record_json,row.updated_at);}db.close();
 const definition=JSON.parse(await fs.readFile(trial+'/definition.json'));
 const original="/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/ticket-23-slice-248-standard-2000-aa-live-v1/repair-20261109-r1-known-enemy-a1";const secret=JSON.parse(await fs.readFile(original+'/runner-private.json'));
 const rdb=new DatabaseSync(original+'/room.sqlite',{readOnly:true});const rr=rdb.prepare('select room_id,aggregate_cipher from sc_rooms').get();rdb.close();
 const codec=createStarcraftTmgPrivatePayloadCodec({key:secret.storeEncryptionKeyBase64,keyId:JSON.parse(rr.aggregate_cipher).keyId});const agg=codec.decode(rr.aggregate_cipher,'room:'+rr.room_id+':aggregate');
 let wires=0;const spawnProcess=createSandboxInjectedProviderV1({answer:async request=>{
  report.providerInjections++;const payload=request.promptNodes.find(n=>n.nodeType==='learning-role-input').content;
  assert.deepEqual(payload.pendingProposal,savedChild.wikiNavigation.lastError.choice);
  assert(payload.delivered.some(p=>p.handle==='skill-6'&&p.body.content.procedure));
  assert.equal(payload.delivered.filter(p=>p.kind==='wiki').length,5);
  return {channels:{learning:{operation:'retain',reason:'工程注入：完整阅读后保留，未证明收益。'}}};
 },onWire:()=>wires++});
 const options={directory:out,fixtureRoot:process.cwd(),registeredDefinitions:[definition],bindingsBySeat:Object.fromEntries(['player1','player2'].map(s=>[s,{roomId:rr.room_id,matchBinding:agg.envelope.matchBinding}])),credentialIngress:async()=>({credentialBytes:Buffer.from('injected-not-a-live-key')}),authorize:()=>true,spawnProcess};
 host=await createSlice249LearningProductHostV1(options);const id='warreport2-rw-live-v1';await host.product.resume(id);const result=await host.product.advance(id);
 assert.equal(result.stages.length,1);assert.equal(result.stageIndex,1);assert.equal(wires,1);
 const child=await host.store.load(savedChild.reviewId);assert.equal(child.status,'completed_review_ready');
 assert.equal(child.wikiNavigation.correctionFailures,3);assert.equal(child.budgets.reviewCallsUsed,savedChild.budgets.reviewCallsUsed+1);
 for(const [key,value] of Object.entries(savedChild.calls))if(value.status==='completed')assert.deepEqual(child.calls[key],value);
 assert.equal(child.wikiNavigation.deliveryRecovery.additionalAuthorCalls,1);
 report.checks.push('paused original product -> Host delivers selected original Skill/Wiki -> one author decision -> candidate successor; all three prior failures/counts/paid replies preserved');
 await fs.writeFile(out+'/successor.json',JSON.stringify(host.product.status(result)));await host.close();host=null;
 host=await createSlice249LearningProductHostV1({...options,spawnProcess:()=>{throw Error('NO_PROVIDER_ON_COLD_READ')}});assert.equal(hash(await host.product.read(id)),hash(result));
 report.checks.push('cold candidate unchanged without replay');report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack};process.exitCode=1;}finally{await host?.close();await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));}
