import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';
import {hash} from '../packages/skill-production/common.mjs';
import {createSkillOptOriginalRuntimeV1} from '../packages/strategy-skills/postgame-skillopt-original-runtime-v1.mjs';
import {skillOptStrategyDocumentV1,createSkillOptProductRolloutPortV1,projectSkillOptFeedbackConversationV1} from '../packages/strategy-skills/postgame-skillopt-product-adapter-v1.mjs';
import {createSqliteStarcraftTmgPostgameReviewStoreV2 as open} from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import {createPostgameProductBranchExecutorV1} from '../packages/strategy-skills/postgame-product-branch-executor-v1.mjs';
import {createSlice249ProductBranchFactoryV1} from './support/slice249-product-branch-factory-v1.mjs';
import {createF6EngineeringDecisionFactoryV1} from './support/slice249-f6-engineering-decision-v1.mjs';
import {resolveOfficialDevelopmentTrancheFixtureRootV1} from './support/official-development-tranche-source-lock-fixture-v1.mjs';
const root=path.resolve(process.argv[2]),out=root+'/skillopt-full-strategy-product';await fs.mkdir(out,{recursive:true});
const report={status:'running',checks:[],nativeActions:0,providerInjections:0,optimizerInjections:0,realModelCalls:0,interpretation:'Actual original Trainer and Native with injected model replies. One iteration and its new feedback, not strategic effectiveness.'};
const save=()=>fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));await save();let store;const decisionStores=[];
try{
 const input=JSON.parse(await fs.readFile('build/ticket-23-slice-249-skillopt-integrated-engineering-v1/input.json'));
 const baselineBundle=input.bundles.baseline,opponentBundle=input.bundles.opponent,targetSkillId=baselineBundle.entries.find(e=>e.skill.knowledge?.length).skill.skillId;
 const scope={experimentId:'skillopt-full-strategy-product-v2',route:'RS',ownerSeat:'player1'};
 const registry=Object.fromEntries(input.cases.map(c=>[c.id,{split:c.split,source:c.source,horizon:{kind:'action_window',maxActions:1},metric:{kind:'window_target',field:'livingModels',relativeToInitial:true,direction:'increase',threshold:1,softLower:0,softUpper:1},taskDescription:'Actual Native plumbing: one action. Injected decisions are not strategy-effect evidence.'}]));
 const manifestInput={id:scope.experimentId,scope,skillContent:skillOptStrategyDocumentV1(baselineBundle.entries.find(e=>e.skill.skillId===targetSkillId).skill,'full_strategy_v2'),cases:input.cases.map(c=>({id:c.id,split:c.split,ancestorGroup:c.source.ancestryGroup,sourceRef:c.source.ref})),config:{batch_size:1,train_size:1,num_epochs:1,sel_env_num:1,test_env_num:0,eval_test:false,edit_budget:1,min_edit_budget:1,slow_update_samples:0,use_slow_update:false}};
 await fs.writeFile(out+'/input.json',JSON.stringify({manifestInput,registry,controls:input.controls},null,2));
 store=open({filename:out+'/review.sqlite'});
 const fixtureRoot=await resolveOfficialDevelopmentTrancheFixtureRootV1({root:process.cwd()});const marker='FEEDBACK_ENGINEERING: retain the declared objective and compare actual Native consequences.';
 const delivered=[];
 const factory=createSlice249ProductBranchFactoryV1({outputRoot:out+'/branches',fixtureRoot,
 decisionPortFactory:createF6EngineeringDecisionFactoryV1({report,decisionStores,queryMemory:false,repeatDecisions:true,onPrompt:async(artifact,ctx)=>{
  if(ctx.seat==='player1'&&JSON.stringify(artifact.nodes).includes(marker)){const target=ctx.bundle.entries.find(e=>e.skill.skillId===targetSkillId).skill;assert.equal(target.knowledge.length,0);assert.equal(target.sourceBindingHash,baselineBundle.entries.find(e=>e.skill.skillId===targetSkillId).skill.sourceBindingHash);assert(JSON.stringify(target.procedure).includes('Existing conditional knowledge'));delivered.push(ctx.input.executionKey);await fs.writeFile(out+'/modified-policy-prompt.json',JSON.stringify(artifact));}
 }}),onBoundary:async()=>{report.nativeActions++;await save();}});
 const executor=createPostgameProductBranchExecutorV1({store,openBranch:factory});
 const rollout=createSkillOptProductRolloutPortV1({store,executor,caseRegistry:registry,baselineBundle,opponentBundle,scope,targetSkillId,controls:input.controls,strategyDocumentMode:'full_strategy_v2'});
 const received=[];const originalTarget=baselineBundle.entries.find(e=>e.skill.skillId===targetSkillId).skill;assert(manifestInput.skillContent.includes(JSON.stringify(originalTarget.knowledge[0],null,2)));report.checks.push('Full existing knowledge, not only generic procedure, enters original Trainer');
 const optimizer=async req=>{
  report.optimizerInjections++;await fs.writeFile(out+'/optimizer-'+report.optimizerInjections+'-'+req.stage+'.json',JSON.stringify(req));
  if(req.stage==='analyst'){
   for(const field of ['skillopt_native_feedback_v1','metricDefinition','beforeMetrics','beforeOpponentMetrics','opponentMetrics','ownChange','opponentChange','saved_native_observation','observed_sample_not_probability_or_counterfactual'])assert(req.user.includes(field),field+' missing from original analyst');
   received.push(req);report.checks.push('Pinned original analyst actually receives declared goal, both-seat before/after facts and Native actions');await save();
  }
  const edit={op:'append',content:marker};let body;
  if(req.stage==='ranking')body={selected_indices:[0],reasoning:'Engineering selection only.'};
  else if(req.stage==='slow_update')throw Error('UNCHANGED_SLOW_LOOP_NOT_IN_SCOPE');
  else body={failure_summary:[{failure_type:'engineering',count:1,description:'Injected legal pass did not satisfy the predeclared model-count target.'}],patch:{reasoning:'Engineering edit/handoff only.',edits:[edit]},reasoning:'Engineering edit/handoff only.',edits:[edit]};
  return {text:JSON.stringify(body),usage:{input_tokens:0,output_tokens:0},injected:true};
 };
 let stopped=false;
 const first=createSkillOptOriginalRuntimeV1({directory:out+'/runtime',optimizer,rollout,hooks:{afterResponseSaved:async record=>{
  if(record.request.operation==='optimizer'&&record.request.payload.stage==='analyst'&&!stopped){stopped=true;throw Error('INJECTED_AFTER_ANALYST_SAVED');}
 }}});
 await assert.rejects(first.run(manifestInput),/INJECTED_AFTER_ANALYST_SAVED/);assert.equal(received.length,1);
 const boundary={nativeActions:report.nativeActions,optimizerInjections:report.optimizerInjections};await fs.writeFile(out+'/saved-boundary.json',JSON.stringify(boundary));
 report.checks.push('Analyst reply durably saved, interrupted before parent consumption');await save();
 const result=await createSkillOptOriginalRuntimeV1({directory:out+'/runtime',optimizer,rollout}).run(manifestInput);
 assert.equal(result.status,'complete');assert.equal(result.outcome.result.total_steps,1);assert.equal(received.length,1,'Saved analyst must not be bought again');assert(delivered.length,'Edited policy must actually reach Planner');
 const calls=await Promise.all((await fs.readdir(out+'/runtime/calls')).filter(n=>n.endsWith('.json')).map(n=>fs.readFile(out+'/runtime/calls/'+n,'utf8').then(JSON.parse)));
 const rollouts=calls.filter(c=>c.request.operation==='rollout');assert(rollouts.length>=3);
 const changed=rollouts.find(c=>c.request.payload.skillContent.includes(marker));assert(changed);
 for(const call of rollouts)for(const row of call.result.results){
  const stored=await store.load(row.executionKey),header=JSON.parse(row.conversation[0].content),definition=registry[row.id];
  assert.deepEqual(header.metricDefinition,definition.metric);assert.deepEqual(header.beforeMetrics,stored.result.beforeMetrics);assert.deepEqual(header.beforeOpponentMetrics,stored.result.beforeOpponentMetrics);assert.deepEqual(header.opponentMetrics,stored.result.opponentMetrics);
  assert.equal(row.conversation.filter(x=>x.type==='tool_call').length,stored.nativeTransitions.length);assert(stored.result.replayMatchesCurrent&&stored.result.sourceUnchanged);
 }
 report.checks.push('Saved reply recovery -> original edit/selection -> changed policy in actual Planner -> new Native feedback consumed by Trainer');await save();
 const row=changed.result.results[0],record=await store.load(row.executionKey),definition=registry[row.id];
 const noExplanation=structuredClone(record);noExplanation.observedActions=[];
 const forced=projectSkillOptFeedbackConversationV1({record:noExplanation,definition,measured:{hard:row.hard,soft:row.soft}});
 assert.equal(forced.filter(x=>x.type==='tool_call').length,record.nativeTransitions.length);assert(forced.filter(x=>x.type==='tool_call').every(x=>x.obs.interpretation===null));
 const legacy=structuredClone(record);delete legacy.result.beforeOpponentMetrics;delete legacy.nativeTransitions;
 const oldFeedback=projectSkillOptFeedbackConversationV1({record:legacy,definition,measured:{hard:row.hard,soft:row.soft}}),oldHeader=JSON.parse(oldFeedback[0].content);
 assert.equal(oldHeader.beforeOpponentMetrics,null);assert.equal(oldHeader.opponentChange,null);assert.equal(oldHeader.observationStatus,'native_events_not_saved_in_this_record');assert.equal(oldFeedback.filter(x=>x.type==='tool_call').length,0);
 report.checks.push('Native without model explanation retained; legacy missing opponent initial state/events stays explicitly unavailable');await save();
 const count=calls.length,nativeCount=report.nativeActions;
 const cold=await createSkillOptOriginalRuntimeV1({directory:out+'/runtime',optimizer:()=>{throw Error('NO_NEW_PROVIDER');},rollout:()=>{throw Error('NO_NEW_NATIVE');}}).run(manifestInput);
 assert.equal(cold.status,'complete');assert.equal((await fs.readdir(out+'/runtime/calls')).filter(n=>n.endsWith('.json')).length,count);assert.equal(report.nativeActions,nativeCount);
 report.checks.push('Completed original Trainer cold-read without new optimizer or Native');
 report.status='passed';report.originalSummary=result.outcome.result;report.limitations='One engineering iteration with synthetic semantic decisions and optimizer edits. No real learned improvement, held-out success or published candidate.';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack};process.exitCode=1;}
finally{for(const d of decisionStores)d.close();store?.close();await save();console.log(JSON.stringify({status:report.status,checks:report.checks,nativeActions:report.nativeActions,error:report.error}));}
