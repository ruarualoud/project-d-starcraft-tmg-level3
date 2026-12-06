import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import {hash} from '../packages/skill-production/common.mjs';
import {createSqliteStarcraftTmgPostgameReviewStoreV2 as open} from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import {createPostgameLearningProductV1} from '../packages/strategy-skills/postgame-learning-product-v1.mjs';
import {createPostgameLearningMethodsV1} from '../packages/strategy-skills/postgame-learning-methods-v1.mjs';
import {createVistaProductDevelopmentPortV1} from '../packages/strategy-skills/vista-product-development-port-v1.mjs';
import {normalizeVistaOperationReplyV1} from '../packages/strategy-skills/vista-evolution-runtime-v1.mjs';
import {projectPostgameExecutionEvidenceV1} from '../packages/strategy-skills/postgame-observed-decision-v1.mjs';
const [root,out,mode]=process.argv.slice(2);await fs.mkdir(out,{recursive:true});
const report={status:'running',checks:[],realModelCalls:0,newNativeActions:0,metaInjections:0,sourceReads:0,executionResultInjections:0,
 scope:'Actual stopped parent/method/paid answer; real registered history; prior passed Native results injected only at execution port. No strategic effect claim.'};
let store;
try{
 const source=new DatabaseSync(root+'/RMV/host/learning.sqlite',{readOnly:true});
 const get=id=>JSON.parse(source.prepare('select record_json from sc_postgame_review_v2 where review_id=?').get(id).record_json);
 const id='three-goals-RMV-20261111-v1',vid=id+':round:0:player1:vista';
 const parent=get(id),vista=get(vid),op=get(vista.lastSemanticCorrection.operationId),handoff=get(vid+':handoff');source.close();
 assert.equal(vista.lastStop.code,'VISTA_ONE_OPERATION_REQUIRED');assert.equal(op.reply.operation.kind,'explore');
 await fs.writeFile(out+'/red.json',JSON.stringify({actualStop:vista.lastStop,previousFailures:vista.events,paidOperationId:op.reviewId,expected:'same selected explore and programme, Host packaging only'},null,2));
 store=open({filename:out+'/product.sqlite'});
 if(mode!=='continue'){
 const seed=new DatabaseSync(out+'/product.sqlite');
 for(const r of [parent,vista,op,handoff])seed.prepare('insert into sc_postgame_review_v2 values(?,?,?,?)').run(r.reviewId,r.revision,JSON.stringify(r),r.updatedAt);seed.close();
 }else {report.checks=JSON.parse(await fs.readFile(out+'/checkpoint.json','utf8')).checks;report.reusedEvidence='Original wrapper recovery and saved real-source dependency already passed.';}
 const oldDb=new DatabaseSync('build/ticket-23-slice-249-learning-utility-20261111/vista-product/review.sqlite',{readOnly:true});
 const fixtures=oldDb.prepare("select record_json from sc_postgame_review_v2 where json_extract(record_json,'$.result.windowComplete')=1").all().map(x=>JSON.parse(x.record_json));oldDb.close();assert.equal(fixtures.length,2);
 const make=()=>{
  const methods=createPostgameLearningMethodsV1({store,directory:out+'/methods',evaluationMatrix:{},
   vistaMetaFactory:async()=>({async send(request){report.metaInjections++;assert(request.delivered.some(d=>d.hostPrerequisite));if(!request.delivered.some(d=>d.kind==='explore')){assert.equal(request.correction.code,'VISTA_RELATIONSHIP_PROGRAM_INVALID');assert.deepEqual(request.programmeContract.properties.beforePlanning.items.oneOf[1].properties.target.enum,['enemy_on_field','mission_markers']);const value=structuredClone(op.reply.operation);delete value.kind;delete value.program.schemaVersion;value.program.beforePlanning[1]={operation:'read_relationships',subject:'own_on_field',target:'enemy_on_field',intent:'工程注入合法目标值，只验证合同'};return {explore:value};}return {retain:{reason:'工程注入只验证后继；这些替代回执不用于判断当前策略收益。'}};}}),
   vistaDevelopmentFactory:async request=>createVistaProductDevelopmentPortV1({sources:Object.fromEntries(Object.entries(request.configuration.sources).map(([k,v])=>[k,{...v,ownerSeat:request.scope.ownerSeat}])),
    readHistory:async s=>{report.sourceReads++;const bytes=await fs.readFile(s.history.file);assert.equal(createHash('sha256').update(bytes).digest('hex'),s.history.sha256);return {record:JSON.parse(bytes),sourceNote:'Real registered development history; read prerequisite only.'};},
    executor:{async run(input){report.executionResultInjections++;const r=fixtures.find(f=>f.reviewId.endsWith(input.executionKey.endsWith(':baseline')?':baseline':':candidate'));return {...structuredClone(r.result),executionKey:input.executionKey};}},
    readExecutionEvidence:async result=>projectPostgameExecutionEvidenceV1(fixtures.find(f=>f.reviewId.endsWith(result.executionKey.endsWith(':baseline')?':baseline':':candidate')))
   })});
  return createPostgameLearningProductV1({store,definitions:{read:async()=>parent.definition},methods,evaluationMatrix:{}});
 };
 let product=make(),r;
 if(mode!=='continue'){
 await product.resume(id);r=await product.advance(id);
 assert.equal(r.status,'running');assert.equal(report.metaInjections,0);assert.equal(report.sourceReads,1);assert.equal(report.executionResultInjections,0);
 const normalized=await store.load(op.reviewId);assert.deepEqual(normalized.reply,op.reply);
 assert.equal(normalized.compiledReply.explore.hypothesis,op.reply.operation.hypothesis);
 assert.equal(normalized.compiledReply.explore.program.instructions,op.reply.operation.program.instructions);
 assert.equal(normalized.compiledReply.explore.program.schemaVersion,undefined);
 const oldFailures=vista.events.filter(e=>e.kind==='semantic_rejection');
 assert.deepEqual((await store.load(vid)).events.filter(e=>e.kind==='semantic_rejection'),oldFailures);
 report.checks.push('Original outer product resumes paid semantic choice; Host compiles wrapper and reads exact chosen source; all failures/raw reply preserved.');
 await fs.writeFile(out+'/checkpoint.json',JSON.stringify({stage:'source_dependency_saved',checks:report.checks}));
 store.close();store=open({filename:out+'/product.sqlite'});product=make();
 }
 r=await product.advance(id);assert.equal(r.status,'running');assert.equal(report.sourceReads,mode==='continue'?0:1);assert.equal(report.metaInjections,1);assert.equal(report.executionResultInjections,2);
 report.checks.push('Cold resume consumes same paid operation; read is not repeated; real development adapter returns paired evidence.');
 r=await product.advance(id);assert.equal(r.stageIndex,2);assert.equal(r.pending,null);assert.equal(report.metaInjections,2);assert.equal(r.stages.at(-1).stage,'vista');
 report.checks.push('Next Meta receives source and both results; method completes and actual parent advances to stage 2.');
 store.close();store=open({filename:out+'/product.sqlite'});product=make();assert.equal((await product.read(id)).stageIndex,2);
 assert.throws(()=>normalizeVistaOperationReplyV1({read:{handle:'x'},operation:{kind:'retain',reason:'conflicting'}}),/VISTA_ONE_OPERATION_REQUIRED/);
 report.checks.push('Cold parent preserves successor; ambiguous simultaneous choices remain rejected.');report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack?.split('\n').slice(0,6)};process.exitCode=1;}
finally{store?.close();await fs.writeFile(out+(mode==='continue'?'/remaining-result.json':'/result.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));}
