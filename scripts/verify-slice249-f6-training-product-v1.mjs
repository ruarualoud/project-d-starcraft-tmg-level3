import fs from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';
import assert from 'node:assert/strict';
import {hash} from '../packages/skill-production/common.mjs';
import {measurePostgameStateV1} from '../packages/strategy-skills/postgame-paired-product-runtime-v1.mjs';
import {createSqliteStarcraftTmgPostgameReviewStoreV2 as open} from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import {createSlice249MementoProductTrainerV1} from './support/slice249-memento-product-trainer-v1.mjs';
import {createF6EngineeringDecisionFactoryV1} from './support/slice249-f6-engineering-decision-v1.mjs';
import {resolveOfficialDevelopmentTrancheFixtureRootV1} from './support/official-development-tranche-source-lock-fixture-v1.mjs';
const out=path.resolve(process.argv[2]);await fs.mkdir(out,{recursive:true});
assert(!await fs.readFile(out+'/result.json','utf8').catch(()=>null),'resume remaining only');
const report={status:'running',checks:[],realModelCalls:0,nativeActions:0,providerInjections:0};
let store=open({filename:out+'/review.sqlite'});const decisionStores=[];
try {
 const input=JSON.parse(await fs.readFile('build/ticket-23-slice-249-memento2-planner-product-v1/input.json','utf8')).input;
 const bytes=await fs.readFile(input.source.stateFile);const parsed=JSON.parse(input.source.stateFile.endsWith('.gz')?zlib.gunzipSync(bytes):bytes.toString());const state=parsed.state||parsed;
 const metrics=measurePostgameStateV1(state,'player1');
 const request={id:'f6-fresh-training',stage:'memento2',scope:{experimentId:'f6-training',route:'RMV',ownerSeat:'player1'},
  baselineBundle:input.strategyBundle,opponentBundle:input.opponentBundle,configuration:{
   cases:[{id:'one-native-boundary',source:input.source}],mapTaskIdentity:'audited-daybreak-v4',controls:input.controls,
   initialCases:[{id:'saved-conditional-engineering-case',features:['score','supply','livingModels','livingUnits'].map(k=>metrics[k]),
    sourceRef:input.source.stateHash,lesson:'仅用于工程检索训练验收；不主张Pass优于其他行动。',conditions:{stateHash:input.source.stateHash},knowledgeStatus:'engineering_observation_not_strategy'}],
   reward:{kind:'score_delta',scale:10},config:{seed:13,voidKernel:1e-9}}};
 await fs.writeFile(out+'/input.json',JSON.stringify(request));
 const fixtureRoot=await resolveOfficialDevelopmentTrancheFixtureRootV1({root:process.cwd()});
 const decisionPortFactory=createF6EngineeringDecisionFactoryV1({report,decisionStores,
  onQuery:result=>assert(result.conditionalExperiences?.memento2Receipt,'actual training memory retrieval'),
  onPrompt:artifact=>assert(JSON.stringify(artifact).includes('saved-conditional-engineering-case'),'memory delivered')});
 let trainer=createSlice249MementoProductTrainerV1({store,directory:out,fixtureRoot,decisionPortFactory});
 const result=await trainer.advance(request);await fs.writeFile(out+'/training-result.json',JSON.stringify(result));
 assert.equal(result.status,'complete');assert.equal(result.policy.feedbackSteps,1);assert.equal(result.policy.scope.experimentId,'f6-training');report.nativeActions=1;
 report.checks.push('F6 trainer -> real memory -> Planner/Action -> one Native action -> numerical feedback -> frozen policy');
 for(const d of decisionStores)d.close();decisionStores.length=0;store.close();store=open({filename:out+'/review.sqlite'});
 trainer=createSlice249MementoProductTrainerV1({store,directory:out,fixtureRoot,decisionPortFactory:()=>{throw Error('NO_REPEAT_NATIVE')}});
 assert.deepEqual(await trainer.advance(request),result);report.checks.push('completed trainer cold recovery uses saved feedback, no model or Native repeat');
 report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
finally{for(const d of decisionStores)d.close();store.close();await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));}
