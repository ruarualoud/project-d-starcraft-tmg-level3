// Step through the actual eight-unit / seven-unit-plan discrepancy from the
// saved product checkpoint. Model replies are explicit OFFLINE injections;
// unrelated domain verdicts exercise transport, not real strategic approval.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {gzipSync,gunzipSync} from 'node:zlib';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import {ROSTER_WORKFLOW_DRAFT_MUTATION_SCHEMA_V1} from '../packages/roster-strategist/roster-workflow-draft-v1.mjs';
import {validateStarcraftTmgProviderJsonSchemaValueV1 as validate} from '../packages/structured-generation/output-contract-registry-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const base=path.join(root,'build/slice272-product-generation-v645-E7Jbhw/workspace/decision-workflows/decision-7a110025-576b-4df8-985a-a34bf3b23226');
const prefix=path.join(root,'build/slice272-returned-method-settlement-c12-OBDo6n');
const out=process.argv[2]?path.resolve(process.argv[2]):await fs.mkdtemp(path.join(root,'build/slice272-final-review-continuity-c12-'));
assert.ok(out.startsWith(path.join(root,'build/slice272-final-review-continuity-c12-')));
const readSaved=async(dir,name)=>JSON.parse(gunzipSync(await fs.readFile(path.join(dir,name+'.json.gz'))));
const initial=await readSaved(prefix,'isolated-checkpoint');
let state=process.argv[2]?await readSaved(out,'isolated-checkpoint'):structuredClone(initial),stop=false;
const memory=new Map(await readSaved(process.argv[2]?out:prefix,'new-artifacts'));
const get=async ref=>memory.has(ref)?structuredClone(memory.get(ref)):JSON.parse(await fs.readFile(path.join(base,'artifacts',ref+'.json'),'utf8'));
const store={load:async()=>structuredClone(state),save:async value=>{state=structuredClone(value);},get,
  put:async value=>{const ref=hash(value);memory.set(ref,structuredClone(value));return ref;}};
const originalBytes=await fs.readFile(path.join(base,'workflow.json'));
const originalDraft=await get(initial.draftRef),verdict=await get(originalDraft.builderVerdictRef);
const added=originalDraft.candidateInput.units.filter(u=>!originalDraft.plan.deploymentConcept.activationOrder.some(s=>s.unitInstanceId===u.unitInstanceId));
assert.equal(originalDraft.candidateInput.units.length,8);assert.equal(added.length,1);
assert.ok(originalDraft.plan.deploymentConcept.reinforcementPolicyText.includes('all seven units'));
const issue='How should the declared deployment/activation plan account for the eighth selected Marine squad and remove the stale all-seven-units statement without inventing arrival or scoring guarantees?';
const report=process.argv[2]?JSON.parse(await fs.readFile(path.join(out,'result.json'),'utf8')):{status:'running',phase:'review-r3',source:prefix,
  sourceEvent:2884,providerCalls:0,nativeCalls:0,productionWrites:0,trainingTruth:false,injectedReplies:0,steps:[],checks:[],
  knownDefect:{selectedUnits:8,scheduledUnits:7,omittedUnit:added[0].unitInstanceId,staleText:originalDraft.plan.deploymentConcept.reinforcementPolicyText},
  proofScope:'Actual product read/review/author revision/re-review control flow only. Synthetic model verdicts do NOT certify strategy or production.'};
