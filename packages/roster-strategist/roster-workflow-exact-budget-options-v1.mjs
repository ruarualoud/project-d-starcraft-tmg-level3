import {hashStarcraftTmgContract as hash} from '../authoritative-engine/referee-crypto-v1.mjs';
import {searchRosterExactBudgetRepairsV1,searchRosterJointBudgetRepairsV1} from './roster-exact-budget-repair-search-v1.mjs';

function directoryId(scope){
  return 'exact-budget-options:v3:'+hash([scope.army,scope.rules,scope.source]);
}
function findDirectory(state){
  const id=directoryId(state.scope);
  return [id,id.replace(':v3:',':v2:'),id.replace(':v3:',':v1:')].map(key=>state.evidence.find(e=>e.id===key)).find(Boolean);
}

export async function prepareRosterExactBudgetOptionsV1({state,draft,verdict,builderPort,dispatch}){
  if(draft?.mode!=='editable'||!draft.candidateInput?.units?.length||!verdict?.summary
    ||verdict.candidateHash!==state.scope.army||verdict.summary.mineralSpent>=draft.candidateInput.mineralBudget
    ||state.evidence.some(e=>e.id===directoryId(state.scope)))return;
  const query=searchRosterExactBudgetRepairsV1({sourceCandidateInput:draft.candidateInput,armyBuilderPort:builderPort,
    maximumMatches:4,maximumBuilderEvaluations:12,maximumMenuNodes:250000});
  const id=directoryId(state.scope),bindings=Object.fromEntries(['army','rules','source'].map(k=>[k,state.scope[k]]));
  const options=[];
  const joint=searchRosterJointBudgetRepairsV1({sourceCandidateInput:draft.candidateInput,armyBuilderPort:builderPort,verdict});
  for(const match of [...joint.matches,...query.matches]){
    if(options.some(option=>option.candidateHash===match.candidateHash))continue;
    const sourceEvidenceId='tool:'+id+':'+match.candidateHash;
    if(!state.evidence.some(e=>e.id===sourceEvidenceId)){
      const audit=builderPort.evaluateRosterCandidate(match.candidateInput);
      if(audit.status!=='legal'||audit.candidateHash!==match.candidateHash||audit.verdictHash!==match.rulesVerdictHash
        ||audit.auditResultHash!==match.rulesAuditResultHash||audit.summary.mineralSpent!==query.mineralBudget
        ||match.vespeneSpent!==undefined&&audit.summary.vespeneSpent!==match.vespeneSpent)
        throw Error('ROSTER_EXACT_OPTION_NATIVE_AUDIT_MISMATCH');
      await dispatch({type:'publish_evidence',id:sourceEvidenceId,title:'Native Builder audit of exact-budget alternative',
        kind:'tool_receipt',bindings,conditions:['Read-only audit of a proposed roster on this frozen source'],
        value:{operation:'builder_audit',status:'completed',request:{candidateInput:match.candidateInput},receipt:audit}});
    }
    options.push({sourceEvidenceId,candidateHash:match.candidateHash,mineralSpent:match.mineralSpent,
      ...(match.vespeneSpent!==undefined?{vespeneSpent:match.vespeneSpent,removedUpgrade:match.removedUpgrade}:{}),
      addedTacticalCardRecordKeys:match.addedTacticalCardRecordKeys,addedUnitPackages:match.addedUnitPackages,
      candidatePointer:'/request/candidateInput'});
  }
  await dispatch({type:'publish_evidence',id,title:'Native exact-budget options for this unchanged editable army',
    kind:'tool_receipt',bindings,conditions:['Finite mineral and joint-resource searches. Existing units retained; affected upgrade explicitly listed. No strategic ranking or draft mutation.'],
    value:{schema:'roster_workflow_exact_budget_options_v1',sourceCandidateHash:query.sourceCandidateHash,
      sourceMineralSpent:query.sourceMineralSpent,mineralBudget:query.mineralBudget,searchScope:query.searchScope,
      searchTruncated:query.searchTruncated,searchReceiptHash:query.receiptHash,
      jointResourceSearch:{distinctCardSets:joint.distinctCardSets,scope:joint.searchScope,receiptHash:joint.receiptHash,trials:joint.trials,exhaustive:false},options}});
}

