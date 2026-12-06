import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {ROSTER_PLANNING_WORKSPACE_API_PREFIX as prefix} from '../packages/roster-planning-workspace/roster-planning-workspace-http-v1.mjs';
import {RosterWorkflowDispatchPause} from '../packages/roster-strategist/roster-workflow-dispatch-control-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {validateStarcraftTmgProviderJsonSchemaValueV1 as validate} from '../packages/structured-generation/output-contract-registry-v1.mjs';
import {assessRosterResourceChoiceV1} from '../packages/roster-strategist/roster-resource-choice-v1.mjs';
import {collectRosterWorkflowAppliedDecisionsV1} from '../packages/roster-strategist/roster-workflow-decision-records-v1.mjs';
const out=process.argv[2],mode=process.argv[3]??'green',read=p=>fs.readFile(p,'utf8').then(JSON.parse);
const c=await read(out+'/case.json'),env=await read(c.base+'/product-environment.json');
const workspace=out+'/workspace',target=workspace+'/decision-workflows/'+c.id,artifact=ref=>read(target+'/artifacts/'+ref+'.json');
const report={mode,modelCalls:0,injectedReplies:0,checks:[]},save=()=>fs.writeFile(out+'/'+mode+'-result.json',JSON.stringify(report,null,2));
let product,unexpected;
const config={root:c.root,fixtureRoot:env.fixtureRoot,mapConfiguration:env.mapConfiguration,dataDirectory:workspace,
 deliberationFactory:{availability:()=>({available:true,modelVersion:'offline-resource-choice',paidProvider:false}),
  createForRun:async()=>({deliberate:async q=>{
   await fs.writeFile(out+'/request-'+report.injectedReplies+'.json',JSON.stringify(q));
   const assignment=q.promptNodes.find(n=>n.kind==='workflow_role_assignment'),packet=assignment?.inputs.resourceOptions;
   if(!q.roleCommunication.workId.startsWith('product:resource-additions:v1:')||report.injectedReplies>=2){
    unexpected=q.roleCommunication.workId;setTimeout(()=>product.handle({method:'POST',pathname:prefix+'/workflows/'+c.id+'/pause'}).catch(()=>{}),0);
    throw new RosterWorkflowDispatchPause('Stop unexpected successor; no model retries in this gate.');
   }
   assert.equal(packet.status,'read','Native options must be delivered, not directory-only.');
   assert.equal(packet.value.gasAmounts.unspent,80);
   assert(packet.value.options.some(o=>o.status==='legal'));
   assert(packet.value.options.every(o=>o.rules.length&&o.auditRef));
   const state=await read(target+'/workflow.json'),number=state.evidence.findIndex(e=>e.id===packet.evidenceId)+1;
   assert(number>0);
   const reason='[离线注入，只验证工程交接，不代表真实策略] 已读取Native逐张合法追加和卡牌全文。这次测试选择保留原军表120气：把80气余额作为本次明确比较结果记录，不以规则非法或无候选为理由，不宣称策略优越，也不要求再次证明未来对手。正式生产仍由真实作者评估各卡对本军表的用途。';
   const output={action:'finish',publicReason:reason,reads:[],catalogueQueries:[],
    decisions:[{disposition:'retain',publicReason:reason,evidenceNumbers:[number],alternatives:packet.value.options.filter(o=>o.status==='legal').map(o=>'可追加 '+o.cardName),
     nextInvestigation:null,workflowBlocker:null,comparisonDesignRequest:null,comparisonClosureRequest:null,dataQuestions:[],strategicChanges:[],mutation:null}]};
   const pSchema=q.responseFormat.schema.properties.decisions.items.properties.mutation.anyOf[0];
   const plan=Object.fromEntries(pSchema.properties.plan.required.map(k=>[k,null]));
   plan.publicSummaryText=assignment.inputs.wholeDraft.value.plan.publicSummaryText+'\n[离线加卡验证] 增加Supply Depot作为满足原文条件时的控点辅助，不声称实战收益已测量。';
   plan.componentPurposeEdits={upsert:[{componentKind:'tactical_card',recordKey:'tactical_cards:supply_depot',instanceId:'supply_depot',publicPurposeText:'[离线加卡验证] 按卡牌原文，在满足触发与支付条件时辅助活跃单位控制/争夺任务点；这是条件性用途，不是已执行的对局结果。',scoringRole:'support'}],remove:[]};
   output.decisions[0]={...output.decisions[0],disposition:'revise',publicReason:'[离线加卡验证] 依据Native追加审计，选择保留已有单位及卡并加入Supply Depot，联合记录条件性控点用途。',
     strategicChanges:[{intentPath:'componentPurposes',beforeIntent:'未选择Supply Depot',afterIntent:'加入Supply Depot，并在原文条件满足时辅助控点',decisionConsequence:'提供条件性任务点控制选项；不宣称策略优于原稿。'}],
     mutation:{unitsToUpsert:[],unitIdsToRemove:[],tacticalCardRecordKeys:[...packet.value.selectedCardRecordKeys,'tactical_cards:supply_depot'],rosterBranchSelection:null,rosterCandidateSelection:null,plan,
       retainedSectionReasons:pSchema.properties.retainedSectionReasons.items.properties.section.enum.filter(k=>!['publicSummaryText','componentPurposes'].includes(k)).map(section=>({section,publicReason:'本次只追加该卡及用途，保留原军表的其它计划；策略尚未实战验证。'}))}};
   const check=validate(q.responseFormat.schema,output);await fs.writeFile(out+'/injection-validation.json',JSON.stringify(check));
   assert(check.ok,JSON.stringify(check));await fs.writeFile(out+'/injection.json',JSON.stringify(output));report.injectedReplies++;await save();
   return {output,receipt:{sessionId:q.sessionId,roundKind:q.roundKind,roundIndex:q.roundIndex,contextHash:q.contextHash,
    outputHash:hash(output),outputContractRef:q.responseFormat.outputContractRef,injectedEngineeringFixture:true,usage:{inputUnits:0,outputUnits:0,totalUnits:0}}};
  }})}};
