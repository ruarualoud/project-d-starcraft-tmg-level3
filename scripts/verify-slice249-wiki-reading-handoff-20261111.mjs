import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';import {DatabaseSync} from 'node:sqlite';
import {createSlice249LearningProductHostV1} from './support/slice249-learning-product-host-v1.mjs';
import {createSandboxInjectedProviderV1} from './support/slice249-injected-provider-v1.mjs';
import {createStarcraftTmgPrivatePayloadCodec} from '../packages/room-store/room-store-v1.mjs';
import {createPostgameLearningAssetServiceV1} from '../packages/strategy-skills/postgame-learning-assets-v1.mjs';
import {resolvePostgameWikiNavigationChoiceV1} from '../packages/strategy-skills/postgame-wiki-navigation-v1.mjs';
import {hash} from '../packages/skill-production/common.mjs';
const trial=path.resolve(process.argv[2]),out=trial+'/read-before-disposition/product';await fs.mkdir(out,{recursive:true});
const report={status:'running',checks:[],providerInjections:0,realModelCalls:0,nativeActions:0};let host;
try{
 const db=new DatabaseSync(trial+'/host/learning.sqlite',{readOnly:true});const rows=db.prepare('select review_id,record_json from sc_postgame_review_v2').all();db.close();
 const records=rows.map(r=>({id:r.review_id,v:JSON.parse(r.record_json)}));const old=records.find(r=>r.v.wikiNavigation).v;
 const assets=createPostgameLearningAssetServiceV1({store:{load:async id=>records.find(r=>r.id===id)?.v}});
 const wiki=await assets.readWiki({wikiId:old.wikiRef.wikiId,scope:old.assetScope});
 const empty={...old.wikiNavigation,delivered:[],turn:1};
 assert.equal(resolvePostgameWikiNavigationChoiceV1({skills:old.targetSkills,episodes:old.episodes,wiki,navigation:empty,choice:old.calls.wiki_navigation_1.result}).kind,'final');
 report.checks.push('legacy saved request without readingPolicy keeps its original interpretation');
 const definition=JSON.parse(await fs.readFile(trial+'/definition.json'));const input=JSON.parse(await fs.readFile(trial+'/input.json'));input.id+=':reading-engineering';
 const original=path.resolve('build/ticket-23-slice-248-standard-2000-aa-live-v1/repair-20261109-r1-known-enemy-a1');const secret=JSON.parse(await fs.readFile(original+'/runner-private.json'));
 const rdb=new DatabaseSync(original+'/room.sqlite',{readOnly:true});const rr=rdb.prepare('select room_id,aggregate_cipher from sc_rooms').get();rdb.close();
 const codec=createStarcraftTmgPrivatePayloadCodec({key:secret.storeEncryptionKeyBase64,keyId:JSON.parse(rr.aggregate_cipher).keyId});const agg=codec.decode(rr.aggregate_cipher,'room:'+rr.room_id+':aggregate');
 let navCalls=0,crashed=false;
 const spawnProcess=createSandboxInjectedProviderV1({answer:async request=>{
  report.providerInjections++;const p=request.promptNodes.find(n=>n.nodeType==='learning-role-input').content;
  if(p.role==='research_wiki_editor'){assert.equal(p.sources.length,98);return {channels:{learning:old.calls.wiki.result}};}
  navCalls++;assert.equal(p.readingPolicy,'read_before_disposition_v1');
  if(navCalls===1){assert.equal(p.dispositionReadiness.ready,false);assert.equal(p.responseInterface.retain,undefined);return {channels:{learning:old.calls.wiki_navigation_1.result}};}
  if(navCalls===2){assert.equal(p.correction.code,'POSTGAME_WIKI_CHOICE_READING_REQUIRED');return {channels:{learning:{operation:'read',handles:[p.index.find(x=>x.kind==='skill').handle,p.index.find(x=>x.kind==='wiki').handle],reason:'工程注入：读取现有材料再判断'}}};}
  assert.equal(navCalls,3);assert.equal(p.dispositionReadiness.ready,true);assert(p.delivered.some(x=>x.kind==='skill'&&x.body.content.procedure));assert(p.delivered.some(x=>x.kind==='wiki'&&x.body.lesson));
  return {channels:{learning:{operation:'retain',reason:'工程注入：已读材料未证明应改，保留现有策略。'}}};
 }});
 const options={directory:out,fixtureRoot:process.cwd(),registeredDefinitions:[definition],bindingsBySeat:Object.fromEntries(['player1','player2'].map(s=>[s,{roomId:rr.room_id,matchBinding:agg.envelope.matchBinding}])),credentialIngress:async()=>({credentialBytes:Buffer.from('injected-not-a-live-key')}),authorize:()=>true,spawnProcess,hooks:{afterMethodSaved:async()=>{crashed=true;throw Error('INJECTED_CHILD_COMMITTED')}}};
 host=await createSlice249LearningProductHostV1(options);await host.product.start(input);
 for(let i=0;i<8&&!crashed;i++){try{await host.product.advance(input.id)}catch(e){if(e.message!=='INJECTED_CHILD_COMMITTED')throw e;}}
 assert(crashed);assert.equal(navCalls,3);
 const child=await host.store.load(input.id+':round:0:player1:wiki');assert.equal(child.wikiNavigation.correctionFailures,1);assert.equal(child.wikiNavigation.delivered.length,2);assert.equal(child.calls.wiki_navigation_1.result.reason,old.calls.wiki_navigation_1.result.reason);assert.equal(child.calls.propose.result.skillPatches.length,0);
 report.checks.push('actual wrong retain -> typed read request -> Host delivers original pages -> informed retain -> saved method; no forced edit');
 const count=report.providerInjections;await host.close();host=null;
 host=await createSlice249LearningProductHostV1({...options,hooks:{},spawnProcess:()=>{throw Error('NO_MODEL_ON_COLD_FAN_IN')}});
 const done=await host.product.advance(input.id);assert.equal(done.stageIndex,1);assert.equal(done.stages.length,1);assert.equal(report.providerInjections,count);assert.equal(hash(done.candidate.entries),hash(done.roundBaseline.entries));
 report.checks.push('cold outer product fan-in consumes saved method with unchanged baseline; no repeated paid request');
 const source=new DatabaseSync(trial+'/host/learning.sqlite',{readOnly:true});for(const r of rows)assert.equal(source.prepare('select record_json from sc_postgame_review_v2 where review_id=?').get(r.review_id).record_json,r.record_json);source.close();
 report.checks.push('original real study/raw replies/counts unchanged');report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack};process.exitCode=1;}finally{await host?.close();await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));}
