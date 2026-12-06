import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {hash,seal} from '../packages/skill-production/common.mjs';
import {compilePostgameEvaluationBundleV1} from '../packages/strategy-skills/postgame-evaluation-bundle-v1.mjs';
import {createSqliteStarcraftTmgPostgameReviewStoreV2} from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import {createPostgamePairedProductRuntimeV1} from '../packages/strategy-skills/postgame-paired-product-runtime-v1.mjs';
import {createPostgameProductBranchExecutorV1} from '../packages/strategy-skills/postgame-product-branch-executor-v1.mjs';
import {createPostgameVersionSelectionV1} from '../packages/strategy-skills/postgame-version-selection-v1.mjs';
import {createSlice249ProductBranchFactoryV1} from './support/slice249-product-branch-factory-v1.mjs';
import {resolveOfficialDevelopmentTrancheFixtureRootV1} from './support/official-development-tranche-source-lock-fixture-v1.mjs';
import {createTicket20DeterministicSkillGuidedDecisionPortV1} from './support/ticket20-human-agent-demo-fixture-v1.mjs';
import {routedStrategySnapshot} from '../packages/online-agent-session/live-opponent-provider-stack-v1.mjs';
import {createStarcraftTmgLiveFlashDecisionPortV1} from '../packages/online-agent-session/live-flash-decision-port-v1.mjs';
import {createSqliteStarcraftTmgLiveDecisionStoreV1} from '../packages/online-agent-session/sqlite-live-decision-store-v1.mjs';
import {createInMemoryStarcraftTmgPromptArtifactStoreV1} from '../packages/online-agent-session/prompt-artifact-store-v1.mjs';
import {STARCRAFT_TMG_TICKET_23_LIVE_FLASH_PROVIDER_PROFILE_V1 as flash} from '../content/provider/ticket-23-live-provider-profiles-v1.mjs';

const out=path.resolve(process.argv[2]);await fs.mkdir(out,{recursive:true});
const resume=process.argv.includes('--resume');
const prior=resume?await fs.readFile(out+'/result.json','utf8').then(JSON.parse).catch(e=>{if(e.code==='ENOENT')return null;throw e;}):null;
const report={...prior,status:'running',checks:prior?.checks||[],realModelCalls:0,nativeActions:prior?.nativeActions||0,
  source:'Existing real product fixture; only model text/queries are injected. Candidate is an engineering sample, not strategic improvement.'};
