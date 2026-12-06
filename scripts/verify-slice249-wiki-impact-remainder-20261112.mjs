import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';
import {hash} from '../packages/skill-production/common.mjs';
import {createSqliteStarcraftTmgPostgameReviewStoreV2 as open} from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import {createPostgameLearningProductV1} from '../packages/strategy-skills/postgame-learning-product-v1.mjs';
import {createPostgameLearningAssetServiceV1} from '../packages/strategy-skills/postgame-learning-assets-v1.mjs';
import {materializePostgameResearchReadsV1} from '../packages/strategy-skills/postgame-research-artifacts-v1.mjs';
const out=path.resolve(process.argv[2])+'/wiki-product',report={status:'running',checks:[],realModelCalls:0,nativeActions:0,replayedPassedChecks:0};
let store=open({filename:out+'/review.sqlite'});
try{
 const parent=await store.load('autonomous-wiki-study');assert.equal(parent.phase,'selection');const candidate=parent.candidate;
 const comparison={windowComplete:false,deltas:{score:0,supply:0,livingModels:0,livingUnits:0},comparisonScope:{kind:'injected_boundary_only'}};
 const pair={reviewId:'injected-pair',revision:0,updatedAt:new Date().toISOString(),schemaVersion:'postgame_paired_product_v1',status:'complete',split:'held_out',candidateFrozenHash:hash(candidate),source:{ancestryGroup:'engineering-only'},comparison};
 const evaluation={reviewId:'injected-evaluation',revision:0,updatedAt:new Date().toISOString(),schemaVersion:'postgame_independent_evaluation_v1',candidateHash:pair.candidateFrozenHash,pairIds:[pair.reviewId],outcomes:[{pairId:pair.reviewId,group:pair.source.ancestryGroup,...comparison}],decision:'inconclusive_invalid_evidence',evaluationHash:'engineering-boundary',aggregation:{gain:null},statisticalClaim:'none_engineering_injection'};
 assert((await store.commit(pair.reviewId,null,pair)).ok);assert((await store.commit(evaluation.reviewId,null,evaluation)).ok);
 const forbidden=async()=>{throw Error('PASSED_STAGE_MUST_NOT_RERUN')};
 const make=()=>createPostgameLearningProductV1({store,definitions:{read:forbidden},methods:{advance:forbidden},evaluationMatrix:{create:forbidden,step:forbidden}});
 const final=await make().advance(parent.reviewId);assert.equal(final.status,'complete');assert.equal(final.history[0].decision,'retain_baseline');assert(!JSON.stringify(final.currentBySeat.player1).includes('AUTONOMOUS_HANDOFF_ONLY'));
 const wiki=await createPostgameLearningAssetServiceV1({store}).readWiki({wikiId:candidate.wikiRef.wikiId,scope:candidate.scope});
 assert.equal(wiki.impacts.length,1);assert.equal(wiki.impacts[0].feedback.decision,'inconclusive_invalid_evidence');assert(wiki.impacts[0].changes.some(c=>c.edits.some(e=>JSON.stringify(e.after).includes('AUTONOMOUS_HANDOFF_ONLY'))));
 report.checks.push('Actual outer selection retains baseline; Wiki retains rejected full patch and measured feedback');
 const q=parent.definition.learningContext.wholeGames[0].toolEvidence.find(q=>q.root);
 await assert.rejects(materializePostgameResearchReadsV1({kind:'read',results:[{handle:q.handle,body:{artifactRef:{...q.artifactRef,sha256:'wrong'}}}],newPages:[]}),/ARTIFACT_CHANGED/);
 store.close();store=open({filename:out+'/review.sqlite'});assert.deepEqual(await make().advance(parent.reviewId),final);
 assert.equal((await createPostgameLearningAssetServiceV1({store}).readWiki({wikiId:candidate.wikiRef.wikiId,scope:candidate.scope})).impacts.length,1);
 report.checks.push('Changed query refused; completed cold return neither reruns stages nor duplicates impact');report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack};process.exitCode=1}
finally{store.close();await fs.writeFile(out+'/remainder-result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report))}
