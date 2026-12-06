import fs from 'node:fs/promises';import path from 'node:path';import zlib from 'node:zlib';import assert from 'node:assert/strict';
import {hash} from '../packages/skill-production/common.mjs';
import {createSqliteStarcraftTmgPostgameReviewStoreV2 as open} from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import {createPostgameLearningProductV1} from '../packages/strategy-skills/postgame-learning-product-v1.mjs';
import {createPostgameLearningMethodsV1} from '../packages/strategy-skills/postgame-learning-methods-v1.mjs';
import {createPostgameLearningAssetServiceV1} from '../packages/strategy-skills/postgame-learning-assets-v1.mjs';
import {normalizePostgameLearningContextV1} from '../packages/strategy-skills/postgame-development-feedback-v1.mjs';
import {projectSkillOptFeedbackConversationV1} from '../packages/strategy-skills/postgame-skillopt-product-adapter-v1.mjs';
import {createVistaEvolutionRuntimeV1} from '../packages/strategy-skills/vista-evolution-runtime-v1.mjs';
import {compileVistaPolicyProgramV1} from '../packages/strategy-skills/vista-planner-policy-v1.mjs';
const out=path.resolve(process.argv[2]);await fs.mkdir(out,{recursive:true});const json=async p=>JSON.parse(await fs.readFile(p));
const report={status:'running',checks:[],realModelCalls:0,newNativeActions:0,qualification:'engineering_only_not_strategy_learning'};
let store=open({filename:out+'/whole-game-product.sqlite'});const delivered=[];let authorCalls=0;
const resume=process.argv[3]==='resume';if(resume){for(const file of (await fs.readdir(out)).filter(n=>/^wiki-round-\d+-prompt.json.gz$/.test(n)).sort()){const req=JSON.parse(zlib.gunzipSync(await fs.readFile(out+'/'+file)));delivered.push({round:req.wholeGameReading.round,handles:req.sources.map(p=>p.handle),bytes:Buffer.byteLength(JSON.stringify(req))});}}

