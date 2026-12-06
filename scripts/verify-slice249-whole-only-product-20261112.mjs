import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';
import {createPostgameLearningProductV1} from '../packages/strategy-skills/postgame-learning-product-v1.mjs';import {createPostgameLearningMethodsV1} from '../packages/strategy-skills/postgame-learning-methods-v1.mjs';import {createSqliteStarcraftTmgPostgameReviewStoreV2 as open} from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import {projectMemento2TrainingHorizonV1} from './support/slice249-memento-product-trainer-v1.mjs';
const out=path.resolve(process.argv[2]),definition=JSON.parse(await fs.readFile(out+'/registered/definition-RW.json'));let store=open({filename:out+'/whole-only.sqlite'});
const report={status:'running',checks:[],realModelCalls:0,newNativeActions:0,qualification:'engineering_only'};const rounds=[];let author=0;
try{
 assert.equal(definition.training.player1.wiki.episodes.length,0);delete definition.developmentCycles;
 const methods=()=>createPostgameLearningMethodsV1({store,directory:out+'/whole-only-methods',wikiExperimentPort:{cloneCheckpoint(){throw Error('UNEXPECTED_NATIVE')},executeArm(){throw Error('UNEXPECTED_NATIVE')}},wikiReviewerFactory:async()=>({wiki:async req=>{
  assert.equal(req.wholeGameReading.round,rounds.length+1);assert(req.sources.every(p=>p.source.wholeGameId==='daybreak'));rounds.push(req.wholeGameReading.round);
  return {wikiEdits:[{topic:'工程来源第'+rounds.length+'回合',conditions:['工程注入'],lesson:'这里只验证全局事实引用和作者交接。',limitations:['没有真实模型学习或策略优劣结论'],assessment:'unresolved',sourceEvidenceHandles:[req.sources[0].handle]}]};},propose:async req=>{
  author++;assert.equal(rounds.length,5);assert(req.learnerScope.factionPairs.some(p=>p.ownFaction==='tactical_cards:terran_armed_forces'&&p.opponentFaction==='tactical_cards:kerrigan_s_swarm'));
  const editable=req.index.find(p=>p.kind==='skill'&&p.editable);assert(editable);
  return req.dispositionReadiness.ready?{operation:'retain',reason:'工程注入保留原版。'}:{operation:'read',handles:[req.index.find(p=>p.kind==='wiki').handle,editable.handle],reason:'读取已完成整局研究及自身Skill'};
 }})});
 const make=()=>createPostgameLearningProductV1({store,definitions:{read:async()=>definition},methods:methods(),evaluationMatrix:{}});
 let product=make(),r=await product.start({id:'whole-only',definitionId:definition.id,route:'RW'});
 for(let i=0;rounds.length<1&&i<4;i++)r=await product.advance(r.reviewId);assert.equal(rounds.length,1);assert.equal(author,0);
 store.close();store=open({filename:out+'/whole-only.sqlite'});product=make();r=await product.read('whole-only');
 for(let i=0;r.phase!=='evaluation'&&i<15;i++)r=await product.advance(r.reviewId);
 assert.equal(r.phase,'evaluation');assert.deepEqual(rounds,[1,2,3,4,5]);report.checks.push('whole-game-only product start -> five persisted round successors -> cold recovery -> Native faction ownership -> author -> independent evaluation');
 assert.deepEqual(projectMemento2TrainingHorizonV1({trajectory:{kind:'decision_intervals_v1',maxActions:220,horizon:'round_end'}}),{kind:'round_end',maxActions:220});
 assert.deepEqual(projectMemento2TrainingHorizonV1({trajectory:{kind:'decision_intervals_v1',maxActions:600,horizon:'match_end'}}),{kind:'match_end',maxActions:600});
 assert.deepEqual(projectMemento2TrainingHorizonV1({trajectory:{kind:'decision_intervals_v1',maxActions:12}}),{kind:'action_window',maxActions:12});
 assert.throws(()=>projectMemento2TrainingHorizonV1({trajectory:{kind:'decision_intervals_v1',maxActions:12,horizon:'made_up'}}),/HORIZON_INVALID/);
 report.checks.push('Memento caller forwards explicit round/match endpoint; old action-window request unchanged; unknown horizon refused');
 report.status='passed';report.rounds=rounds;report.authorCalls=author;
}catch(e){report.status='failed';report.error=e.stack;process.exitCode=1;}finally{store.close();await fs.writeFile(out+'/whole-only-product-result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));}
