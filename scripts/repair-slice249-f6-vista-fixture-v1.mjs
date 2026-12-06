import fs from 'node:fs/promises';import assert from 'node:assert/strict';
import {hash} from '../packages/skill-production/common.mjs';
import {assertPostgameLearningSourcePartitionV1} from '../packages/strategy-skills/postgame-learning-source-partition-v1.mjs';
import {createSqliteStarcraftTmgPostgameReviewStoreV2 as open} from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
const out=process.argv[2],id='f6-four-RH',store=open({filename:out+'/review.sqlite'});
try{
const r=await store.load(id),child=id+':round:0:player1:vista',op=await store.load(child+':handoff');
assert.equal(r.stageIndex,3);assert.equal(r.round,0);assert.equal(r.revision,3);assert.equal(await store.load(child),null);assert.equal(op.status,'prepared');assert.equal(op.revision,0);assert(!op.result);
const original=JSON.parse(await fs.readFile('build/ticket-23-slice-249-skillopt-integrated-engineering-v1/input.json','utf8'));
const developmentSource=original.cases[0].source,validationSource=original.cases[1].source;
assert.notEqual(developmentSource.ancestryGroup,validationSource.ancestryGroup);
const definition=structuredClone(r.definition);
for(const seat of ['player1','player2']){const v=definition.training[seat].vista;assert.equal(v.development[0].ancestryGroup,validationSource.ancestryGroup);v.development[0].ancestryGroup=developmentSource.ancestryGroup;}
for(const stage of r.stages)assert.equal(hash(definition.training[stage.seat][stage.stage]),hash(r.definition.training[stage.seat][stage.stage]));
const request={...op.request,configuration:definition.training.player1.vista};
const at=new Date().toISOString(),n={...r,definition,inputHash:hash({definition,route:r.route}),sourcePartition:assertPostgameLearningSourcePartitionV1(definition,['wiki','skillopt','memento2','vista']),revision:r.revision+1,updatedAt:at};
const nextOp={...op,request,requestHash:hash(request),revision:op.revision+1,updatedAt:at};
await fs.writeFile(out+'/fixture-before-vista-repair.json',JSON.stringify({parent:r,handoff:op}),{flag:'wx'});
await fs.writeFile(out+'/failure-vista-isolation.json',await fs.readFile(out+'/result.json'),{flag:'wx'});
assert((await store.commit(op.reviewId,op.revision,nextOp)).ok);assert((await store.commit(id,r.revision,n)).ok);
assert.equal(hash(n.candidate),hash(r.candidate));assert.equal(hash(n.stages),hash(r.stages));
await fs.writeFile(out+'/fixture-repair.json',JSON.stringify({status:'passed',purpose:'isolated engineering fixture correction, NOT a production resume migration',at,childNeverStarted:true,completedStagesUnchanged:3,originalParentRevision:r.revision,newParentRevision:n.revision,developmentSource,validationSource,checks:['only unstarted VISTA configuration changed','original parent and handoff preserved','completed candidate and evidence unchanged']},null,2));
const report=JSON.parse(await fs.readFile(out+'/result.json','utf8'));report.previousFailureFile='failure-vista-isolation.json';delete report.error;report.status='running';await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
console.log(JSON.stringify({status:'passed',preservedStages:3,next:'vista',modelCalls:0,nativeActions:0}));
}finally{store.close();}
