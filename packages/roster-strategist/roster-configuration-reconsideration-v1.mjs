// One source-contract notification to a retained, unresolved author. This is
// not permission to replay Native, clear reviews or choose a different army.
import {projectRosterStrategyRepairOutputV1} from './roster-workflow-semantic-repair-v1.mjs';
import {isRosterWorkflowNonRevisionOutcomeV1,projectRosterWorkflowDeclaredBlockersV1} from './roster-workflow-decision-records-v1.mjs';
import {createRosterWorkflowOwnershipIndexV1} from './roster-workflow-ownership-v1.mjs';
import {needsRosterParticipantConfigurationV1,ROSTER_PARTICIPANT_CONFIGURATIONS_SCHEMA_V1} from './roster-participant-configuration-v1.mjs';
import {projectRosterAuthorQuestionReconsiderationV1} from './roster-author-question-contract-v1.mjs';
import {projectRosterStrategyProgressReconsiderationV1} from './roster-strategy-progress-contract-v1.mjs';
import {projectRosterActionAvailabilityReconsiderationV1} from './roster-action-availability-reconsideration-v1.mjs';
import {projectRosterInquiryHandoffReconsiderationV1} from './roster-completed-inquiry-handoff-v1.mjs';
import {projectRosterExternalRouteReturnV1} from './roster-external-route-observation-v1.mjs';
const copy=structuredClone;
async function reconsiderOmittedRouteConcern({state,readArtifact}){
  // The original blocker remains signed. Offer its owner one corrected intake only
  // when an actual delivered concern was omitted and the cited Native interface exists.
  const blocked=await projectRosterWorkflowDeclaredBlockersV1({state,readArtifact});
  for(const b of blocked){
    if(b.declaration.kind!=='capability_unavailable')continue;
    const prior=state.work.find(w=>w.id===b.sourceWorkId);
    if(!prior.investigationFrontierOf||!prior.investigationOwnerId||prior.inputs.routeCapabilityReturn)continue;
    const id=prior.id+':route-capability-return';
    if(state.work.some(w=>w.id===id))continue;
    const result=(await readArtifact(prior.resultRef)).value;
    const call=prior.operationState?.calls?.find(c=>c.replyRef===result.originalReplyRef);
    if(!call?.requestRef)continue;
    const request=await readArtifact(call.requestRef);
    const returned=request.promptNodes?.find(n=>n.kind==='returned_review_concern_owner'&&n.version===1);
    const local=state.work.find(w=>w.id===prior.investigationOwnerId);
    if(!returned?.concerns?.length||!local?.resultRef||returned.sourceOwnerId!==local.id||returned.sourceResultRef!==local.resultRef)continue;
    const unaddressed=returned.concerns.filter(q=>!result.decisions[0].dataQuestions?.some(row=>row.question===q));
    if(!unaddressed.length)continue;
    for(const number of b.declaration.evidenceNumbers){
      const entry=state.evidence[number-1];
      if(!entry?.id.startsWith('tool-contract:'))continue;
      const descriptor=await readArtifact(entry.artifactRef),lab=descriptor.laboratory;
      if(descriptor.schema!=='roster_workflow_tools_v1'||lab?.sourceStateHash!==state.scope.source
        ||lab.rulesRuntimeHash!==state.scope.rules||lab.releaseBinding?.manifestHash!==state.scope.releaseManifest)continue;
      const offers=descriptor.operations.filter(op=>['bounded_unit_temporal','bounded_joint_temporal'].includes(op.operation)
        &&op.proofScope?.operation===op.operation&&op.argumentsShape?.throughRound);
      if(!offers.length)continue;
      return {id,role:prior.role,bindings:copy(prior.bindings),draftRevision:state.draftRevision,
        investigationFrontierOf:prior.investigationFrontierOf,investigationOwnerId:local.id,
        reconsidersFrontierOf:prior.id,reconsidersDecisionOf:prior.id,
        inputs:{...copy(prior.inputs),previousStrategicDecision:{source:'evidence',id:'role:'+prior.id,pointer:''},
          routeCapabilityReturn:{source:'literal',value:{sourceResultRef:prior.resultRef,sourceOutcomeRef:prior.draftOutcomeRef,
            sourceRequestRef:call.requestRef,unaddressed,contractId:entry.id,contractRef:entry.artifactRef,contractNumber:number,
            offers:offers.map(({operation,argumentsShape,proofScope})=>({operation,argumentsShape,proofScope})),
            routeProven:false,experimentAuthorized:false,planApproved:false,
            instruction:'You own the missing opening choice. Name the unit, entry and objective if you depend on a specific line. Use the listed conditional Native tools only through your own scoped inquiry. You may instead revise the actual Plan or explicitly explain that this opening is conditional and record each questioned item. A real remaining capability gap must specify the missing observation despite these bounded offers. No guaranteed arrival or score follows from the offer. Do not requery static geometry.'}}}};
    }
  }
  return null;
}
export async function projectRosterConfigurationReconsiderationV1({state,readArtifact}){
  if(!state.work.some(w=>w.status==='running'||w.operationState?.pending)
    &&state.work.some(w=>(w.investigationFrontierOf||w.inputs?.initialRetentionReview)&&w.draftOutcomeRef&&w.draftRevision===state.draftRevision)
    &&state.work.every(w=>w.status!=='ready'||w.role==='roster_workflow_final_review')){
    const supplied=await projectRosterExternalRouteReturnV1({state,readArtifact});if(supplied)return supplied;
    const corrected=await reconsiderOmittedRouteConcern({state,readArtifact});if(corrected)return corrected;
  }
  if(state.work.some(w=>w.status==='running'||w.status==='ready'||w.operationState?.pending))return null;
  const initial=state.work.find(w=>w.id==='product:initial-army-and-plan');
  const emptyId='product:initial-army-and-plan:empty-builder-v1';
  const budgetOwnerId='product:initial-army-and-plan:builder-ledger-v1';
  const last=state.work.find(w=>w.id===initial?.id+':repair:repair:repair'&&w.status==='evidence_ready'
    &&w.repairGeneration===3&&w.draftRevision===0&&w.draftOutcomeRef&&w.resultRef);
  if(state.draftRevision===0&&last&&!state.work.some(w=>w.id===budgetOwnerId)
    && Object.entries(last.bindings).every(([key,val])=>state.scope[key]===val)){
    const draft=await readArtifact(state.draftRef),outcome=await readArtifact(last.draftOutcomeRef);
    if(draft.mode==='editable'&&!draft.plan&&draft.candidateInput.units.length===0&&outcome.status==='draft_input_rejected'
      &&outcome.code==='ROSTER_WORKFLOW_DRAFT_UNIT_REMOVE_INVALID'){
      const result=await readArtifact(last.resultRef);
      return {id:budgetOwnerId,role:last.role,draftRevision:0,bindings:copy(last.bindings),reconsidersDecisionOf:last.id,
        inputs:{...copy(initial.inputs),previousPurchases:{source:'literal',value:{lastProposal:result.value?.decisions?.[0]?.mutation,
          previousResultRef:last.resultRef,previousOutcomeRef:last.draftOutcomeRef,reason:outcome.code}},
          question:{source:'literal',value:{...initial.inputs.question.value,goal:'用当前金额、起始槽和卡牌加槽重新核算你想买的整套军表，并提交完整首稿。所有被拒军表都未进入草案，所以只列本次实际保留或新增的单位，用独立实例ID；去掉一个拟购单位只需省略该行。按编制与升级价格、气和槽总数解出本席目标。'}}}};
    }
  }
  if(initial?.status==='evidence_ready'&&initial.draftRevision===0&&state.draftRevision===0
    &&initial.resultRef&&initial.draftOutcomeRef&&!state.work.some(w=>w.id===emptyId)
    &&Object.entries(initial.bindings).every(([k,v])=>state.scope[k]===v)){
    const draft=await readArtifact(state.draftRef);
    const result=await readArtifact(initial.resultRef),choice=result.value?.decisions?.[0];
    const outcome=await readArtifact(initial.draftOutcomeRef);
    const missingAudit=choice?.workflowBlocker?.kind==='external_input_required'
      && (choice.workflowBlocker.explanation.includes('current_builder_not_available')
        || (/(实际候选|具体候选|concrete candidate|proposed candidate)/i.test(choice.workflowBlocker.explanation)
          && /(审计结果|candidate audit)/i.test(choice.workflowBlocker.explanation)
          && initial.inputs.menu?.id==='product:builder-menu'
          && state.evidence.some(row=>row.id===initial.inputs.menu.id&&row.artifactRef)));
    if(draft.mode==='editable'&&!draft.plan&&draft.candidateInput.units.length===0
      &&draft.candidateInput.tacticalCardRecordKeys.length===0&&choice?.disposition==='retain'
      &&!choice.nextInvestigation&&(!choice.workflowBlocker||missingAudit)
      &&isRosterWorkflowNonRevisionOutcomeV1(outcome,choice)){
      return {id:emptyId,role:initial.role,draftRevision:0,bindings:copy(initial.bindings),reconsidersDecisionOf:initial.id,
        inputs:{...copy(initial.inputs),emptyBuilder:{source:'literal',value:{currentCandidate:copy(draft.candidateInput),
          sourceDraftRef:state.draftRef,previousResultRef:initial.resultRef,previousOutcomeRef:initial.draftOutcomeRef,
          nativeAuditAvailable:false,role:'author_selects_first_purchases'}},question:{source:'literal',value:{
            ...initial.inputs.question.value,goal:'你是这个空表的建军作者。请实际写入你选择的第一批单位、战术卡和初步 Plan，目标是本场参赛。已有分数、地图、阵营、规则来源和可编辑 Builder 菜单。空表是精确的当前草案，可以直接开始选购。请把选择落实为结构化 revise/mutation。需要审计时可以先用 builder_audit 检查你选出的具体候选。未花光资源的合法中间修订可以继续。'}}}};
    }
  }
  const markerSelection=await reconsiderPriorMarkerSelection(state,readArtifact);
  if(markerSelection)return markerSelection;
  const inquiryHandoff=await projectRosterInquiryHandoffReconsiderationV1({state,readArtifact});
  if(inquiryHandoff)return inquiryHandoff;
  const progressRepair=await projectRosterStrategyProgressReconsiderationV1({state,readArtifact});
  if(progressRepair)return progressRepair;
  const availabilityRepair=await projectRosterActionAvailabilityReconsiderationV1({state,readArtifact});
  if(availabilityRepair)return availabilityRepair;
  const coverageRepair=await projectRosterAuthorQuestionReconsiderationV1({state,readArtifact});
  if(coverageRepair)return coverageRepair;
  const owns=createRosterWorkflowOwnershipIndexV1(state);
  const current=w=>w&&w.status!=='superseded'&&Object.entries(w.bindings??{}).every(([k,v])=>state.scope[k]===v);
  for(const goal of [...state.work].reverse()){
    const previous=state.work.find(w=>w.id===goal.investigationHandoff?.decisionId);
    if(!current(goal)||!current(previous)||previous.role!=='roster_workflow_strategy_decision'
      ||previous.investigationFrontierOf!==goal.id||previous.status!=='evidence_ready'
      ||!previous.resultRef||!previous.draftOutcomeRef||previous.inputs.configurationContractChange)continue;
    const id=previous.id+':configuration-contract-v1';
    if(state.work.some(w=>w.id===id))continue;
    if(!previous.inputs.sourceInterpretationChallenges?.value?.some(c=>
      c.kind==='source_interpretation_challenge'&&c.diagnostic?.code==='necessary_fact_has_no_new_material_evidence'))continue;
    const outcome=await readArtifact(previous.draftOutcomeRef),decision=outcome.decision;
    if(!['retain','retained'].includes(outcome.status)||decision?.disposition!=='retain'
      ||decision.nextInvestigation||!decision.requiredData?.length)continue;
    const unboundSources=[];
    for(const work of state.work){
      if(work.role!=='roster_workflow_tool'||work.status!=='evidence_ready'||!work.resultRef
        ||owns(work.id)?.goalId!==goal.id)continue;
      const request=work.inputs.request?.value,binding=request?.comparisonBinding;
      if(!binding||!needsRosterParticipantConfigurationV1({scope:request.experimentScope,binding,operation:request.operation})
        ||request.experimentScope?.participantConfigurations?.length||binding.participantConfigurations?.length)continue;
      const result=await readArtifact(work.resultRef),value=result.value;
      if(result.kind!=='tool_receipt'||value?.status!=='completed'||value.contextRef!==null
        ||value.participantConfigurationCheck||value.experimentOrigin?.sourceWorkId!==work.id)continue;
      unboundSources.push({workId:work.id,resultRef:work.resultRef,operation:value.operation,
        selectedContextRef:value.contextRef,comparisonId:binding.comparisonId,arm:binding.arm,
        declaredArmDescription:binding.armDescription,participantUnitIds:copy(request.experimentScope.participantUnitIds),
        conclusion:'No typed participant configuration was checked; prose did not change the selected root army'});
    }
    if(!unboundSources.length)continue;
    const change={version:1,sourceContract:'roster_participant_configuration_v1',sourceWorkId:previous.id,
      sourceResultRef:previous.resultRef,unboundSources,configurationSchema:copy(ROSTER_PARTICIPANT_CONFIGURATIONS_SCHEMA_V1),
      nativeReplayed:false,historyReset:false,planApproved:false,
      instruction:'The previous method described an arm in prose without a typed configuration selection/check. '+
        'The product now compares declared participantConfigurations with the exact selected candidate before measurement. '+
        'candidate_context creates an explicitly chosen legal alternative; a scenario changes geometry, not composition/upgrades. '+
        'Reconsider the still-unresolved original question once using this corrected contract. Choose the needed bounded method, '+
        'or a reasoned revision/retain with its unresolved obligations. Do not repeat an identical wrong measurement, copy actual '+
        'configuration into an incompatible intention merely to pass, or treat this engineering notification as evidence of superiority. '+
        'No strategy is selected by Host and prior reviews/costs/replies remain unchanged.'};
    return {id,role:previous.role,bindings:copy(previous.bindings),draftRevision:state.draftRevision,
      investigationFrontierOf:goal.id,investigationOwnerId:previous.investigationOwnerId,reconsidersFrontierOf:previous.id,
      inputs:{...copy(previous.inputs),
        previousStrategicDecision:{source:'evidence',id:'role:'+previous.id,pointer:'',scopeUsage:'historical_reference'},
        configurationContractChange:{source:'literal',value:change},
        question:{source:'literal',value:{goal:'配置选择合同已修复，请重新决定原未完成实验如何继续；不是再次提交相同测量。',
          originalAssignment:copy(previous.inputs.question?.value??null),instruction:change.instruction}}}};
  }
  return null;
}

