import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';import {DatabaseSync} from 'node:sqlite';
import {hash} from '../packages/skill-production/common.mjs';
import {createSqliteStarcraftTmgPostgameReviewStoreV2 as open} from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import {createPostgameEvaluationMatrixV1} from '../packages/strategy-skills/postgame-evaluation-matrix-v1.mjs';
import {postgameSkillPromptContentV1,projectPostgameDecisionExposureV1} from '../packages/strategy-skills/postgame-strategy-coverage-v1.mjs';
import {compactStrategyEntry} from '../packages/strategy-skills/strategy-prompt-entry-v1.mjs';
const out=path.resolve(process.argv[2]);await fs.mkdir(out,{recursive:true});let store;
const report={status:'running',checks:[],realModelCalls:0,nativeActions:0,sourceMode:'saved successful two-arm Native pair; original prompts reprojected, no action, fact, control or seed changed; only test execution keys rebound'};
try{
 const db=new DatabaseSync('build/ticket-23-slice-249-learning-utility-20261111/coverage-product/review.sqlite',{readOnly:true});
 const original=JSON.parse(db.prepare("select record_json from sc_postgame_review_v2 where review_id='coverage-covered'").get().record_json);
 const pair=JSON.parse(db.prepare('select record_json from sc_postgame_review_v2 where review_id=?').get(original.cells[0].pairId).record_json);db.close();assert.equal(pair.status,'complete');
 const results={};let promptProjectionChecks=0;
 for(const arm of ['baseline','candidate']){
  const native=pair.arms[arm].result,dir=native.trajectoryRef.directory+'/player1';
  const artifacts=await Promise.all((await fs.readdir(dir)).filter(n=>/^prompt-[0-9]+.json$/.test(n)).map(async n=>JSON.parse(await fs.readFile(dir+'/'+n))));
  const exposures=artifacts.map(projectPostgameDecisionExposureV1).filter(Boolean);
  for(const artifact of artifacts)for(const skill of artifact.nodes.find(n=>n.nodeId==='strategy-skill-snapshot')?.content?.snapshot?.skills||[]){
   const source=original.input.bundles[arm].entries.find(e=>e.skill.skillId===skill.skillId).skill;
   for(const entry of skill.retrievedProcedure||[]){assert(source.procedure.some(p=>hash(compactStrategyEntry(p))===hash(entry)));promptProjectionChecks++}
  }
  results[arm]={...structuredClone(native),decisionExposures:exposures};
 }
 assert(promptProjectionChecks>0);report.promptProjectionChecks=promptProjectionChecks;report.checks.push('shared projector exactly reproduces actual saved online Skill excerpts; no prompt semantic change');
 store=open({filename:out+'/review.sqlite'});let reads=0;
 const executor={readExecution:async({executionKey})=>{reads++;return {...structuredClone(results[executionKey.endsWith(':baseline')?'baseline':'candidate']),executionKey}},run:async()=>{throw Error('NATIVE_REPLAY_FORBIDDEN')}};
 const matrix=createPostgameEvaluationMatrixV1({store,executor});
 const common=structuredClone(original.input),op=common.opportunity;
 const selected=results.candidate.decisionExposures[0].deliveredContent[0];
 const skill=common.bundles.candidate.entries.find(e=>e.skill.skillId===selected.skillId).skill;
 assert(postgameSkillPromptContentV1(skill).some(p=>hash(p)===selected.contentHash));
 const scope={...op,requiredCandidateEvidence:{kind:'skill_content',skillId:selected.skillId,contentHashes:[selected.contentHash]}};
 async function run(id,opportunity){await matrix.create({...common,id,opportunity});await matrix.step(id);const r=await matrix.step(id);assert.equal(r.status,'complete');return {record:r,evaluation:await store.load(r.evaluationId)}}
 const content=await run('actual-skill-content',scope);assert.equal(content.evaluation.decision,'retain_baseline');
 report.checks.push('actual delivered Skill content reaches completed product matrix as covered neutral evidence');
 const old=results.candidate;results.candidate={...old,decisionExposures:old.decisionExposures.map(x=>({...x,deliveredContent:[]}))};
 const absent=await run('index-only',scope);assert.equal(absent.evaluation.decision,'inconclusive_invalid_evidence');results.candidate=old;
 report.checks.push('Skill references alone are not treated as delivered content');
 const semantic={...op,requiredCandidateEvidence:{kind:'vista_program'}};
 const bound=await run('host-bound-program',semantic);assert.equal(bound.record.input.opportunity.requiredCandidateEvidence.programHash,common.bundles.candidate.vistaProgram.programHash);
 assert.equal(bound.evaluation.decision,'retain_baseline');report.checks.push('Host binds semantic requirement to actual candidate; no model-filled program hash');
 const oldReads=reads;store.close();store=open({filename:out+'/review.sqlite'});const cold=createPostgameEvaluationMatrixV1({store,executor:{readExecution:async()=>{throw Error('REPLAY_FORBIDDEN')},run:async()=>{throw Error('REPLAY_FORBIDDEN')}}});
 assert.deepEqual(await cold.create({...common,id:'host-bound-program',opportunity:semantic}),bound.record);assert.deepEqual(await cold.step('host-bound-program'),bound.record);assert.equal(reads,oldReads);
 await assert.rejects(cold.create({...common,id:'wrong-version',opportunity:{...op,requiredCandidateEvidence:{kind:'vista_program',programHash:'wrong'}}}),/POSTGAME_OPPORTUNITY_PROGRAM_CHANGED/);
 report.checks.push('cold semantic configuration reuses completed matrix; conflicting declared candidate version rejected before execution');report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack};process.exitCode=1}finally{store?.close();await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report))}
