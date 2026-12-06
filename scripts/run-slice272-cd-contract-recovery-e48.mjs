// Explicit single-step controller for the original C/D workflows. No auto-run.
import fs from 'node:fs/promises';
import path from 'node:path';
import readline from 'node:readline';
import {assessRosterProductHypothesisCycleV1} from '../packages/roster-planning-workspace/roster-hypothesis-cycle-v1.mjs';
import {prepareRosterProductNextStageV1} from '../packages/roster-planning-workspace/roster-decision-product-journey-v1.mjs';
import {createRosterLossDeclarationRecheckV1} from '../packages/roster-strategist/roster-loss-budget-basis-v1.mjs';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {createRosterPlanningSecureDeliberationFactoryV1} from '../packages/roster-planning-workspace/roster-planning-secure-deliberation-factory-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),arm=process.argv[2];
if(!['C','D'].includes(arm))throw Error('Specify C or D');
const dir=root+'/build/slice272-product-generation-v645-'+(arm==='C'?'4NftZx':'SHfF8N');
const id=arm==='C'?'decision-37ee784a-09e2-4719-b7ed-93ee954d71d2':'decision-92f6d019-8033-4b31-8d80-25900e9892f3';
const read=f=>fs.readFile(f,'utf8').then(JSON.parse),log=value=>console.log(JSON.stringify({at:new Date().toISOString(),arm,...value}));
const env=await read(dir+'/product-environment.json'),journey=dir+'/workspace/decision-product-journeys/'+id;
const job=await read(journey+'/journey.json');let stop=true,capture=false;
const noModel=process.argv.includes('--no-model');
const adapter=noModel?{factory:undefined,close:async()=>{}}:await createRosterPlanningSecureDeliberationFactoryV1();
const product=await createRosterPlanningProductModuleV1({root,fixtureRoot:env.fixtureRoot,dataDirectory:dir+'/workspace',
  mapConfiguration:env.mapConfiguration,...(env.referenceArmyRecipes?{referenceArmyRecipes:env.referenceArmyRecipes}:{}),deliberationFactory:adapter.factory});
