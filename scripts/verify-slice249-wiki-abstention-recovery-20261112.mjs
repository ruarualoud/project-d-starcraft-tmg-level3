import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';import {DatabaseSync} from 'node:sqlite';
import {hash} from '../packages/skill-production/common.mjs';
import {createSqliteStarcraftTmgPostgameReviewStoreV2 as open} from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import {createPostgameLearningProductV1} from '../packages/strategy-skills/postgame-learning-product-v1.mjs';
import {createPostgameLearningMethodsV1} from '../packages/strategy-skills/postgame-learning-methods-v1.mjs';
const root=path.resolve(process.argv[2]),out=root+'/wiki-abstention-recovery';await fs.mkdir(out,{recursive:true});
const report={status:'running',checks:[],realModelCalls:0,nativeActions:0,replayedMaintenance:0,injectedProposals:0};
const original=open({filename:root+'/live/daelaam-RW/host/learning.sqlite',readOnly:true});
let db,store,overlay;
function reopen(){db=new DatabaseSync(out+'/overlay.sqlite');overlay=open({database:db});
 store={load:async id=>await overlay.load(id)||await original.load(id),commit:async(id,expected,next)=>{
  if(expected!==null&&!await overlay.load(id)){const r=await original.load(id);assert(r&&r.revision===expected);db.prepare('INSERT INTO sc_postgame_review_v2(review_id,revision,record_json,updated_at) VALUES (?,?,?,?)').run(id,r.revision,JSON.stringify(r),r.updatedAt)}
  return overlay.commit(id,expected,next);
 }};
}
try{
 reopen();const id='autonomous-daelaam-RW-20261112-v1',childId=id+':round:0:player1:wiki';
 const source=await original.load(childId),sourceHash=hash(source);assert.equal(source.wholeGameWikiCursor,5);
 const old=source.calls['wiki_navigation_'+(source.wikiNavigation.turn-1)];assert.equal(source.status,'paused_semantic_correction');assert.equal(old.request.dispositionReadiness.ready,false);assert.equal(old.result.decision,'retain');assert.equal(old.result.proposedChange,null);const oldFailures=source.wikiNavigation.correctionFailures;
 let afterSaved=true;
 const forbidden=async()=>{throw Error('NO_NEW_PROVIDER_OR_PASSED_WORK')};
 const reviewer={wiki:forbidden,readCall:forbidden,propose:forbidden};

 const make=()=>createPostgameLearningProductV1({store,definitions:{read:forbidden},methods:createPostgameLearningMethodsV1({store,directory:out+'/methods',wikiReviewerFactory:async()=>reviewer,wikiExperimentPort:{cloneCheckpoint:forbidden,executeArm:forbidden}}),evaluationMatrix:{create:forbidden,step:forbidden},hooks:{afterMethodSaved(){if(afterSaved){afterSaved=false;throw Error('INJECTED_SAVED_SUCCESSOR')}}}});
 await make().resume(id);let stopped=false;for(let i=0;i<8&&!stopped;i++){try{await make().advance(id)}catch(e){assert.equal(e.message,'INJECTED_SAVED_SUCCESSOR');stopped=true}}
 assert(stopped);assert.equal(report.injectedProposals,0);const changed=await store.load(childId);
 assert.equal(changed.wholeGameWikiCursor,5);assert.equal(changed.wikiNavigation.correctionFailures,oldFailures);assert(changed.wikiNavigation.abstentionRecovery.originalCountersRetained);assert.deepEqual(changed.wikiNavigation.abstentionRecovery.unreadKinds,['trajectory']);assert.equal(changed.calls.propose.result.skillPatches.length,0);for(const [k,v] of Object.entries(source.calls))if(k!=='propose')assert.deepEqual(changed.calls[k],v);
 report.checks.push('Exact saved explicit retain -> no candidate, unread scope preserved -> no new Provider -> saved child successor');
 db.close();reopen();const parent=await make().advance(id);assert.equal(parent.stageIndex,1);assert.equal(report.injectedProposals,0);assert.equal(hash(await original.load(childId)),sourceHash);
 report.checks.push('Cold parent consumes saved child without new request; original study and old billing unchanged');report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack};process.exitCode=1}
finally{db?.close();original.close();await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));}
