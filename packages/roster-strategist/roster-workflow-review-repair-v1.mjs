import {prepareRosterFinalFactReviewRequestV1} from './roster-final-fact-policy-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../authoritative-engine/referee-crypto-v1.mjs';
import {createStarcraftTmgOutputContractV1,outputContractRefStarcraftTmgV1,
  validateStarcraftTmgProviderJsonSchemaValueV1 as validate} from '../structured-generation/output-contract-registry-v1.mjs';
import {rosterInventoryRequestIdentityRecoveryV1} from './roster-inventory-claims-v1.mjs';
import {projectRosterReviewObligationsV1} from './roster-role-communication-v1.mjs';
const clone=structuredClone;
const obj=properties=>({type:'object',properties,required:Object.keys(properties),additionalProperties:false});

// Bind an error to one existing check using exact Host-owned identity only.
// No question paraphrase, verdict, citation or missing answer is inferred.
export function rosterReviewErrorCheckIdV1({error,checks=[],bindings=[]}){
  // A rejected provider envelope can still hold the wire-format named table.
  // It has no validated check array or addressable row to patch.
  if(!Array.isArray(checks))return null;
  const ids=new Set(checks.map(c=>c.checkId));
  if(ids.has(error.checkId))return error.checkId;
  const path=error.pointer??error.path;
  const match=typeof path==='string'&&/^\/checks\/(\d+)(?:\/|$)/u.exec(path);
  if(match)return checks[Number(match[1])]?.checkId??null;
  if(typeof error.question!=='string'||!error.question)return null;
  const matched=new Set(checks.filter(c=>c.dataQuestions?.some(q=>q.question===error.question)).map(c=>c.checkId));
  for(const binding of bindings.filter(b=>b.question===error.question)){
    const id=ids.has(binding.handle)?binding.handle:ids.has(binding.checkId)?binding.checkId:null;
    if(id)matched.add(id);
  }
  return matched.size===1?[...matched][0]:null;
}

// A finish that requests another read is ambiguous. Keep both legal actions
// available without asking the model to repeat the same contradictory envelope.
function separateReviewReadAndFinish(request,feedback){
  const props=request.responseFormat.schema.properties;
  const variant=(action,fields)=>obj({action:{...props.action,enum:[action]},...fields});
  const variants=[variant('finish',{checks:{...props.checks,minItems:1}}),
    variant('read',{reads:{...props.reads,minItems:1}})];
  if(props.catalogueQueries)variants.push(variant('catalogue',{catalogueQueries:{...props.catalogueQueries,minItems:1}}));
  const schema=obj({publicReason:props.publicReason,command:{anyOf:variants}});
  const contract=createStarcraftTmgOutputContractV1({id:'roster.workflow_review_operation',version:'1.0.0',
    schemaName:'roster_workflow_review_operation_v1',providerSchema:schema,
    modelOwnedFields:Object.keys(schema.properties),hostOwnedFields:['artifactRef','acceptanceGranted'],
    mapperRef:{id:'roster.review_operation',version:'1.0.0',hash:hash('roster.review_operation.v1')},
    semanticValidatorRef:{id:'roster.workflow_read_role_semantics',version:'1.0.0',hash:hash('roster.workflow_read_role_semantics.v1')},
    description:'Choose read or finish. The original review and source validators still apply.'});
  const instruction='Choose one command. To inspect a missing fact select read and its exact field. To submit your independently supported or unresolved decisions select finish and the assigned checks. Cite the evidence already delivered in each check. The previous mixed proposal is still recorded.';
  const node={kind:'review_semantic_repair',version:1,operationChoiceVersion:2,originalReplyRef:feedback.originalReplyRef,
    originalResponseFormat:clone(request.responseFormat),flaggedCheckIds:[],instruction};
  const next={...request,promptNodes:[...request.promptNodes,node],userMessage:instruction,
    responseFormat:{kind:'provider_strict_json_schema',schemaName:contract.schemaName,
      outputContractRef:outputContractRefStarcraftTmgV1(contract),schema}};
  next.contextHash=hash({priorContextHash:request.contextHash,promptNodes:next.promptNodes,
    userMessage:next.userMessage,responseFormat:next.responseFormat});
  return next;
}

