import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';import {DatabaseSync} from 'node:sqlite';
import {createSlice249LearningProductHostV1} from './support/slice249-learning-product-host-v1.mjs';
import {createSandboxInjectedProviderV1} from './support/slice249-injected-provider-v1.mjs';
import {createStarcraftTmgPrivatePayloadCodec} from '../packages/room-store/room-store-v1.mjs';
import {hash} from '../packages/skill-production/common.mjs';
const [trialArg,outArg]=process.argv.slice(2),trial=path.resolve(trialArg),out=path.resolve(outArg);await fs.mkdir(out,{recursive:true});
const id='warreport2-rw-live-v1',review=JSON.parse(await fs.readFile(path.join(out,'../review.json')));
const report={status:'running',realModelCalls:0,nativeActions:0,providerInjections:0,checks:[]};let host;
try{
 const source=new DatabaseSync(trial+'/host/learning.sqlite',{readOnly:true});
 const get=id=>source.prepare('select * from sc_postgame_review_v2 where review_id=?').get(id);
 const old=JSON.parse(get(id).record_json),oldChild=id+':round:0:player1:wiki';
 const originals=new Map([[id,get(id)],[oldChild,get(oldChild)]]);
 let wikiId=old.candidate.wikiRef.wikiId;
 while(wikiId){const row=get(wikiId);originals.set(wikiId,row);const wiki=JSON.parse(row.record_json);if(wiki.sourceReviewId)originals.set(wiki.sourceReviewId,get(wiki.sourceReviewId));wikiId=wiki.parentWikiId;}
 const target=new DatabaseSync(out+'/learning.sqlite');target.exec(source.prepare("select sql from sqlite_master where name='sc_postgame_review_v2'").get().sql);
 for(const r of originals.values())target.prepare('insert into sc_postgame_review_v2 values(?,?,?,?)').run(r.review_id,r.revision,r.record_json,r.updated_at);target.close();source.close();
 const original=path.resolve('build/ticket-23-slice-248-standard-2000-aa-live-v1/repair-20261109-r1-known-enemy-a1');
 const secret=JSON.parse(await fs.readFile(original+'/runner-private.json'));
 const rdb=new DatabaseSync(original+'/room.sqlite',{readOnly:true}),rr=rdb.prepare('select room_id,aggregate_cipher from sc_rooms').get();rdb.close();
 const codec=createStarcraftTmgPrivatePayloadCodec({key:secret.storeEncryptionKeyBase64,keyId:JSON.parse(rr.aggregate_cipher).keyId});const agg=codec.decode(rr.aggregate_cipher,'room:'+rr.room_id+':aggregate');
 const wanted='starcraft-tmg.matchup.terran_armed_forces-to-kerrigan_s_swarm';let crashed=false;
 const spawnProcess=createSandboxInjectedProviderV1({answer:async request=>{
   report.providerInjections++;const m=request.promptNodes.find(n=>n.nodeType==='learning-role-input').content;
   assert.equal(m.factReview.id,review.id);assert.deepEqual(m.factReview.issues,review.issues);assert.deepEqual(m.factReview.evidence,review.evidence);
   await fs.writeFile(out+'/request-'+report.providerInjections+'.json',JSON.stringify(m,null,2));
   if(m.role==='research_wiki_editor'){
     assert.equal(m.previousWiki.topics.length,5);
     return {channels:{learning:{wikiEdits:m.previousWiki.topics.map((t,i)=>({topic:t.topic,conditions:t.conditions,
       lesson:review.issues[i].correction,limitations:['工程注入：只证明事实修订传递，不证明模型效果'],assessment:'conditional',
       sourceEvidenceHandles:m.sources.map(s=>s.handle)}))}}};
   }
   const selected=m.index.find(p=>p.title===wanted);assert(selected);
   if(!m.delivered.some(p=>p.handle===selected.handle))return {channels:{learning:{operation:'read',handles:[selected.handle,...m.index.filter(p=>p.kind==='wiki').map(p=>p.handle)],reason:'读取已修知识和正确子势力原文'}}};
   const body=m.delivered.find(p=>p.handle===selected.handle).body;
   assert.deepEqual(body.content.procedure,old.roundBaseline.entries.find(e=>e.skill.skillId===wanted).skill.procedure);
   return {channels:{learning:{operation:'edit',skillHandle:selected.handle,
     edits:[{sectionHandle:'procedure',patches:[{op:'append',arrayHandle:'procedure:array-1',content:[{
       axis:'engineering_factual_revision',title:'工程注入：已修事实',when:['来源窗口'],objective:'验证交接',
       steps:['d216记录Supply损失1、即时得分0、余伤2；不是新的对手攻击。'],alternatives:[],opponentBranches:[],risk:'仅工程注入',reviseIf:['事实变化'],requiredQueries:[],ruleRefs:[],developmentCaseIds:[]}]}]}],
     wikiTopicHandles:m.index.filter(p=>p.kind==='wiki').map(p=>p.handle),applicableWhen:['Terran Armed Forces 对 Kerrigan Swarm'],
     reviseIf:['事实变化'],expectedBenefit:'工程交接验证',knownRisk:'未证明策略效果'}}};
 }});
 const options={directory:out,fixtureRoot:process.cwd(),registeredDefinitions:[old.definition],registeredFactReviews:[review],
   bindingsBySeat:Object.fromEntries(['player1','player2'].map(s=>[s,{roomId:rr.room_id,matchBinding:agg.envelope.matchBinding}])),
   credentialIngress:async()=>({credentialBytes:Buffer.from('injected-not-a-live-key')}),authorize:()=>true,spawnProcess,
   hooks:{afterMethodSaved:async()=>{crashed=true;throw Error('INJECTED_AFTER_SAVED_CHILD_BEFORE_PARENT')}}};
 host=await createSlice249LearningProductHostV1(options);
 const resp=await host.http.handle({method:'POST',pathname:'/starcraft-tmg-level3/product/v1/learning/'+id+'/revise-wiki',body:{reviewId:review.id}});
 assert.equal(resp.status,200);assert.equal(resp.response.run.phase,'wiki_fact_revision');
 const prepared=await host.product.read(id),child=prepared.pending.id;
 assert.equal(hash(await host.product.reviseWikiCandidate({id,reviewId:review.id})),hash(prepared));
 await assert.rejects(host.product.reviseWikiCandidate({id,reviewId:'unregistered'}),/NOT_REGISTERED/);
 report.checks.push('registered HTTP revision -> same study/clean baseline; duplicate id reuses original handoff; unregistered rejects');
 for(let i=0;i<6&&!crashed;i++){try{await host.product.advance(id)}catch(e){if(e.message!=='INJECTED_AFTER_SAVED_CHILD_BEFORE_PARENT')throw e}}
 assert(crashed);const saved=await host.store.load(child+':handoff');assert.equal(saved.status,'complete');
 const oldCount=JSON.parse(originals.get(oldChild).record_json).budgets.reviewCallsUsed;
 assert.equal((await host.store.load(oldChild)).budgets.reviewCallsUsed,oldCount);
 const injections=report.providerInjections;await fs.writeFile(out+'/saved-child.json',JSON.stringify({child,injections,result:saved.result.evidence}));
 await host.close();host=null;
 host=await createSlice249LearningProductHostV1({...options,hooks:{},spawnProcess:()=>{throw Error('NO_PROVIDER_DURING_FAN_IN_RECOVERY')}});
 const done=await host.product.advance(id);assert.equal(done.status,'paused');assert.equal(done.stageIndex,1);assert.equal(done.candidateFactReview.status,'candidate_fact_check_required');assert.equal(done.factRevisions.length,1);
 const changed=done.candidate.entries.filter(e=>hash(e.skill)!==hash(old.roundBaseline.entries.find(b=>b.skill.skillId===e.skill.skillId)?.skill));
 assert.equal(changed.length,1);assert.equal(changed[0].skill.skillId,wanted);assert.equal(changed[0].skill.procedure.at(-1).axis,'engineering_factual_revision');
 assert.equal(done.stages.length,old.stages.length);assert.equal(hash(saved.supersededCandidate),hash(old.candidate));
 for(const [key,value]of originals)if(key!==id)assert.deepEqual(await host.store.load(key),JSON.parse(value.record_json));
 assert.equal(report.providerInjections,injections);report.checks.push('saved actual Wiki/proposer replies and compiled child -> cold outer fan-in; wrong-faction old edit removed, baseline unchanged, old records/counts preserved');
 assert.equal(hash(await host.product.advance(id)),hash(done));assert.equal(hash(await host.product.reviseWikiCandidate({id,reviewId:review.id})),hash(done));
 report.checks.push('completed revision idempotent; paused candidate cannot auto-enter unrelated evaluation');
 await fs.writeFile(out+'/candidate.json',JSON.stringify(done.candidate,null,2));await host.close();host=null;
 host=await createSlice249LearningProductHostV1({...options,registeredFactReviews:[{...review,requestedOutcome:'changed registration'}],hooks:{}});
 await assert.rejects(host.product.reviseWikiCandidate({id,reviewId:review.id}),/FACT_REVIEW_CHANGED/);report.checks.push('same revision identity cannot silently replace registered factual input');
 const check=new DatabaseSync(trial+'/host/learning.sqlite',{readOnly:true});for(const [key,row] of originals)assert.equal(check.prepare('select record_json from sc_postgame_review_v2 where review_id=?').get(key).record_json,row.record_json);check.close();
 report.checks.push('original study, Wiki, historical child all byte-identical; zero original-room writes');report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack};process.exitCode=1}
finally{await host?.close();await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));}
