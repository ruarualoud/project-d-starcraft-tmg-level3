// D's concrete author-candidate handoff, downstream of the already passed
// routing gates. Real Product Module/Builder/Native, explicitly injected author.
// Never resumes the production workflow or imports its Provider credentials.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';
import {isDeepStrictEqual} from 'node:util';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {ROSTER_WORKFLOW_DRAFT_MUTATION_SCHEMA_V1 as schema} from '../packages/roster-strategist/roster-workflow-draft-v1.mjs';

const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone;
const sourceRun=path.join(root,'build/slice272-product-generation-v645-SHfF8N');
const meta=JSON.parse(await fs.readFile(path.join(sourceRun,'product-run.json'),'utf8'));
const environment=JSON.parse(await fs.readFile(path.join(sourceRun,'product-environment.json'),'utf8'));
const source=path.join(sourceRun,'workspace/decision-workflows',meta.workflowId);
const originalBytes=await fs.readFile(path.join(source,'workflow.json')),original=JSON.parse(originalBytes);
const readOriginal=async ref=>JSON.parse(await fs.readFile(path.join(source,'artifacts',ref+'.json'),'utf8'));
const draft=await readOriginal(original.draftRef);
const branchRef='ef59575e2de3752ec90742b3d261d7bede7f0205cb0d88896de7a024577c2d1e';
const originalBranches=(await readOriginal(branchRef)).value.receipt.branches;
// Fixture selection, NOT a model recommendation or a claim of optimality.
const selected=originalBranches.find(b=>b.branchId==='add_unit:army_units:marauder:army_units:marauder:small');
assert.ok(selected);
const branchEntry=original.evidence.find(e=>e.id.startsWith('tool:')&&e.id.endsWith('step-builder-branches-removal-baseline'));
assert.ok(branchEntry);
const branchNumber=original.evidence.indexOf(branchEntry)+1;
const selectedIndex=originalBranches.findIndex(b=>b.branchId===selected.branchId);
const resume=process.argv[2]?path.resolve(process.argv[2]):null;
const prior=resume?JSON.parse(await fs.readFile(path.join(resume,'result.json'),'utf8')):null;
if(resume)assert.ok(prior?.error?.stack?.some(line=>line.includes('assert'))
  ||prior?.error?.code==='ERR_ASSERTION','continue only the saved post-commit fixture boundary');
const output=await fs.mkdtemp(path.join(root,'build/slice272-candidate-commit-e5-'));
const dataDirectory=path.join(resume??output,'workspace'),runId='e5-native-candidate';
const directory=path.join(dataDirectory,'decision-workflows',runId);
await fs.mkdir(path.join(directory,'artifacts'),{recursive:true});
const state={...copy(original),work:[],reads:[],events:[],acceptanceGranted:false};
const requiredRefs=new Set([...state.evidence.map(e=>e.artifactRef),state.draftRef,draft.builderVerdictRef,branchRef]);
if(!resume){
  for(const ref of requiredRefs)await fs.link(path.join(source,'artifacts',ref+'.json'),path.join(directory,'artifacts',ref+'.json'));
  await fs.writeFile(path.join(directory,'workflow.json'),JSON.stringify(state));
}
const recipe=candidate=>({factionRecordKey:candidate.factionRecordKey,tacticalCardRecordKeys:candidate.tacticalCardRecordKeys,
  units:candidate.units.map(u=>({unitInstanceId:u.unitInstanceId,recordKey:u.recordKey,compositionKind:u.compositionKind,
    upgradeNames:u.upgrades.map(x=>x.upgradeName)}))});
const sourcesDirectory=path.join(dataDirectory,'laboratory-sources');
await fs.mkdir(sourcesDirectory,{recursive:true});
const copiedSources=[];
for(const name of resume?[]:await fs.readdir(path.join(sourceRun,'workspace/laboratory-sources'))){
  const file=path.join(sourceRun,'workspace/laboratory-sources',name);
  const saved=JSON.parse(gunzipSync(await fs.readFile(file)));
  const own=saved.scope.construction.recipes.player1;
  if(isDeepStrictEqual(own,recipe(draft.candidateInput))||isDeepStrictEqual(own,environment.referenceArmyRecipes.player1)){
    await fs.link(file,path.join(sourcesDirectory,name));copiedSources.push(name);
  }
}
if(!resume)assert.ok(copiedSources.length>=2);
const report={schema:'slice272_candidate_commit_e5_v1',status:'running',checks:[],steps:[],providerCalls:0,
  productionWrites:0,nativeImplementation:'actual_product_no_mock_no_receipt_replay',
  fixture:{source,sourceDraftRef:state.draftRef,sourceRevision:state.draftRevision,branchRef,
    selectedBranchId:selected.branchId,injectedChoice:true,strategicSuperiorityProven:false,
    resumedProduction:false,sourceSnapshots:resume?prior.fixture.sourceSnapshots:copiedSources,
    hardlinkedImmutableArtifacts:requiredRefs.size},
  ...(resume?{continuedFrom:resume,reusedPrefix:prior.steps,priorErrorPreserved:prior.error}:{} )};