// A rejected check is not a new mandate to rewrite the whole review. The paid
// source stays immutable; explicit model patches still pass ALL old validators.
export function prepareRosterReviewRepairRequestV1(request){
  if(request.roundKind!=='roster_workflow_final_review')return null;
  const feedback=request.promptNodes.find(n=>n.kind==='local_contract_feedback');
  const original=feedback?.originalOutput,checks=original?.checks;
  if(original?.action!=='finish'||!Array.isArray(checks)||!checks.length||!feedback.errors?.length)return null;
  if(original.reads?.length&&feedback.errors.every(e=>e.code==='finish_requires_role_decisions_only'))
    return separateReviewReadAndFinish(request.finalFactReviewState?.version===1?request:prepareRosterFinalFactReviewRequestV1(request),feedback);
  const ids=checks.map(c=>c.checkId);
  if(new Set(ids).size!==ids.length)return null;
  const bindings=request.assignedQuestionReviewState?.bindings
    ??request.promptNodes.find(n=>n.kind==='assigned_question_identity')?.checks??[];
  const flagged=feedback.errors.map(error=>rosterReviewErrorCheckIdV1({error,checks,bindings}));
  // Envelope/unknown-address failures retain their normal correction lane.
  if(flagged.some(id=>!id))return null;
  const props=request.responseFormat.schema.properties,check=clone(props.checks.items);
  const pair=request.promptNodes.find(n=>n.kind==='adjacent_builder_page_measurements');
  const proof=request.promptNodes.find(n=>n.kind==='workflow_role_assignment')?.inputs.reviewProofContext?.value;
  const sourceChecks=new Set(feedback.errors.filter(e=>e.code==='review_subject_is_not_evidence').map(e=>e.checkId));
  const boundSources=pair&&proof&&[pair.previous,pair.latest].every(p=>proof.entries.some(e=>e.evidenceNumber===p.evidenceNumber))
    &&ids.every(id=>sourceChecks.has(id))&&Array.isArray(proof.subjectEvidenceNumbers);
  if(boundSources){
    const readNumbers=request.promptNodes.find(n=>n.kind==='citation_access')?.directlyReadEvidenceNumbers??[];
    const allowed=readNumbers.filter(n=>Number.isSafeInteger(n)&&!proof.subjectEvidenceNumbers.includes(n));
    const citations=check.properties.evidenceNumbers;
    if(allowed.length)citations.items={...citations.items,enum:allowed};
    else citations.maxItems=0;
  }
  const text={type:'string',minLength:1,maxLength:65536};
  const readActions=props.action.enum.filter(action=>['read','catalogue'].includes(action));
  let replacement=check;
  const pairAssessment=feedback.errors.some(e=>e.code==='final_fact_assessment_conflict')
    &&check.properties.assessment?.properties.kind.enum.includes('consistent')
    &&Array.isArray(check.properties.dataQuestions?.items?.properties?.classification?.enum);
  if(pairAssessment){
    const consistent=clone(check),other=clone(check);
    consistent.properties.assessment.properties.kind.enum=['consistent'];
    const category=consistent.properties.dataQuestions.items.properties.classification;
    category.enum=category.enum.filter(k=>k!=='necessary_fact'&&k!=='author_decision');
    const kinds=other.properties.assessment.properties.kind;
    kinds.enum=kinds.enum.filter(k=>k!=='consistent');
    replacement={anyOf:[consistent,other]};
  }
  const requireChoiceCitation=feedback.errors.some(e=>e.code==='authored_choice_requires_current_plan_source');
  if(requireChoiceCitation){
    for(const row of replacement.anyOf??[replacement]){
      const questions=row.properties.dataQuestions;
      if(!questions?.items?.properties?.classification?.enum?.includes('authored_choice'))continue;
      const cited=clone(questions.items),other=clone(questions.items);
      cited.properties.classification.enum=['authored_choice'];
      cited.properties.evidenceNumbers.minItems=Math.max(1,cited.properties.evidenceNumbers.minItems??0);
      const field=other.properties.classification;field.enum=field.enum.filter(k=>k!=='authored_choice');
      questions.items={anyOf:[cited,other]};
    }
  }
  const patches={type:'array',minItems:1,items:obj({checkId:{...text,enum:ids},
    reasonKind:{...text,enum:['reported_error','new_finding']},changeReason:text,replacement})};
  const command=(action,fields)=>obj({action:{...props.action,enum:[action]},...fields});
  const variants=[command('repair',{checkPatches:patches})];
  if(readActions.includes('read'))variants.push(command('read',{reads:{...clone(props.reads),minItems:1}}));
  if(readActions.includes('catalogue')&&props.catalogueQueries)
    variants.push(command('catalogue',{catalogueQueries:{...clone(props.catalogueQueries),minItems:1}}));
  const schema=obj({publicReason:clone(props.publicReason),command:{anyOf:variants}});
  const contract=createStarcraftTmgOutputContractV1({id:'roster.workflow_review_semantic_repair',version:requireChoiceCitation?'1.3.0':pairAssessment?'1.2.0':boundSources?'1.1.1':'1.1.0',
    schemaName:'roster_workflow_review_semantic_repair_v2',providerSchema:schema,
    modelOwnedFields:Object.keys(schema.properties),hostOwnedFields:['artifactRef','acceptanceGranted'],
    mapperRef:{id:'roster.review_check_patch',version:'1.1.0',hash:hash('roster.review_check_patch.v1.1.0.one_operation')},
    semanticValidatorRef:{id:'roster.workflow_read_role_semantics',version:'1.0.0',hash:hash('roster.workflow_read_role_semantics.v1')},
    description:'Explicit per-check correction; unlisted checks are preserved, new findings are declared, original review validation remains required.'});
  const node={kind:'review_semantic_repair',version:1,operationChoiceVersion:1,originalResponseFormat:clone(request.responseFormat),
    ...(pairAssessment?{pairedAssessmentVersion:1}:{}),...(requireChoiceCitation?{authoredChoiceCitationVersion:1}:{}),sourceCitationVersion:boundSources?1:0,originalReplyRef:feedback.originalReplyRef,flaggedCheckIds:[...new Set(flagged)],
    instruction:'Repair only the reported check(s) using checkPatches; unlisted checks remain exactly unchanged. replacement follows its exact schema. When checkId is omitted by that schema, Host binds it from the explicit existing patch target; otherwise it must equal the patch checkId. Do not add forbidden identity fields or rewrite the whole review. reasonKind=reported_error addresses the supplied issue. If reading reveals a REAL issue in another check, explicitly use new_finding and explain the new evidence and why that check must change; do not silently re-review or copy unrelated conclusions. A new finding is allowed and does not get waived. All original source/semantic/release checks still run. Select ONE command. Request new reads with read or catalogue. Cite already delivered evidence inside the replacement check. Select repair to submit checkPatches. A read preserves the pending correction. No army/Plan edit, Native replay, automatic approval or strategic choice is authorized.'};
  if(requireChoiceCitation)node.instruction+=' For each current authored choice, cite the actual current Plan passage with its evidence number INSIDE that question. If you need the passage first choose read with the exact current address in sourceNavigation (deploymentConcept for the opening). A question about the scope of a Native result can instead be an answered fact about that receipt when supported. Keep an actual missing author decision open. Preserve all other corrected checks.';
  if(boundSources)node.instruction+=' For page comparisons both original page receipts are now available through reviewProofContext. Read missing originals. Use replacement.evidenceNumbers only for independent sources delivered to you. You decide whether they contradict or support the actual claim.';
  const next={...request,promptNodes:[...request.promptNodes,node],
    userMessage:'LOCAL REVIEW CORRECTION: '+node.instruction,
    responseFormat:{kind:'provider_strict_json_schema',schemaName:contract.schemaName,
      outputContractRef:outputContractRefStarcraftTmgV1(contract),schema}};
  next.contextHash=hash({priorContextHash:request.contextHash,promptNodes:next.promptNodes,
    userMessage:next.userMessage,responseFormat:next.responseFormat});
  return next;
}