try{await product.decisionJourney.withWorkflowWriter(id,async({ownership})=>{
const run=await product.openDecisionWorkflow({runId:id,setup:job.seed.setup,candidateInput:job.seed.candidateInput,
  shouldStopReadQuery:()=>stop,
  onEvent:async value=>{if(['provider_dispatch','round_failed'].includes(value.type))await fs.appendFile(journey+'/trace.jsonl',JSON.stringify({at:new Date().toISOString(),kind:'provider_event',value})+'\n');},
  onRequest:request=>{log({kind:'request',workId:request.roleCommunication?.workId,roundKind:request.roundKind,
    contextHash:request.contextHash,schema:request.responseFormat?.schemaName});if(capture)stop=true;},
  onReply:reply=>{stop=true;log({kind:'reply',usage:reply.receipt?.usage,latencyMs:reply.receipt?.latencyMs});},
  onTool:()=>{stop=true;log({kind:'tool_boundary'});}});
const initial=await run.inspect();
const source=arm==='C'?initial.work.find(w=>w.id==='final-review:r16:component_choices:round3:check:1'):
  initial.work.findLast(w=>w.role==='roster_workflow_strategy_decision'&&w.id.endsWith('method:034f2a4de5ab899c:strategy-frontier:investigation:decision'));
if(!source)throw Error('Original stopped target not found; do not guess a replacement');
const target=arm==='C'?source.id+':inventory-extraction:v1':source.id;
async function status(){const state=await run.inspect(),w=state.work.find(w=>w.id===target);log({kind:'status',
  revision:state.draftRevision,events:state.events.length,draftRef:state.draftRef,
  target:w?{id:w.id,status:w.status,resultRef:w.resultRef,calls:w.operationState?.calls?.length,
    pending:w.operationState?.pending,failure:w.failure?.code}:null,
  recent:state.work.slice(-4).map(work=>({id:work.id,role:work.role,status:work.status,resultRef:work.resultRef}))});}
await status();log({kind:'ready',pid:process.pid});
const input=readline.createInterface({input:process.stdin});
try{for await(const line of input){try{
  if(line==='close')break;
  if(line==='prepare'){
    if(arm==='C')log({kind:'prepared',...await run.recheckInventoryClaims({workId:source.id,expectedResultRef:source.resultRef,
      expectedRequestRef:source.operationState.calls.at(-1).requestRef,authorizationId:'user-CD-engineering-first-e48-20261031',
      reason:'E46 exact Plan assertions are now extracted under one Provider role and compared by Host against current Native inventory. E48 original-check migration/cold-request engineering gate passed. Recheck only this obligation; preserve old round3, all replies and costs; one additional invalid result, no acceptance granted.'})});
    else log({kind:'prepared',...await run.resumeRoleCorrection({workId:target,
      reason:'E47 explicit unit/marker/joint/time proof scope and capability matching; E48 original stopped-author/cold-request engineering gate passed. One additional invalid result after source repair; preserve all prior replies, costs and necessary questions. No Plan or battle approval.'})});
  }else if(line.startsWith('review-author-handoff:')){
    const workId=line.slice('review-author-handoff:'.length),state=await run.inspect(),work=state.work.find(w=>w.id===workId);
    log({kind:'review_author_handoff',...await run.reconsiderUnstartedReviewResolution({workId,expectedResultRef:work?.resultRef,
      reason:'E106 Product and cold recovery gates passed. Return the unexecuted legacy review method and all original review obligations to one author, with current proof/capability authorization. Preserve old sources, draft, history and fees; no Native success or Plan approval is implied.'})});
  }else if(line==='joint-author'&&arm==='D'){
    const state=await run.inspect(),authorId='capability-update:r'+state.draftRevision+':bounded-joint-temporal:decision';
    if(state.draftRevision!==26)throw Error('This named capability continuation is scoped to actual D r26; inspect a changed draft before selecting another task');
    if(!state.work.some(w=>w.id===authorId))await run.requestDecision({id:authorId,
      question:'当前军表与Plan仍是你的r26。已验证的bounded_joint_temporal能力现在可用；这只是工具可用性更新，没有给你的方案新增实验结论。处理当前Plan保留的必要联合到达问题：明确哪些具体单位必须在哪个目标、哪个控点检查时点同时符合资格并控制目标；由你选择行动安排和需使用的具体卡牌/能力，再通过现有nextInvestigation和方法工作单调用工具。若原必要主张实际不是你要采用的计划前提，应明确修订范围和理由，不能用独立单单位路径合并成共同状态或默认为已证。有限范围最多第二回合，对手仅合法pass/阶段选择，不含战斗/整场模拟/未来实得分。同一共享状态遵守真实进场资源、卡耗竭、底盘、路径和Native控制。有限无见证不等于不可达；事实结果交回你决定保留/修改。当前真实单位规模和卡牌取自当前事实来源；旧large描述是否适用也由你按当前事实澄清。保留其余有效策略、旧来源与全部必要未解，不启动对局、不自动批准Plan。工具参数以当前工具目录为准；不要采用工程测试安排。'});
    log({kind:'author_queued',workId:authorId});
  }else if(line.startsWith('correct-assignment:')){
    const correctionFile=path.resolve(root,line.slice('correct-assignment:'.length));
    if(!correctionFile.startsWith(root+'/build/'))throw Error('Assignment correction must be an explicit workspace build artifact');
    log({kind:'assignment_corrected',...await run.correctDecisionAssignment(await read(correctionFile))});
  }else if(line.startsWith('queue-decision:')){
    const taskFile=path.resolve(root,line.slice('queue-decision:'.length));
    if(!taskFile.startsWith(root+'/build/'))throw Error('Decision task must be an explicit workspace build artifact');
    const task=await read(taskFile),state=await run.inspect();
    if(state.work.some(w=>w.id===task.id))throw Error('Decision task already exists; inspect and continue it instead');
    await run.requestDecision(task);log({kind:'author_queued',workId:task.id,taskFile:path.relative(root,taskFile)});
  }else if(line==='comparison-progress'||line==='stage'){
    await prepareRosterProductNextStageV1(run,job);
    const state=await run.inspect(),draft=await run.currentDraft();
    log({kind:'product_stage',cycle:await assessRosterProductHypothesisCycleV1({state,draft,readArtifact:run.readArtifact})});
  }else if(line==='assessment'){
    log({kind:'final_assessment',...await run.finalAssessment()});
  }else if(line==='resolve-reviews'){
    log({kind:'review_resolution',...await run.resolveFinalReviews()});
  }else if(line==='reviews'){
    await prepareRosterProductNextStageV1(run,job);
    const state=await run.inspect(),draft=await run.currentDraft();
    const cycle=await assessRosterProductHypothesisCycleV1({state,draft,readArtifact:run.readArtifact});
    if(!cycle.comparisonResolved)log({kind:'comparison_before_final_reviews',cycle});
    else log({kind:'review_jobs',...await run.requestFinalReviews()});
  }else if(line==='loss-recheck'){
    const state=await run.inspect(),work=state.work.filter(w=>w.role==='roster_workflow_final_review'&&w.reviewDomain==='combat_and_losses'&&w.draftRevision===state.draftRevision).sort((a,b)=>(b.reviewRound??1)-(a.reviewRound??1))[0];
    const next=createRosterLossDeclarationRecheckV1({work});
    if(state.work.some(w=>w.id===next.id))throw Error('Named recheck already exists; do not enqueue again');
    await run.enqueue([next]);log({kind:'loss_recheck_queued',workId:next.id});
  }else if(line==='component-author'&&arm==='C'){
    const state=await run.inspect(),prefix=`final-review:r${state.draftRevision}:component_choices`,
      ids=[prefix+':check:1',prefix+':check:2'],authorId=`review-resolution:r${state.draftRevision}:inventory-and-purchase:decision`;
    if(ids.some(id=>state.work.find(w=>w.id===id)?.status!=='evidence_ready'))throw Error('Both named current component checks must be complete');
    if(!state.work.some(w=>w.id===authorId))await run.requestDecision({id:authorId,
      question:'Resolve the two exact current component findings. The inventory extractor now matches explicit unit facts but could not bind the summary subset; ambiguity is not proof of a wrong purchase. Clarify the named unit referents using the current complete Plan/component purposes without changing correct inventory facts. The purchase check found no support for the asserted rule that adding an affordable card must displace an existing card. Resolve that factual premise with the actual rule/candidate tools or withdraw it and make an evidence-based strategic choice; do not restate the unsupported constraint as fact. Roster changes remain your choice through the normal Builder tools, not a Host-selected replacement. Preserve unrelated valid strategy and use the ordinary joint army/Plan commit.',
      inputs:{inventoryReview:{source:'work',id:ids[0],pointer:'/value'},purchaseReview:{source:'work',id:ids[1],pointer:'/value'}}});
    log({kind:'author_queued',workId:authorId});
  }else if(line==='inventory-author'&&arm==='C'){
    const state=await run.inspect(),work=state.work.find(w=>w.id===target),authorId=target+':author';
    if(work?.status!=='evidence_ready')throw Error('Inventory check is not complete');
    if(!state.work.some(w=>w.id===authorId))await run.requestDecision({id:authorId,
      question:'The current Plan has the exact Native-inventory contradictions in inventoryReview. Choose and submit the correction through the normal joint army/Plan author tools under current rosterEditAuthority. Preserve valid unrelated strategy. These are known inventory contradictions, not a request to repeat the same Native audit or prove an unrelated strategic optimum. If changing purchased inventory is your intended choice, use the actual Builder mutation and explain its strategic trade-off; otherwise correct the dependent Plan claims and purposes. No Host-selected army change or approval.',
      inputs:{inventoryReview:{source:'work',id:target,pointer:'/value'}}});
    log({kind:'author_queued',workId:authorId});
  }else if(line==='reinterpret-saved'){
    const state=await run.inspect(),work=state.work.find(w=>w.id===target);
    if(arm==='C')log({kind:'prepared_saved_reply',...await run.reinterpretInventoryClaims({workId:target,
      expectedResultRef:work.resultRef,expectedReplyRef:work.operationState.calls.at(-1).replyRef,
      reason:'E49 subject-scoped count-field mapping and saved extractor-contract restoration. Same-product cold gate passed; reinterpret immutable paid reply, no model call, no Native query.'})});
    else log({kind:'prepared_saved_reply',...await run.revalidateRoleReply({workId:target,
      reason:'E49 inactive nullable command field normalization. Exact paid authorize_inquiry is retained; same-product cold gate passed. No new model call or rewritten authorization.'})});
  }else if(line.startsWith('reinterpret-inventory:')&&arm==='C'){
    const selected=line.slice('reinterpret-inventory:'.length),state=await run.inspect();
    const work=state.work.find(item=>item.id===selected);
    if(!work?.resultRef)throw Error('Named inventory result is not present');
    log({kind:'prepared_saved_reply',...await run.reinterpretInventoryClaims({workId:selected,
      expectedResultRef:work.resultRef,expectedReplyRef:work.operationState.calls.at(-1).replyRef,
      reason:'E50/E53 explicit-subject, non-vacuous empty-set and subject-field-domain contracts. Product single-step/cold-recovery gates passed. Reinterpret the immutable reply without Provider call; wrong extraction returns to its own repair lane, not the Plan author or a nonexistent-field inquiry.'})});
  }else if(line.startsWith('revalidate-role:')){
    log({kind:'paid_reply_revalidation',...await run.revalidateRoleReply({workId:line.slice('revalidate-role:'.length),
      reason:'Current concrete source-contract repair after its same-product saved-reply and cold-recovery gate. Reinterpret only the immutable saved reply; preserve original output, calls, fees, current draft and all necessary unknowns. No Provider replay or approval.'})});
  }else if(line.startsWith('resume-correction:')){
    log({kind:'correction_resumed',...await run.resumeRoleCorrection({workId:line.slice('resume-correction:'.length),
      reason:'Current concrete source-contract repair after its same-product single-step and cold-recovery gate. Core selects and records the exact repairKind/version and permits one post-fix continuation only; preserve old replies, counters, fees, army/Plan and required unknowns. No battle or automatic approval.'})});
  }else if(line.startsWith('handoff-owner:')){
    log({kind:'author_handoff',...await run.handoffStrategyAuthor({workId:line.slice('handoff-owner:'.length)})});
  }else if(line.startsWith('reconsider-joint-contract:')){
    const workId=line.slice('reconsider-joint-contract:'.length),state=await run.inspect(),work=state.work.find(w=>w.id===workId);
    log({kind:'method_contract_reconsideration',...await run.reconsiderUnstartedMethodContract({workId,
      expectedResultRef:work?.resultRef,operation:'bounded_joint_temporal',
      reason:'E112 explicit intent/Native geometry ownership; same-product handoff and cold gate passed. All proposed operations remain unexecuted. Reconsider against the actual revised interface; preserve paid result, necessary question, draft and fees. No successful result or strategy choice is supplied by Host.'})});
  }else if(line.startsWith('reconsider-repair:')){
    const workId=line.slice('reconsider-repair:'.length),state=await run.inspect();
    const work=state.work.find(w=>w.id===workId);
    log({kind:'repair_method_reconsideration',...await run.reconsiderUnstartedToolRepair({
      workId,expectedResultRef:work?.resultRef,
      reason:'E95 shared repair policy and same-product/cold handoff verified. The saved old instruction forced the same operation; reconsider only this entirely unexecuted method. Preserve all observations, unknowns, original replies and fees; no Plan/battle approval.'})});
  }else if(line.startsWith('recover-temporal-invariant:')){
    const workId=line.slice('recover-temporal-invariant:'.length),state=await run.inspect();
    const work=state.work.find(w=>w.id===workId);
    log({kind:'temporal_invariant_recovery',...await run.recoverCompletedTemporalInvariant({workId,expectedResultRef:work?.resultRef,
      reason:'E115 Native grass-removal scope repair and Product/cold gates passed. Same author request and frozen source, retained old result/counters, no strategy edits or model repair.'})});
  }else if(line.startsWith('retry-network:')){
    const selected=line.slice('retry-network:'.length),state=await run.inspect();
    const work=state.work.find(item=>item.id===selected),dispatch=work?.failure?.providerDispatch;
    if(!dispatch)throw Error('Named work has no recorded failed Provider dispatch');
    log({kind:'network_retry_authorized',...await run.retryProviderDispatch({workId:selected,dispatch,
      authorizationId:'user-CD-source-repair-network-recovery-e49-20261031',allowUnknownCharge:true,
      reason:'User-authorized single recovery after transport interruption. Preserve the original pending request, body identity, unknown charge and all prior semantic counters. No new review scope or battle.'})});
  }else if(line.startsWith('value-review:')){
    const selected=line.slice('value-review:'.length),state=await run.inspect();
    const author=state.work.find(work=>work.id===selected);
    const grant=author?.inputs?.comparisonReviewAuthorization?.value;
    if(!grant?.cycleId||author.status!=='evidence_ready')throw Error('Current authorized author must be complete');
    log({kind:'comparison_value_review',...await run.requestComparisonDecisionValueReview({cycleId:grant.cycleId,authorWorkId:selected})});
  }else if(line==='recover-reads'){
    log({kind:'interrupted_reads_recovery',...await run.recoverInterruptedQueries({ownership})});
  }else if(line.startsWith('return-read:')){
    const workId=line.slice('return-read:'.length),state=await run.inspect(),work=state.work.find(w=>w.id===workId);
    const requestRef=work?.operationState?.pending?.requestRef??work?.interruptedReadReturn?.originalPending?.requestRef;
    if(!requestRef)throw Error('Named interrupted read has no exact retained request');
    log({kind:'interrupted_read_method_return',...await run.returnInterruptedReadToMethod({workId,requestRef,ownership,
      reason:'E119 actual target-reference contract and E120 immutable-snapshot source fixes passed their gates. E121 same-product interrupted-read/method/cold-request gates passed. Explicitly stop the prior isolated search with known intent-parameter mismatch; retain its exact original request, all prior evidence, failures and costs. No final receipt or negative reachability conclusion is known. The real method owner must inspect the current contract and select any new method; do not automatically reissue old 0,0 anchors or expand bounds.'})});
  }else if(line==='sync'){
    stop=true;const result=await run.advance({concurrency:1});
    log({kind:'synchronized',ran:result.ran,pausedBeforeDispatch:result.pausedBeforeDispatch});
  }else if(line==='advance'||line==='capture'||line.startsWith('advance:')){
    capture=line==='capture';stop=false;
    const selected=line.startsWith('advance:')?line.slice(8):target;
    if(!(await run.inspect()).work.some(work=>work.id===selected))throw Error('Named workflow item not found');
    const result=await run.advance({concurrency:1,priorityComparisonPurposeWorkId:selected});
    stop=true;capture=false;log({kind:'advanced',ran:result.ran});
  }else if(line!=='status')throw Error('Allowed commands: prepare, stage, comparison-progress, reviews, inventory-author, component-author, reinterpret-saved, reinterpret-inventory:workId, retry-network:workId, capture, advance[:workId], status, close');
  await status();
}catch(error){stop=true;capture=false;log({kind:'error',code:error.code??error.message,detail:error.detail});}}}
finally{input.close();log({kind:'closed'});}
});}finally{await product.closeDecisionWorkflows();await adapter.close();}
