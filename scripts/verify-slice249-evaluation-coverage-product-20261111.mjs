import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';import {DatabaseSync} from 'node:sqlite';
import {hash} from '../packages/skill-production/common.mjs';
import {createSqliteStarcraftTmgPostgameReviewStoreV2 as open} from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import {createPostgameEvaluationMatrixV1} from '../packages/strategy-skills/postgame-evaluation-matrix-v1.mjs';
import {createPostgameProductBranchExecutorV1} from '../packages/strategy-skills/postgame-product-branch-executor-v1.mjs';
import {createSlice249ProductBranchFactoryV1} from './support/slice249-product-branch-factory-v1.mjs';
import {createF6EngineeringDecisionFactoryV1} from './support/slice249-f6-engineering-decision-v1.mjs';
import {resolveOfficialDevelopmentTrancheFixtureRootV1} from './support/official-development-tranche-source-lock-fixture-v1.mjs';
import {projectPostgameDecisionExposureV1,postgameSkillPromptContentV1} from '../packages/strategy-skills/postgame-strategy-coverage-v1.mjs';
const out=path.resolve(process.argv[2]);await fs.mkdir(out,{recursive:true});let store;const decisionStores=[];
const report={status:'running',checks:[],realModelCalls:0,nativeActions:0,providerInjections:0,sourceMode:'first pair executes real Native with injected decisions; subsequent classifications reuse that exact pair, only test execution keys rebound'};
const save=()=>fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
try{
 const db=new DatabaseSync('build/ticket-23-slice-249-learning-utility-20261111/vista-product/review.sqlite',{readOnly:true});
 const rows=db.prepare('select record_json from sc_postgame_review_v2').all().map(r=>JSON.parse(r.record_json));db.close();
 const a=rows.find(r=>r.reviewId.endsWith(':baseline')&&r.result?.status==='completed'),b=rows.find(r=>r.reviewId.endsWith(':candidate')&&r.result?.status==='completed');
 async function exposures(r){const dir=r.result.trajectoryRef.directory+'/player1';const names=(await fs.readdir(dir)).filter(n=>/^prompt-[0-9]+.json$/.test(n));
  return (await Promise.all(names.map(async name=>projectPostgameDecisionExposureV1(JSON.parse(await fs.readFile(dir+'/'+name)))))).filter(Boolean)}
 const ax=await exposures(a),bx=await exposures(b);assert(ax.length&&bx.length);assert.equal(bx[0].programHash,b.input.strategyBundle.vistaProgram.programHash);
 store=open({filename:out+'/review.sqlite'});let calls=0;
 const fixtureRoot=await resolveOfficialDevelopmentTrancheFixtureRootV1({root:process.cwd()});
 const branchFactory=createSlice249ProductBranchFactoryV1({outputRoot:out+'/branches',fixtureRoot,
  decisionPortFactory:createF6EngineeringDecisionFactoryV1({report,decisionStores,queryMemory:false}),
  onBoundary:async({current,input})=>{report.byExecution={...report.byExecution,[input.executionKey]:current.stateRevision};report.nativeActions=Object.values(report.byExecution).reduce((x,y)=>x+y,0);await save()}});
 const native=createPostgameProductBranchExecutorV1({store,openBranch:branchFactory});
 const results={};let useRecordings=false;
 const executor={readExecution:async input=>{calls++;if(!useRecordings)return native.readExecution(input);
   const arm=input.executionKey.endsWith(':baseline')?'baseline':'candidate';return {...structuredClone(results[arm]),executionKey:input.executionKey};},
   run:input=>{assert(!useRecordings,'recorded classifications must not replay Native');return native.run(input)}};
 const matrix=createPostgameEvaluationMatrixV1({store,executor});
 const seeds=['coverage-engineering-one-pair'];
 const common={cases:[{id:'saved-native',source:a.input.source}],seeds,repetitions:1,subjectSeat:'player1',bundles:{baseline:a.input.strategyBundle,candidate:b.input.strategyBundle,opponent:a.input.opponentBundle},controls:a.input.controls,horizon:a.input.horizon,
  criterion:{primary:'score',direction:'increase',minDelta:0,guards:[]},purpose:'Regression of strategy opportunity classification, no strategy claim',discoveryGroups:['different-development-ancestry']};
 const op={schemaVersion:'postgame_strategy_opportunity_v1',phases:['movement'],actionTypes:['pass'],minimumDecisions:1,ownFaction:bx[0].ownFaction,opponentFaction:bx[0].opponentFaction,
  requiredCandidateEvidence:{kind:'vista_program',programHash:b.input.strategyBundle.vistaProgram.programHash}};
 async function run(name,opportunity){const id='coverage-'+name;await matrix.create({...common,id,...(opportunity?{opportunity}:{})});await matrix.step(id);const done=await matrix.step(id);assert.equal(done.status,'complete');const evaluation=await store.load(done.evaluationId);return {done,evaluation,pair:await store.load(done.cells[0].pairId)}}
 const valid=await run('covered',op);assert.equal(valid.pair.comparison.strategyCoverage.status,'covered');assert.equal(valid.pair.comparison.verdict,'no_measured_advantage');assert.equal(valid.evaluation.decision,'retain_baseline');
 assert.equal(report.nativeActions,2);results.baseline=valid.pair.arms.baseline.result;results.candidate=valid.pair.arms.candidate.result;useRecordings=true;
 report.checks.push('actual product matrix -> Planner exposure observer -> two Native actions -> covered neutral evaluation -> completed parent');await save();
 const wrong=await run('wrong-phase',{...op,phases:['assault'],actionTypes:['ranged_attack']});assert.equal(wrong.pair.comparison.verdict,'inconclusive_strategy_not_covered');assert.equal(wrong.evaluation.decision,'inconclusive_invalid_evidence');report.checks.push('same recorded Native pair classified as uncovered for shooting; no replay or forced action');await save();
 const missing=await run('unregistered');assert.equal(missing.pair.comparison.strategyCoverage.status,'unregistered');assert.equal(missing.evaluation.decision,'inconclusive_invalid_evidence');
 const faction=await run('wrong-faction',{...op,opponentFaction:'tactical_cards:daelaam'});assert.equal(faction.pair.comparison.strategyCoverage.candidateOpportunities,0);
 const withheld=structuredClone(results.candidate);results.candidate.decisionExposures=withheld.decisionExposures.map(x=>({...x,programHash:null}));
 const absent=await run('policy-not-delivered',op);assert.equal(absent.pair.comparison.strategyCoverage.candidateOpportunities,1);assert.equal(absent.pair.comparison.strategyCoverage.candidateDeliveryOpportunities,0);assert.equal(absent.evaluation.decision,'inconclusive_invalid_evidence');results.candidate=withheld;
 report.checks.push('unregistered opportunity, wrong opponent and policy not delivered all remain inconclusive');await save();
 const selected=results.candidate.decisionExposures[0].deliveredContent[0],skill=b.input.strategyBundle.entries.find(e=>e.skill.skillId===selected.skillId).skill;
 assert(postgameSkillPromptContentV1(skill).some(p=>hash(p)===selected.contentHash));
 const skillResult=await run('skill-content',{...op,requiredCandidateEvidence:{kind:'skill_content',skillId:selected.skillId,contentHashes:[selected.contentHash]}});assert.equal(skillResult.pair.comparison.strategyCoverage.status,'covered');
 const candidateCopy=structuredClone(results.candidate);results.candidate.decisionExposures=candidateCopy.decisionExposures.map(x=>({...x,deliveredContent:[]}));
 const indexOnly=await run('skill-index-only',{...op,requiredCandidateEvidence:{kind:'skill_content',skillId:selected.skillId,contentHashes:[selected.contentHash]}});assert.equal(indexOnly.evaluation.decision,'inconclusive_invalid_evidence');results.candidate=candidateCopy;
 report.checks.push('exact delivered Skill subsection counts; only skill ID/hash without content does not');await save();
 const oldCalls=calls;store.close();store=open({filename:out+'/review.sqlite'});
 const cold=createPostgameEvaluationMatrixV1({store,executor:{readExecution:async()=>{throw Error('REPLAY_FORBIDDEN')},run:async()=>{throw Error('REPLAY_FORBIDDEN')}}});
 assert.deepEqual(await cold.step(valid.done.reviewId),valid.done);assert.equal(calls,oldCalls);
 report.checks.push('complete public matrix cold read does not repeat any executor or model');report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack};process.exitCode=1}finally{for(const ds of decisionStores)ds.close();store?.close();await save();console.log(JSON.stringify(report))}
