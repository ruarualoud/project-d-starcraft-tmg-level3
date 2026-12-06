import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createStarcraftTmgAuthoritativeEngine} from '../packages/authoritative-engine/transition-v1.mjs';
import {createStarcraftTmgRefereeCrypto,hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createPostgamePairedRandomnessV1,POSTGAME_PAIRED_RNG_V1} from '../packages/strategy-skills/postgame-paired-randomness-v1.mjs';
import {createSqliteStarcraftTmgPostgameReviewStoreV2} from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import {createPostgameProductBranchExecutorV1} from '../packages/strategy-skills/postgame-product-branch-executor-v1.mjs';
import {createPostgameProductReviewExperimentAdapterV1} from '../packages/strategy-skills/postgame-product-review-experiment-adapter-v1.mjs';
import {createPostgamePairedProductRuntimeV1} from '../packages/strategy-skills/postgame-paired-product-runtime-v1.mjs';
const directory=path.resolve(process.argv[2]);
const report={checks:[],modelCalls:0,nativeGameActions:0,originalRoomWrites:0,
  injectionBoundary:'evaluation split metadata only; saved Native arm results are unchanged'};
let original,store;
try{
  original=createSqliteStarcraftTmgPostgameReviewStoreV2({filename:path.join(directory,'review.sqlite')});
  const executor=createPostgameProductBranchExecutorV1({store:original,openBranch:()=>{throw Error('No replay permitted in this gate');}});
  const pair=await original.load('product-pair');assert.equal(pair.status,'complete');
  const arm=await executor.readExecution({executionKey:'product-pair:baseline'});
  assert.equal(arm.sourceEligibility.status,'unreviewed');
  const adapter=createPostgameProductReviewExperimentAdapterV1({executor,
    materializeCheckpoint:async()=>pair.source,resolveBundle:async()=>{throw Error('Unreviewed must stop before asset/provider');},
    controls:pair.controls,horizon:pair.horizon});
  assert.equal((await adapter.readExecution({executionKey:arm.executionKey})).reason,'POSTGAME_REVIEW_REQUIRES_AUDITED_SOURCE');
  const zlib=await import('node:zlib');const source=JSON.parse(zlib.gunzipSync(await fs.readFile(pair.source.stateFile)));
  await assert.rejects(adapter.run({executionKey:'unreviewed',isolatedBranchRequired:true,
    sourceRoomMutationAllowed:false,hiddenEvaluatorContextVisibleToGameplayAgent:false,
    initialEnvelope:{state:source.state},sourceCheckpoint:{stateHash:pair.source.stateHash}}),/REQUIRES_AUDITED_SOURCE/);
  report.checks.push('V2_live_and_cached_recovery_both_reject_unreviewed_source');

  // Actual authority chance API, no mock RNG and no model-selected rolls.
  const engines=['baseline','candidate'].map(name=>createStarcraftTmgAuthoritativeEngine({
    refereeCrypto:createPostgamePairedRandomnessV1(createStarcraftTmgRefereeCrypto(),pair.controls.randomSeed)}));
  const rolls=[];
  for(let counter=0;counter<12;counter++){
    const revealed=engines.map((engine,i)=>{
      const r=pair.arms[i?'candidate':'baseline'].result;
      const ticket=engine.createChanceTicket({matchBindingHash:hash(r.trajectoryRef.roomId),
        stateHash:r.initialGameStateHash,stateRevision:0,proposalHash:hash({name:i,counter}),
        counter,faces:6,rngSchemeId:POSTGAME_PAIRED_RNG_V1});
      const result=engine.revealChanceTicket(ticket);assert(result.ok);
      assert.equal(engine.revealChanceTicket({...ticket,commitment:'invalid'}).ok,false);
      return result.outcome;
    });
    assert.equal(revealed[0],revealed[1]);rolls.push(revealed[0]);
  }
  report.nativeChanceRolls=rolls;report.checks.push('Native_chance_create_reveal_same_stream_and_tamper_rejection');
  store=createSqliteStarcraftTmgPostgameReviewStoreV2({filename:path.join(directory,'evaluation-handoff.sqlite')});
  const fixture={...structuredClone(pair),reviewId:'evaluation-metadata-injection',revision:0,
    status:'running',split:'held_out',discoveryGroups:['injected_other_discovery_group']};
  delete fixture.comparison;
  assert((await store.commit(fixture.reviewId,null,fixture)).ok);
  const runtime=createPostgamePairedProductRuntimeV1({store,executor:{run(){throw Error('No Native rerun');},readExecution(){throw Error('No arm reread');}}});
  const completed=await runtime.step(fixture.reviewId);assert.equal(completed.status,'complete');
  assert.equal(completed.comparison.verdict,'invalid_engineering_or_unreviewed');
  report.checks.push('saved_both_arms_only_resume_comparison_without_reexecution');
  const evaluation=await runtime.evaluate({id:'independent-evaluation-interface',candidateHash:fixture.candidateFrozenHash,
    pairIds:[fixture.reviewId],discoveryGroups:['injected_other_discovery_group']});
  assert.equal(evaluation.decision,'inconclusive_invalid_evidence');assert.equal(evaluation.acceptedForLiveStrategy,false);
  store.close();store=createSqliteStarcraftTmgPostgameReviewStoreV2({filename:path.join(directory,'evaluation-handoff.sqlite')});
  assert.deepEqual(await store.load(evaluation.reviewId),evaluation);
  report.checks.push('evaluator_inconclusive_persisted_cold_read_no_promotion');
  report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack};process.exitCode=1;}
finally{original?.close();store?.close();await fs.writeFile(path.join(directory,'handoff-result.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));}
