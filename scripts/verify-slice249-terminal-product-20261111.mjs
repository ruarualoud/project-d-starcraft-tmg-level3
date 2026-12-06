import fs from 'node:fs/promises';import path from 'node:path';import zlib from 'node:zlib';import assert from 'node:assert/strict';
import * as spatial from '../packages/product-composition/official-selected-roster-spatial-action-runtime-v1.mjs';
import {searchStarcraftTmgLegalFormationOptionsV1} from '../packages/online-agent-session/legal-formation-search-v1.mjs';
import {createSlice249ProductBranchFactoryV1} from './support/slice249-product-branch-factory-v1.mjs';
import {createF6EngineeringDecisionFactoryV1} from './support/slice249-f6-engineering-decision-v1.mjs';
import {createPostgameProductBranchExecutorV1} from '../packages/strategy-skills/postgame-product-branch-executor-v1.mjs';
import {createSqliteStarcraftTmgPostgameReviewStoreV2 as open} from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import {resolveOfficialDevelopmentTrancheFixtureRootV1} from './support/official-development-tranche-source-lock-fixture-v1.mjs';
import {hash} from '../packages/skill-production/common.mjs';
const out=path.resolve(process.argv[2]);const report={status:'running',checks:[],providerInjections:0,realModelCalls:0};let store;const stores=[];
try{
 let state=JSON.parse(zlib.gunzipSync(await fs.readFile(out+'/deployment-state.json.gz'))).state,id='player1-branch-1a15f2f25a04';
 const originalState=structuredClone(state);
 // A labelled engineering control isolates the Supply bug from actual-map geometry.
 // The original room/source is untouched; a bounded failed search is not impossibility.
 state={...state,board:{...state.board,terrain:[]}};
 await fs.writeFile(out+'/deployment-control-state.json.gz',zlib.gzipSync(JSON.stringify({state})));
 const domain=spatial.enumerateOfficialSelectedRosterSpatialActionsV1(state,{sideKey:'player1'}).parameterDomains.find(d=>d.pieceId===id&&d.actionType==='deploy');assert(domain);
 const solved=searchStarcraftTmgLegalFormationOptionsV1({state,domain,instantiate:spatial.instantiateOfficialSelectedRosterSpatialActionV1,request:{maximumOptions:1,maximumCandidateAttempts:40,tacticalPurpose:'工程验证预备队可合法进场，不评价站位策略。'}});
 await fs.writeFile(out+'/deployment-search.json',JSON.stringify(solved));assert(solved.formationOptions.length,'bounded engineering search found no placement; not global impossibility');
 const inst=spatial.instantiateOfficialSelectedRosterSpatialActionV1(state,domain,solved.formationOptions[0].canonicalParameters);
 const applied=spatial.applyOfficialSelectedRosterSpatialActionV1(state,inst.action);const piece=applied.state.pieces.find(p=>p.id===id);assert(piece.isOnField);assert.equal(piece.isInReserves,false);assert.equal(piece.activatedPhases.movement,true);
 await fs.writeFile(out+'/deployment-result.json',JSON.stringify({pieceId:id,onField:piece.isOnField,inReserves:piece.isInReserves,events:applied.events,action:inst.action}));
 report.checks.push('isolated R5 no-terrain engineering control -> exact search/Native deploy; does not prove actual-map deployment or strategic benefit');
 const def=JSON.parse(await fs.readFile('build/ticket-23-slice-249-three-goals-20261111/RW/definition.json'));
 const case0=def.evaluation.player1.cases[0],source={...case0.source,directory:path.resolve('build/ticket-23-slice-248-versioned-charge-room-forks-v1/daybreak-shade-runtime-20261110'),ref:'r5-supply-engineering',ancestryGroup:'daybreak',stateFile:out+'/deployment-control-state.json.gz',stateHash:hash(state)};
 const controls={...def.evaluation.player1.controls};delete controls.sourceDomain;
 store=open({filename:out+'/terminal-product.sqlite'});
 const injected=createF6EngineeringDecisionFactoryV1({report,decisionStores:stores,queryMemory:false,onPrompt:async artifact=>{
  const node=artifact.nodes.find(n=>n.nodeId==='current-spatial-observation');assert.equal(node.content.matchHorizon.nextRoundAvailable,false);assert.equal(node.content.matchHorizon.gameLengthRounds,5);
  await fs.writeFile(out+'/terminal-product-prompt.json',JSON.stringify(artifact));
 }});
 const factory=createSlice249ProductBranchFactoryV1({outputRoot:out+'/terminal-product-branches',fixtureRoot:await resolveOfficialDevelopmentTrancheFixtureRootV1({root:process.cwd()}),decisionPortFactory:injected});
 const input={executionKey:'terminal-facts-product',source,subjectSeat:'player1',strategyBundle:def.baselines.player1,opponentBundle:def.baselines.player2,controls:{...controls,randomSeed:'terminal-facts-engineering'},horizon:{kind:'action_window',maxActions:1}};
 await fs.writeFile(out+'/terminal-product-input.json',JSON.stringify(input));
 const executor=createPostgameProductBranchExecutorV1({store,openBranch:factory});const result=await executor.run(input);assert.equal(result.actualActions,1);assert.equal(result.sourceUnchanged,true);assert.equal(result.replayMatchesCurrent,true);
 report.checks.push('same product Planner and Action receive final-round horizon -> Native successor -> source unchanged');
 store.close();store=open({filename:out+'/terminal-product.sqlite'});
 const cold=await createPostgameProductBranchExecutorV1({store,openBranch:()=>{throw Error('unexpected replay');}}).run(input);assert.deepEqual(cold,result);report.checks.push('cold product result reused without new provider or Native action');report.status='passed';
}catch(e){report.status='failed';report.error=e.stack;process.exitCode=1;}finally{stores.forEach(s=>s.close());store?.close();await fs.writeFile(out+'/terminal-product-result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));}
