import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createSqliteStarcraftTmgPostgameReviewStoreV2 as open} from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import {createVistaEvolutionRuntimeV1 as runtime} from '../packages/strategy-skills/vista-evolution-runtime-v1.mjs';
import {createPostgameEvaluationMatrixV1} from '../packages/strategy-skills/postgame-evaluation-matrix-v1.mjs';
import {createVistaProductDevelopmentPortV1} from '../packages/strategy-skills/vista-product-development-port-v1.mjs';
import {compileVistaPolicyProgramV1,createVistaPlannerPolicyPortV1} from '../packages/strategy-skills/vista-planner-policy-v1.mjs';
const [source,out,actualInputFile]=process.argv.slice(2);
await fs.mkdir(out,{recursive:true});
const report=await fs.readFile(out+'/result.json','utf8').then(JSON.parse).catch(()=>({status:'running',checks:[],newNativeActions:0,realModelCalls:0}));
if(report.status==='passed')throw Error('PASSED_GATE_MUST_NOT_RERUN');
const db=new DatabaseSync(source+'/review.sqlite',{readOnly:true});
const rows=db.prepare('SELECT * FROM sc_postgame_review_v2').all();db.close();
const done=JSON.parse(rows.find(r=>r.review_id==='vista-product').record_json);
const fail=async()=>{throw Error('PAID_OR_NATIVE_REPLAY_FORBIDDEN');};
const save=()=>fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
function insert(filename,records){const store=open({filename});store.close();const d=new DatabaseSync(filename);const statement=d.prepare('INSERT INTO sc_postgame_review_v2 VALUES(?,?,?,?)');for(const r of records)statement.run(r.reviewId,r.revision,JSON.stringify(r),r.updatedAt);d.close();}
function initial(){return {...structuredClone(done),revision:0,status:'developing',round:0,versions:[structuredClone(done.versions[0])],pending:null,pendingVersionId:null,delivered:[],events:[]};}
async function check(name,fn){if(report.checks.includes(name))return;await fn();report.checks.push(name);await save();}
try{
 for(const kind of ['read','explore'])await check(kind+'_result_saved_parent_crash_cold_successor',async()=>{
  const filename=path.join(out,kind+'.sqlite'),base=initial();
  if(kind==='explore'){base.delivered=[structuredClone(done.delivered[0])];base.events=[{kind:'read',operationId:done.delivered[0].operationId}];}
  insert(filename,[base]);let store=open({filename}),calls=0,operations=0,crashed=false;
  const delivered=done.delivered.find(d=>d.kind===kind);
  const wrapped={load:id=>store.load(id),commit:async(id,rev,next)=>{
   if(!crashed&&id===base.reviewId&&next.delivered.length>base.delivered.length){crashed=true;return {ok:false};}
   return store.commit(id,rev,next);
  }};
  const agent={send:async()=>{calls++;return {[kind]:structuredClone(delivered.semantic)};}};
  const port={[kind]:async()=>{operations++;return structuredClone(delivered.result);}};
  await assert.rejects(runtime({store:wrapped,metaPort:agent,developmentPort:port,evaluationMatrix:{}}).advance(base.reviewId),/VISTA_COMMIT_CONFLICT/);
  const stopped=await store.load(base.reviewId),op=await store.load(stopped.pending);
  assert(op.operationResult);assert.equal(calls,1);assert.equal(operations,1);store.close();
  store=open({filename});const recovered=await runtime({store,metaPort:{send:fail},developmentPort:{read:fail,explore:fail},evaluationMatrix:{}}).advance(base.reviewId);
  assert.equal(recovered.pending,null);assert.equal(recovered.delivered.at(-1).kind,kind);assert.deepEqual(recovered.delivered.at(-1).result,delivered.result);store.close();
 });
 await check('invalid_selection_returns_only_current_operation_and_stops_after_three',async()=>{
  const filename=path.join(out,'semantic.sqlite'),base={...initial(),delivered:structuredClone(done.delivered),events:structuredClone(done.events.filter(e=>['read','explore'].includes(e.kind)))};
  insert(filename,[base]);const store=open({filename});let sends=0,observed;
  const engine=runtime({store,developmentPort:{read:fail,explore:fail},evaluationMatrix:{},metaPort:{send:async request=>{sends++;observed=request;return sends===1?{read:{handle:'hidden-evaluation-scene'}}:{retain:{reason:'保留已有证据和策略，不继续当前比较。'}};}}});
  const corrected=await engine.advance(base.reviewId);assert.equal(corrected.lastSemanticCorrection.code,'VISTA_HIDDEN_SOURCE_FORBIDDEN');assert.equal(corrected.pending,null);assert.deepEqual(corrected.delivered,base.delivered);
  const retained=await engine.advance(base.reviewId);assert.equal(retained.status,'complete');assert.equal(observed.correction.code,'VISTA_HIDDEN_SOURCE_FORBIDDEN');assert.equal(sends,2);store.close();
  const f2=path.join(out,'semantic-limit.sqlite');insert(f2,[initial()]);const s2=open({filename:f2});let badCalls=0;
  const bad=runtime({store:s2,developmentPort:{read:fail},evaluationMatrix:{},metaPort:{send:async()=>{badCalls++;return {read:{handle:'hidden'}};}}});
  for(let i=0;i<3;i++)await bad.advance(base.reviewId);
  assert.equal((await bad.advance(base.reviewId)).status,'needs_attention');assert.equal(badCalls,3);s2.close();
 });
 await check('completed_matrix_parent_crash_no_replay',async()=>{
  const filename=path.join(out,'evaluation.sqlite');const base={...structuredClone(done),revision:0,status:'evaluating',round:0,pending:null,pendingVersionId:done.versions[1].id,events:done.events.filter(e=>!['formal_evaluation','retain'].includes(e.kind))};
  base.versions[1].decision='frozen_pending_evaluation';delete base.versions[1].evaluationId;
  const records=rows.filter(r=>r.review_id.startsWith('vista-product:evaluation:0')).map(r=>JSON.parse(r.record_json));insert(filename,[base,...records]);
  let store=open({filename}),crashed=false;
  const wrapped={load:id=>store.load(id),commit:async(id,rev,next)=>{if(id===base.reviewId&&!crashed){crashed=true;return {ok:false};}return store.commit(id,rev,next);}};
  await assert.rejects(runtime({store:wrapped,metaPort:{send:fail},developmentPort:{},evaluationMatrix:createPostgameEvaluationMatrixV1({store:wrapped,executor:{run:fail}})}).advance(base.reviewId),/VISTA_COMMIT_CONFLICT/);store.close();
  store=open({filename});const recovered=await runtime({store,metaPort:{send:fail},developmentPort:{},evaluationMatrix:createPostgameEvaluationMatrixV1({store,executor:{run:fail}})}).advance(base.reviewId);
  assert.equal(recovered.round,1);assert.equal(recovered.versions[1].decision,'rejected_retained');assert.equal(recovered.incumbentId,base.incumbentId);store.close();
 });
 await check('unknown_provider_send_does_not_resend',async()=>{
  const filename=path.join(out,'unknown.sqlite'),base={...initial(),pending:'unknown-op'};
  insert(filename,[base,{reviewId:'unknown-op',revision:0,status:'sending',updatedAt:base.updatedAt}]);const store=open({filename});
  await assert.rejects(runtime({store,metaPort:{send:fail},developmentPort:{},evaluationMatrix:{}}).advance(base.reviewId),/VISTA_PROVIDER_OUTCOME_UNKNOWN/);assert.equal((await store.load('unknown-op')).status,'sending');store.close();
 });
 await check('canonical_marker_projection_and_host_source_binding',async()=>{
  const input=JSON.parse(await fs.readFile(actualInputFile));
  const program=compileVistaPolicyProgramV1({instructions:'工程标记绑定检查',memory:'',skillOrder:[],beforePlanning:[{operation:'read_relationships',subject:'own_on_field',target:'mission_markers',intent:'目标点关系'}]});
  assert.throws(()=>compileVistaPolicyProgramV1({instructions:'',memory:'',skillOrder:[],beforePlanning:[{operation:'read_relationships',subject:'active_unit',target:'mission_markers',intent:'unsupported selector'}]}),/RELATIONSHIP_PROGRAM_INVALID/);
  const expected=input.spatialObservation.markers.filter(m=>m.kind==='mission_marker').map(m=>m.objectId);assert(expected.length>0);
  const store=open({filename:path.join(out,'policy.sqlite')});let query;
  const result=await createVistaPlannerPolicyPortV1({store,program,scope:input.scope,spatialQueryPort:{query:async request=>{query=request;return {queryReceiptHash:'engineering-receipt',status:'unknown',reason:'binding-test-only'};}}}).prepare({input,stage:'planning',choiceKey:'marker-binding'});
  assert.deepEqual(query.request.arguments.targetIds,expected);assert.equal(result.context.observations[0].result.status,'unknown');store.close();
  const dev=createVistaProductDevelopmentPortV1({sources:{scene:{ownerSeat:'player1',ancestryGroup:'development'}},readHistory:async()=>({sourceHandle:'wrong',ownerSeat:'player2',kind:'formal_evaluation',formalEvaluation:true}),executor:{},readExecutionEvidence:fail});
  const record=await dev.read({source:{handle:'scene',ancestryGroup:'development'},ownerSeat:'player1'});assert.equal(record.ownerSeat,'player1');assert.equal(record.sourceHandle,'scene');assert.equal(record.kind,'historical_diagnostic');assert.equal(record.formalEvaluation,false);
 });
 report.status='passed';delete report.error;
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
await save();console.log(JSON.stringify(report));
