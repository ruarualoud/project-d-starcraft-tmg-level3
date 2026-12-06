import fs from 'node:fs/promises';
import {constants} from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createSqliteStarcraftTmgPostgameReviewStoreV2} from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import {createPostgameProductBranchExecutorV1} from '../packages/strategy-skills/postgame-product-branch-executor-v1.mjs';
import {createSlice249ProductBranchFactoryV1} from './support/slice249-product-branch-factory-v1.mjs';
import {resolveOfficialDevelopmentTrancheFixtureRootV1} from './support/official-development-tranche-source-lock-fixture-v1.mjs';
const directory=path.resolve(process.argv[2]);
const out=path.join(directory,'native-commit-recovery');await fs.mkdir(out,{recursive:true});
const report={modelCalls:0,nativeActionsReplayed:0,injection:'comparison ledger interrupted after actual Native commit',checks:[]};
let store,source;
try{
  source=createSqliteStarcraftTmgPostgameReviewStoreV2({filename:path.join(directory,'review.sqlite')});
  const prior=await source.load('product-pair:baseline');assert.equal(prior.result.actualActions,1);
  const id=hash(prior.reviewId).slice(0,20);
  await fs.cp(path.join(directory,'branches',id),path.join(out,'branches',id),{
    recursive:true,mode:constants.COPYFILE_FICLONE,errorOnExist:true,force:false});
  store=createSqliteStarcraftTmgPostgameReviewStoreV2({filename:path.join(out,'review.sqlite')});
  const {result,...interrupted}=prior;interrupted.revision=0;interrupted.status='running';
  assert((await store.commit(prior.reviewId,null,interrupted)).ok);
  let requests=0,boundaries=0;
  const openBranch=createSlice249ProductBranchFactoryV1({outputRoot:path.join(out,'branches'),
    fixtureRoot:await resolveOfficialDevelopmentTrancheFixtureRootV1({root:process.cwd()}),
    decisionPortFactory:async()=>({decide(){requests++;throw Error('Committed action must not ask again');}}),
    onBoundary(){boundaries++;throw Error('Committed action must not run again');}});
  const executor=createPostgameProductBranchExecutorV1({store,openBranch});
  assert.equal((await executor.readExecution({executionKey:prior.reviewId})).status,'resumable');
  const recovered=await executor.run(prior.input);
  assert.equal(recovered.actualActions,1);assert.equal(recovered.replayMatchesCurrent,true);
  assert.deepEqual(recovered.metrics,result.metrics);assert.equal(recovered.initialContextHash,result.initialContextHash);
  assert.equal(recovered.sourceUnchanged,true);assert.equal(requests,0);assert.equal(boundaries,0);
  report.checks.push('same_product_cold_attach_reads_committed_revision_without_model_or_action',
    'preserved_roster_plan_and_metrics_replay_source_unchanged');
  report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack};process.exitCode=1;}
finally{source?.close();store?.close();await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));}
