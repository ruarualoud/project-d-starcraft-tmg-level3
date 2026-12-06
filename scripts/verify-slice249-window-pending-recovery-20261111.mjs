import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { hash } from '../packages/skill-production/common.mjs';
import { createSqliteStarcraftTmgPostgameReviewStoreV2 as open } from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import { createPostgameProductBranchExecutorV1 } from '../packages/strategy-skills/postgame-product-branch-executor-v1.mjs';
import { createSlice249ProductBranchFactoryV1 } from './support/slice249-product-branch-factory-v1.mjs';
import { resolveOfficialDevelopmentTrancheFixtureRootV1 } from './support/official-development-tranche-source-lock-fixture-v1.mjs';
const [root,out,mode]=process.argv.slice(2);await fs.mkdir(out,{recursive:true});
const report={status:'running',checks:[],realModelCalls:0,providerInjections:0},decisionStores=[];let store;
try{
 const source=new DatabaseSync(root+'/RMV/host/learning.sqlite',{readOnly:true});
 const row=source.prepare("select record_json from sc_postgame_review_v2 where review_id like '%memento2:native:%'").get();source.close();
 const old=JSON.parse(row.record_json);assert.equal(old.result.windowComplete,false);assert.equal(old.result.actualActions,12);
 const original=old.result.trajectoryRef.directory,branch=out+'/branches/'+hash(old.reviewId).slice(0,20);
 if(mode!=='continue'){
 await fs.mkdir(branch,{recursive:true});
 for(const file of ['branch.private.json','room.sqlite','player1/bot.sqlite','player1/memory.sqlite','player2/bot.sqlite','player2/memory.sqlite']){
  await fs.mkdir(path.dirname(branch+'/'+file),{recursive:true});await fs.copyFile(original+'/'+file,branch+'/'+file);
 }
 }
 store=open({filename:out+'/store.sqlite'});
 if(mode!=='continue'){
 const seeded=new DatabaseSync(out+'/store.sqlite');
 seeded.prepare('insert into sc_postgame_review_v2 values(?,?,?,?)').run(old.reviewId,old.revision,JSON.stringify(old),old.updatedAt);
 seeded.close();
 }else{
  const saved=await store.load(old.reviewId);
  assert.equal(saved.lastStateHash,old.lastStateHash);
  assert.equal(saved.observedActions.length,12);
  report.reusedEvidence=['Original incomplete-result admission and Native formation query already reached; resume only the unpassed tail.'];
 }
 const bot=new DatabaseSync(original+'/player1/bot.sqlite',{readOnly:true});
 const prior=JSON.parse(bot.prepare('select record_json from sc_hosted_bot_seat_records limit 1').get().record_json).lastDecision;
 bot.close();
 assert(prior.assessment&&prior.intent,'saved real decision must supply the full product contract');
 const openBranch=createSlice249ProductBranchFactoryV1({outputRoot:out+'/branches',
 fixtureRoot:await resolveOfficialDevelopmentTrancheFixtureRootV1({root:process.cwd()}),selectionStore:store,
 decisionPortFactory:async ctx=>({async decide(request){
   const finite=request.spatialActionSpace.finiteActions[0];let proposal;
   if(finite)proposal={kind:'finite',actionKey:finite.candidateId};
   else{const domain=request.spatialActionSpace.parameterDomains.find(d=>d.actionType==='resolve_charge');assert(domain);
    const saved=JSON.parse(await fs.readFile(root+'/window-pending-product-r3/branches/'+hash(old.reviewId).slice(0,20)+'/player1/tail-formation-query.json'));
    assert.equal(saved.result.domainId,domain.domainId);assert.equal(request.roomProjection.room.stateHash,old.lastStateHash);
    proposal={kind:'parameterized',domainId:domain.domainId,parameters:saved.result.formationOptions[0].canonicalParameters};
   }
   const assessment={...structuredClone(prior.assessment),verdict:'continue',changedAssumptions:[],revisionReason:null,
    continuitySummary:'工程注入：延续已声明冲锋，只结算当前动作；不把旧评估当新模型结论。'};
   const intent={...structuredClone(prior.intent),queryReceipts:[],rejectedAlternatives:[],
    decisionSummary:'工程注入：采用本状态已保存的原生合法队形，只完成当前动作尾部。'};
   report.providerInjections++;return{ok:true,proposal,plan:null,planRevision:null,assessment,intent,
    selectedReason:'工程注入已查得的原动作尾部；不选择新策略',scoreOrPositionValue:'不评策略收益',risk:'仅验证窗口结算与恢复'};
 }})});
 const executor=createPostgameProductBranchExecutorV1({store,openBranch});
 if(mode!=='continue')assert.equal((await executor.readExecution({executionKey:old.reviewId})).status,'resumable');
 const result=await executor.run(old.input);assert(result.windowComplete);assert(result.actualActions>12);
 const current=await store.load(old.reviewId);assert.deepEqual(current.incompleteResults[0],old.result);
 assert(current.nativeTransitions.length===result.actualActions);
 report.nativeActions=result.actualActions-12;report.checks.push('Original incomplete Native12 snapshot resumes only its pending resolution; old incomplete result retained.');
 const before=report.providerInjections;assert.deepEqual(await executor.run(old.input),result);assert.equal(report.providerInjections,before);
 report.checks.push('Completed executor cold read does not reopen or replay the resolved action.');
 report.result={actualActions:result.actualActions,replayMatchesCurrent:result.replayMatchesCurrent,sourceUnchanged:result.sourceUnchanged};report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack?.split('\n').slice(0,5)};process.exitCode=1;}
finally{for(const s of decisionStores)s.close();store?.close();await fs.writeFile(out+(mode==='continue'?'/remaining-result.json':'/result.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));}