let calls=0,stop=Boolean(resume);
const requests=[];
const readState=async()=>JSON.parse(await fs.readFile(path.join(directory,'workflow.json'),'utf8'));
const read=async ref=>JSON.parse(await fs.readFile(path.join(directory,'artifacts',ref+'.json'),'utf8'));
const note=async label=>{const s=await readState();report.steps.push({label,draftRevision:s.draftRevision,draftRef:s.draftRef,
  scope:s.scope,work:s.work.map(w=>({id:w.id,status:w.status,resultRef:w.resultRef,draftOutcomeRef:w.draftOutcomeRef,
    failure:w.failure,correction:w.operationState?.correction})),acceptanceGranted:s.acceptanceGranted});
  await fs.writeFile(path.join(output,'result.json'),JSON.stringify(report,null,2)+'\n');};
const removedId='player1-branch-1a15f2f25a04-3';
const added=selected.candidateInput.units.find(u=>!draft.candidateInput.units.some(old=>old.unitInstanceId===u.unitInstanceId));
assert.ok(added);
const summary=draft.plan.publicSummaryText+'\n【离线工程注入】以真实分支替换第四Marine为未升级Marauder；本次只验证联合修改及原生上下文，不证明战术优越。仍需继续凑满2000矿并审核。';
const factory={createForRun:async()=>({deliberate:async request=>{
  requests.push(copy(request));calls++;assert.ok(calls<=2,'no unbounded injected correction loop');
  const assignment=request.promptNodes.find(n=>n.kind==='workflow_role_assignment');
  assert.equal(assignment.role,'roster_workflow_strategy_decision');
  let value;
  if(calls===1)value={action:'read',publicReason:'离线单步：读取真实分支候选，不靠目录重写军表。',
    reads:[{evidenceNumber:branchNumber,pointer:`/receipt/branches/${selectedIndex}/candidateInput`}],catalogueQueries:[],decisions:[]};
  else{
    const plan=Object.fromEntries(Object.keys(schema.properties.plan.properties).map(k=>[k,null]));
    plan.publicSummaryText=summary;
    plan.componentPurposeEdits={remove:draft.plan.componentPurposes.filter(p=>p.instanceId===removedId)
      .map(({componentKind,recordKey,instanceId})=>({componentKind,recordKey,instanceId})),
      upsert:[{componentKind:'unit',recordKey:added.recordKey,instanceId:added.unitInstanceId,
        publicPurposeText:'离线注入：接替该槽位作为反装甲候选；仅验证角色记录与实际候选一致，尚未证明收益。',scoringRole:'counter'}]};
    const mutation={unitsToUpsert:[],unitIdsToRemove:[],tacticalCardRecordKeys:null,
      rosterBranchSelection:{sourceEvidenceNumber:branchNumber,branchId:selected.branchId},rosterCandidateSelection:null,plan,
      retainedSectionReasons:schema.properties.retainedSectionReasons.items.properties.section.enum
        .filter(k=>!['publicSummaryText','componentPurposes'].includes(k))
        .map(section=>({section,publicReason:'工程单步不改本区块；待独立审核，不能据保留称战略已验证。'}))};
    value={action:'finish',publicReason:'标注的离线作者选择；原生审表和产品联合提交仍必须执行。',reads:[],catalogueQueries:[],decisions:[{
      disposition:'revise',publicReason:'工程注入选择已读真实分支，替换Marine并同步单位用途；不是实际模型建议。',
      evidenceNumbers:[branchNumber],alternatives:['保留原案；这里仅选合法替代以复现被拒后的正面提交路径'],mutation,
      strategicChanges:[{intentPath:'/publicSummaryText',beforeIntent:draft.plan.publicSummaryText,afterIntent:summary,
        decisionConsequence:'替换单位/用途一致，未满足预算和领域审核前不可批准。'}],
      nextInvestigation:null,workflowBlocker:null,comparisonDesignRequest:null,comparisonClosureRequest:null,dataQuestions:[]}]};
  }
  return {output:value,receipt:{providerKind:'offline_injection',paidProviderCall:false,trainingTruth:false,
    contextHash:request.contextHash,roundKind:request.roundKind,sessionId:request.sessionId,roundIndex:request.roundIndex,outputHash:hash(value)}};
}})};
try{
  await note('保留D当前事实和真实分支，隔离新队列；不恢复旧工作');
  const product=await createRosterPlanningProductModuleV1({root,dataDirectory,fixtureRoot:environment.fixtureRoot,
    mapConfiguration:environment.mapConfiguration,referenceArmyRecipes:environment.referenceArmyRecipes,deliberationFactory:factory});
  let run=await product.openDecisionWorkflow({runId,setup:environment.setup,shouldStopReadQuery:()=>stop});
  if(!resume){
  const id='e5-author-actual-native-commit';
  await run.requestDecision({id,question:'离线单步：消费D移除Marine后实际Builder分支，同步军表与用途Plan；不重跑之前调查，不启动对局。'});
  await run.advance({concurrency:1});await note('作者从原产品读取已返回的具体候选');
  await run.advance({concurrency:1});await note('作者选择→当前Native审表→原产品新场景→联合提交');
  const next=await readState(),changed=await read(next.draftRef);
  assert.equal(next.draftRevision,original.draftRevision+1,JSON.stringify(next.work.map(w=>({id:w.id,status:w.status,failure:w.failure,operation:w.operationState?.correction}))));
  assert.deepEqual(changed.candidateInput,selected.candidateInput);
  assert.equal(changed.plan.publicSummaryText,summary);
  assert.ok(changed.plan.componentPurposes.some(p=>p.instanceId===added.unitInstanceId));
  assert.ok(!changed.plan.componentPurposes.some(p=>p.instanceId===removedId));
  assert.notEqual(next.scope.army,original.scope.army);assert.notEqual(next.scope.source,original.scope.source);
  assert.equal(next.scope.map,original.scope.map);
  const verdict=await read(changed.builderVerdictRef);report.nativeAudit={artifactRef:changed.builderVerdictRef,verdictKeys:Object.keys(verdict)};
  report.checks.push('实际产品Builder新审所选候选，军表和用途Plan同一revision提交；army/source变、地图不变');
  }else{
    assert.equal((await readState()).draftRevision,original.draftRevision+1,'resume only the already committed isolated revision');
    report.checks.push('复用上次实际r18→r19联合提交，不重发作者、不重复审表或改军表');
  }
  stop=true;
  await run.advance({concurrency:1});await note('同步新参与方/工具事实后停在下一模型请求之前');
  const synced=await readState();
  const participant=synced.evidence.find(e=>e.id.startsWith('participant-source:')&&e.bindings.source===synced.scope.source);
  assert.ok(participant,'current Native participant source must be published');
  report.participantSourceRef=participant.artifactRef;
  const participantValue=await read(participant.artifactRef);
  assert.deepEqual(participantValue.units.filter(u=>u.sideKey==='player1').map(u=>u.selection),selected.candidateInput.units);
  const oldParticipant=original.evidence.findLast(e=>e.id.startsWith('participant-source:')&&e.bindings.source===original.scope.source);
  const oldParticipantValue=await readOriginal(oldParticipant.artifactRef);
  assert.deepEqual(participantValue.units.filter(u=>u.sideKey==='player2'),oldParticipantValue.units.filter(u=>u.sideKey==='player2'));
  const currentDescriptor=run.tools().laboratory;
  // runtimeHash includes actionCompositionHash/dataWiringAuditHash of the
  // selected army. It is NOT a frozen-source-version hash. Compare actual
  // new Native identity and the unchanged frozen Builder bundle separately.
  assert.equal(currentDescriptor.rulesRuntimeHash,synced.scope.rules);
  assert.equal(currentDescriptor.sourceStateHash,synced.scope.source);
  const oldContract=original.evidence.findLast(e=>e.id.startsWith('tool-contract:'));
  const oldDescriptor=(await readOriginal(oldContract.artifactRef)).laboratory;
  assert.equal(currentDescriptor.builderBundleHash,oldDescriptor.builderBundleHash);
  report.nativeContext={oldRulesRuntimeHash:original.scope.rules,newRulesRuntimeHash:synced.scope.rules,
    frozenBuilderBundleHash:currentDescriptor.builderBundleHash,ownUnitsMatch:true,opponentUnchanged:true};
  const assessment=await run.finalAssessment();assert.equal(assessment.readyForRelease,false);
  assert.equal(synced.acceptanceGranted,false);
  report.checks.push('新Native参与方逐项匹配新表，对手/冻结Builder不变；运行时随军表重编译，未满预算/未审领域仍阻止准出');
  const sourcesBefore=await fs.readdir(sourcesDirectory),count=calls;
  run=await product.openDecisionWorkflow({runId,setup:environment.setup,shouldStopReadQuery:()=>stop});
  await run.advance({concurrency:1});await note('同产品冷打开隔离工作流，不重复作者或新建原生场景');
  assert.equal(calls,count);assert.deepEqual(await fs.readdir(sourcesDirectory),sourcesBefore);
  assert.equal((await readState()).draftRef,synced.draftRef);
  report.checks.push('同产品冷重建保持新稿、新参与方、待审状态；无重复作者/原生场景写入');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,detail:error.detail,stack:error.stack?.split('\n').slice(0,9)};process.exitCode=1;}
assert.deepEqual(await fs.readFile(path.join(source,'workflow.json')),originalBytes);
report.injectedAuthorCalls=calls;
await fs.writeFile(path.join(output,'requests.json'),JSON.stringify(requests,null,2)+'\n');
await fs.writeFile(path.join(output,'result.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({output,status:report.status,checks:report.checks,error:report.error,injectedAuthorCalls:calls}));
