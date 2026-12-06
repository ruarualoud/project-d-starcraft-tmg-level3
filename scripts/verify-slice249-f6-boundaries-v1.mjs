import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';import {DatabaseSync} from 'node:sqlite';
import {createStarcraftTmgPrivatePayloadCodec} from '../packages/room-store/room-store-v1.mjs';
import {createSlice249LearningProductHostV1} from './support/slice249-learning-product-host-v1.mjs';
import {createSandboxInjectedProviderV1} from './support/slice249-injected-provider-v1.mjs';
import {createSlice249ProductBranchFactoryV1} from './support/slice249-product-branch-factory-v1.mjs';
import {createPostgameLearningProductV1} from '../packages/strategy-skills/postgame-learning-product-v1.mjs';
import {createSqliteStarcraftTmgPostgameReviewStoreV2 as open} from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
const out=path.resolve(process.argv[2]);await fs.mkdir(out,{recursive:true});
const prior=await fs.readFile(out+'/result.json','utf8').then(JSON.parse).catch(()=>null);assert(prior?.status!=='passed','Do not rerun completed gate');
const report=prior||{status:'running',checks:[],realModelCalls:0,nativeActions:0,providerInjections:0};report.status='running';delete report.error;
let a,b,c,release;const save=()=>fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
try{
 if(!report.checks.length){
 const bad=JSON.parse(await fs.readFile('build/ticket-23-slice-249-f6-four-routes-v1/RMV/definition.json'));
 const store=open({filename:out+'/negative.sqlite'});
 const product=createPostgameLearningProductV1({store,definitions:{read:async()=>bad},methods:{advance(){throw Error('UNREACHABLE')}},evaluationMatrix:{}});
 await assert.rejects(product.start({id:'source-leak',definitionId:bad.id,route:'RMV'}),/LEARNING_TRAIN_FINAL_SOURCE_LEAK/);
 assert.equal(await store.load('source-leak'),null);store.close();
 report.checks.push('actual product start rejects inner VISTA evaluation leaking final holdout before any call');await save();
 }
 const definition=JSON.parse(await fs.readFile('build/ticket-23-slice-249-f6-four-routes-v1/RW/definition.json'));
 for(const seat of ['player1','player2'])definition.training[seat].wiki.episodeSources=Object.fromEntries(definition.training[seat].wiki.episodes.map(e=>[e.episodeId,{episodeHash:e.hash,ref:e.episodeId,ancestryGroup:'r1ds-20261109'}]));
 const dir='build/ticket-23-slice-249-f6-frozen-memory-v1/branches/05a99f8f65a869beb104';
 const db=new DatabaseSync(dir+'/room.sqlite',{readOnly:true}),row=db.prepare('select room_id,aggregate_cipher from sc_rooms').get();db.close();
 const secret=JSON.parse(await fs.readFile(dir+'/branch.private.json'));
 const codec=createStarcraftTmgPrivatePayloadCodec({key:secret.key,keyId:JSON.parse(row.aggregate_cipher).keyId});
 const aggregate=codec.decode(row.aggregate_cipher,'room:'+row.room_id+':aggregate');
 let entered;const ready=new Promise(r=>entered=r),blocked=new Promise(r=>release=r);
 const spawnProcess=createSandboxInjectedProviderV1({answer:async request=>{
  report.providerInjections++;const role=request.promptNodes.find(n=>n.nodeType==='learning-role-boundary').content.role;
  if(report.providerInjections===1){entered();await blocked;}
  return {channels:{learning:role==='wiki'?{wikiEdits:[],retentionReason:'仅工程边界检查，保留。'}:{operation:'retain',reason:'仅工程边界检查，保留。'}}};}});
 const options={directory:out+'/host',fixtureRoot:process.cwd(),registeredDefinitions:[definition],
  bindingsBySeat:Object.fromEntries(['player1','player2'].map(seat=>[seat,{roomId:row.room_id,matchBinding:aggregate.envelope.matchBinding}])),
  credentialIngress:async()=> ({credentialBytes:Buffer.from('injected-not-live-key')}),authorize:async()=>true,spawnProcess};
 a=await createSlice249LearningProductHostV1(options);b=await createSlice249LearningProductHostV1(options);
 const id='two-hosts';await a.product.start({id,definitionId:definition.id,route:'RW'});
 const job=a.product.advance(id);const failed=job.then(()=>{throw Error('Did not block at Provider')},e=>{throw e});
 await Promise.race([ready,failed]);
 await assert.rejects(b.product.advance(id),/LEARNING_RUN_ALREADY_ACTIVE/);assert.equal(report.providerInjections,1);
 await b.product.recordError(id,{code:'LEARNING_RUN_ALREADY_ACTIVE'});assert.equal((await b.product.read(id)).lastError,undefined);
 release();const next=await job;assert.equal(next.stageIndex,1);assert.equal(next.stages.length,1);assert.equal(report.providerInjections,2);
 report.checks.push('two formal Hosts share ownership: second blocked before Provider; first saves real Wiki child and successor');await save();
 await a.close();a=null;await b.close();b=null;c=await createSlice249LearningProductHostV1(options);
 const cold=await c.product.read(id);assert.deepEqual(cold,next);assert.equal(report.providerInjections,2);
 await c.product.recordError(id,{code:'injected_past_stop'});const continued=await c.product.advance(id);
 assert.equal(continued.phase,'evaluation');assert.equal(continued.lastError,null);assert.equal(continued.errorHistory.at(-1).code,'injected_past_stop');
 report.checks.push('cold reads original child without resend; successful successor clears current error, preserves error history');await save();
 const factory=createSlice249ProductBranchFactoryV1({outputRoot:out+'/unreached',fixtureRoot:process.cwd()});
 await assert.rejects(factory({source:{ref:'outside',stateHash:'outside',ancestryGroup:'outside'},controls:{sourceDomain:definition.mapTaskDomain}}),/LEARNING_SOURCE_OUTSIDE_REGISTERED_DOMAIN/);
 await assert.rejects(fs.stat(out+'/unreached'),/ENOENT/);
 report.checks.push('Native branch rejects out-of-domain state before reading state or creating room');
 report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
finally{release?.();for(const h of [a,b,c])await h?.close();await save();console.log(JSON.stringify(report));}
