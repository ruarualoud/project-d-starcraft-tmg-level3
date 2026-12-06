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
   if(!q.roleCommunication.workId.startsWith('product:resource-additions:v1:')||report.injectedReplies){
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
 assert.equal(unexpected,undefined);assert.equal(report.injectedReplies,1);
 assert.equal(meta.status,'ready_for_release',JSON.stringify(meta.failure));
 assert(meta.progress.assessment.readyForRelease);assert.equal(after.draftRef,c.draftRef);
 report.checks.push('Actual outer Product scheduled Native options → author retain → ready_for_release with unchanged army/Plan.');
 const draft=await artifact(after.draftRef),verdict=await artifact(draft.builderVerdictRef);
 const {acceptedDecisions}=await collectRosterWorkflowAppliedDecisionsV1({state:after,readArtifact:artifact});
 const amounts={limit:200,spent:120,unspent:80};
 const assess=overrides=>assessRosterResourceChoiceV1({draft,state:after,verdict,amounts,acceptedDecisions,readArtifact:artifact,...overrides});
 assert((await assess()).complete);
 assert((await assess({draft:{...draft,mode:'fixed'},acceptedDecisions:[]})).complete);
 assert(!(await assess({acceptedDecisions:[]})).complete);
 const chosen=acceptedDecisions.filter(r=>after.work.find(w=>w.id===r.workId)?.inputs.resourceOptions);
 const wrong=chosen.map(r=>({...r,decision:{...r.decision,evidenceRefs:[{id:'wrong',artifactRef:'wrong'}]}}));
 assert(!(await assess({acceptedDecisions:wrong})).complete);
 const readOnly=chosen.map(r=>({...r,decision:{...r.decision,disposition:'record_facts'}}));
 assert(!(await assess({acceptedDecisions:readOnly})).complete);
 const proseOnly=structuredClone(after);proseOnly.draftRevision++;proseOnly.scope.plan='later-plan-only';
 assert((await assess({state:proseOnly,draft:{...draft,revision:draft.revision+1}})).complete);
 report.checks.push('Fixed army exempt; unperformed/read-only/wrong-source choices do not close; Plan-only revision keeps the same completed choice.');
 product=await createRosterPlanningProductModuleV1({...config,deliberationFactory:null});
 const cold=await product.handle({method:'GET',pathname:prefix+'/workflows/'+c.id});assert.equal(cold.status,200);
 const coldRun=await product.openDecisionWorkflow({runId:c.id,...metadata.seed});
 assert((await coldRun.readiness()).generationReady);
 const last=await read(target+'/workflow.json');assert.equal(last.work.filter(w=>w.id.startsWith('product:resource-additions:v1:')).length,1);
 assert.equal(createHash('sha256').update(await fs.readFile(c.base+'/workspace/decision-workflows/'+c.id+'/workflow.json')).digest('hex'),c.originalStateHash);
 report.checks.push('Cold Product keeps exactly one recorded choice; original accepted workflow byte-identical.');
 report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack?.slice(0,1600)};}
finally{await product?.closeDecisionWorkflows();await save();console.log(JSON.stringify({status:report.status,checks:report.checks,error:report.error,before:report.before,afterStatus:report.after?.status,unexpected,injectedReplies:report.injectedReplies}));process.exit(report.status==='passed'?0:1);}
