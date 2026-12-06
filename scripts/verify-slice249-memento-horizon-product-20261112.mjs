import fs from 'node:fs/promises';import path from 'node:path';import zlib from 'node:zlib';import assert from 'node:assert/strict';
import {hash} from '../packages/skill-production/common.mjs';
import {createSqliteStarcraftTmgPostgameReviewStoreV2 as open} from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import {createPostgameLearningProductV1} from '../packages/strategy-skills/postgame-learning-product-v1.mjs';
import {createPostgameLearningMethodsV1} from '../packages/strategy-skills/postgame-learning-methods-v1.mjs';
import {createSlice249MementoProductTrainerV1} from './support/slice249-memento-product-trainer-v1.mjs';
import {createF6EngineeringDecisionFactoryV1} from './support/slice249-f6-engineering-decision-v1.mjs';
import {resolveOfficialDevelopmentTrancheFixtureRootV1} from './support/official-development-tranche-source-lock-fixture-v1.mjs';
const out=path.resolve(process.argv[2]),mode=process.argv[3],dir=out+'/memento-horizon-'+mode;await fs.mkdir(dir,{recursive:true});
const def=JSON.parse(await fs.readFile(out+'/registered/definition-RMV.json'));def.id='memento-horizon-'+mode;delete def.developmentCycles;
const state=JSON.parse(zlib.gunzipSync(await fs.readFile(out+'/deployment-state.json.gz'))).state;
const c=def.training.player1.memento2;c.cases=[{id:'final-round-native-boundary',source:{...c.cases[0].source,ref:'engineering-daybreak-r5-movement-after-pass',directory:path.resolve('build/ticket-23-slice-248-versioned-charge-room-forks-v1/daybreak-shade-runtime-20261110'),stateRevision:209,stateHash:hash(state),stateFile:out+'/deployment-state.json.gz',auditScope:'engineering handoff only; not strategy evidence'}}];c.trajectory={kind:'decision_intervals_v1',horizon:'round_end',maxActions:24};def.mapTaskDomain.sources.push({ref:c.cases[0].source.ref,stateHash:c.cases[0].source.stateHash,ancestryGroup:c.cases[0].source.ancestryGroup});
let store=open({filename:dir+'/review.sqlite'}),decisionStores=[];const report={status:'running',checks:[],realModelCalls:0,providerInjections:0,qualification:'engineering_only'};let lastRequest;
const fixtureRoot=await resolveOfficialDevelopmentTrancheFixtureRootV1({root:process.cwd()});
const factory=createF6EngineeringDecisionFactoryV1({report,decisionStores,repeatDecisions:true});
const trainer=()=>createSlice249MementoProductTrainerV1({store,directory:dir,fixtureRoot,decisionPortFactory:factory});
const make=()=>createPostgameLearningProductV1({store,definitions:{read:async()=>def},methods:createPostgameLearningMethodsV1({store,directory:dir+'/methods',mementoTrainer:{async advance(req){lastRequest=req;return trainer().advance(req);}}}),evaluationMatrix:{}});
try{let p=make(),r=await p.start({id:def.id,definitionId:def.id,route:'RMV'});
 if(mode==='red'){await assert.rejects(()=>p.advance(def.id),/horizon is not defined/);assert.equal(report.providerInjections,0);report.checks.push('outer RMV product -> real trainer reproduced unbound horizon before any model/Native');}
 else{for(let i=0;r.stageIndex===0&&i<3;i++)r=await p.advance(def.id);assert.equal(r.stageIndex,1);assert.equal(r.stages[0].stage,'memento2');
 const tr=await store.load(lastRequest.id+':training'),ex=await store.load(tr.completed[0].executionKey);assert.equal(ex.input.horizon.kind,'round_end');assert.equal(ex.input.horizon.maxActions,24);assert.equal(ex.result.windowComplete,true);assert.equal(ex.result.replayMatchesCurrent,true);assert.equal(ex.result.sourceUnchanged,true);report.nativeActions=ex.result.actualActions;report.feedbackSteps=r.stages[0].evidence?.feedbackSteps;report.checks.push('outer RMV -> actual trainer -> original executor round_end -> Native terminal/round boundary -> policy -> parent VISTA successor');
 const before=report.providerInjections;for(const s of decisionStores)s.close();decisionStores=[];store.close();store=open({filename:dir+'/review.sqlite'});p=make();assert.equal((await p.read(def.id)).stageIndex,1);const frozen=await trainer().advance(lastRequest);assert.equal(frozen.status,'complete');assert.equal(report.providerInjections,before);report.checks.push('cold trainer reuses completed policy; parent keeps VISTA successor; no new model/Native');}
 report.status='passed';
}catch(e){report.status='failed';report.error=e.stack;process.exitCode=1;}finally{for(const s of decisionStores)s.close();store.close();await fs.writeFile(dir+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));}