if(process.argv[2]){assert.equal(report.status,'failed');report.previousErrors=[...(report.previousErrors??[]),report.error];delete report.error;report.status='running';}
// Only recover an assertion thrown by THIS offline adapter. There was no
// provider dispatch; keep its exact pending request and failure in history.
// This is fixture repair, not evidence of production transport recovery.
if(process.argv[2])for(const work of state.work.filter(w=>w.id==='final-review:r3:plan_continuity'
  &&w.status==='needs_repair'&&w.failure?.code==='ERR_ASSERTION')){
  assert.equal(report.providerCalls,0);assert.equal(report.productionWrites,0);
  const pending=structuredClone(work.operationState.pending);
  work.failureHistory=[...(work.failureHistory??[]),{failure:structuredClone(work.failure),originalPending:pending,
    reason:'Offline fixture did not recognize explicitly wrapped historical question; no provider call was made.'}];
  work.operationState.pending=null;work.status='ready';work.failure=null;
  state.events.push({sequence:state.events.at(-1).sequence+1,type:'offline_fixture_adapter_repaired',workId:work.id,
    requestRef:pending.requestRef,providerCalls:0,productionRecoveryProven:false});
  report.fixtureRecovery={workId:work.id,requestRef:pending.requestRef,previousReadsAndCallsRetained:true};
}
const save=async()=>{
  await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2)+'\n');
  await fs.writeFile(path.join(out,'isolated-checkpoint.json.gz'),gzipSync(JSON.stringify(state)));
  await fs.writeFile(path.join(out,'new-artifacts.json.gz'),gzipSync(JSON.stringify([...memory])));
};
const descriptor=await get(state.evidence.filter(e=>e.id.startsWith('tool-contract:')).at(-1).artifactRef);
const evidenceNumber=id=>{const n=state.evidence.findIndex(e=>e.id===id)+1;assert.ok(n>0,id);return n;};
const deliberation={async deliberate(request){
  const a=request.promptNodes.find(n=>n.kind==='workflow_role_assignment'),work=state.work.find(w=>w.id===a.workId);
  const feedback=request.promptNodes.find(n=>n.kind==='local_contract_feedback');
  const fixtureEnumCorrection=feedback&&JSON.stringify(feedback.errors)===JSON.stringify([{code:'schema',issues:[{path:'$.checks[0].verdict',code:'enum_mismatch',allowedValues:['supported','conditional','needs_evidence','requires_revision']}]}]);
  if(feedback&&!fixtureEnumCorrection){await fs.writeFile(path.join(out,'unexpected-request.json.gz'),gzipSync(JSON.stringify(request)));assert.fail('First unexpected feedback: '+JSON.stringify(feedback.errors));}
  assert.ok(['roster_workflow_final_review','roster_workflow_strategy_decision'].includes(a.role),
    'An author decision must not spend a model call on factual investigation: '+a.role);
  const draft=await get(state.draftRef),draftNumber=evidenceNumber(`draft:r${draft.revision}:summary`);
  const deploymentNumber=evidenceNumber(`draft:r${draft.revision}:plan:deploymentConcept`);
  const read=request.promptNodes.find(n=>n.kind==='citation_access')?.directlyReadEvidenceNumbers??[];
  const sources=[draftNumber,deploymentNumber];
  if(a.role==='roster_workflow_final_review'&&a.inputs.review.value.obligations.length>1)sources.push(442,502,522);
  if(a.role==='roster_workflow_strategy_decision')for(const input of Object.values(work.inputs))
    if(input.source==='evidence'&&input.id.startsWith('role:'))sources.push(evidenceNumber(input.id));
  const missing=[...new Set(sources)].filter(n=>!read.includes(n));
  let reply;
  if(fixtureEnumCorrection){reply=structuredClone(feedback.originalOutput);reply.checks[0].verdict='requires_revision';
  }else if(missing.length){reply={action:'read',publicReason:'离线注入：读取当前草案/部署正文及本题来源，不重演任何工具。',
    reads:missing.map(evidenceNumber=>({evidenceNumber,pointer:''})),catalogueQueries:[],
    ...(a.role==='roster_workflow_final_review'?{checks:[]}:{decisions:[]})};
  }else if(a.role==='roster_workflow_final_review'){
    const obligations=a.inputs.review.value.obligations;
    reply={action:'finish',publicReason:'明确离线审核夹具；用于调试真实退回与复审传输，不认证其他域的战略质量。',reads:[],catalogueQueries:[],
      checks:obligations.map(o=>{
        const originalId=request.roleCommunication.reviewHandles.find(item=>item.handle===o.checkId)?.checkId;
        const originals=work.inputs.review.value.obligations.filter(item=>item.checkId===originalId);
        assert.equal(originals.length,1,'Request-local question handle must match one saved obligation');
        const broken=draft.revision===3&&originalId==='plan_continuity';
        const carried=originalId!==a.inputs.review.value.domainId;
        const authorResolved=carried&&originals[0].question===issue;
        const actualSources=authorResolved?[draftNumber,deploymentNumber]:carried?[442,502,522]:sources;
        return {checkId:o.checkId,verdict:broken?'requires_revision':'conditional',
          publicReason:broken?'现表8支而部署正文仍称7支，新增Marine没有行动安排。事实已在当前表/Plan中；应交作者选择安排，不要派实验查一个计划意图。'
            :authorResolved?'当前r4部署正文与8支名单一致，原7队顺序保留并有第8队条件安排；这是作者已采用的计划，不是该队已完成进场。'
            :carried?'既存522只证明marine-1在同源条件下R2到达且当时控制；不证明全军同时到达、持续守点或未来实得VP。原宽泛问题按已授权单单位边界理解，原问题文字保留。'
            :'离线控制流注入：本域模拟条件认可；真实模型战略审核尚待，不以此作为生产准出。',
          evidenceNumbers:actualSources,conditions:['Offline fixture only; conditional intents are not measured future outcomes.'],
          dataQuestions:broken?[{question:issue,classification:'author_decision',publicReason:'八支名单与七支部署的差异已经可读，缺的是作者安排。',evidenceNumbers:sources}]
            :authorResolved?[{question:issue,classification:'authored_choice',publicReason:'第8队条件角色与顺序现已写入当前Plan，名单和人数一致，不证明已执行。',evidenceNumbers:actualSources}]
            :carried?[{question:originals[0].question,classification:'answered_fact',publicReason:'限已授权marine-1单单位R2到达见证；敌方干预、持续持守和VP均未证明。',evidenceNumbers:[442,502,522]}]:[]};
      })};
  }else{
    assert.equal(draft.revision,3);assert.ok(a.workId.startsWith('review-resolution:r3:'));
    assert.deepEqual(a.inputs.wholeDraft.value.plan,draft.plan);
    const plan=Object.fromEntries(Object.keys(ROSTER_WORKFLOW_DRAFT_MUTATION_SCHEMA_V1.properties.plan.properties).map(k=>[k,null]));
    const old=draft.plan.deploymentConcept;
    plan.deploymentConcept=Object.fromEntries(Object.keys(ROSTER_WORKFLOW_DRAFT_MUTATION_SCHEMA_V1.properties.plan.properties.deploymentConcept.anyOf[0]?.properties
      ??{deploymentConceptText:1,activationOrderStatus:1,activationOrder:1,reinforcementPolicyText:1,threatTradeText:1,objectiveControlText:1})
      .map(k=>[k,structuredClone(old[k])]));
    plan.deploymentConcept.activationOrder=[...old.activationOrder,{ordinal:8,unitInstanceId:added[0].unitInstanceId,phase:'mid'}];
    plan.deploymentConcept.reinforcementPolicyText='Eight selected units remain in the roster. The large Marine squad is a conditional second-wave marker-contest reserve. Roster membership does not mean being on-table; entry follows Native supply, phase, deployment geometry and current legal actions. Only marine-1 has the saved bounded arrival witness; no full-army arrival or future VP guarantee is claimed.';
    const mutation={unitsToUpsert:[],unitIdsToRemove:[],tacticalCardRecordKeys:null,rosterBranchSelection:null,rosterCandidateSelection:null,plan,
      retainedSectionReasons:ROSTER_WORKFLOW_DRAFT_MUTATION_SCHEMA_V1.properties.retainedSectionReasons.items.properties.section.enum
        .filter(k=>k!=='deploymentConcept').map(section=>({section,publicReason:'仅修正已选第八单位的条件安排和错误人数；本次不改变其他意图或假装验证其战略收益。'}))};
    reply={action:'finish',publicReason:'离线作者注入：将新增大Marine明确为中期第二梯队，保留原七队顺序；不改军表，不声明未经验证的全军到达。',reads:[],catalogueQueries:[],
      decisions:[{disposition:'revise',publicReason:'当前8支名单和7支部署不一致。保留原案并补上新增大Marine的条件用途和顺序，消除名单/计划脱节。',evidenceNumbers:sources,
        alternatives:['把新增Marine置于首批；未取得该单位对应进场时序证据，本夹具保留首批原安排并明确候补角色。'],mutation,
        strategicChanges:[{intentPath:'/deploymentConcept/activationOrder',beforeIntent:'原七队顺序，新增大Marine未安排',afterIntent:'保留七队，新增大Marine作为中期第二梯队第8位',decisionConsequence:'后续执行能查到该单位的条件角色；仍须按实际供给、敌方动作和地形重规划。'},
          {intentPath:'/deploymentConcept/reinforcementPolicyText',beforeIntent:old.reinforcementPolicyText,afterIntent:plan.deploymentConcept.reinforcementPolicyText,
            decisionConsequence:'纠正名单人数并区分选表与进场；不再将选入军表误作已经部署。'}],
        workflowBlocker:null,comparisonDesignRequest:null,comparisonClosureRequest:null,nextInvestigation:null,
        dataQuestions:[{question:issue,classification:'decided_here',publicReason:'本次结构化修订补齐第八单位的条件时序；不需要重算已有单单位见证。',evidenceNumbers:sources}]}]};
  }
  const checked=validate(request.responseFormat.schema,reply);
  if(!checked.ok){await fs.writeFile(path.join(out,'fixture-schema-error.json'),JSON.stringify({issues:checked.issues,workId:a.workId},null,2));}
  assert.ok(checked.ok,'Offline reply must match the actual request schema: '+JSON.stringify(checked.issues));
  const value={output:reply,receipt:{providerKind:'offline_injection',paidProviderCall:false,trainingTruth:false,
    contextHash:request.contextHash,roundKind:request.roundKind,sessionId:request.sessionId,roundIndex:request.roundIndex,outputHash:hash(reply)}};
  report.injectedReplies++;const file=`step-${report.injectedReplies}-communication.json.gz`;
  await fs.writeFile(path.join(out,file),gzipSync(JSON.stringify({request,reply:value})));
  report.steps.push({step:report.injectedReplies,workId:a.workId,role:a.role,revision:draft.revision,action:reply.action,file});
  stop=true;return value;
}};
const registerOnly=async()=>{};
async function make(){return createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'offline-final-review-continuity',deliberation,
  shouldStopReadQuery:()=>stop,builderPort:{evaluateRosterCandidate(candidate){assert.deepEqual(candidate,originalDraft.candidateInput);return structuredClone(verdict);}},
  laboratory:{labDescriptor:()=>structuredClone(descriptor.laboratory),describeComparisonInterventions:()=>structuredClone(descriptor.nativeInterventions),
    describeMapQueries:()=>structuredClone(descriptor.mapQueries),restoreHypotheticalBranch:registerOnly,restoreNativeActionBranch:registerOnly,
    restoreProjectedScenarioBranch:registerOnly,restoreFormationSelectionBranch:registerOnly,describeQueryContext(){assert.fail('No new Native query');}},
  createDraftContext(){assert.fail('Plan-only edit must not recreate a scene');}});}
