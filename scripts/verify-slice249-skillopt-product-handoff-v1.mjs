import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {hash} from '../packages/skill-production/common.mjs';
import {compileSkillOptOriginalManifestV1} from '../packages/strategy-skills/postgame-skillopt-original-runtime-v1.mjs';
import {skillOptStrategyDocumentV1,createSkillOptProductRolloutPortV1} from '../packages/strategy-skills/postgame-skillopt-product-adapter-v1.mjs';
import {createSqliteStarcraftTmgPostgameReviewStoreV2 as openStore} from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import {createPostgameProductBranchExecutorV1} from '../packages/strategy-skills/postgame-product-branch-executor-v1.mjs';
import {createSlice249ProductBranchFactoryV1} from './support/slice249-product-branch-factory-v1.mjs';
import {createTicket20DeterministicSkillGuidedDecisionPortV1} from './support/ticket20-human-agent-demo-fixture-v1.mjs';
import {routedStrategySnapshot} from '../packages/online-agent-session/live-opponent-provider-stack-v1.mjs';
import {resolveOfficialDevelopmentTrancheFixtureRootV1} from './support/official-development-tranche-source-lock-fixture-v1.mjs';
const out=path.resolve(process.argv[2]);await fs.mkdir(out,{recursive:true});
let report=await fs.readFile(out+'/result.json','utf8').then(JSON.parse).catch(()=>({status:'running',checks:[],realModelCalls:0,nativeActions:0}));
if(report.status==='passed'&&!process.argv.includes('--recover-port-only'))throw Error('Do not rerun passed gate');
if(report.error){report.failures=[...(report.failures||[]),report.error];delete report.error}
const save=()=>fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
const sourceInput=JSON.parse(await fs.readFile('build/ticket-23-slice-249-wiki-positive-selection-v1/input.json','utf8'));
const baselineBundle=sourceInput.bundles.baseline,targetSkillId=baselineBundle.entries[0].skill.skillId;
const initial=skillOptStrategyDocumentV1(baselineBundle.entries[0].skill);
const scope={experimentId:'skillopt-native-engineering',route:'RS',ownerSeat:'player1'};
const source=sourceInput.cases[0].source;
const task={id:'native-policy',split:'train',ancestorGroup:source.ancestryGroup,sourceRef:source.ref,task_type:'starcraft-tmg'};
const manifest=compileSkillOptOriginalManifestV1({id:'skillopt-native-engineering',scope,skillContent:initial,cases:[task],config:{num_epochs:1}});
let store=openStore({filename:out+'/review.sqlite'});
try{
 const fixtureRoot=await resolveOfficialDevelopmentTrancheFixtureRootV1({root:process.cwd()});
 const delivered=[];
 const factory=createSlice249ProductBranchFactoryV1({outputRoot:out+'/branches',fixtureRoot,decisionPortFactory:async ctx=>{
  const snapshot=routedStrategySnapshot(ctx.bundle.entries,ctx.fixture.factionRecordKeysBySeat[ctx.seat],ctx.fixture.factionRecordKeysBySeat[ctx.seat==='player1'?'player2':'player1'],ctx.experienceSnapshot);
  const base=createTicket20DeterministicSkillGuidedDecisionPortV1(snapshot.skillRefs.map(ref=>({id:ref.skillId,version:ref.version,hash:ref.hash})));
  return {async decide(request){const reply=await base.decide(request);assert(reply.ok);const pass=request.spatialActionSpace.finiteActions.find(x=>x.action.actionType==='pass');assert(pass);
   const skill=snapshot.skills.find(s=>s.skillId===targetSkillId);delivered.push({seat:ctx.seat,skillHash:skill.hash,procedure:skill.procedure});
   await fs.writeFile(out+'/delivered-'+hash(ctx.input.executionKey).slice(0,12)+'.json',JSON.stringify(delivered.at(-1),null,2));
   return {...reply,proposal:{kind:'finite',actionKey:pass.candidateId},selectedReason:'工程注入合法Pass，仅验证策略资产与原生指标交接。'};
  }};
 }});
 const executor=createPostgameProductBranchExecutorV1({store,openBranch:factory});
 const caseRegistry={'native-policy':{split:'train',source,horizon:{kind:'action_window',maxActions:1},metric:{kind:'window_target',field:'livingModels',relativeToInitial:true,direction:'increase',threshold:0,softLower:-1,softUpper:1},taskDescription:'Native one-action handoff; no strategy-quality claim.'}};
 const makePort=(s,e)=>createSkillOptProductRolloutPortV1({store:s,executor:e,caseRegistry,baselineBundle,opponentBundle:sourceInput.bundles.opponent,scope,targetSkillId,controls:sourceInput.controls});
 const port=makePort(store,executor);
 const req={cases:[{...manifest.cases[0],seed:42}],manifest,purpose:'engineering-native-handoff',skillContent:initial,requestKey:'baseline'};
 if(!report.checks.includes('baseline_native_handoff')){const r=await port(req);assert.equal(r.results.length,1);assert.equal(r.results[0].hard,1);assert.equal(r.results[0].n_turns,1);assert(r.results[0].conversation.length);await fs.writeFile(out+'/baseline.json',JSON.stringify(r,null,2));report.nativeActions++;report.checks.push('baseline_native_handoff');await save()}
 const candidate=initial+'\n\nEngineering marker: verify base-edge control and the counterattack before committing.';
 if(!report.checks.includes('candidate_strategy_native_handoff')){const r=await port({...req,skillContent:candidate,requestKey:'candidate'});assert.equal(r.results[0].hard,1);assert(delivered.some(x=>x.procedure?.[0]?.steps?.includes(candidate)));await fs.writeFile(out+'/candidate.json',JSON.stringify(r,null,2));report.nativeActions++;report.checks.push('candidate_strategy_native_handoff');await save()}
 if(!report.checks.includes('cold_recovery_and_binding_rejection')){store.close();store=openStore({filename:out+'/review.sqlite'});const cold=makePort(store,createPostgameProductBranchExecutorV1({store,openBranch:()=>{throw Error('MUST_NOT_REEXECUTE_SAVED_NATIVE')}}));const count=delivered.length;const r=await cold({...req,skillContent:candidate,requestKey:'parent-recovery'});assert.deepEqual(r,JSON.parse(await fs.readFile(out+'/candidate.json','utf8')));assert.equal(delivered.length,count,'Saved Native must not execute again');await assert.rejects(cold({...req,cases:[{...req.cases[0],sourceRef:'wrong'}],manifest:{...manifest,cases:[{...manifest.cases[0],sourceRef:'wrong'}]}}),/CASE_BINDING_INVALID/);report.checks.push('cold_recovery_and_binding_rejection');await save()}
 if(process.argv.includes('--recover-port-only')&&!report.checks.includes('external_port_recovery')){const recoverPort=makePort(store,createPostgameProductBranchExecutorV1({store,openBranch:()=>{throw Error('MUST_NOT_REEXECUTE_RECOVERED_NATIVE')}}));const recovered=await recoverPort.recover({...req,skillContent:candidate,requestKey:'recover-persisted-native'});assert.equal(recovered.status,'completed');assert.deepEqual(recovered.result,JSON.parse(await fs.readFile(out+'/candidate.json','utf8')));report.checks.push('external_port_recovery');await save()}
 report.status='passed';report.interpretation='Actual product Native 2 actions and strategy snapshot delivery; deterministic injected decisions, not learned policy effectiveness. Full original Trainer plus autonomous Native curriculum remains F3/F7.';
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1}finally{store.close();await save()}console.log(JSON.stringify(report));
