import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';import {DatabaseSync} from 'node:sqlite';import {gzipSync,gunzipSync} from 'node:zlib';
import {hash} from '../packages/skill-production/common.mjs';
import {createSqliteStarcraftTmgPostgameReviewStoreV2 as open} from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import {createPostgameLearningMethodsV1 as methods} from '../packages/strategy-skills/postgame-learning-methods-v1.mjs';
import {createVistaEvolutionRuntimeV1 as vista} from '../packages/strategy-skills/vista-evolution-runtime-v1.mjs';
import {createPostgameEvaluationMatrixV1 as matrix} from '../packages/strategy-skills/postgame-evaluation-matrix-v1.mjs';
import {compileVistaPolicyProgramV1 as compile} from '../packages/strategy-skills/vista-planner-policy-v1.mjs';
import {assessPostgameStrategyCoverageV1 as coverage,assertPostgameOpportunityV1 as valid} from '../packages/strategy-skills/postgame-strategy-coverage-v1.mjs';
const root=path.resolve(process.argv[2]),mode=process.argv[3],out=root+'/vista-evaluation-coverage';await fs.mkdir(out,{recursive:true});
const report={status:'running',checks:[],realModelCalls:0,nativeActions:0,qualification:'Injected saved-candidate boundary; actual methods, matrix, persistence and coverage only. Prior Native/prompt-delivery gates reused.'};
if(await fs.readFile(out+'/'+mode+'.json','utf8').then(JSON.parse).then(r=>['passed','reproduced'].includes(r.status)).catch(()=>false))throw Error('PASSED_GATE_NOT_REPEATED');
let db,store;function reopen(rows=[]){db=new DatabaseSync(':memory:');store=open({database:db});for(const r of rows)db.prepare('INSERT INTO sc_postgame_review_v2 VALUES (?,?,?,?)').run(r.review_id,r.revision,r.record_json,r.updated_at)}
const forbidden=async()=>{throw Error('NO_PROVIDER_OR_NATIVE_ALLOWED')};
try{reopen();const def=JSON.parse(await fs.readFile(root+'/registered/definition-daelaam-RMV.json','utf8'));
const id='vista-coverage-engineering-v1',scope={experimentId:id,route:'RMV',ownerSeat:'player1'},cfg=def.training.player1.vista;
const request={id,stage:'vista',scope,baselineBundle:def.baselines.player1,opponentBundle:def.baselines.player2,configuration:cfg};
const evaluation={...cfg.evaluation,subjectSeat:'player1',opponentBundle:request.opponentBundle,controls:{...cfg.evaluation.controls,learningScope:scope,opponentSelectionRef:null}};
const empty=compile({instructions:'',memory:'',skillOrder:[],beforePlanning:[]});
const runtime=vista({store,metaPort:{send:forbidden},developmentPort:{read:forbidden},evaluationMatrix:{create:forbidden,step:forbidden}});
let r=await runtime.start({id,ownerSeat:'player1',baselineBundle:request.baselineBundle,baselineProgram:empty,development:cfg.development,evaluation,roundLimit:cfg.roundLimit});
const program=compile({instructions:'工程传递标记，不是真实策略。',memory:'仅验证覆盖绑定，无策略效果声明。',skillOrder:[],beforePlanning:[]});
const {hash:oldHash,...body}=structuredClone(r.versions[0].bundle),changed={...body,vistaProgram:program},bundle=oldHash?{...changed,hash:hash(changed)}:changed;
const candidate={id:id+':injected-saved-candidate',parents:[r.incumbentId],program,bundle,decision:'frozen_pending_evaluation',reason:'Explicit injected candidate for concrete missing-coverage bug'};
assert((await store.commit(id,r.revision,{...r,revision:r.revision+1,status:'evaluating',pendingVersionId:candidate.id,versions:[...r.versions,candidate]})).ok);
const make=()=>{const m=matrix({store,executor:{run:forbidden,readExecution:forbidden}});return methods({store,directory:out+'/unused',evaluationMatrix:{create:m.create,step:m.read},vistaMetaFactory:async()=>({send:forbidden}),vistaDevelopmentFactory:async()=>({read:forbidden})})};
const result=await make().advance(request),mid=id+':evaluation:0',m=await store.load(mid);assert.equal(result.status,'running');
if(mode==='red'){assert.equal(m.input.opportunity,undefined);assert.equal(coverage(m.input.opportunity,{},{}).status,'unregistered');report.status='reproduced';report.defect='VISTA methods -> actual matrix lacks opportunity; valid candidate can never count as supported.';}
else{
 const scope=m.input.opportunity;assert.equal(scope.decisionScope,'all_planner_choices_v1');assert.equal(scope.requiredCandidateEvidence.programHash,program.programHash);valid(scope,bundle);
 for(const key of ['cases','seeds','repetitions','controls','horizon','criterion','purpose'])assert.deepEqual(m.input[key],evaluation[key]);
 const before=JSON.stringify(m.input);await fs.writeFile(out+'/boundary.json.gz',gzipSync(JSON.stringify(db.prepare('SELECT * FROM sc_postgame_review_v2').all())));db.close();reopen(JSON.parse(gunzipSync(await fs.readFile(out+'/boundary.json.gz'))));
 assert.equal((await make().advance(request)).status,'running');assert.equal(JSON.stringify((await store.load(mid)).input),before);report.checks.push('Actual method -> matrix candidate binding -> parent running; cold resume identical, frozen cases/seeds/metric/horizon unchanged');
 const exposure={seat:'player1',stateHash:'injected-exposure',phase:'movement',options:[{actionType:'pass'}],programHash:program.programHash};
 const a={subjectSeat:'player1',decisionExposures:[{...exposure,programHash:null}]},b={subjectSeat:'player1',decisionExposures:[exposure]};
 assert.equal(coverage(scope,a,b).status,'covered');assert.equal(coverage(scope,a,a).status,'not_covered');assert.equal(coverage(scope,a,{subjectSeat:'player1',decisionExposures:[{...exposure,options:[]}]}).status,'not_covered');
 const narrow={schemaVersion:'postgame_strategy_opportunity_v1',phases:['assault'],actionTypes:['run'],minimumDecisions:1,requiredCandidateEvidence:scope.requiredCandidateEvidence};valid(narrow,bundle);assert.equal(coverage(narrow,a,b).status,'not_covered');
 assert.throws(()=>valid({...scope,requiredCandidateEvidence:{kind:'skill_content'}},bundle),/POSTGAME_OPPORTUNITY/);
 report.checks.push('Actual program delivery required; no available choice or absent program fails; old narrow action scope unchanged; broad scope cannot hide missing Skill delivery');
 // Existing unregistered matrix is immutable and remains execution-only after upgrade.
 const old=await store.load(mid),legacyInput=structuredClone(old.input);delete legacyInput.opportunity;
 assert((await store.commit(mid,old.revision,{...old,revision:old.revision+1,input:legacyInput,inputHash:hash(legacyInput)})).ok);
 await make().advance(request);assert.equal((await store.load(mid)).input.opportunity,undefined);report.checks.push('Explicit legacy-matrix injection stays unregistered; no retroactive selection or identity rewrite');report.status='passed';
}
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack};process.exitCode=1}finally{db?.close();await fs.writeFile(out+'/'+mode+'.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));}
