import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';import {DatabaseSync} from 'node:sqlite';import {gzipSync,gunzipSync} from 'node:zlib';
import {hash} from '../packages/skill-production/common.mjs';
import {createSqliteStarcraftTmgPostgameReviewStoreV2 as open} from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import {createPostgameLearningProductV1} from '../packages/strategy-skills/postgame-learning-product-v1.mjs';
import {createPostgameLearningMethodsV1} from '../packages/strategy-skills/postgame-learning-methods-v1.mjs';
const root=path.resolve(process.argv[2]),mode='green',out=root+'/wiki-source-closure-recovery';await fs.mkdir(out,{recursive:true});
const report={status:'running',mode,checks:[],realModelCalls:0,nativeActions:0,maintenanceCalls:0,proposerCalls:0};
const original=open({filename:root+'/live/daybreak-RW/host/learning.sqlite',readOnly:true});
const review=JSON.parse(await fs.readFile(root+'/live/daybreak-RW/fact-review.json','utf8'));let db,overlay,store;
function reopen(rows=[]){db=new DatabaseSync(':memory:');overlay=open({database:db});for(const r of rows)db.prepare('INSERT INTO sc_postgame_review_v2 VALUES (?,?,?,?)').run(r.review_id,r.revision,r.record_json,r.updated_at);
 store={load:async id=>await overlay.load(id)||await original.load(id),commit:async(id,expected,next)=>{
  if(expected!==null&&!await overlay.load(id)){const r=await original.load(id);assert(r&&r.revision===expected);db.prepare('INSERT INTO sc_postgame_review_v2 VALUES (?,?,?,?)').run(id,r.revision,JSON.stringify(r),r.updatedAt)}return overlay.commit(id,expected,next)}};
}
try{reopen();const id=review.studyId,old=await original.load(id),oldHash=hash(old);let crash=true;const replacement='工程注入：仅纠正已记录Run的资格事实；Hydralisk在marker-4有效Supply 2，medic_1在marker-3有效Supply 1，Vile不具备资格。不是策略收益证明。';
 const forbidden=async()=>{throw Error('NO_REAL_CALL_OR_EVALUATION')};
 const reviewer={readCall:async()=>({status:'definitely_not_started'}),wiki:async req=>{
  report.maintenanceCalls++;assert.equal(req.wholeGameReading,undefined,'fact revision must not replay the original five whole-game maintenance batches');
  assert(req.sources.some(x=>x.handle==='daybreak/action-308'));assert.equal(req.factSourcePolicy,'affected_topic_sources_v1');assert(review.sourceEvidenceHandles.every(h=>req.sources.some(x=>x.handle===h)));assert.deepEqual(req.factReview.evidence,review.evidence);assert(req.previousWiki.topics.length);
  if(mode==='red')throw Error('RED_DID_NOT_REPRODUCE');
  await fs.writeFile(out+'/maintenance-request.json.gz',gzipSync(JSON.stringify(req)));
  const t=req.previousWiki.topics.find(x=>x.topic.startsWith('Forward Run'));
  return {wikiEdits:[{topic:t.topic,conditions:t.conditions,lesson:replacement,limitations:['工程注入，不是策略结论'],assessment:'conditional',sourceEvidenceHandles:[...review.sourceEvidenceHandles,'daybreak/action-308']}]};
 },propose:async req=>{
  report.proposerCalls++;assert.equal(req.factReview.id,review.id);const target=req.index.find(x=>x.title==='starcraft-tmg.matchup.terran_armed_forces-to-kerrigan_s_swarm'),topic=req.index.find(x=>x.kind==='wiki'&&x.title.startsWith('Forward Run'));assert(target&&topic);
  if(!req.dispositionReadiness.ready){const trajectory=req.availableRequiredReads.filter(x=>x.kind==='trajectory').at(-1);return {operation:'read',handles:[target.handle,topic.handle,trajectory.handle],reason:'读取相关已修知识、当前候选和原动作正文'};}
  const material=req.delivered.find(p=>p.handle===target.handle).body;assert.equal(material.content.procedure.at(-1),old.candidate.entries[9].skill.procedure.at(-1));
  const t=material.incrementalTargets.find(x=>x.sectionHandle==='procedure').textTargets.find(x=>x.text===material.content.procedure.at(-1));assert(t);
  return {operation:'edit',skillHandle:target.handle,edits:[{sectionHandle:'procedure',patches:[{op:'replace_value',textHandle:t.handle,content:replacement}]}],wikiTopicHandles:[topic.handle],applicableWhen:['原Daybreak R5 Run事实'],reviseIf:['原件不同'],expectedBenefit:'仅验证事实修订的实际交接',knownRisk:'零策略效果证明'};
 }};
 const make=()=>createPostgameLearningProductV1({store,definitions:{read:forbidden},factReviews:{read:async name=>{assert.equal(name,review.id);return review}},methods:createPostgameLearningMethodsV1({store,directory:out+'/methods',wikiReviewerFactory:async()=>reviewer,wikiExperimentPort:{cloneCheckpoint:forbidden,executeArm:forbidden}}),evaluationMatrix:{create:forbidden,step:forbidden},hooks:{afterMethodSaved(){if(crash){crash=false;throw Error('INJECTED_SAVED_CHILD')}}}});
 const prepared=await make().reviseWikiCandidate({id,reviewId:review.id});const child=prepared.pending.id;const originalChild=await original.load(child);assert.equal(originalChild.status,'paused_semantic_correction');assert.equal(originalChild.wikiMaintenance.failures,3);await make().resume(id);
 let stopped=false;for(let i=0;i<8&&!stopped;i++){try{await make().advance(id)}catch(e){if(mode==='red')throw e;assert.equal(e.message,'INJECTED_SAVED_CHILD');stopped=true;}}
 assert(stopped);assert.equal(report.maintenanceCalls,1);const saved=await store.load(child+':handoff');assert.equal(saved.status,'complete');const recovered=await store.load(child);assert.equal(recovered.wikiMaintenance.failures,3);assert(recovered.wikiMaintenance.sourceClosureRecovery.originalCountersRetained);for(const [k,v] of Object.entries(originalChild.calls))if(v.status==='completed')assert.deepEqual(recovered.calls[k],v);report.checks.push('Original paused product revision -> exactly one relevant Wiki maintenance -> original candidate value read -> single-value revision -> saved child');
 const rows=db.prepare('SELECT * FROM sc_postgame_review_v2').all();await fs.writeFile(out+'/saved-overlay.json.gz',gzipSync(JSON.stringify(rows)));db.close();reopen(JSON.parse(gunzipSync(await fs.readFile(out+'/saved-overlay.json.gz'))));
 const counts=[report.maintenanceCalls,report.proposerCalls];const done=await make().advance(id);assert.equal(done.status,'paused');assert.equal(done.phase,'methods');assert.equal(done.stageIndex,1);assert.equal(done.candidateFactReview.status,'candidate_fact_check_required');assert.equal(done.candidate.entries[9].skill.procedure.at(-1),replacement);assert.deepEqual(done.candidate.entries[9].skill.procedure.slice(0,-1),old.candidate.entries[9].skill.procedure.slice(0,-1));for(let i=0;i<done.candidate.entries.length;i++)if(i!==9)assert.deepEqual(done.candidate.entries[i],old.candidate.entries[i]);assert.deepEqual(done.roundBaseline,old.roundBaseline);assert.deepEqual(counts,[report.maintenanceCalls,report.proposerCalls]);assert.equal(hash(await original.load(id)),oldHash);
 assert.equal(hash(await make().advance(id)),hash(done));report.checks.push('Cold SQLite restore -> outer parent consumes saved result without model/replay; unrelated learned entries and baseline retained; stops before independent evaluation');report.status='passed';
}catch(e){report.status=mode==='red'&&e.message.includes('fact revision must not replay')?'reproduced':'failed';report.error={message:e.message,stack:e.stack};if(report.status==='failed')process.exitCode=1}
finally{db?.close();original.close();await fs.writeFile(out+'/'+mode+'.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));}
