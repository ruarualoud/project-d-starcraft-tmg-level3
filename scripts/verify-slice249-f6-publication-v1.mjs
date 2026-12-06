import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createSqliteStarcraftTmgPostgameReviewStoreV2 as open} from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import {createStarcraftTmgOnlineStrategySkillRegistryV1 as registry} from '../packages/strategy-skills/online-strategy-skill-registry-v1.mjs';
import {createSlice249LearningProductHostV1} from './support/slice249-learning-product-host-v1.mjs';
const out=path.resolve(process.argv[2]);await fs.mkdir(out,{recursive:true});const prior=await fs.readFile(out+'/result.json','utf8').then(JSON.parse).catch(()=>null);assert(prior?.status!=='passed');
let store,host;const report={status:'running',checks:[],realModelCalls:0,nativeActions:0};
try{
 const source=JSON.parse(await fs.readFile('build/ticket-23-slice-249-wiki-positive-selection-v1/selection.json'));store=open({filename:out+'/publication.sqlite'});
 if(!await store.load(source.reviewId))assert((await store.commit(source.reviewId,null,source)).ok);let r=registry({sourceBinding:source.bundle.entries[0].skill.sourceBinding,learningStore:store});
 const published=await r.registerLearningSelection({selectionId:source.reviewId,scope:source.scope});
 assert.deepEqual(await r.readLearningBundle({publicationId:published.reviewId,scope:source.scope,purpose:'isolated_next_match'}),source.bundle);
 assert.equal(r.state().runtimeRevision,0);assert.equal(r.state().activeCount,0);
 await assert.rejects(r.readLearningBundle({publicationId:published.reviewId,scope:{...source.scope,ownerSeat:'player2'},purpose:'isolated_next_match'}),/SCOPE/);
 await assert.rejects(r.readLearningBundle({publicationId:published.reviewId,scope:source.scope,purpose:'live'}),/NOT_QUALIFIED/);
 report.checks.push('actual positive selection published as complete Wiki/Skill/memory bundle; cross-seat/live rejected, accepted live map unchanged');
 store.close();store=open({filename:out+'/publication.sqlite'});r=registry({sourceBinding:source.bundle.entries[0].skill.sourceBinding,learningStore:store});
 assert.deepEqual(await r.readLearningBundle({publicationId:published.reviewId,scope:source.scope,purpose:'isolated_next_match'}),source.bundle);
 report.checks.push('cold Registry reads identical full bundle');store.close();store=null;
 // Only the completed coordinator and its selected record are copied, never an old room database.
 const from=open({filename:'build/ticket-23-slice-249-f6-four-routes-v1/RW/review.sqlite',readOnly:true}),run=await from.load('f6-four-RW'),selected=await from.load(run.selectionBySeat.player1);from.close();
 store=open({filename:out+'/host/learning.sqlite'});store.close();store=null;
 const db=new DatabaseSync(out+'/host/learning.sqlite');for(const r of [run,selected])db.prepare('INSERT INTO sc_postgame_review_v2 (review_id,revision,record_json,updated_at) VALUES (?,?,?,?)').run(r.reviewId,r.revision,JSON.stringify(r),r.updatedAt);db.close();
 host=await createSlice249LearningProductHostV1({directory:out+'/host',fixtureRoot:process.cwd(),registeredDefinitions:[run.definition],bindingsBySeat:{},credentialIngress:async()=>{throw Error('MUST_NOT_CALL')},authorize:async()=>true});
 assert.deepEqual(await host.product.selected({id:run.reviewId,route:'RW',seat:'player1'}),run.currentBySeat.player1);
 report.checks.push('formal Host selected entry -> existing Registry -> durable whole publication, no model or evaluator replay');report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack};process.exitCode=1;}
finally{store?.close();await host?.close();await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));}