delete report.error;
const save=async()=>{await fs.writeFile(out+'/result.json.next',JSON.stringify(report,null,2));await fs.rename(out+'/result.json.next',out+'/result.json');};
let store;const decisionStores=[];
try{
  const db=new DatabaseSync('build/ticket-23-slice-249-paired-product-engineering-v1/review.sqlite',{readOnly:true});
  const seed=JSON.parse(db.prepare('select record_json from sc_postgame_review_v2 where review_id=?').get('product-pair').record_json);db.close();
  const original=JSON.parse(await fs.readFile('build/ticket-23-slice-249-input-assets-v1/wiki-direct-assets.json','utf8'));
  const memory=seal({schema:'project_d_memento_candidate_v2',gameId:'starcraft-tmg',mementoId:'joint-consumer-fixture',
    findingId:'injected-conditional-interpretation',scenarioPredicate:{phase:'movement',unit:'Marine',condition:'示例：补给与站点控制需按实际底盘查询'},
    lesson:'工程注入联合记忆：先查询单位底盘与任务点的实际关系；本条仅验证跨局查询接线。',reviseIf:['没有独立策略效果证据，不能宣称普遍最优。'],
    status:'quarantined_candidate',runtimeAccepted:false,canAffectRules:false,trainingTruth:false});
  const asset={...original,memoryCandidates:[memory],contentHash:hash({original:original.contentHash,memory:memory.hash})};
  const bundle=compilePostgameEvaluationBundleV1({asset,baselineBundle:seed.bundles.baseline});
  if(resume)assert.deepEqual(JSON.parse(await fs.readFile(out+'/joint-bundle.json','utf8')),bundle,'resume must retain the frozen joint bundle');
  else await fs.writeFile(out+'/joint-bundle.json',JSON.stringify(bundle));
  store=createSqliteStarcraftTmgPostgameReviewStoreV2({filename:out+'/review.sqlite'});
  const root=await resolveOfficialDevelopmentTrancheFixtureRootV1({root:process.cwd()});
  let probes=0,queryCalls=0;
  const openBranch=createSlice249ProductBranchFactoryV1({outputRoot:out+'/branches',fixtureRoot:root,
    decisionPortFactory:async ctx=>{
      const {seat,fixture,bundle:actual,directory,experienceSnapshot,memoryQueryPort}=ctx;
      const snapshot=routedStrategySnapshot(actual.entries,fixture.factionRecordKeysBySeat[seat],
        fixture.factionRecordKeysBySeat[seat==='player1'?'player2':'player1'],experienceSnapshot);
      const scope={gameId:'starcraft-tmg',roomId:fixture.roomId||fixture.player1Scope.roomId,
        matchBindingHash:fixture.createdRoom.matchBinding.bindingHash,seatKey:seat};
      if(seat==='player2')assert.equal(experienceSnapshot,null);
      return {async decide(request){
        if(experienceSnapshot){
          probes++;
          const prompts=[],artifacts=createInMemoryStarcraftTmgPromptArtifactStoreV1({maxArtifacts:8,maxArtifactBytes:8*1024*1024});
          const ds=createSqliteStarcraftTmgLiveDecisionStoreV1({filename:directory+'/memory-consumer.sqlite'});decisionStores.push(ds);
          let localCalls=0;
          const provider=createStarcraftTmgLiveFlashDecisionPortV1({providerInteractionMode:'native_tools',store:ds,
            profileCandidates:[{providerId:flash.provider,model:flash.model,profileRef:{id:flash.providerProfileId,version:flash.version,hash:flash.integrity.hash},maxOutputUnits:2048}],
            profileAvailabilityPort:{check:async()=>({ok:true,available:true})},strategySkillPort:{resolve:async()=>({ok:true,snapshot})},
            spatialQueryPort:seat==='player1'?fixture.player1SpatialRuntime:fixture.spatialRuntime,
            memoryQueryPort:{async query(input){queryCalls++;return memoryQueryPort.query(input);}},
            promptArtifactStore:{put(value){prompts.push(structuredClone(value.artifact));return artifacts.put(value);},release:v=>artifacts.release(v)},
            providerSupervisor:{readState:async()=>({}),sendTurn:async()=>{
              localCalls++;return localCalls===1?{ok:true,output:{providerTurn:{kind:'tool_calls',toolCalls:[{
                callId:'joint-memory-read',name:'retrieve_match_memory',arguments:{text:'experience-1',limit:1},argumentIssue:null}]}},
                usageReceipt:{inputUnits:10,outputUnits:5,totalUnits:15},providerEvidence:{reportedModel:flash.model}}
                :{ok:false,reason:'ENGINEERING_STOP_AFTER_MEMORY_DELIVERY'};
            }}});
          const preflight=await provider.preflight({scope,matchMode:'agent_vs_agent'});assert(preflight.ok,preflight.reason);
          const opened=await provider.openMatch({scope,preflightReceipt:preflight,providerSession:{sessionId:'joint-fixture',connectionEpoch:1,sessionBindingHash:hash(scope)}});assert(opened.ok,opened.reason);
          const stopped=await provider.decide({...request,scope});assert.equal(stopped.ok,false);
          assert.equal(localCalls,2,stopped.reason);assert.equal(queryCalls,1);
          const index=prompts[0].nodes.find(n=>n.nodeId==='strategy-skill-snapshot').content.snapshot.conditionalExperienceIndex;
          assert.equal(index.cases[0].handle,'experience-1');assert.equal(index.version,experienceSnapshot.hash);
          assert(JSON.stringify(prompts[1]).includes(memory.lesson),'actual next Planner request must receive memory body');
          const result=await memoryQueryPort.query({scope,query:{text:'experience-1',limit:1}});
          assert.equal(result.conditionalExperiences.cases[0].lesson,memory.lesson);
          assert.equal(result.conditionalExperiences.currentMatchHistory,false);
          assert(!result.records.some(r=>JSON.stringify(r).includes(memory.lesson)));
          await assert.rejects(memoryQueryPort.query({scope:{...scope,seatKey:'player2'},query:{}}),/SCOPE_INVALID/);
          await fs.writeFile(directory+'/planner-memory-prompts.json',JSON.stringify(prompts));
          await fs.writeFile(directory+'/memory-delivery.json',JSON.stringify(result));
          await fs.writeFile(out+'/memory-consumer-proof.json',JSON.stringify({probes,queryCalls,localCalls,
            experienceHash:experienceSnapshot.hash,prompts:directory+'/planner-memory-prompts.json',delivery:directory+'/memory-delivery.json'}));
        }
        const pass=request.spatialActionSpace.finiteActions.find(c=>c.action.actionType==='pass');assert(pass);
        const response=await createTicket20DeterministicSkillGuidedDecisionPortV1(snapshot.skillRefs.map(r=>({id:r.skillId,version:r.version,hash:r.hash}))).decide(request);
        assert(response.ok);return {...response,proposal:{kind:'finite',actionKey:pass.candidateId},selectedReason:'联合记忆工程门，合法Pass不代表策略判断。'};
      }};
    }});
  const executor=createPostgameProductBranchExecutorV1({store,openBranch});
  const runtime=createPostgamePairedProductRuntimeV1({store,executor});
  // The real scene remains unreviewed. This intentionally tests the evaluator's
  // inconclusive/retain path, not an invented winning candidate.
  await runtime.create({...seed,id:'joint-memory-pair',bundles:{...seed.bundles,candidate:bundle},split:'held_out',
    discoveryGroups:['engineering-candidate-only'],purpose:'Verify joint memory product consumption and retain on unreviewed source'});
  let pair=await runtime.read('joint-memory-pair');
  while(pair.status!=='complete'){
    pair=await runtime.step('joint-memory-pair');
    report.productCheckpoint={revision:pair.revision,status:pair.status,
      completedArms:Object.entries(pair.arms).filter(([,arm])=>arm.status==='completed').map(([name])=>name)};await save();
  }
  const proof=JSON.parse(await fs.readFile(out+'/memory-consumer-proof.json','utf8'));
  assert.equal(proof.probes,1);assert.equal(proof.queryCalls,1);assert.equal(proof.localCalls,2);
  report.nativeActions=Object.values(pair.arms).reduce((n,a)=>n+a.result.actualActions,0);
  report.checks.push('Real product branch → actual Planner prompt → memory query → next Planner request → Native action; opponent and same-match event ledger remain separate');await save();
  const evaluation=await runtime.evaluate({id:'joint-memory-evaluation',candidateHash:hash(bundle),pairIds:[pair.reviewId],discoveryGroups:['engineering-candidate-only']});
  assert.equal(evaluation.decision,'inconclusive_invalid_evidence');
  const selectionService=createPostgameVersionSelectionV1({store});
  const input={id:'joint-selection',scope:bundle.scope,evaluationId:evaluation.reviewId,baselineBundle:seed.bundles.baseline,candidateBundle:bundle};
  const selected=await selectionService.select(input);assert.equal(selected.decision,'retain_baseline');assert.deepEqual(selected.bundle,seed.bundles.baseline);
  const rollback=await selectionService.rollback({id:'joint-rollback',previousId:selected.reviewId,scope:bundle.scope,reason:'工程验证显式回退，不修改任何已创建房间。'});
  assert.deepEqual(rollback.bundle,seed.bundles.baseline);
  await assert.rejects(selectionService.read({id:selected.reviewId,scope:{...bundle.scope,ownerSeat:'player2'}}),/SCOPE_INVALID/);
  await assert.rejects(selectionService.select({...input,id:'missing-evaluation',evaluationId:'absent'}),/EVALUATION_REQUIRED/);
  report.checks.push('Saved independent evaluator result selects the whole baseline on insufficient evidence; explicit rollback and wrong-seat/missing-evidence rejection');await save();
  for(const ds of decisionStores)ds.close();decisionStores.length=0;
  store.close();store=createSqliteStarcraftTmgPostgameReviewStoreV2({filename:out+'/review.sqlite'});
  const cold=createPostgameVersionSelectionV1({store});assert.deepEqual(await cold.select(input),selected);
  assert.deepEqual(await cold.read({id:rollback.reviewId,scope:bundle.scope}),rollback);
  const coldExecutor=createPostgameProductBranchExecutorV1({store,openBranch:async()=>{throw Error('No completed branch replay');}});
  assert.equal((await coldExecutor.readExecution({executionKey:'joint-memory-pair:candidate'})).status,'completed');
  report.checks.push('Evaluation selection and rollback cold-read identically; completed product result remains reusable without replaying model or Native actions');
  report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack};console.error(e);process.exitCode=1;}
finally{for(const ds of decisionStores)ds.close();store?.close();await save();console.log(JSON.stringify(report));}
