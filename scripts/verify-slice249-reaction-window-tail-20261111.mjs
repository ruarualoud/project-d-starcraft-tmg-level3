import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {hash} from '../packages/skill-production/common.mjs';
import {createSqliteStarcraftTmgPostgameReviewStoreV2 as open} from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import {createPostgameProductBranchExecutorV1} from '../packages/strategy-skills/postgame-product-branch-executor-v1.mjs';
import {createSlice249ProductBranchFactoryV1} from './support/slice249-product-branch-factory-v1.mjs';
import {resolveOfficialDevelopmentTrancheFixtureRootV1} from './support/official-development-tranche-source-lock-fixture-v1.mjs';
const [root,out,mode]=process.argv.slice(2);
await fs.mkdir(out,{recursive:true});
const report={status:'running',checks:[],realModelCalls:0,providerInjections:0};let store;
try{
 const db=new DatabaseSync(root+'/RW/host/learning.sqlite',{readOnly:true});
 const old=JSON.parse(db.prepare("select record_json from sc_postgame_review_v2 where review_id like '%development:0:%' and json_extract(record_json,'$.input.armName')='candidate'").get().record_json);db.close();
 assert.equal(old.result.windowComplete,true);assert.equal(old.result.actualActions,12);
 const original=old.result.trajectoryRef.directory,branch=out+'/branches/'+hash(old.reviewId).slice(0,20),prior={};
 if(mode!=='continue')for(const file of ['branch.private.json','room.sqlite','player1/bot.sqlite','player1/memory.sqlite','player2/bot.sqlite','player2/memory.sqlite']){
  await fs.mkdir(path.dirname(branch+'/'+file),{recursive:true});await fs.copyFile(original+'/'+file,branch+'/'+file);
 }
 for(const seat of ['player1','player2']){
  const b=new DatabaseSync(original+'/'+seat+'/bot.sqlite',{readOnly:true});
  prior[seat]=JSON.parse(b.prepare('select record_json from sc_hosted_bot_seat_records limit 1').get().record_json).lastDecision;b.close();
  assert(prior[seat].assessment&&prior[seat].intent);
 }
 store=open({filename:out+'/store.sqlite'});if(mode!=='continue'){const seed=new DatabaseSync(out+'/store.sqlite');
 seed.prepare('insert into sc_postgame_review_v2 values(?,?,?,?)').run(old.reviewId,old.revision,JSON.stringify(old),old.updatedAt);seed.close();}
 const openBranch=createSlice249ProductBranchFactoryV1({outputRoot:out+'/branches',selectionStore:store,
  fixtureRoot:await resolveOfficialDevelopmentTrancheFixtureRootV1({root:process.cwd()}),
  decisionPortFactory:async ctx=>({async decide(request){
   const state=(await ctx.readState()).state;let proposal;
   if(state.pendingOfficialReactionWindow){
    const d=request.spatialActionSpace.parameterDomains.find(d=>d.actionType==='pass_reaction_family_window');assert(d);
    proposal={kind:'parameterized',domainId:d.domainId,parameters:{}};
   }else if(state.pendingCurrentProductRangedCasualtyChoice){
    const c=state.pendingCurrentProductRangedCasualtyChoice.casualtyDomain;
    assert(c.legalSelections.length,'this concrete saved case has enumerated Native casualty choices');
    const d=request.spatialActionSpace.parameterDomains.find(d=>d.parameterKind==='official_selected_roster_ranged_casualty_selection_v1');assert(d);
    proposal={kind:'parameterized',domainId:d.domainId,parameters:{casualtySelectionHash:c.legalSelections[0].selectionHash}};
   }else{
    const f=request.spatialActionSpace.finiteActions.find(f=>f.action.actionType==='finish_ranged_attack_sequence');assert(f,'no new voluntary action is allowed in this tail fixture');
    proposal={kind:'finite',actionKey:f.candidateId};
   }
   report.providerInjections++;
   return{ok:true,proposal,plan:null,planRevision:null,
    assessment:{...structuredClone(prior[ctx.seat].assessment),verdict:'continue',changedAssumptions:[],revisionReason:null,
     continuitySummary:'工程注入：只续完本次攻击反应/分伤，不用于策略评价。'},
    intent:{...structuredClone(prior[ctx.seat].intent),queryReceipts:[],rejectedAlternatives:[],decisionSummary:'工程注入Native菜单的原动作结算选择。'},
    selectedReason:'工程反应/分伤尾部',scoreOrPositionValue:'不评策略收益',risk:'只验正式产品收尾'};
  }})});
 const executor=createPostgameProductBranchExecutorV1({store,openBranch});
 if(mode!=='continue'){
 assert.equal((await executor.readExecution({executionKey:old.reviewId})).status,'resumable');
 const audited=await store.load(old.reviewId);assert.deepEqual(audited.completionAudits[0].previousResult,old.result);
 assert(audited.result.resolutionBoundary.pendingFields.includes('pendingOfficialReactionWindow'));
 report.checks.push('Legacy complete result rejected from actual original-room reaction state; original result retained.');
 await fs.writeFile(out+'/checkpoint.json',JSON.stringify({reviewId:old.reviewId,stage:'completion_reconciled',checks:report.checks},null,2));
 }else{report.checks=(JSON.parse(await fs.readFile(out+'/checkpoint.json','utf8'))).checks;report.reusedEvidence='Reuse completion reconciliation and first Native reaction; only finish remaining casualty tail.';}
 const result=await executor.run(old.input);
 assert(result.windowComplete);assert.deepEqual(result.resolutionBoundary.pendingFields,[]);assert(result.actualActions>12);
 report.nativeActions=result.actualActions-12;report.checks.push('Same product settles reaction and casualty tail without a new voluntary action.');
 const before=report.providerInjections;assert.deepEqual(await executor.run(old.input),result);assert.equal(report.providerInjections,before);
 report.checks.push('Cold completed read neither replays Native nor requests a model.');
 report.result={actualActions:result.actualActions,replayMatchesCurrent:result.replayMatchesCurrent,sourceUnchanged:result.sourceUnchanged};report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack?.split('\n').slice(0,5)};process.exitCode=1;}
finally{store?.close();await fs.writeFile(out+(mode==='continue'?'/remaining-result.json':'/result.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));}
