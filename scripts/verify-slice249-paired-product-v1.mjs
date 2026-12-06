import fs from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';
import assert from 'node:assert/strict';
import {createSqliteStarcraftTmgPostgameReviewStoreV2} from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import {createPostgamePairedProductRuntimeV1,classifyPostgameSourceV1} from '../packages/strategy-skills/postgame-paired-product-runtime-v1.mjs';
import {createPostgameProductBranchExecutorV1} from '../packages/strategy-skills/postgame-product-branch-executor-v1.mjs';
import {createSlice249ProductBranchFactoryV1} from './support/slice249-product-branch-factory-v1.mjs';
import {createPostgamePairedRandomnessV1,POSTGAME_PAIRED_RNG_V1} from '../packages/strategy-skills/postgame-paired-randomness-v1.mjs';
import {createStarcraftTmgRefereeCrypto,hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {loadPortableFoundationalStrategyPackV2} from '../packages/strategy-skills/portable-foundational-skill-pack-loader-v2.mjs';
import {STARCRAFT_TMG_TICKET_18_PORTABLE_STRATEGY_PACK_V2} from '../content/skill-generation/ticket-18-portable-strategy-pack-v2.mjs';
import {resolveOfficialDevelopmentTrancheFixtureRootV1} from './support/official-development-tranche-source-lock-fixture-v1.mjs';
import {createTicket20DeterministicSkillGuidedDecisionPortV1} from './support/ticket20-human-agent-demo-fixture-v1.mjs';

const out=path.resolve(process.argv[2]);await fs.mkdir(out,{recursive:true});
const read=f=>fs.readFile(f,'utf8').then(JSON.parse);
const report=await read(path.join(out,'result.json')).catch(e=>{if(e.code!=='ENOENT')throw e;return {checks:[],modelCalls:0,originalRoomWrites:0};});
const save=()=>fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2));
const check=async(name,fn)=>{if(report.checks.includes(name))return;await fn();report.checks.push(name);await save();};
let store;
try{
  if(report.error){report.failures=[...(report.failures||[]),report.error];delete report.error;}
  report.status='running';await save();
  const fixtureRoot=await resolveOfficialDevelopmentTrancheFixtureRootV1({root:process.cwd()});
  const portable=await loadPortableFoundationalStrategyPackV2({root:fixtureRoot,manifest:STARCRAFT_TMG_TICKET_18_PORTABLE_STRATEGY_PACK_V2});
  const directory=path.resolve('build/ticket-23-slice-248-standard-2000-aa-live-v1/repair-20261109-r1-known-enemy-a1');
  const stateFile=path.resolve('build/systematic-repair-20261110/terminal-engineering/known-112.json.gz');
  const checkpoint=JSON.parse(zlib.gunzipSync(await fs.readFile(stateFile)));
  const snapshot=await read(path.join(directory,'decision-pregame-snapshot.json'));
  const savedMove=JSON.parse(zlib.gunzipSync(await fs.readFile(path.join(directory,'training/steps/000112.json.gz'))));
  assert.equal(savedMove.action.preStateHash,hash(checkpoint.state));
  const source={ref:'known-enemy:r112',ancestryGroup:'known-enemy-original',directory,stateFile,
    stateHash:hash(checkpoint.state),stateRevision:112,auditComplete:false,engineeringFindings:[],
    pregamePlansBySeat:{player1:{plan:snapshot.plan,sessionReceipt:snapshot.sessionReceipt}}};
  const baseline={entries:portable.foundational.entries,engineeringChoice:0};
  const candidate={entries:portable.foundational.entries,engineeringChoice:1};
  const config={id:'product-pair',source,subjectSeat:'player1',bundles:{baseline,candidate,opponent:baseline},
    controls:{rulesVersion:'official-current-product-standard-2000-singleton-identity-v6',
      modelProfile:'injected_engineering_decision_only',promptVersion:'engineering_no_provider',
      contextPolicy:'fresh_memory_frozen_roster_plans',randomSeed:'s249-paired-product-proof'},
    horizon:{kind:'action_window',maxActions:1},criterion:{primary:'score',direction:'increase',minDelta:0,guards:[]},
    purpose:'同真实状态的两种合法选择，经正式双席产品执行，验证保存、恢复和隔离；不评价模型策略。'};
  const branchFactory=createSlice249ProductBranchFactoryV1({outputRoot:path.join(out,'branches'),fixtureRoot,
    decisionPortFactory:async({bundle,input,directory,seat})=>({async decide(request){
      await fs.writeFile(path.join(directory,'decision-menu.json'),JSON.stringify(request.spatialActionSpace));
      const choices=request.spatialActionSpace.finiteActions||[];
      const selected=choices.find(c=>c.action.actionType==='pass');
      assert(selected,'Native pass must exist.');
      const move=request.spatialActionSpace.parameterDomains.find(d=>d.actionType==='move'
        &&d.pieceId===savedMove.action.appliedAction.pieceId);
      if(bundle.engineeringChoice===1)assert(move,'Saved move must bind to current Native domain.');
      const proposal=bundle.engineeringChoice===1?{kind:'parameterized',domainId:move.domainId,
        parameters:savedMove.action.proposal.parameters}:{kind:'finite',actionKey:selected.candidateId};
      const baseResponse=await createTicket20DeterministicSkillGuidedDecisionPortV1([]).decide(request);
      assert(baseResponse.ok);
      const response={...baseResponse,ok:true,proposal,
        selectedReason:'工程注入：选当前正式菜单中的不同合法动作。',scoreOrPositionValue:'不作策略价值宣称。',
        risk:'历史来源未清除工程影响，仅供链路证明。',rejectedAlternatives:[]};
      response.intent.unitIds=move?[move.pieceId]:[];
      response.intent.decisionSummary=bundle.engineeringChoice===1?'工程注入已保存的真实移动意图，由当前规则重新计算。':'工程注入合法Pass。';
      await fs.writeFile(path.join(directory,'decision.json'),JSON.stringify({executionKey:input.executionKey,seat,response}));
      return response;
    }}),onBoundary:async({directory,current,result})=>{
      await fs.writeFile(path.join(directory,'boundary.json'),JSON.stringify({current,result}));
    }});
  const open=()=>{store=createSqliteStarcraftTmgPostgameReviewStoreV2({filename:path.join(out,'review.sqlite')});
    const executor=createPostgameProductBranchExecutorV1({store,openBranch:branchFactory});
    return {executor,runtime:createPostgamePairedProductRuntimeV1({store,executor})};};
  let {executor,runtime}=open();
  await check('paired_chance_ignores_room_identity_preserves_native_seals',async()=>{
    const a=createPostgamePairedRandomnessV1(createStarcraftTmgRefereeCrypto({hmacSecret:'x'.repeat(64)}),'seed');
    const b=createPostgamePairedRandomnessV1(createStarcraftTmgRefereeCrypto({hmacSecret:'x'.repeat(64)}),'seed');
    const basis={rngSchemeId:POSTGAME_PAIRED_RNG_V1,stateRevision:0,counter:0,faces:6,matchBindingHash:'a',proposalHash:'a'};
    const other={...basis,matchBindingHash:'b',proposalHash:'b'};
    const x=a.seal(basis,'chance_outcome'),y=b.seal(other,'chance_outcome');
    assert.equal(x.mac,y.mac);assert.notEqual(x.contentHash,y.contentHash);assert(a.verifySeal(basis,x,'chance_outcome'));
    assert(!a.verifySeal({...basis,faces:8},x,'chance_outcome'));
    assert.notEqual(a.seal(basis,'ordinary_action').mac,b.seal(other,'ordinary_action').mac);
  });
  await check('source_and_holdout_admission',async()=>{
    assert.equal(classifyPostgameSourceV1(source).maySupportStrategyEvaluation,false);
    assert.equal(classifyPostgameSourceV1({...source,auditComplete:true,engineeringFindings:[
      {confirmed:true,firstAffectedRevision:90,id:'known_engineering_defect'}]}).status,'invalid_engineering');
    await assert.rejects(runtime.create({...config,id:'leak',split:'held_out',discoveryGroups:[source.ancestryGroup]}),/ANCESTRY_LEAK/);
    await runtime.create(config);
  });
  await check('actual_product_baseline_persist_then_caller_loss',async()=>{
    const crashRuntime=createPostgamePairedProductRuntimeV1({store,executor:{...executor,
      async run(input){await executor.run(input);throw Error('INJECTED_CALLER_LOSS_AFTER_DURABLE_NATIVE_RESULT');}}});
    await assert.rejects(crashRuntime.step(config.id),/INJECTED_CALLER_LOSS_AFTER_DURABLE_NATIVE_RESULT/);
    assert.equal((await executor.readExecution({executionKey:config.id+':baseline'})).status,'completed');
  });
  await check('cold_read_reuses_baseline_no_duplicate_decision',async()=>{
    store.close();({executor,runtime}=open());
    const before=await executor.readExecution({executionKey:config.id+':baseline'});
    const r=await runtime.step(config.id);assert.equal(r.arms.baseline.status,'completed');
    assert.deepEqual(r.arms.baseline.result,before);assert.equal(r.arms.candidate,undefined);
  });
  await check('actual_product_candidate_and_comparison',async()=>{
    const r=await runtime.step(config.id);assert.equal(r.status,'complete');
    assert.equal(r.comparison.verdict,'invalid_engineering_or_unreviewed');
    assert.equal(r.arms.baseline.result.actualActions,1);assert.equal(r.arms.candidate.result.actualActions,1);
    const a=await read(path.join(r.arms.baseline.result.trajectoryRef.directory,'player1','decision.json'));
    const b=await read(path.join(r.arms.candidate.result.trajectoryRef.directory,'player1','decision.json'));
    assert.notDeepEqual(a.response.proposal,b.response.proposal);
    report.comparison=r.comparison;report.arms=r.arms;
  });
  await check('independent_evaluator_rejects_development_and_cold_completion',async()=>{
    const r=await runtime.read(config.id);
    await assert.rejects(runtime.evaluate({id:'invalid-evaluation',candidateHash:r.candidateFrozenHash,
      pairIds:[config.id],discoveryGroups:['different-lineage']}),/EVALUATION_SCOPE_INVALID/);
    const held=await runtime.create({...config,id:'withheld-unrun',split:'held_out',discoveryGroups:['other-real-game']});
    const publicView=await runtime.publicView(held.reviewId);assert.equal(publicView.source,undefined);
    assert.equal(publicView.bundles,undefined);assert.equal(publicView.details,'evaluator_only');
    store.close();({executor,runtime}=open());
    const cold=await runtime.step(config.id);assert.equal(cold.status,'complete');assert.equal(cold.revision,r.revision);
  });
  report.status='passed';report.limitations=['0真实模型，注入外部选择；没有注入规则结果。','未审计来源不能证明策略改善。','独立评价准入已验；独立样本效果仍需真实场景。'];
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack};process.exitCode=1;}
finally{store?.close();await save();console.log(JSON.stringify({status:report.status,checks:report.checks,error:report.error||null,result:path.join(out,'result.json')}));}
