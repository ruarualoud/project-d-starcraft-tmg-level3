import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';import {DatabaseSync} from 'node:sqlite';import {gzipSync,gunzipSync} from 'node:zlib';
import {hash} from '../packages/skill-production/common.mjs';
import {createSqliteStarcraftTmgPostgameReviewStoreV2 as open} from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import {createPostgameLearningProductV1} from '../packages/strategy-skills/postgame-learning-product-v1.mjs';
import {createPostgameLearningMethodsV1} from '../packages/strategy-skills/postgame-learning-methods-v1.mjs';
const root=path.resolve(process.argv[2]),out=root+'/wiki-fact-target-repair';await fs.mkdir(out,{recursive:true});
const report={status:'running',checks:[],realModelCalls:0,nativeActions:0,maintenanceCalls:0,proposerCalls:0};
const original=open({filename:root+'/live/daybreak-RW/host/learning.sqlite',readOnly:true});
const review=JSON.parse(await fs.readFile(root+'/live/daybreak-RW/fact-review-v2.json','utf8'));let db,overlay,store;
function reopen(rows=[]){db=new DatabaseSync(':memory:');overlay=open({database:db});for(const r of rows)db.prepare('INSERT INTO sc_postgame_review_v2 VALUES (?,?,?,?)').run(r.review_id,r.revision,r.record_json,r.updated_at);
 store={load:async id=>await overlay.load(id)||await original.load(id),commit:async(id,expected,next)=>{if(expected!==null&&!await overlay.load(id)){const r=await original.load(id);assert(r&&r.revision===expected);db.prepare('INSERT INTO sc_postgame_review_v2 VALUES (?,?,?,?)').run(id,r.revision,JSON.stringify(r),r.updatedAt)}return overlay.commit(id,expected,next)}};}
try{reopen();const id=review.studyId,old=await original.load(id),oldHash=hash(old),value=review.affectedSkillValues[0];let crash=true;
 const skillIndex=old.candidate.entries.findIndex(e=>e.skill.skillId===value.skillId),valueIndex=old.candidate.entries[skillIndex].skill.procedure.indexOf(value.value);assert(valueIndex>=0);
 const replacement='工程注入：替换已确认错误原值，Hydralisk和Medic的有效资格以原生选中编队为准；不证明策略收益。';
 const forbidden=async()=>{throw Error('NO_REAL_CALL_OR_EVALUATION')};
 const reviewer={readCall:async()=>({status:'definitely_not_started'}),wiki:async req=>{report.maintenanceCalls++;assert.equal(req.factSourcePolicy,'affected_topic_sources_v1');return {wikiEdits:[],retentionReason:'工程注入：本门只检查已知错误Skill原值的交接，原知识保留隔离'};},propose:async req=>{
  report.proposerCalls++;assert.equal(req.factReview.id,review.id);assert.equal(req.factualRepairTargets.length,1);const target=req.factualRepairTargets[0],topic=req.index.find(x=>x.kind==='wiki'&&x.title.startsWith('Forward Run'));assert.equal(target.text,value.value);
  if(!req.dispositionReadiness.ready)return {operation:'read',handles:[target.skillHandle,topic.handle,req.availableRequiredReads.filter(x=>x.kind==='trajectory').at(-1).handle],reason:'读取当前待修值和实际原件'};
  const content=req.delivered.find(p=>p.handle===target.skillHandle).body;assert.equal(content.content.procedure[valueIndex],value.value);
  const append=report.proposerCalls===2;
  if(!append)assert.equal(req.correction.code,'POSTGAME_WIKI_CHOICE_FACT_TARGET_UNCHANGED');
  return {operation:'edit',skillHandle:target.skillHandle,edits:[{sectionHandle:target.sectionHandle,patches:[append?{op:'append',arrayHandle:'procedure:array-1',content:['工程注入：追加说明但保留错误原值，必须拒绝']}: {op:'replace_value',textHandle:target.textHandle,content:replacement}]}],wikiTopicHandles:[topic.handle],applicableWhen:['原场景'],reviseIf:['原件变化'],expectedBenefit:'工程交接，不宣称收益',knownRisk:'需要独立语义核对'};
 }};
 const make=()=>createPostgameLearningProductV1({store,definitions:{read:forbidden},factReviews:{read:async name=>{assert.equal(name,review.id);return review}},methods:createPostgameLearningMethodsV1({store,directory:out+'/methods',wikiReviewerFactory:async()=>reviewer,wikiExperimentPort:{cloneCheckpoint:forbidden,executeArm:forbidden}}),evaluationMatrix:{create:forbidden,step:forbidden},hooks:{afterMethodSaved(){if(crash){crash=false;throw Error('INJECTED_SAVED_CHILD')}}}});
 const prepared=await make().reviseWikiCandidate({id,reviewId:review.id}),child=prepared.pending.id;let stopped=false;
 for(let i=0;i<8&&!stopped;i++){try{await make().advance(id)}catch(e){assert.equal(e.message,'INJECTED_SAVED_CHILD');stopped=true}}
 assert(stopped);assert.equal(report.maintenanceCalls,1);assert.equal(report.proposerCalls,3);const completed=await store.load(child);assert.equal(completed.wikiNavigation.correctionFailures,1);assert(completed.wikiNavigation.events.some(e=>e.error==='POSTGAME_WIKI_CHOICE_FACT_TARGET_UNCHANGED'));assert.equal(completed.wikiNavigation.lastError,null);
 report.checks.push('Actual candidate -> registered erroneous value bound to current textHandle -> append-only rejected -> precise replacement -> saved child successor');
 await fs.writeFile(out+'/saved-overlay.json.gz',gzipSync(JSON.stringify(db.prepare('SELECT * FROM sc_postgame_review_v2').all())));db.close();reopen(JSON.parse(gunzipSync(await fs.readFile(out+'/saved-overlay.json.gz'))));
 const counts=[report.maintenanceCalls,report.proposerCalls],done=await make().advance(id);assert.equal(done.status,'paused');assert.equal(done.phase,'methods');assert.equal(done.candidateFactReview.status,'candidate_fact_check_required');
 const procedure=done.candidate.entries[skillIndex].skill.procedure,expected=structuredClone(old.candidate.entries[skillIndex].skill.procedure);expected[valueIndex]=replacement;assert.deepEqual(procedure,expected);assert(!procedure.includes(value.value));
 for(let i=0;i<done.candidate.entries.length;i++)if(i!==skillIndex)assert.deepEqual(done.candidate.entries[i],old.candidate.entries[i]);assert.deepEqual(done.roundBaseline,old.roundBaseline);assert.deepEqual(counts,[report.maintenanceCalls,report.proposerCalls]);assert.equal(hash(await original.load(id)),oldHash);assert.equal(hash(await make().advance(id)),hash(done));
 report.checks.push('Cold outer fan-in preserves every unmodified value and baseline; does not re-buy replies or auto-evaluate/release');report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack};process.exitCode=1}
finally{db?.close();original.close();await fs.writeFile(out+'/green.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));}
