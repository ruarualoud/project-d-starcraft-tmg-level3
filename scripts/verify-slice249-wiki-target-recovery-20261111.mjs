import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';import {DatabaseSync} from 'node:sqlite';
import {createSlice249LearningProductHostV1} from './support/slice249-learning-product-host-v1.mjs';
import {createSandboxInjectedProviderV1} from './support/slice249-injected-provider-v1.mjs';
import {createStarcraftTmgPrivatePayloadCodec} from '../packages/room-store/room-store-v1.mjs';import {hash} from '../packages/skill-production/common.mjs';
const [trialArg,outArg]=process.argv.slice(2),trial=path.resolve(trialArg),out=path.resolve(outArg);await fs.mkdir(out,{recursive:true});
const report={status:'running',checks:[],realModelCalls:0,nativeActions:0,providerInjections:0};let host;
try{
 const db=new DatabaseSync(trial+'/host/learning.sqlite',{readOnly:true});const get=id=>db.prepare('select * from sc_postgame_review_v2 where review_id=?').get(id);
 const id='warreport2-rw-live-v1',root=JSON.parse(get(id).record_json),childId=root.pending.id,child=JSON.parse(get(childId).record_json);
 assert.equal(child.status,'paused_semantic_correction');const rows=new Map([[id,get(id)],[childId,get(childId)],[childId+':handoff',get(childId+':handoff')]]);
 let wid=child.wikiRef.wikiId;while(wid){const row=get(wid);rows.set(wid,row);const value=JSON.parse(row.record_json);if(value.sourceReviewId)rows.set(value.sourceReviewId,get(value.sourceReviewId));wid=value.parentWikiId;}
 const schema=db.prepare("select sql from sqlite_master where name='sc_postgame_review_v2'").get().sql;db.close();
 const original=path.resolve('build/ticket-23-slice-248-standard-2000-aa-live-v1/repair-20261109-r1-known-enemy-a1'),secret=JSON.parse(await fs.readFile(original+'/runner-private.json'));
 const rdb=new DatabaseSync(original+'/room.sqlite',{readOnly:true}),rr=rdb.prepare('select room_id,aggregate_cipher from sc_rooms').get();rdb.close();
 const agg=createStarcraftTmgPrivatePayloadCodec({key:secret.storeEncryptionKeyBase64,keyId:JSON.parse(rr.aggregate_cipher).keyId}).decode(rr.aggregate_cipher,'room:'+rr.room_id+':aggregate');
 const oldChoice=child.wikiNavigation.lastError.choice;let currentDir;
 const options={fixtureRoot:process.cwd(),registeredDefinitions:[root.definition],registeredFactReviews:[JSON.parse(await fs.readFile(trial+'/wiki-fact-revision-live/review.json'))],bindingsBySeat:Object.fromEntries(['player1','player2'].map(s=>[s,{roomId:rr.room_id,matchBinding:agg.envelope.matchBinding}])),credentialIngress:async()=>({credentialBytes:Buffer.from('injected-not-a-live-key')}),authorize:()=>true};
 for(const mode of ['corrected','repeat_rejected']){
  currentDir=out+'/'+mode;await fs.mkdir(currentDir,{recursive:true});const exists=await fs.stat(currentDir+'/learning.sqlite').then(()=>true,()=>false);if(!exists){const copy=new DatabaseSync(currentDir+'/learning.sqlite');copy.exec(schema);for(const row of rows.values())copy.prepare('insert into sc_postgame_review_v2 values(?,?,?,?)').run(row.review_id,row.revision,row.record_json,row.updated_at);copy.close();}
  let injected=0;const spawnProcess=createSandboxInjectedProviderV1({answer:async request=>{
   injected++;report.providerInjections++;const m=request.promptNodes.find(n=>n.nodeType==='learning-role-input').content;
   assert.equal(m.patchRepairContext.protocol,'missing_patch_target_v1');assert.equal(m.pendingProposal,undefined);
   assert.deepEqual(m.patchRepairContext.currentSection,child.targetSkills.find(s=>s.skillId==='starcraft-tmg.matchup.terran_armed_forces-to-kerrigan_s_swarm').procedure);
   assert.equal(JSON.stringify(m.patchRepairContext.currentSection).includes(m.patchRepairContext.rejectedTarget),false);
   await fs.writeFile(currentDir+'/request.json',JSON.stringify(m,null,2));
   if(mode==='repeat_rejected')return {channels:{learning:oldChoice}};
   return {channels:{learning:{...oldChoice,edits:[{sectionHandle:'procedure',patches:[{op:'append',arrayHandle:'procedure:array-1',content:[{axis:'engineering_scoped_correction',title:'注入：根据真实章节选择追加',steps:['d216为伤亡处理，仍有2余伤；即时得分0。']}]}]}]}}};
  }});
  host=await createSlice249LearningProductHostV1({...options,directory:currentDir,spawnProcess});let done;const prior=await host.product.read(id);if(mode==='corrected'&&prior.phase==='methods'&&prior.candidateFactReview?.status==='candidate_fact_check_required'){done=prior;injected=1;report.reusedSuccessfulPrefix=true;}else{await host.product.resume(id);done=await host.product.advance(id);}const saved=await host.store.load(childId);
  assert.equal(injected,1);assert.equal(saved.budgets.reviewCallsUsed,child.budgets.reviewCallsUsed+1);assert(saved.wikiNavigation.patchTargetRecovery);
  for(const [key,value]of Object.entries(child.calls))if(key!=='propose')assert.equal(hash(saved.calls[key]),hash(value));
  if(mode==='corrected'){
   assert.equal(done.candidateFactReview.status,'candidate_fact_check_required');assert.equal(done.status,'paused');assert.equal(done.phase,'methods');
   assert.equal(done.candidate.entries.find(e=>e.skill.skillId==='starcraft-tmg.matchup.terran_armed_forces-to-kerrigan_s_swarm').skill.procedure.at(-1).axis,'engineering_scoped_correction');
  }else{assert.equal(done.phase,'wiki_fact_revision');assert.equal(saved.status,'paused_semantic_correction');assert.equal(saved.wikiNavigation.correctionFailures,child.wikiNavigation.correctionFailures+1);}
  await fs.writeFile(currentDir+'/successor.json',JSON.stringify(host.product.status(done),null,2));await host.close();host=null;
  host=await createSlice249LearningProductHostV1({...options,directory:currentDir,spawnProcess:()=>{throw Error('NO_REBUY')}});assert.equal(hash(await host.product.read(id)),hash(done));assert.equal(hash(await host.product.advance(id)),hash(done));
  if(mode==='repeat_rejected'){await host.product.resume(id);await host.product.advance(id);assert.equal((await host.store.load(childId)).budgets.reviewCallsUsed,saved.budgets.reviewCallsUsed);}
  report.checks.push(mode==='corrected'?'原3次失败保留→新版缺失锚点请求→一次作者选追加→外层新候选→冷恢复，未重买旧答':'同样错误新回复仅一次即暂停；冷恢复/父级resume不能再次追加作者额度');
  await host.close();host=null;
 }
 const verify=new DatabaseSync(trial+'/host/learning.sqlite',{readOnly:true});for(const [id,row]of rows)assert.equal(verify.prepare('select record_json from sc_postgame_review_v2 where review_id=?').get(id).record_json,row.record_json);verify.close();report.checks.push('原研究、旧候选、当前失败和Wiki逐字不变');report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message.slice(0,1500),stack:e.stack?.slice(-1500)};process.exitCode=1;}finally{await host?.close();await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));}
