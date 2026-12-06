import fs from 'node:fs/promises';import assert from 'node:assert/strict';import path from 'node:path';
import {hash} from '../packages/skill-production/common.mjs';
import {createSqliteStarcraftTmgPostgameReviewStoreV2 as open} from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import {createPostgameLearningProductV1} from '../packages/strategy-skills/postgame-learning-product-v1.mjs';
import {createPostgameLearningMethodsV1} from '../packages/strategy-skills/postgame-learning-methods-v1.mjs';
import {compilePostgameDevelopmentFeedbackV1,createPostgameDevelopmentCyclePortV1} from '../packages/strategy-skills/postgame-development-feedback-v1.mjs';
import {createPostgameLearningAssetServiceV1} from '../packages/strategy-skills/postgame-learning-assets-v1.mjs';
import {projectSkillOptFeedbackConversationV1} from '../packages/strategy-skills/postgame-skillopt-product-adapter-v1.mjs';
import {createVistaEvolutionRuntimeV1} from '../packages/strategy-skills/vista-evolution-runtime-v1.mjs';
import {compileVistaPolicyProgramV1} from '../packages/strategy-skills/vista-planner-policy-v1.mjs';
const out=path.resolve(process.argv[2]);await fs.mkdir(out,{recursive:true});
const base='build/ticket-23-slice-249-strategy-round-live-20261111',root='build/ticket-23-slice-249-three-goals-20261111';
const report={status:'running',checks:[],realModelCalls:0,newNativeActions:0,scope:'Same product scheduling with injected reviewer and development execution port; two original Native journals reused as factual fixture, no new outcome claimed.'};
let store=open({filename:out+'/product.sqlite'});const seen=[];let injected=0,devCalls=0;
try{
 const records=JSON.parse(await fs.readFile(root+'/saved-native-feedback-source.json'));
 const feedback=records.map(compilePostgameDevelopmentFeedbackV1);
 const context=JSON.parse(await fs.readFile(root+'/learning-goals.json'));
 const definition=JSON.parse(await fs.readFile(base+'/definition.json'));
 definition.id='feedback-engineering';definition.learningContext=context;
 const unrelated=JSON.parse(await fs.readFile('build/ticket-23-slice-249-skillopt-integrated-engineering-v1/input.json')).cases[1].source;
 for(const seat of ['player1','player2'])definition.evaluation[seat].cases=[{id:'unread-eval',source:unrelated}];
 definition.developmentCycles=Object.fromEntries(['player1','player2'].map(seat=>[seat,{iterations:2,cases:[{id:'recorded-native',source:records[0].input.source}],controls:records[0].input.controls,seed:'engineering-saved-journal',horizon:records[0].input.horizon}]));
 const wikiFactory=async()=>({wiki:async request=>{seen.push(request);injected++;const page=request.sources.find(p=>p.handle.startsWith('experiment-'))||request.sources[0];return {wikiEdits:[{topic:'工程注入的有限事实',conditions:['仅用于验证交接'],lesson:'该有限窗口有射击，不能推出全回合优势。',limitations:['工程注入不代表模型学习'],assessment:'unresolved',sourceEvidenceHandles:[page.handle]}]};},propose:async request=>{seen.push(request);injected++;return request.dispositionReadiness.ready?{operation:'retain',reason:'工程保留，不宣称策略收益。'}:{operation:'read',handles:[request.index.find(p=>p.kind==='wiki').handle,request.index.find(p=>p.kind==='skill'&&p.editable).handle],reason:'工程读取正文'};}});
 const methods=()=>createPostgameLearningMethodsV1({store,directory:out+'/methods',wikiReviewerFactory:wikiFactory,wikiExperimentPort:{cloneCheckpoint(){throw Error('UNEXPECTED_NATIVE')},executeArm(){throw Error('UNEXPECTED_NATIVE')}}});
 let interrupted=false;const dev={async advance(){devCalls++;return {status:'complete',feedback};}};
 const make=hooks=>createPostgameLearningProductV1({store,definitions:{read:async()=>definition},methods:methods(),evaluationMatrix:{},developmentExperiments:dev,hooks});
 let product=make({afterDevelopmentSaved(){if(!interrupted){interrupted=true;throw Error('INJECTED_AFTER_DEVELOPMENT_SAVE');}}});
 let r=await product.start({id:'feedback-study',definitionId:definition.id,route:'RW'});
 try{while(r.phase!=='evaluation'){r=await product.advance(r.reviewId);assert.equal(r.status,'running');}}catch(e){assert.equal(e.message,'INJECTED_AFTER_DEVELOPMENT_SAVE');}
 assert(interrupted);assert.equal(devCalls,1);report.checks.push('first Wiki editor -> actual author read -> retain -> outer development successor saved before injected interruption');
 store.close();store=open({filename:out+'/product.sqlite'});product=make({});r=await product.read('feedback-study');
 while(r.phase!=='evaluation')r=await product.advance(r.reviewId);
 assert.equal(devCalls,1);assert.equal(r.cycleIndex,1);assert.equal(r.stages.length,2);
 const next=seen.filter(p=>p.role==='research_wiki_editor').at(-1);assert.equal(next.learningContext.objectives.length,3);assert.equal(next.learningContext.developmentFeedback.length,2);assert.equal(next.sources.filter(p=>p.handle.startsWith('experiment-')).length,2);
 const nextAuthor=seen.filter(p=>p.role==='wiki_informed_skill_proposer').at(-1);assert.equal(nextAuthor.learningContext.developmentFeedback.length,2);
 const assets=createPostgameLearningAssetServiceV1({store});const wiki=await assets.readWiki({wikiId:r.candidate.wikiRef.wikiId,scope:{experimentId:r.reviewId,route:'RW',ownerSeat:'player1'}});
 assert.equal(wiki.version,2);const archive=await assets.readWikiSources({wikiId:wiki.wikiId,scope:wiki.scope});assert(archive.pages.some(p=>p.source.developmentFeedbackId));
 report.checks.push('cold outer recovery consumes saved development once -> second Wiki -> source archive -> author -> independent evaluation boundary');
 // Cross-route context uses their existing consumed inputs, without rerunning Native.
 const conversation=projectSkillOptFeedbackConversationV1({record:records[0],definition:{metric:{kind:'window_target'},horizon:records[0].input.horizon,taskDescription:'three goals'},measured:{hard:0,soft:0},learningContext:{...context,developmentFeedback:feedback}});
 assert.equal(JSON.parse(conversation[0].content).learningContext.objectives.length,3);
 report.checks.push('SkillOpt original conversation channel contains objectives, two unchanged native feedback records and current rollout');
 const vista=createVistaEvolutionRuntimeV1({store,metaPort:{send:async req=>{assert.equal(req.learningContext.developmentFeedback.length,2);return {retain:{reason:'injected evidence-aware retain'}};}},developmentPort:{},evaluationMatrix:{}});
 await vista.start({id:'feedback-vista',ownerSeat:'player1',baselineBundle:definition.baselines.player1,baselineProgram:compileVistaPolicyProgramV1({instructions:'',memory:'',skillOrder:[],beforePlanning:[]}),development:[{handle:'dev',ancestryGroup:'dev'}],evaluation:{subjectSeat:'player1',cases:[{source:{ancestryGroup:'hidden'}}],seeds:[1],horizon:{kind:'action_window',maxActions:1},criterion:{primary:'score'},opponentBundle:definition.baselines.player2},roundLimit:1,learningContext:{...context,developmentFeedback:feedback}});
 assert.equal((await vista.advance('feedback-vista')).status,'complete');report.checks.push('VISTA persisted Meta receives same context and consumes reply through actual successor');
 const bad=structuredClone(definition);bad.id='leak';bad.evaluation.player1.cases=[{id:'bad',source:records[0].input.source}];
 const reject=createPostgameLearningProductV1({store,definitions:{read:async()=>bad},methods:methods(),evaluationMatrix:{},developmentExperiments:dev});
 await assert.rejects(reject.start({id:'leak',definitionId:bad.id,route:'RW'}),/LEARNING_TRAIN_FINAL_SOURCE_LEAK/);
 assert.throws(()=>compilePostgameDevelopmentFeedbackV1({...records[0],status:'paused'}),/EXECUTION_INCOMPLETE/);
 assert.throws(()=>compilePostgameDevelopmentFeedbackV1({...records[0],nativeTransitions:[]}),/NATIVE_JOURNAL_REQUIRED/);
 report.checks.push('development/final overlap, incomplete execution and missing Native journal refused');
 // The development adapter itself uses the shared executor contract. Only this
 // external execution port is injected; original journal bytes remain unchanged.
 let inputs=[];const actualPort=createPostgameDevelopmentCyclePortV1({store,executor:{async run(input){inputs.push(input);const source=records[inputs.length-1];const fixture={...structuredClone(source),reviewId:input.executionKey,revision:0,input,identity:hash(input),fixtureOnly:true};assert((await store.commit(fixture.reviewId,null,fixture)).ok);return fixture.result;}}});
 const developed=await actualPort.advance({id:'port-engineering',scope:{ownerSeat:'player1'},configuration:definition.developmentCycles.player1,baselineBundle:definition.baselines.player1,candidateBundle:r.candidate,opponentBundle:definition.baselines.player2,controls:records[0].input.controls});
 assert.equal(inputs.length,2);assert.equal(inputs[0].controls.randomSeed,inputs[1].controls.randomSeed);assert.equal(developed.feedback.length,2);
 report.checks.push('shared development adapter binds identical source/seed and distinct frozen bundles, then projects saved Native journal');
 report.status='passed';report.providerInjections=injected+1;report.next='real three-route goal production; Native evaluation and strategy improvement still unproved';
 await fs.writeFile(out+'/delivered.json',JSON.stringify(seen));
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack};process.exitCode=1;}finally{store.close();await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));}
