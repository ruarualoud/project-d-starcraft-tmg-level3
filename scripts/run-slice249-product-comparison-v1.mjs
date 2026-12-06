import fs from 'node:fs/promises';
import path from 'node:path';
import {createSqliteStarcraftTmgPostgameReviewStoreV2} from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import {createPostgamePairedProductRuntimeV1} from '../packages/strategy-skills/postgame-paired-product-runtime-v1.mjs';
import {createPostgameProductBranchExecutorV1} from '../packages/strategy-skills/postgame-product-branch-executor-v1.mjs';
import {createPostgameLearningAssetServiceV1} from '../packages/strategy-skills/postgame-learning-assets-v1.mjs';
import {createPostgameEvaluationBundleServiceV1,assertPostgameEvaluationBundleV1} from '../packages/strategy-skills/postgame-evaluation-bundle-v1.mjs';
import {createPostgameVersionSelectionV1} from '../packages/strategy-skills/postgame-version-selection-v1.mjs';
import {createPostgameEvaluationMatrixV1} from '../packages/strategy-skills/postgame-evaluation-matrix-v1.mjs';
import {createSlice249ProductBranchFactoryV1} from './support/slice249-product-branch-factory-v1.mjs';
import {resolveOfficialDevelopmentTrancheFixtureRootV1} from './support/official-development-tranche-source-lock-fixture-v1.mjs';

// Trusted local Host entry. This command does not generate a new candidate,
// choose a winner with an LLM, or publish anything to live play.
const [configFile,outDirectory,operation='prepare']=process.argv.slice(2);
if(!configFile||!outDirectory||!['prepare','run-live','status','evaluate','select','rollback',
  'matrix-prepare','matrix-run-live','matrix-status','matrix-evaluate'].includes(operation))
  throw Error('Usage: node scripts/run-slice249-product-comparison-v1.mjs config.json outputDir prepare|run-live|status|evaluate|select|rollback|matrix-prepare|matrix-run-live|matrix-status|matrix-evaluate');
const config=JSON.parse(await fs.readFile(path.resolve(configFile),'utf8'));
const out=path.resolve(outDirectory);await fs.mkdir(out,{recursive:true,mode:0o700});
const store=createSqliteStarcraftTmgPostgameReviewStoreV2({filename:path.join(out,'review.sqlite')});
let sourceAssets;
try{
  if(config.versionSelection && ['prepare','run-live','matrix-prepare','matrix-run-live'].includes(operation)){
    if(config.learningAsset)throw Error('POSTGAME_CONFIG_ASSET_SOURCE_CONFLICT');
    sourceAssets=createSqliteStarcraftTmgPostgameReviewStoreV2({filename:path.resolve(config.versionSelection.database),readOnly:true});
    const selected=await createPostgameVersionSelectionV1({store:sourceAssets}).read(config.versionSelection);
    if(config.subjectSeat!==selected.scope.ownerSeat)throw Error('POSTGAME_SELECTION_SCOPE_INVALID');
    if(config.bundles.candidate)throw Error('POSTGAME_CONFIG_CANDIDATE_CONFLICT');
    config.bundles={...config.bundles,candidate:selected.bundle};
  }
  if(config.learningAsset && ['prepare','run-live','matrix-prepare','matrix-run-live'].includes(operation)){
    sourceAssets=createSqliteStarcraftTmgPostgameReviewStoreV2({
      filename:path.resolve(config.learningAsset.database),readOnly:true});
    const service=createPostgameEvaluationBundleServiceV1({store,
      assets:createPostgameLearningAssetServiceV1({store:sourceAssets})});
    const prepared=await service.prepare({assetId:config.learningAsset.assetId,
      scope:config.learningAsset.scope,baselineBundle:config.bundles?.baseline});
    assertPostgameEvaluationBundleV1(prepared.bundle,config.subjectSeat);
    if(config.bundles.candidate && config.bundles.candidate.hash!==prepared.bundle.hash)
      throw Error('POSTGAME_CONFIG_CANDIDATE_CONFLICT');
    config.bundles={...config.bundles,candidate:prepared.bundle};
  }
  const fixtureRoot=await resolveOfficialDevelopmentTrancheFixtureRootV1({root:process.cwd()});
  const openBranch=createSlice249ProductBranchFactoryV1({outputRoot:path.join(out,'branches'),fixtureRoot,
    onBoundary:async({directory,current,result})=>{
      // Small progress index; full Native journal and Provider artifacts remain
      // in their native durable stores, not recopied after every action.
      await fs.writeFile(path.join(directory,'progress.json'),JSON.stringify({
        observedAt:new Date().toISOString(),stateRevision:current.stateRevision,
        round:current.state.round,phase:current.state.phase,status:result.status}));
    }});
  const executor=createPostgameProductBranchExecutorV1({store,openBranch});
  const runtime=createPostgamePairedProductRuntimeV1({store,executor});
  const matrix=createPostgameEvaluationMatrixV1({store,executor});
  let result;
  if(operation.startsWith('matrix-')){
    if(operation==='matrix-status')result=await matrix.read(config.id);
    else if(operation==='matrix-evaluate')result=await matrix.evaluate(config.id);
    else {
      result=await matrix.create(config);
      if(operation==='matrix-run-live')while(result.status!=='complete'){
        result=await matrix.step(config.id);
        await fs.writeFile(path.join(out,'status.json'),JSON.stringify(await matrix.publicView(config.id),null,2));
      }
    }
  }
  else if(operation==='select')result=await createPostgameVersionSelectionV1({store}).select(config);
  else if(operation==='rollback')result=await createPostgameVersionSelectionV1({store}).rollback(config);
  else if(operation==='evaluate')result=await runtime.evaluate(config);
  else if(operation==='status')result=await runtime.publicView(config.id);
  else{
    result=await runtime.create(config);
    if(operation==='run-live')while(result.status!=='complete'){
      result=await runtime.step(config.id);
      await fs.writeFile(path.join(out,'status.json'),JSON.stringify(await runtime.publicView(config.id),null,2));
    }
  }
  const assetOperation=['evaluate','select','rollback'].includes(operation);
  const visible=operation.startsWith('matrix-')?await matrix.publicView(config.id):assetOperation?result:await runtime.publicView(config.id);
  await fs.writeFile(path.join(out,assetOperation?operation+'.json':'status.json'),JSON.stringify(visible,null,2),{mode:0o600});
  console.log(JSON.stringify({id:result.reviewId,status:result.status||result.decision,
    comparison:visible.comparison||null,automaticPromotion:false,output:out}));
}catch(e){
  await fs.writeFile(path.join(out,'stop.json'),JSON.stringify({at:new Date().toISOString(),
    reason:e.code||e.message,automaticRetry:false,originalRoomWrites:0}));
  console.error(JSON.stringify({status:'stopped',reason:e.code||e.message,output:out}));process.exitCode=1;
}finally{sourceAssets?.close();store.close();}
