import fs from 'node:fs/promises';import path from 'node:path';import zlib from 'node:zlib';import assert from 'node:assert/strict';
import {hash} from '../packages/skill-production/common.mjs';
import {createSqliteStarcraftTmgPostgameReviewStoreV2 as open} from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import {createPostgameLearningProductV1} from '../packages/strategy-skills/postgame-learning-product-v1.mjs';
import {createPostgameLearningMethodsV1} from '../packages/strategy-skills/postgame-learning-methods-v1.mjs';
import {createPostgameLearningAssetServiceV1} from '../packages/strategy-skills/postgame-learning-assets-v1.mjs';
import {materializePostgameResearchReadsV1} from '../packages/strategy-skills/postgame-research-artifacts-v1.mjs';
const root=path.resolve(process.argv[2]),out=root+'/wiki-product';await fs.mkdir(out,{recursive:true});
const report={status:'running',checks:[],realModelCalls:0,nativeActions:0,injectedReplies:0,qualification:'engineering_only'};
let store=open({filename:out+'/review.sqlite'}),crash=true,phase=0,rounds=0;
try{
 const game=JSON.parse(zlib.gunzipSync(await fs.readFile(root+'/paged-materials-v2/daelaam.json.gz')));
 const definition=JSON.parse(await fs.readFile('build/ticket-23-slice-249-whole-game-20261111/registered/definition-RW.json'));
 definition.id='autonomous-wiki-engineering';definition.learningRounds=1;delete definition.developmentCycles;
 definition.learningContext={...definition.learningContext,discoveryMode:'autonomous_patterns_v1',wholeGames:[game]};
 for(const seat of ['player1','player2']){definition.training[seat].wiki.episodes=[];definition.training[seat].wiki.episodeSources={};}
 let lastRequest,queryRead;
 const reviewer={wiki:async req=>{
  report.injectedReplies++;rounds++;assert.equal(req.learningContext.discoveryMode,'autonomous_patterns_v1');assert.deepEqual(req.learningContext.objectives,[]);
  assert.equal(req.learningContext.methodBoundary.canRunExperiments,false);assert(req.instruction.includes('Diagnose possible causes'));
  assert.equal(req.learningContext.wholeGames[0].environmentFacts.terrainCount,1804);
  assert(req.sources.every(s=>s.executedAction));assert(req.sources.some(s=>s.publicDecisionTrace));
  return {wikiEdits:[{topic:'工程注入行为模式',conditions:['用于传递验收'],lesson:'实际动作与其结果相关联，原因仍未证明；此文字不参与真实实验。',limitations:['工程注入'],assessment:'unresolved',sourceEvidenceHandles:[req.sources[0].handle]}]};
 },propose:async req=>{
  report.injectedReplies++;lastRequest=req;assert.equal(rounds,5);assert(Array.isArray(req.historicalSkillEffects));assert.equal(req.taskOutcomes.length,1);
  if(phase===0){phase++;return {operation:'read',handles:[req.index.find(p=>p.kind==='wiki').handle,req.index.find(p=>p.kind==='skill'&&p.editable).handle],reason:'工程检查首次读取'};}
  if(phase===1){phase++;assert(req.dispositionReadiness.missingKinds.includes('trajectory'));return {operation:'retain',reason:'故意注入未读原始轨迹的提前提交'};}
  if(phase===2){phase++;assert.equal(req.correction.code,'POSTGAME_WIKI_CHOICE_READING_REQUIRED');queryRead=req.index.find(p=>p.kind==='query').handle;return {operation:'read',handles:[req.index.find(p=>p.kind==='trajectory').handle,queryRead],reason:'读取原始动作序列及已保存工具结果'};}
  assert(req.dispositionReadiness.ready);const task=req.delivered.find(p=>p.kind==='trajectory');assert(task.body.steps.length>1);assert(task.body.steps[0].executedAction);
  const q=req.delivered.find(p=>p.handle===queryRead);assert(q.body.value||q.body.children);assert(!JSON.stringify(q.body).includes('artifactRef'));
  const skill=req.delivered.find(p=>p.kind==='skill'),topic=req.delivered.find(p=>p.kind==='wiki');
  return {operation:'edit',skillHandle:skill.handle,edits:[{sectionHandle:'procedure',patches:[{op:'append',arrayHandle:'procedure:array-1',content:[{axis:'engineering',title:'AUTONOMOUS_HANDOFF_ONLY',when:['engineering'],objective:'输入输出传递验证',steps:['查看实际证据再判断'],alternatives:[],risk:'未实测策略',reviseIf:['正式测试前弃用'],requiredQueries:[]}]}]}],wikiTopicHandles:[topic.handle],applicableWhen:['engineering'],reviseIf:['not a learned strategy'],expectedBenefit:'工程交接证明',knownRisk:'不能当策略收益'};
 }};
 let matrixInput;
 const matrix={create:async input=>{matrixInput=input;},step:async()=>{
  // Inject the evaluator boundary, explicitly invalid for strategy claims.
  const comparison={windowComplete:false,deltas:{score:0,supply:0,livingModels:0,livingUnits:0},comparisonScope:{kind:'injected_boundary_only'}};
  const pair={reviewId:'injected-pair',revision:0,schemaVersion:'postgame_paired_product_v1',status:'complete',split:'held_out',candidateFrozenHash:hash(matrixInput.bundles.candidate),source:{ancestryGroup:'engineering-only'},comparison};
  const evaluation={reviewId:'injected-evaluation',revision:0,schemaVersion:'postgame_independent_evaluation_v1',candidateHash:pair.candidateFrozenHash,pairIds:[pair.reviewId],outcomes:[{pairId:pair.reviewId,group:pair.source.ancestryGroup,...comparison}],decision:'inconclusive_invalid_evidence',evaluationHash:'engineering-boundary',aggregation:{gain:null},statisticalClaim:'none_engineering_injection'};
  pair.updatedAt=evaluation.updatedAt=new Date().toISOString();assert((await store.commit(pair.reviewId,null,pair)).ok);assert((await store.commit(evaluation.reviewId,null,evaluation)).ok);return {status:'complete',evaluationId:evaluation.reviewId};
 }};
 const make=()=>createPostgameLearningProductV1({store,definitions:{read:async()=>definition},methods:createPostgameLearningMethodsV1({store,directory:out+'/methods',wikiReviewerFactory:async()=>reviewer,wikiExperimentPort:{cloneCheckpoint:async()=>{throw Error('WIKI_MUST_NOT_SIMULATE')},executeArm:async()=>{throw Error('WIKI_MUST_NOT_SIMULATE')}}}),evaluationMatrix:matrix,
  hooks:{afterMethodSaved(){if(crash){crash=false;throw Error('INJECTED_SAVED_METHOD_BOUNDARY');}}}});
 let product=make();await product.start({id:'autonomous-wiki-study',definitionId:definition.id,route:'RW'});
 let interrupted=false;
 for(let i=0;i<30&&!interrupted;i++){try{await product.advance('autonomous-wiki-study');}catch(e){assert.equal(e.message,'INJECTED_SAVED_METHOD_BOUNDARY');interrupted=true;}}
 assert(interrupted);assert.equal(phase,3);const calls=report.injectedReplies;
 report.checks.push('outer product -> five actual task batches -> open-topic maintenance -> premature retain refused -> selected raw trajectory/query delivered -> incremental candidate saved');
 await fs.writeFile(out+'/proposer-last.json.gz',zlib.gzipSync(JSON.stringify(lastRequest)));
 store.close();store=open({filename:out+'/review.sqlite'});product=make();let parent=await product.advance('autonomous-wiki-study');assert.equal(report.injectedReplies,calls);assert.equal(parent.stageIndex,1);
 const candidate=parent.candidate;assert(candidate.entries.some(e=>JSON.stringify(e.skill.procedure).includes('AUTONOMOUS_HANDOFF_ONLY')));
 for(let i=0;i<4&&parent.status!=='complete';i++)parent=await product.advance(parent.reviewId);
 assert.equal(parent.status,'complete');const assets=createPostgameLearningAssetServiceV1({store});const wiki=await assets.readWiki({wikiId:candidate.wikiRef.wikiId,scope:candidate.scope});
 assert.equal(wiki.impacts.length,1);assert.equal(wiki.impacts[0].feedback.decision,'inconclusive_invalid_evidence');assert(wiki.impacts[0].changes.some(c=>c.edits.some(e=>JSON.stringify(e.after).includes('AUTONOMOUS_HANDOFF_ONLY'))));
 assert.equal(parent.history[0].decision,'retain_baseline');assert(!JSON.stringify(parent.currentBySeat.player1).includes('AUTONOMOUS_HANDOFF_ONLY'));
 report.checks.push('saved child cold recovery -> parent -> invalid evaluator boundary -> retain baseline while Wiki preserves full rejected change and measured feedback');
 const q=game.toolEvidence.find(q=>q.root);await assert.rejects(materializePostgameResearchReadsV1({kind:'read',results:[{handle:q.handle,body:{artifactRef:{...q.artifactRef,sha256:'wrong'}}}],newPages:[]}),/ARTIFACT_CHANGED/);
 store.close();store=open({filename:out+'/review.sqlite'});product=make();assert.deepEqual(await product.advance(parent.reviewId),parent);assert.equal(report.injectedReplies,calls);
 report.checks.push('changed query artifact rejected; complete cold return has no repeated model/native work');
 report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack};process.exitCode=1;}
finally{store.close();await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));}