try{
 const game=JSON.parse(zlib.gunzipSync(await fs.readFile(out+'/whole-games/daybreak.json.gz')));
 const definition=await json('build/ticket-23-slice-249-three-goals-20261111/RW/definition.json');
 definition.id='whole-game-engineering';delete definition.developmentCycles;
 definition.learningContext={...definition.learningContext,developmentFeedback:[],wholeGames:[game]};
 const episode=await json(game.source.directory+'/training/postgame-review-episode.json');
 const unrelated=(await json('build/ticket-23-slice-249-skillopt-integrated-engineering-v1/input.json')).cases[1].source;
 for(const seat of ['player1','player2']){definition.training[seat].wiki.episodes=[episode];definition.training[seat].wiki.episodeSources={[episode.episodeId]:{episodeHash:episode.hash,...game.source}};definition.evaluation[seat].cases=[{id:'unread-eval',source:unrelated}];}
 const factory=async()=>({wiki:async req=>{
  const b=req.wholeGameReading;assert(b);assert.equal(b.round,delivered.length+1);assert.equal(req.learningContext.wholeGames[0].actionCount,394);
  assert.equal(req.learningContext.wholeGames[0].timeline,undefined);assert(req.sources.every(p=>p.observedFacts.context.round===b.round));
  assert.equal(req.sources.length,game.rounds[b.round-1].actionHandles.length);
  assert.equal(req.previousWiki?.version||0,b.round-1);delivered.push({round:b.round,handles:req.sources.map(p=>p.handle),bytes:Buffer.byteLength(JSON.stringify(req))});
  await fs.writeFile(out+'/wiki-round-'+b.round+'-prompt.json.gz',zlib.gzipSync(JSON.stringify(req)));
  return {wikiEdits:[{topic:'工程观测回合'+b.round,conditions:['仅验证原生事实交接'],lesson:'保留该回合的实际事件，不宣称未实验策略更优。',limitations:['注入回复不是模型学习'],assessment:'unresolved',sourceEvidenceHandles:[req.sources[0].handle]}]};
 },propose:async req=>{authorCalls++;assert.equal(delivered.length,5);return req.dispositionReadiness.ready?{operation:'retain',reason:'工程注入保留，不宣称策略改善。'}:{operation:'read',handles:[req.index.find(p=>p.kind==='wiki').handle,req.index.find(p=>p.kind==='skill'&&p.editable).handle],reason:'读取整局研究和当前Skill'};}});
 const make=()=>createPostgameLearningProductV1({store,definitions:{read:async()=>definition},methods:createPostgameLearningMethodsV1({store,directory:out+'/methods',wikiReviewerFactory:factory,wikiExperimentPort:{cloneCheckpoint(){throw Error('UNEXPECTED_NATIVE')},executeArm(){throw Error('UNEXPECTED_NATIVE')}}}),evaluationMatrix:{}});
 let product=make(),r=await product.start({id:'whole-game-study',definitionId:definition.id,route:'RW'});
 if(!resume){for(let i=0;delivered.length<1&&i<4;i++)r=await product.advance(r.reviewId);assert.equal(delivered.length,1);assert.equal(authorCalls,0);}
 else assert.equal(delivered.length,3);
 report.checks.push('outer product -> actual Wiki round 1 -> saved next round; author cannot conclude after only one round');
 store.close();store=open({filename:out+'/whole-game-product.sqlite'});product=make();r=await product.read('whole-game-study');
 for(let i=0;r.phase!=='evaluation'&&i<20;i++){r=await product.advance(r.reviewId);assert.equal(r.status,'running');}
 assert.equal(r.phase,'evaluation');assert.equal(delivered.length,5);assert.equal(new Set(delivered.flatMap(d=>d.handles)).size,394);
 const assets=createPostgameLearningAssetServiceV1({store}),scope={experimentId:r.reviewId,route:'RW',ownerSeat:'player1'};
 const wiki=await assets.readWiki({wikiId:r.candidate.wikiRef.wikiId,scope});assert.equal(wiki.version,5);assert.equal(wiki.topics.length,5);
 const archive=await assets.readWikiSources({wikiId:wiki.wikiId,scope});assert.equal(archive.unavailable.length,0);assert.equal(archive.pages.length,5);
 report.checks.push('cold recovery skips round 1 -> rounds 2–5 -> durable incremental Wiki -> read/retain author -> independent evaluation boundary');
 await assert.rejects(assets.stageWiki({reviewId:'unread-source',scope,episodes:[episode],learningContext:definition.learningContext,maintenanceVersion:'wiki_maintenance_v2',deliveredSourceHandles:[game.timeline[0].handle],reply:{wikiEdits:[{topic:'bad',conditions:['fixture'],lesson:'fixture',limitations:['fixture'],assessment:'unresolved',sourceEvidenceHandles:[game.timeline.at(-1).handle]}]}}),/SOURCE_NOT_DELIVERED/);
 const bad=structuredClone(definition);bad.evaluation.player1.cases=[{id:'leak',source:{...game.lineageSources[0],ref:'prefix',stateHash:'prefix'}}];
 const reject=createPostgameLearningProductV1({store,definitions:{read:async()=>bad},methods:{},evaluationMatrix:{}});await assert.rejects(reject.start({id:'leak',definitionId:bad.id,route:'RW'}),/LEARNING_TRAIN_FINAL_SOURCE_LEAK/);
 const forged=structuredClone(game);forged.timeline.pop();assert.throws(()=>normalizePostgameLearningContextV1({...definition.learningContext,wholeGames:[forged]}));
 report.checks.push('unread future citation, prefix/final evaluation leakage and modified evidence refused');
 const records=await json('build/ticket-23-slice-249-three-goals-20261111/saved-native-feedback-source.json');
 const conversation=projectSkillOptFeedbackConversationV1({record:records[0],definition:{metric:{kind:'window_target'},horizon:records[0].input.horizon,taskDescription:'whole game engineering'},measured:{hard:0,soft:0},learningContext:definition.learningContext});
 const consumed=JSON.parse(conversation[0].content).learningContext.wholeGames[0];assert.equal(consumed.timeline.length,394);assert.equal(consumed.rounds.length,5);assert.equal(consumed.terminal.terminal,true);
 await fs.writeFile(out+'/skillopt-conversation.json.gz',zlib.gzipSync(JSON.stringify(conversation)));
 report.checks.push('original SkillOpt consumed conversation contains all 394 action summaries, five rounds, mission, plan versions and labelled engineering limitations');
 let vistaCalls=0;const meta={send:async req=>{vistaCalls++;assert.equal(req.learningContext.wholeGames[0].timeline.length,394);await fs.writeFile(out+'/vista-prompt.json.gz',zlib.gzipSync(JSON.stringify(req)));return {retain:{reason:'工程注入，仅验证全局材料，不声明策略改善。'}};}};
 const setup={store,metaPort:meta,developmentPort:{},evaluationMatrix:{}};let vista=createVistaEvolutionRuntimeV1(setup);
 await vista.start({id:'whole-game-vista',ownerSeat:'player1',baselineBundle:definition.baselines.player1,baselineProgram:compileVistaPolicyProgramV1({instructions:'',memory:'',skillOrder:[],beforePlanning:[]}),development:[{handle:'dev',ancestryGroup:game.source.ancestryGroup}],evaluation:{subjectSeat:'player1',cases:[{source:{ancestryGroup:'hidden'}}],seeds:[1],horizon:{kind:'round_end',maxActions:100},criterion:{primary:'score'},opponentBundle:definition.baselines.player2},roundLimit:1,learningContext:definition.learningContext});
 assert.equal((await vista.advance('whole-game-vista')).status,'complete');
 store.close();store=open({filename:out+'/whole-game-product.sqlite'});vista=createVistaEvolutionRuntimeV1({...setup,store,metaPort:{send(){throw Error('COLD_REPURCHASE')}}});assert.equal((await vista.advance('whole-game-vista')).status,'complete');assert.equal(vistaCalls,1);
 report.checks.push('VISTA actual Meta receives complete index -> semantic retain -> saved successor -> cold read without new request');
 report.status='passed';report.roundDelivery=delivered;report.authorCalls=authorCalls;report.totalInputBytes=delivered.reduce((n,d)=>n+d.bytes,0);
}catch(e){report.status='failed';report.error=e.stack;process.exitCode=1;}finally{store.close();await fs.writeFile(out+'/whole-game-product-result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));}
