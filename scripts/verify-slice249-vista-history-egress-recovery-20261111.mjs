import fs from 'node:fs/promises';import assert from 'node:assert/strict';import {DatabaseSync} from 'node:sqlite';
import {hash} from '../packages/skill-production/common.mjs';
import {createStarcraftTmgPrivatePayloadCodec} from '../packages/room-store/room-store-v1.mjs';
import {createSqliteStarcraftTmgPostgameReviewStoreV2 as open} from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import {createPostgameLearningProviderV1} from '../packages/strategy-skills/postgame-learning-provider-v1.mjs';
import {createPostgameLearningMethodsV1} from '../packages/strategy-skills/postgame-learning-methods-v1.mjs';
import {createPostgameLearningProductV1} from '../packages/strategy-skills/postgame-learning-product-v1.mjs';
import {projectPostgameObservedDecisionV1} from '../packages/strategy-skills/postgame-observed-decision-v1.mjs';
import {createSandboxInjectedProviderV1} from './support/slice249-injected-provider-v1.mjs';
const [root,out]=process.argv.slice(2);await fs.mkdir(out,{recursive:true});
const report={status:'running',checks:[],realModelCalls:0,nativeActions:0,providerInjections:0};let store;
try{
 const db=new DatabaseSync(root+'/RMV/host/learning.sqlite',{readOnly:true}),id='three-goals-RMV-20261111-v1',vid=id+':round:0:player1:vista';
 const get=k=>JSON.parse(db.prepare('select record_json from sc_postgame_review_v2 where review_id=?').get(k).record_json);
 const parent=get(id),vista=get(vid),op=get(vista.pending),handoff=get(vid+':handoff');
 const providerId=vid+':provider:'+hash({role:'vista_meta',callId:hash(op.request)}),providerCall=get(providerId);db.close();
 assert.equal(op.status,'sending');assert.equal(providerCall.status,'sending');assert(!providerCall.providerResult);
 report.beforeBytes=Buffer.byteLength(JSON.stringify(providerCall.artifact));assert(report.beforeBytes>8*1024*1024);
 store=open({filename:out+'/product.sqlite'});const seed=new DatabaseSync(out+'/product.sqlite');
 for(const r of [parent,vista,op,handoff,providerCall])seed.prepare('insert into sc_postgame_review_v2 values(?,?,?,?)').run(r.reviewId,r.revision,JSON.stringify(r),r.updatedAt);seed.close();
 const original='build/ticket-23-slice-248-standard-2000-aa-live-v1/repair-20261109-r1-known-enemy-a1';
 const secret=JSON.parse(await fs.readFile(original+'/runner-private.json'));
 const rb=new DatabaseSync(original+'/room.sqlite',{readOnly:true});const row=rb.prepare('select room_id,aggregate_cipher from sc_rooms').get();rb.close();
 const codec=createStarcraftTmgPrivatePayloadCodec({key:secret.storeEncryptionKeyBase64,keyId:JSON.parse(row.aggregate_cipher).keyId});
 const binding=codec.decode(row.aggregate_cipher,'room:'+row.room_id+':aggregate').envelope.matchBinding;
 let wire;
 const options={roomId:row.room_id,matchBinding:binding,seatKey:'player1',dataDirectory:out+'/provider',credentialIngress:async()=>({credentialBytes:Buffer.from('injected-not-live')}),
  spawnProcess:createSandboxInjectedProviderV1({answer:async()=>{report.providerInjections++;return {learning:{retain:{reason:'工程注入：已收到完整98动作；此处只验证本地拒绝恢复，不评价策略效果。'}}};},onWire:w=>{wire=w;}})};
 const make=()=>createPostgameLearningProductV1({store,definitions:{read:async()=>parent.definition},evaluationMatrix:{},methods:createPostgameLearningMethodsV1({store,directory:out+'/methods',evaluationMatrix:{},
  vistaMetaFactory:async()=>createPostgameLearningProviderV1({store,id:vid,sessionOptions:options}),vistaDevelopmentFactory:async()=>({})})});
 let product=make();const completed=await product.advance(id);assert.equal(completed.stageIndex,2);assert.equal(report.providerInjections,1);
 const call=await store.load(providerId);assert.equal(call.status,'completed');assert.equal(call.history[0].requestHash,providerCall.requestHash);assert.equal(call.requestHash,providerCall.requestHash);
 const payload=call.artifact.nodes.find(n=>n.nodeType==='learning-role-input').content;
 const before=op.request.delivered.find(d=>d.result?.record?.episode).result.record.episode.decisions;
 const after=payload.delivered.find(d=>d.result?.record?.episode).result.record.episode.decisions;
 assert.equal(after.length,98);assert.equal(after.length,before.length);
 const text=wire.messages.flatMap(m=>Array.isArray(m.content)?m.content.filter(v=>v.type==='text').map(v=>v.text):[m.content]).join('\n');
 for(let i=0;i<before.length;i++){
  assert.equal(after[i].decisionId,before[i].decisionId);assert.deepEqual(after[i].observedFacts,projectPostgameObservedDecisionV1(before[i]));
  let action=before[i].actualAction.appliedAction;while(action.sourceAction)action=action.sourceAction;
  assert.deepEqual(after[i].executedSemanticAction,action);assert.deepEqual(after[i].interpretation.publicDecisionSummary,before[i].publicDecisionSummary||null);
  assert(text.includes(after[i].decisionId));
 }
 report.afterBytes=Buffer.byteLength(JSON.stringify(call.artifact));assert(report.afterBytes<8*1024*1024);
 report.checks.push('Original known local pre-dispatch failure recovered through actual Provider; all 98 Native facts/actions/geometry/public reasons unchanged and sent.');
 const images=wire.messages.flatMap(m=>Array.isArray(m.content)?m.content.filter(v=>v.type==='image_url'):[]);assert(images.length>0);
 report.imageInputs=images.length;report.checks.push('Visual inputs preserved; outer parent consumes saved reply and advances to stage 2.');
 store.close();store=open({filename:out+'/product.sqlite'});product=make();assert.equal((await product.read(id)).stageIndex,2);
 const port=createPostgameLearningProviderV1({store,id:vid,sessionOptions:{...options,spawnProcess:()=>{throw Error('COLD_REBUY_FORBIDDEN');}}});
 assert((await port.send(op.request)).retain);await port.close();assert.equal(report.providerInjections,1);
 report.checks.push('Cold read reuses the exact response; no network or duplicate purchase.');report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack?.split('\n').slice(0,7)};process.exitCode=1;}
finally{store?.close();await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));}
