// Focused repair through the SAME product Run, author, tools and Native writer.
// B: create an explicitly labelled revision branch from the accepted baseline.
// C: enqueue the confirmed menu-scope correction in its stopped original Run.
// This is NOT fresh generation evidence, release acceptance or a battle client.
import fs from 'node:fs/promises';
import path from 'node:path';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {createRosterPlanningSecureDeliberationFactoryV1} from '../packages/roster-planning-workspace/roster-planning-secure-deliberation-factory-v1.mjs';
import {createRosterWorkflowReviewAssignmentsV1,scopeRosterWorkflowResourceReviewV1,
  assessRosterWorkflowResourceReviewV1} from '../packages/roster-strategist/roster-workflow-readiness-v1.mjs';
const root=process.cwd(),arm=process.argv[process.argv.indexOf('--arm')+1];
if(!['B','C'].includes(arm))throw Error('RESOURCE_AUTHOR_ARM_REQUIRED');
const parent=root+'/build/slice272-product-generation-v645-'+(arm==='B'?'KWiKq4':'4NftZx');
const read=file=>fs.readFile(file,'utf8').then(JSON.parse);
const meta=await read(parent+'/product-run.json');
// Earlier B was created before product-environment snapshots. Resolve the
// SAME frozen inputs as the product client for that format; never fabricate
// a map or print/copy the private configuration.
let environment;
if(meta.environmentFile)environment=await read(parent+'/'+meta.environmentFile);
else{
  const config=await read(root+'/build/ticket-23-three-arm-performance-baseline-20261010-v1/common-v79-plan-recovery-config.private.json');
  environment={fixtureRoot:config.fixtureRoot,mapConfigurationFile:config.mapConfigurationFile,
    mapConfiguration:await read(config.mapConfigurationFile)};
}
const source=parent+'/workspace/decision-workflows/'+meta.workflowId;
const originalBytes=await fs.readFile(source+'/workflow.json','utf8'),original=JSON.parse(originalBytes);
const originalDraft=await read(source+'/artifacts/'+original.draftRef+'.json');
const resumeAt=process.argv.indexOf('--resume');
const out=arm==='C'?parent:resumeAt>=0?path.resolve(process.argv[resumeAt+1]):await fs.mkdtemp(root+'/build/slice272-resource-author-c28-');
if(arm==='B'&&!out.startsWith(root+'/build/slice272-resource-author-c28-'))throw Error('RESOURCE_AUTHOR_DIRECTORY_REQUIRED');
const runId=arm==='C'?meta.workflowId:'resource-author-'+path.basename(out);
const enqueueOnly=arm==='C';
const reviewResource=process.argv.includes('--review-resource');
const feedbackVersions=['c29','c30'].filter(v=>process.argv.includes('--source-feedback-'+v));
if(feedbackVersions.length>1)throw Error('ONE_SOURCE_FEEDBACK_VERSION_REQUIRED');
const sourceFeedback=feedbackVersions[0]??null;
const baselineRevision=arm==='C'?13:original.draftRevision;
let product,adapter,stop=false;process.on('SIGTERM',()=>{stop=true;});
const log=async (file,value)=>fs.appendFile(out+'/'+file,JSON.stringify(value)+'\n');
console.log(JSON.stringify({stage:'opening',arm,out,runId,originalBReadOnly:true,freshGeneration:false}));
try{
  if(arm==='B'&&resumeAt<0){
    // An accepted-version repair needs its ACTUAL audit and evidence bindings,
    // not initializeDraft(plan) which correctly creates an unaudited new draft.
    // Immutable content-addressed payloads may be linked: product Store.put
    // never rewrites an existing payload. The checkpoint itself is COPIED.
    // Preserve every prior work/counter/result; no history is reset or replayed.
    const destination=out+'/workspace/decision-workflows/'+runId;
    await fs.mkdir(destination+'/artifacts',{recursive:true});
    for(const name of await fs.readdir(source+'/artifacts')){
      if(!/^[a-f0-9]{64}\.json$/u.test(name))continue;
      await fs.link(source+'/artifacts/'+name,destination+'/artifacts/'+name);
    }
    await fs.writeFile(destination+'/workflow.json',originalBytes,{flag:'wx'});
    await fs.writeFile(out+'/snapshot-import.json',JSON.stringify({source,sourceDraftRef:original.draftRef,
      sourceRevision:original.draftRevision,fullPriorWorkAndCountersPreserved:true,
      checkpointCopied:true,payloads:'immutable_content_addressed_hardlinks',
      originalAcceptanceFileNotCopied:true,originalBUnchanged:true,freshGeneration:false},null,2),{flag:'wx'});
  }
  if(!enqueueOnly)adapter=await createRosterPlanningSecureDeliberationFactoryV1();
  product=await createRosterPlanningProductModuleV1({root,fixtureRoot:environment.fixtureRoot,
    dataDirectory:out+'/workspace',mapConfiguration:environment.mapConfiguration,
    ...(environment.referenceArmyRecipes?{referenceArmyRecipes:environment.referenceArmyRecipes}:{}),
    ...(adapter?{deliberationFactory:adapter.factory}:{})});
  const run=await product.openDecisionWorkflow({runId,setup:environment.setup??{
    sideKey:'player1',factionRecordKey:'tactical_cards:terran_armed_forces',
    opponentFactionRecordKey:'tactical_cards:kerrigan_s_swarm',engagementScale:'Standard',mineralBudget:2000,opponentInformationBoundary:'open_roster'},
    candidateInput:originalDraft.candidateInput,shouldStopReadQuery:()=>stop,
    onEvent:e=>log('resource-author-provider-events.jsonl',e),
    onRequest:q=>log('resource-author-requests.jsonl',q),onReply:r=>log('resource-author-replies.jsonl',r)});
  if(arm==='B'){
    await run.initializeDraft({candidateInput:originalDraft.candidateInput,plan:originalDraft.plan,
      provenance:originalDraft.provenance,mode:'editable'});
    if(resumeAt<0)await fs.writeFile(out+'/source.json',JSON.stringify({source,sourceDraftRef:original.draftRef,
      sourceRevision:original.draftRevision,acceptedBaselineCopiedForRevision:true,
      freshGeneration:false,sourcePlanIsNotANewResult:true,originalBReadOnly:true},null,2),{flag:'wx'});
    await run.prepareStrategyResources({ownFactionRecordKey:originalDraft.candidateInput.factionRecordKey,
      opponentFactionRecordKey:'tactical_cards:kerrigan_s_swarm'});
    if(!(await run.inspect()).evidence.some(e=>e.id==='product:builder-menu'))await run.publishEvidence({
      id:'product:builder-menu',title:'Frozen Rules-owned army choices',kind:'tool_receipt',bindings:{},
      conditions:['Eligibility/cost projection; full effects require exact frozen sources'],
      value:run.builderChoices({factionRecordKey:originalDraft.candidateInput.factionRecordKey,
        scaleId:originalDraft.candidateInput.scaleId,mineralBudget:originalDraft.candidateInput.mineralBudget})});
    await run.prepareContext();
  }
  const state=await run.inspect();
  if(arm==='C'&&state.draftRevision!==13)throw Error('C_SOURCE_CORRECTION_REVISION_CHANGED');
  let revisionBoundary=baselineRevision;
  if(sourceFeedback){
    if(arm!=='B'||resumeAt<0||reviewResource)throw Error('SOURCE_FEEDBACK_REQUIRES_EXISTING_B_AUTHOR_BRANCH');
    let saved;
    try{saved=await read(out+'/source-feedback-'+sourceFeedback+'.json');}catch(e){if(e.code!=='ENOENT')throw e;}
    if(!saved){saved={revision:state.draftRevision,sourceDraftRef:state.draftRef,originalBReadOnly:true};
      await fs.writeFile(out+'/source-feedback-'+sourceFeedback+'.json',JSON.stringify(saved,null,2),{flag:'wx'});}
    revisionBoundary=saved.revision;
  }
  const id=sourceFeedback?'resource-source-'+sourceFeedback+':'+arm+':r'+revisionBoundary:'resource-source-c28:'+arm+':r'+baselineRevision;
  if(arm==='B'){
    const readiness=await run.readiness();
    if(!readiness.mechanicalFacts.builderInputMatchesCurrent
      ||!readiness.mechanicalFacts.resourceAllocation)
      throw Error('B_REPAIR_REQUIRES_ACTUAL_BOUND_NATIVE_AUDIT');
  }
  if(!state.work.some(w=>w.id===id))await run.requestDecision({id,question:{
    goal:'定点修订当前军表与Plan的气体取舍，公开理由及修订文字使用中文；只读真实冻结规则，不强制花完气。',
    confirmedInputIssue:sourceFeedback==='c30'
      ?'当前r7仍只检查已选卡的重复购买，并声称追加卡会破坏2000矿结构；该排除依据没有Native证明。本次源修复已把绑定冻结菜单中的未选卡及剩50气可负担选项单独作为事实提供。请选择至少一个你认为与现有单位/地图/获胜路线相关的未选选项，读取完整效果并用Native审实际候选，再决定追加、替换或保留；不指定哪张，不要求花光气。条件性未来胜率不能豁免当前费用/能力/合法性事实。追加纯气体卡且单位不变时，不得编造矿变化。已有已选卡作用说明保留，不重复全部计划。若需要新查证，用尚未回答的问题或新建具体问题，不重用已回答的旧问题来挂新查询。'
      :sourceFeedback
      ?'r6作者与审核把“已选卡牌没有更多购买”当成全部合法选项，并声称追加或替换卡必然破坏满2000矿。该说法没有实际追加候选审表依据；旧审核重复Plan不构成规则证据。请检查尚未选的相关可负担卡牌及其真实效果、成本和限制，区分追加与替换。仅气体花费且保留单位的候选不能仅用矿已满排除；是否真实合法仍由Native Builder确认。'
      :arm==='B'
      ?'原B未说明已花150、上限200、剩50且作废的取舍。本次是对该已保存版本的修订，不是从空表生成。'
      :'当前r13把菜单中的战术卡视为只有槽位价值；菜单其实只投影费用/槽位，不能支持完整效果不存在的结论。请读实际相关卡牌原文后修正这条事实前提和取舍。',
    scope:'围绕当前单位、地图、对手和计划，选择少量真实相关可负担选项，核对效果/条件/支付并权衡。可以有依据地保留，也可以通过原生Builder改卡/军表并同步Plan。不能只称没有工具排名，也不能穷举或模拟整场。已充分的其他计划区块保持；真正决定选择的缺事实才请求具体工具。旧审核文字不是规则事实。',
    completion:'由作者提交实际结构化修订或明确有据保留。保持2000矿目标，气体只是上限。此步骤不授予发布、不开始对局。'}});
  if(enqueueOnly){console.log(JSON.stringify({stage:'enqueued',arm,workId:id,providerCalls:0}));}
  else while(!stop){
    const snapshot=await run.inspect(),draft=await run.currentDraft();
    const blockers=snapshot.work.filter(w=>w.status==='needs_repair');
    const author=snapshot.work.find(w=>w.id===id);
    if(blockers.length){console.log(JSON.stringify({stage:'blocked',blockers:blockers.map(w=>({id:w.id,failure:w.failure}))}));break;}
    // Stop at the first real author commit for focused inspection. Do not
    // mistake the imported baseline, text proposal or read result for a fix.
    if(!reviewResource&&draft.revision>revisionBoundary&&draft.history.some(h=>h.applied&&h.afterRevision>revisionBoundary)){
      await fs.writeFile(out+'/author-result.json',JSON.stringify({draft,originalBUnchanged:
        await fs.readFile(source+'/workflow.json','utf8')===originalBytes,
        formalAcceptance:false,freshGeneration:false},null,2));
      console.log(JSON.stringify({stage:'author_committed',revision:draft.revision,
        last:draft.history.at(-1),formalAcceptance:false}));break;
    }
    if(reviewResource){
      const readiness=await run.readiness();
      if(readiness.mechanicalReady&&!readiness.activeWork.length){
        let job=createRosterWorkflowReviewAssignmentsV1({state:snapshot,readiness})
          .find(w=>w.reviewDomain==='component_choices');
        const existing=snapshot.work.find(w=>w.id===job.id);
        if(!existing){
          job=scopeRosterWorkflowResourceReviewV1(job);
          await run.enqueue([job]);
        }else if(existing.status==='evidence_ready'){
          const reviewed=await run.readArtifact(existing.resultRef);
          const checked=assessRosterWorkflowResourceReviewV1({assignment:existing,value:reviewed.value});
          const outcome={checks:checked.checks,...(checked.checks.length===1?{check:checked.checks[0]}:{})};
          if(checked.passed){
            await fs.writeFile(out+'/resource-review-result.json',JSON.stringify({draftRevision:draft.revision,
              reviewRef:existing.resultRef,...outcome,formalAcceptance:false,otherDomainsNotRevalidated:true,
              originalBUnchanged:await fs.readFile(source+'/workflow.json','utf8')===originalBytes},null,2));
            console.log(JSON.stringify({stage:'resource_review_returned',revision:draft.revision,
              reviewRef:existing.resultRef,...outcome,formalAcceptance:false}));break;
          }
          // Reuse the product's investigator -> author -> affected recheck
          // path and its existing convergence limits, never edit the reply.
          await run.resolveFinalReviews();
          const assessment=await run.finalAssessment();
          if(assessment.stoppedReviewDomains?.some(row=>row.domain==='component_choices')){
            console.log(JSON.stringify({stage:'review_stopped',assessment}));break;
          }
        }
      }
    }
    const step=await run.advance({concurrency:1});
    console.log(JSON.stringify({stage:'advanced',revision:step.state.draftRevision,ran:step.ran,
      authorStatus:author?.status??null}));
    if(!step.ran.length){console.log(JSON.stringify({stage:'boundary',reason:'No runnable work; not accepted'}));break;}
  }
}catch(e){await log('resource-author-failures.jsonl',{code:e.code??e.message,detail:e.detail??null});
  console.error(JSON.stringify({stage:'failed',code:e.code??e.message}));process.exitCode=1;
}finally{await product?.closeDecisionWorkflows();await adapter?.close();}