export function projectRosterReviewRepairOutputV1({request,output}){
  const node=request.promptNodes.find(n=>n.kind==='review_semantic_repair'&&n.version===1);
  const supportsCatalogue=Object.hasOwn(node.originalResponseFormat.schema.properties,'catalogueQueries');
  const reject=(code,details={})=>({output:null,projection:[],errors:[{code,...details}]});
  if(node.operationChoiceVersion===2){
    const checked=validate(request.responseFormat.schema,output);
    if(!checked.ok)return reject('review_operation_schema',{issues:checked.issues});
    const command=output.command;
    return {output:{publicReason:output.publicReason,action:command.action,
      reads:command.reads??[],checks:command.checks??[],
      ...(supportsCatalogue?{catalogueQueries:command.catalogueQueries??[]}:{})},projection:[],errors:[]};
  }
  const operationProjection=[];
  const wireOutput=output,typed=node.operationChoiceVersion===1;
  if(typed){
    const checked=validate(request.responseFormat.schema,output);
    if(!checked.ok)return reject('review_patch_schema',{issues:checked.issues});
    const {publicReason,command}=output;
    output={publicReason,reads:[],...(supportsCatalogue?{catalogueQueries:[]}:{}),checkPatches:[],...command};
  }
  // A nonempty patch with no reads already specifies the sole operation.
  // Normalize only its redundant finish label, never a mixed read/write choice.
  if(output?.action==='finish'&&Array.isArray(output.checkPatches)&&output.checkPatches.length
    &&Array.isArray(output.reads)&&!output.reads.length
    &&(!supportsCatalogue||Array.isArray(output.catalogueQueries)&&!output.catalogueQueries.length)){
    operationProjection.push({from:'/action',to:'/action',original:'finish',value:'repair',
      rule:'explicit_review_patch_discriminator_v1',semanticApprovalGranted:false});
    output={...output,action:'repair'};
  }
  if(!typed){
    const checked=validate(request.responseFormat.schema,output);
    if(!checked.ok)return reject('review_patch_schema',{issues:checked.issues});
  }
  if(['read','catalogue'].includes(output.action)){
    if(output.checkPatches.length)return reject('review_patch_read_and_write_mixed');
    return {output:{action:output.action,publicReason:output.publicReason,reads:clone(output.reads),
      ...(supportsCatalogue?{catalogueQueries:clone(output.catalogueQueries)}:{}),checks:[]},projection:[],errors:[]};
  }
  if(output.reads.length||output.catalogueQueries?.length)return reject('review_patch_read_and_write_mixed');
  if(!output.checkPatches.length)return reject('review_patch_no_changes');
  const original=request.promptNodes.find(n=>n.kind==='local_contract_feedback').originalOutput;
  const projected=clone(original),projection=[...operationProjection],seen=new Set();
  for(const patch of output.checkPatches){
    if(seen.has(patch.checkId))return reject('review_patch_duplicate_check',{checkId:patch.checkId});
    seen.add(patch.checkId);
    const index=projected.checks.findIndex(c=>c.checkId===patch.checkId);
    const identityInReplacement=Object.hasOwn(node.originalResponseFormat.schema.properties.checks.items.properties,'checkId');
    if(index<0||identityInReplacement&&patch.replacement.checkId!==patch.checkId)return reject('review_patch_check_identity',{checkId:patch.checkId});
    // Scoped coverage schemas deliberately omit the Host-owned identity. The
    // patch target already names exactly one retained check; bind only that
    // identity, preserving every supplied judgment/source/classification.
    const replacement=identityInReplacement?clone(patch.replacement):{...clone(patch.replacement),checkId:patch.checkId};
    const bindings=request.promptNodes.find(n=>n.kind==='assigned_question_patch_selection'&&n.version===2)?.bindings;
    const bound=bindings?.find(row=>row.checkId===patch.checkId);
    if(bound){
      if(replacement.dataQuestions?.length!==1||Object.hasOwn(replacement.dataQuestions[0],'question'))
        return reject('review_patch_bound_question_mismatch',{checkId:patch.checkId});
      replacement.dataQuestions[0].question=bound.question;
      projection.push({rule:'host_assigned_patch_question_v2',checkId:patch.checkId,
        to:'/checks/'+index+'/dataQuestions/0/question',value:bound.question,semanticApprovalGranted:false});
    }
    if(!node.flaggedCheckIds.includes(patch.checkId)&&patch.reasonKind!=='new_finding')
      return reject('review_patch_unreported_change_requires_new_finding',{checkId:patch.checkId});
    projection.push({to:`/checks/${index}`,original:clone(projected.checks[index]),value:clone(replacement),
      rule:'model_authored_review_patch_v1',reasonKind:patch.reasonKind,changeReason:patch.changeReason});
    projected.checks[index]=replacement;
  }
  projection.push({to:'/publicReason',original:projected.publicReason,value:output.publicReason,rule:'model_authored_review_patch_v1'});
  projected.publicReason=output.publicReason;projected.action='finish';projected.reads=[];
  if(supportsCatalogue)projected.catalogueQueries=[];
  return {output:projected,wireOutput,projection,errors:[]};
}