export async function rosterExactBudgetAuthorInputsV1({state,readArtifact}){
  const entry=findDirectory(state);
  if(!entry)return {};
  const value=await readArtifact(entry.artifactRef);
  if(value.sourceCandidateHash!==state.scope.army||!value.options?.length)return {};
  const options=value.options.map(option=>{
    const index=state.evidence.findIndex(e=>e.id===option.sourceEvidenceId&&e.bindings.army===state.scope.army
      &&e.bindings.rules===state.scope.rules&&e.bindings.source===state.scope.source);
    if(index<0)throw Error('ROSTER_EXACT_OPTION_SOURCE_MISSING');
    return {evidenceNumber:index+1,pointer:option.candidatePointer,mineralSpent:option.mineralSpent,
      ...(option.vespeneSpent!==undefined?{vespeneSpent:option.vespeneSpent}:{}),
      changedUpgrade:option.removedUpgrade??null};
  });
  return {exactBudgetOptions:{source:'literal',value:{sourceEvidenceId:entry.id,sourceCandidateHash:value.sourceCandidateHash,
    sourceMineralSpent:value.sourceMineralSpent,mineralBudget:value.mineralBudget,options,
    distinctJointCardSets:value.jointResourceSearch?.distinctCardSets??null,
    instruction:'Optional Native-audited budget examples. You may design your own units/cards from the entire purchase library and submit explicit edits. To compare an example, first read its evidenceNumber at pointer; explain which tactical trade-off favors your own choice. Example availability or equal spend does not establish value, and a listed candidate remains unselected.'}}};
}

export async function rosterExactBudgetRecoveryV1({state,work,request,readArtifact}){
  const assign=request?.promptNodes?.find(n=>n.kind==='workflow_role_assignment');
  const errors=work.operationState?.correction?.errors,entry=findDirectory(state);
  if(entry&&work.role==='roster_workflow_strategy_decision'&&work.status==='needs_repair'&&!work.operationState?.pending
    &&work.failure?.dispatchOutcome==='completed_invalid'&&assign?.workId===work.id&&assign.scope?.army===state.scope.army
    &&assign.inputs?.exactBudgetOptions?.value?.sourceEvidenceId===entry.id
    &&!request.comparisonOwnerCriterionState?.exactOptionSelectionVersion
    &&errors?.length&&errors.every(e=>['ROSTER_WORKFLOW_BRANCH_SOURCE_STALE','ROSTER_WORKFLOW_BRANCH_SOURCE_KIND_INVALID'].includes(e.code))){
    const last=work.operationState.calls?.at(-1);
    if(last?.replyRef&&last.replyRef===work.operationState.correction.originalReplyRef){
      const wire=(await readArtifact(last.replyRef)).output;
      const selected=(wire.command?.decision??wire.command?.decisions?.[0]??wire.decision??wire.decisions?.[0])?.mutation?.rosterBranchSelection;
      if(assign.inputs.exactBudgetOptions.value.options.some(row=>row.evidenceNumber===selected?.sourceEvidenceNumber))return {
        workId:work.id,repairKind:'native_exact_budget_options',originalReplyRef:last.replyRef,
        recoveryKey:hash({kind:'selected_audit_not_branch',workId:work.id,entry:entry.id}),feedbackVersion:2,
        instruction:'Your earlier decision attached a Builder branch ID to a different full-candidate audit. The revised form makes your choice explicit by full-candidate evidence number. Confirm an exact candidate and author the necessary Plan content, or choose an independent edit. Nothing from the rejected reply has been committed.'};
    }
  }
  if(!entry||work.role!=='roster_workflow_strategy_decision'||work.status!=='needs_repair'||work.operationState?.pending
    ||work.failure?.dispatchOutcome!=='completed_invalid'||assign?.workId!==work.id||assign.scope?.army!==state.scope.army
    ||assign.inputs?.exactBudgetOptions||!errors?.length||!errors.every(e=>['construction_required_work_has_no_next_step',
      'strategy_required_work_has_no_next_step','bounded_investigation_authorization_invalid'].includes(e.code)))return null;
  const value=await readArtifact(entry.artifactRef);
  if(value.sourceCandidateHash!==state.scope.army||!value.options?.length)return null;
  return {workId:work.id,repairKind:'native_exact_budget_options',originalReplyRef:work.operationState.correction.originalReplyRef,
    recoveryKey:hash({workId:work.id,source:entry.id,kind:'native_exact_budget_options'}),feedbackVersion:1,
    instruction:'New, independently audited full-budget candidates are available for your unchanged editable army. Read the exact candidate inputs and choose your own next strategic operation. Prior finite page findings and any inconclusive routes remain valid within their scope. Preserve all prior costs and failed choices. No option, Plan, or release is approved by this new evidence.'};
}