try{
  for(let boundary=0;boundary<36;boundary++){
    stop=false;const app=await make();
    if(state.draftRevision===4&&!state.work.some(w=>w.id.startsWith('final-review:r4:'))){
      report.reviewR4Scheduling=await app.requestFinalReviews();
    }
    await app.advance({concurrency:1});
    report.assessment=await app.finalAssessment();report.finalEvent=state.events.at(-1).sequence;
    const failure=state.work.find(w=>w.status==='needs_repair'&&initial.work.find(o=>o.id===w.id)?.status!=='needs_repair');
    report.lastBoundary={revision:state.draftRevision,ready:state.work.filter(w=>w.status==='ready').map(w=>({id:w.id,role:w.role})),failure:failure?.failure};
    await save();console.log(JSON.stringify({out,boundary,event:report.finalEvent,revision:state.draftRevision,injectedReplies:report.injectedReplies,ready:report.lastBoundary.ready}));
    assert.ok(!failure,'First failed work: '+JSON.stringify(failure?.failure));
    if(state.draftRevision===4){
      const current=await get(state.draftRef);
      assert.deepEqual(current.candidateInput,originalDraft.candidateInput);
      assert.equal(current.plan.deploymentConcept.activationOrder.length,8);
      assert.ok(!current.plan.deploymentConcept.reinforcementPolicyText.includes('all seven units'));
      report.phase='review-r4';report.revisedDraftRef=state.draftRef;
    }
    if(report.assessment.readyForRelease){assert.equal(state.draftRevision,4);report.status='passed';break;}
    assert.ok(stop||report.lastBoundary.ready.length,'No progress at a real control boundary');
  }
  assert.equal(report.status,'passed','Bounded debug did not reach final domain assessment');
  assert.deepEqual(await fs.readFile(path.join(base,'workflow.json')),originalBytes);
  for(const old of initial.work.filter(w=>w.status==='evidence_ready')){const now=state.work.find(w=>w.id===old.id);assert.equal(now.resultRef,old.resultRef);assert.deepEqual(now.operationState?.calls,old.operationState?.calls);}
  report.checks.push('八支/七支实际缺陷经审核退回、作者结构化修订、复审；军表和旧结果不变',
    '没有事实调查模型调用或Native重算；独立语义回复均为明确离线夹具，未证明策略改善');
}catch(error){report.status='failed';report.error={code:error.code,message:error.message,stack:error.stack?.split('\n').slice(0,7)};process.exitCode=1;}
await save();console.log(JSON.stringify({out,status:report.status,phase:report.phase,error:report.error,injectedReplies:report.injectedReplies}));