// This exact Host failure occurs while constructing the repair schema, BEFORE
// pending/onRequest/Provider. No paid reply is retried or rewritten. Unknown
// transport outcomes and a newer pending request must never use this recovery.
export async function rosterReviewRequestShapeRecoveryV1({work,readArtifact}){
  const identityRecovery=await rosterInventoryRequestIdentityRecoveryV1({work,readArtifact});
  if(identityRecovery)return identityRecovery;
  const op=work.operationState;
  if(work.failure?.code==='ROSTER_FINAL_FACT_REVIEW_SCHEMA_MISSING'){
    const kind='final_fact_typed_repair_v1',call=op?.calls?.at(-1);
    if(work.role!=='roster_workflow_final_review'||work.status!=='needs_repair'||op?.pending||!call?.replyRef
      ||op.finalFactPolicyVersion!==1||op.correction?.originalReplyRef!==call.replyRef
      ||work.failure.providerDispatch||work.requestShapeRecoveries?.some(r=>r.kind===kind))return null;
    const [request,reply]=await Promise.all([readArtifact(call.requestRef),readArtifact(call.replyRef)]);
    if(request.finalFactReviewState?.version!==1||!request.responseFormat.schema.properties.checks?.items?.properties?.assessment
      ||request.roundKind!==work.role||reply.output?.action!=='finish'
      ||!reply.output.checks?.length||!op.correction.errors?.length)return null;
    if(!work.inputRef)return null;
    const assignment=await readArtifact(work.inputRef),sent=request.promptNodes.find(n=>n.kind==='workflow_role_assignment');
    if(assignment.workId!==work.id||sent?.workId!==work.id||assignment.role!==work.role)return null;
    const handles=projectRosterReviewObligationsV1(assignment);
    if(!handles||handles.entries.some((row,i)=>sent.inputs.review?.value?.obligations?.[i]?.checkId!==row.handle))return null;
    const errors=op.correction.errors.map(e=>({...e,checkId:handles.byId.get(e.checkId)??e.checkId}));
    const repair=prepareRosterReviewRepairRequestV1({...request,promptNodes:[...request.promptNodes.filter(n=>n.kind!=='local_contract_feedback'),
      {kind:'local_contract_feedback',originalOutput:reply.output,errors,originalReplyRef:call.replyRef}]});
    if(!['roster.workflow_review_semantic_repair','roster.workflow_review_operation'].includes(repair?.responseFormat.outputContractRef.id))return null;
    return {kind,originalFailure:clone(work.failure),lastIssuedRequestRef:call.requestRef,
      originalReplyRef:call.replyRef,historyReset:false,providerReplayed:false};
  }
  const kind='review_repair_optional_catalogue_v832';
  if(work.role!=='roster_workflow_final_review'||work.status!=='needs_repair'||op?.pending
    ||work.failure?.code!=='$.required must contain every property exactly once'
    ||!op?.correction||work.requestShapeRecoveries?.some(r=>r.kind===kind))return null;
  const call=op.calls?.at(-1);
  if(!call||op.correction.originalReplyRef!==call.replyRef)return null;
  const request=await readArtifact(call.requestRef),props=request.responseFormat?.schema?.properties;
  if(request.roundKind!==work.role||!props?.checks||Object.hasOwn(props,'catalogueQueries')
    ||request.promptNodes.some(n=>n.kind==='review_semantic_repair'))return null;
  return {kind,originalFailure:clone(work.failure),lastIssuedRequestRef:call.requestRef,
    originalReplyRef:call.replyRef,historyReset:false,providerReplayed:false,nativeReplayed:false};
}