try {
 product=await createRosterPlanningProductModuleV1(config);
 const metadata=await read(workspace+'/decision-product-journeys/'+c.id+'/journey.json');
 const run=await product.openDecisionWorkflow({runId:c.id,...metadata.seed});
 if(c.reuseNativeEvidence){const e=await read(out+'/prepared-evidence.json');await run.publishEvidence({id:e.id,title:e.title,kind:e.kind,bindings:e.bindings,conditions:e.conditions,value:e.value});}
 const ready=await run.readiness(),assessment=await run.finalAssessment();
 report.before={mechanicalReady:ready.mechanicalReady,generationReady:ready.generationReady??null,
   resourceChoice:ready.resourceChoice??null,readyForRelease:assessment.readyForRelease};
 if(!c.reuseNativeEvidence){assert.equal(ready.generationReady,false);assert.equal(assessment.readyForRelease,false);}
 report.checks.push('Real Daelaam 120/200 candidate cannot skip the resource choice; strategy advice remains nonblocking.');
 const start=await product.handle({method:'POST',pathname:prefix+'/workflows/'+c.id+'/run'});assert(start.response?.ok,JSON.stringify(start));
 const deadline=Date.now()+180000;
 let status;
 while(Date.now()<deadline){
  await new Promise(r=>setTimeout(r,200));
  status=await product.handle({method:'GET',pathname:prefix+'/workflows/'+c.id});
  if(!status.response?.workflow?.running)break;
 }
 await product.handle({method:'POST',pathname:prefix+'/workflows/'+c.id+'/pause'});await product.closeDecisionWorkflows();product=null;
 await fs.writeFile(out+'/product-stop.json',JSON.stringify(status));
 const after=await read(target+'/workflow.json'),meta=await read(workspace+'/decision-product-journeys/'+c.id+'/journey.json');
 report.after={status:meta.status,failure:meta.failure,assessment:meta.progress?.assessment,unexpected};
 assert.equal(report.injectedReplies,2);assert.equal(after.draftRevision,4);
 const draft=await artifact(after.draftRef),verdict=await artifact(draft.builderVerdictRef);
 assert.equal(verdict.status,'legal');assert.equal(verdict.summary.mineralSpent,2000);assert.equal(verdict.summary.vespeneSpent,160);
 assert(draft.candidateInput.tacticalCardRecordKeys.includes('tactical_cards:supply_depot'));
 assert(draft.plan.componentPurposes.some(p=>p.recordKey==='tactical_cards:supply_depot'));
 product=await createRosterPlanningProductModuleV1({...config,deliberationFactory:null});
 const coldRun=await product.openDecisionWorkflow({runId:c.id,...metadata.seed});const coldReady=await coldRun.readiness();
 assert(coldReady.generationReady,JSON.stringify(coldReady.resourceChoice));
 assert(unexpected,'The ordinary outer Product must request the changed Plan successor.');
 report.checks.push('Actual Product author edit → Native preview → explicit author confirmation → committed r4/2000 minerals/160 gas with card purpose → ordinary successor; cold generation choice retained.');
 assert.equal(createHash('sha256').update(await fs.readFile(c.base+'/workspace/decision-workflows/'+c.id+'/workflow.json')).digest('hex'),c.originalStateHash);
 report.after.resourceChoice=coldReady.resourceChoice;
 report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack?.slice(0,1600)};}
finally{await product?.closeDecisionWorkflows();await save();console.log(JSON.stringify({status:report.status,checks:report.checks,error:report.error,before:report.before,afterStatus:report.after?.status,unexpected,injectedReplies:report.injectedReplies}));process.exit(report.status==='passed'?0:1);}