async function reconsiderPriorMarkerSelection(state,readArtifact){
  for(const work of state.work){
    if(work.role!=='roster_workflow_strategy_decision'||work.status!=='evidence_ready'
      ||work.draftRevision!==state.draftRevision||!work.resultRef||!work.draftOutcomeRef
      ||!work.operationState?.authorDecisionHandoff||work.inputs.retainedMarkerSelection
      ||state.work.some(w=>w.reconsidersDecisionOf===work.id||w.reconsidersFrontierOf===work.id)
      ||Object.entries(work.bindings).some(([k,v])=>state.scope[k]!==v))continue;
    const result=await readArtifact(work.resultRef),d=result.value?.decisions?.[0],block=d?.workflowBlocker;
    if(block?.kind!=='external_input_required'||block.questionNumbers.length!==1||d.nextInvestigation
      ||!isRosterWorkflowNonRevisionOutcomeV1(await readArtifact(work.draftOutcomeRef),d))continue;
    const question=d.dataQuestions[block.questionNumbers[0]-1]?.question;
    const handoff=work.operationState.authorDecisionHandoff;
    if(handoff.reason!=='proof_capability_unsupported'||!handoff.capabilityDiagnostic?.unmetProofObligations?.some(o=>
      o.observation==='route_feasibility'&&o.roundScope.kind==='bounded_rounds'&&handoff.questions[o.questionNumber-1]?.question===question))continue;
    const selections=new Map(),draft=await readArtifact(state.draftRef);
    for(const call of work.operationState.calls){
      const reply=await readArtifact(call.replyRef),request=await readArtifact(call.requestRef);
      if(reply.providerFailure||reply.receipt?.paidProviderCall!==true||reply.receipt.contextHash!==request.contextHash
        ||request.promptNodes?.find(n=>n.kind==='workflow_role_assignment')?.workId!==work.id)continue;
      const mapped=projectRosterStrategyRepairOutputV1({request,output:reply.output});
      if(mapped.errors.length)continue;
      const proposal=mapped.output?.decisions?.[0];
      for(const o of proposal?.nextInvestigation?.proofContract?.obligations??[]){
        const s=o.spatialScope;
        if(proposal.dataQuestions[o.questionNumber-1]?.question!==question||o.observation!=='route_feasibility'
          ||o.roundScope.kind!=='bounded_rounds'||o.proofRequirement!=='conditional_witness'
          ||s?.relation!=='single_unit_single_target'||s.unitIds.length!==1||s.markerIds.length!==1
          ||!draft.candidateInput.units.some(u=>u.unitInstanceId===s.unitIds[0]))continue;
        const selected={unitId:s.unitIds[0],markerId:s.markerIds[0],throughRound:o.roundScope.throughRound,planClaimPath:o.planClaimPath};
        selections.set(JSON.stringify(selected),{...selected,sourceReplyRef:call.replyRef,sourceRequestRef:call.requestRef});
      }
    }
    if(selections.size!==1)continue;
    const historical=[...selections.values()][0],id=work.id+':marker-selection-v1';
    if(state.work.some(w=>w.id===id))continue;
    const instruction='This is your own earlier explicit unit–marker proposal for this exact question and draft. It is a proposal, never an executed or verified route. You own the selection. Confirm it with its conditions, choose a different pair from the current roster and map, revise the Plan, or explain specifically why external input is still needed.';
    return {id,role:work.role,draftRevision:work.draftRevision,bindings:copy(work.bindings),reconsidersDecisionOf:work.id,
      inputs:{...copy(work.inputs),retainedMarkerSelection:{source:'literal',value:{historical,question,
        sourceResultRef:work.resultRef,sourceOutcomeRef:work.draftOutcomeRef,confirmed:false,routeProven:false,instruction}},
        question:{source:'literal',value:{...copy(work.inputs.question.value),retainedOption:historical,unresolvedQuestion:question,instruction}}}};
  }
  return null;
}
