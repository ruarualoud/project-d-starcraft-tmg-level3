// Fixed obligation identity belongs to Host; judgments and sources stay model-owned.
import {hashStarcraftTmgContract as hash} from '../authoritative-engine/referee-crypto-v1.mjs';
import {createStarcraftTmgOutputContractV1,outputContractRefStarcraftTmgV1,
  validateStarcraftTmgProviderJsonSchemaValueV1 as validate} from '../structured-generation/output-contract-registry-v1.mjs';
import {rosterHasScopedInquiryV1,rosterScopedInquiryPredicatesV1} from './roster-review-data-questions-v1.mjs';
const clone=structuredClone;

function prepareBoundReviewPatch(request,{bindings,handles}){
  const node=request.promptNodes.find(n=>n.kind==='review_semantic_repair'&&n.operationChoiceVersion===1);
  if(!node||request.responseFormat.outputContractRef?.id!=='roster.workflow_review_semantic_repair')return request;
  const schema=clone(request.responseFormat.schema);
  const command=schema.properties.command?.anyOf?.find(v=>v.properties.action.enum.includes('repair'));
  const patch=command?.properties.checkPatches?.items;
  const check=patch?.properties.replacement;
  if(!check?.properties.checkId||!check.properties.dataQuestions?.items?.properties.question)return request;
  const bound=clone(check),ids=bindings.map(b=>b.handle);
  bound.properties.checkId.enum=ids;
  bound.properties.dataQuestions.minItems=1;
  bound.properties.dataQuestions.maxItems=1;
  const item=bound.properties.dataQuestions.items;
  delete item.properties.question;
  item.required=item.required.filter(field=>field!=='question');
  const ordinary=handles.entries.map(b=>b.handle).filter(id=>!ids.includes(id));
  if(ordinary.length){
    check.properties.checkId.enum=ordinary;
    patch.properties.replacement={anyOf:[bound,check]};
  }else patch.properties.replacement=bound;
  const contract=createStarcraftTmgOutputContractV1({id:'roster.workflow_bound_review_patch',version:'1.1.0',
    schemaName:'roster_workflow_bound_review_patch_v1',providerSchema:schema,
    modelOwnedFields:Object.keys(schema.properties),hostOwnedFields:['artifactRef','acceptanceGranted','assignedQuestionText'],
    mapperRef:{id:'roster.assigned_question_identity',version:'1.0.0',hash:hash('roster.assigned_question_identity.v1')},
    semanticValidatorRef:{id:'roster.workflow_read_role_semantics',version:'1.0.0',hash:hash('roster.workflow_read_role_semantics.v1')},
    description:'Select the original question for each inherited obligation. All judgments and sources remain independently authored.'});
  return {...request,promptNodes:[...request.promptNodes,{kind:'assigned_question_patch_selection',version:2,
    bindings:bindings.map(({handle,question})=>({checkId:handle,question})),
    currentInputs:Object.entries(request.promptNodes.find(n=>n.kind==='workflow_role_assignment')?.inputs??{})
      .filter(([key,input])=>/^(currentPlan_|currentBoard_|currentDeploymentRules|currentSupplySnapshotPhase)/.test(key)
        &&Number.isSafeInteger(input.evidenceNumber))
      .map(([field,input])=>({field,evidenceNumber:input.evidenceNumber,pointer:input.pointer,
        ...(field.startsWith('currentPlan_')?{declaration:input.value}:{})})),
    instruction:'For each carried check the replacement checkId selects exactly the assigned question shown here. Supply its classification, reason and sources. Host fills only its original question text. A request for more data belongs in the reason. For a current factual objection cite the actual current Plan assertion and relevant primary evidence. A carried question is not a Plan assertion. Use read or catalogue first when needed.'}],
    responseFormat:{kind:'provider_strict_json_schema',schemaName:contract.schemaName,outputContractRef:outputContractRefStarcraftTmgV1(contract),schema}};
}

export function prepareRosterAssignedQuestionRequestV1(request,{assignment,handles}={}){
  if(request?.roundKind!=='roster_workflow_final_review'||assignment?.role!=='roster_workflow_final_review'
    ||request.assignedQuestionReviewState?.version===1)return request;
  const obligations=assignment.inputs?.review?.value?.obligations;
  if(!Array.isArray(obligations)||!handles?.entries?.length)return request;
  const byId=new Map(handles.entries.map(row=>[row.checkId,row.handle]));
  const bindings=obligations.filter(row=>row.originQuestionIds?.length&&typeof row.question==='string'&&row.question.length)
    .map(row=>({checkId:row.checkId,handle:byId.get(row.checkId),question:row.question}));
  if(!bindings.length){
    const review=assignment.inputs.review?.value,inquiry=assignment.inputs.question?.value;
    const checkId='question_coverage',handle=byId.get(checkId);
    if(!review?.experimentalSourceReviewVersion||!handle||!rosterHasScopedInquiryV1(inquiry))return request;
    const questions=rosterScopedInquiryPredicatesV1(inquiry);
    if(questions.length!==1)return request;
    const coverage={checkId,handle,question:questions[0]};
    if(!request.responseFormat.schema.properties.checks?.items)return prepareBoundReviewPatch(request,{bindings:[coverage],handles});
    bindings.push(coverage);
    request={...request,promptNodes:[...request.promptNodes,{kind:'source_review_assigned_predicate',version:1,
      checkId:handle,observation:coverage.question,stopWhen:inquiry.authorization?.stopWhen??null,
      instruction:'Evaluate source_fidelity and question_coverage separately. A real missing fact for the parent Plan can coexist with a source-backed local observation. In the coverage slot judge whether that limitation actually prevents this exact delegated observation. Keep the separate concern in the source-fidelity row or its reasons. Supply every verdict, reason and source yourself.'}]};
  }
  if(bindings.some(row=>!row.handle)||new Set(bindings.map(row=>row.handle)).size!==bindings.length)
    throw Error('ROSTER_ASSIGNED_QUESTION_IDENTITY_INVALID');
  const schema=clone(request.responseFormat.schema),props=schema.properties;
  const check=props.checks?.items??props.checkPatches?.items?.properties?.replacement;
  const question=check?.properties?.dataQuestions?.items?.properties?.question;
  if(!question)return prepareBoundReviewPatch(request,{bindings,handles});
  const keyed=Boolean(props.checks)&&handles.entries.length<=12;
  const boundIds=new Set(bindings.map(row=>row.checkId));
  if(keyed){
    // Each assigned obligation has one slot. Neither aliases nor missing rows
    // can replace the model's independent judgment for another obligation.
    const fields={};
    for(const {handle,checkId} of handles.entries){
      const item=clone(check);
      delete item.properties.checkId;
      item.required=item.required.filter(name=>name!=='checkId');
      if(boundIds.has(checkId)){
        const questions=item.properties.dataQuestions;
        questions.minItems=1;questions.maxItems=1;
        delete questions.items.properties.question;
        questions.items.required=questions.items.required.filter(name=>name!=='question');
      }
      fields[handle]=item;
    }
    props.checks={anyOf:[{type:'object',properties:fields,required:Object.keys(fields),additionalProperties:false},{type:'null'}]};
  }else if(props.checks){
    const bound=clone(check);
    bound.properties.checkId.enum=bindings.map(row=>row.handle);
    const questions=bound.properties.dataQuestions;
    questions.minItems=1;questions.maxItems=1;
    questions.items.properties.question={anyOf:[question,{type:'null'}]};
    const ordinaryIds=handles.entries.filter(row=>!boundIds.has(row.checkId)).map(row=>row.handle);
    if(ordinaryIds.length){
      check.properties.checkId.enum=ordinaryIds;
      props.checks.items={anyOf:[bound,check]};
    }else props.checks.items=bound;
  }else check.properties.dataQuestions.items.properties.question={anyOf:[question,{type:'null'}]};
  const repair=request.promptNodes.find(node=>node.kind==='review_semantic_repair'&&node.version===1);
  const state={version:1,...(props.checks?{selectionSchemaVersion:keyed?3:2}:{}),workId:assignment.workId??assignment.id,bindings,
    identities:handles.entries.map(({checkId,handle})=>({checkId,handle})),
    originalResponseFormat:clone(repair?.originalResponseFormat??request.responseFormat)};
  const contract=createStarcraftTmgOutputContractV1({id:'roster.workflow_assigned_question_review',version:keyed?'1.2.0':props.checks?'1.1.0':'1.0.0',
    schemaName:'roster_workflow_assigned_question_review_v1',providerSchema:schema,
    modelOwnedFields:Object.keys(props),hostOwnedFields:['artifactRef','acceptanceGranted','assignedQuestionText'],
    mapperRef:{id:'roster.assigned_question_identity',version:'1.0.0',hash:hash('roster.assigned_question_identity.v1')},
    semanticValidatorRef:{id:'roster.workflow_read_role_semantics',version:'1.0.0',hash:hash('roster.workflow_read_role_semantics.v1')},
    description:'Host binds a selected carried question only; all model verdicts, classifications, reasons and sources retain original validation.'});
  const instruction=keyed?'For read or catalogue set checks to null. On finish fill every named check slot exactly once. Each slot identifies its obligation. For each carried question supply its classification, publicReason and evidenceNumbers in the single row. Host restores the assigned text. Use actual sources and retain genuine gaps.': 'For the assigned-question checks listed here, select the checkId and return exactly ONE dataQuestions row with question:null. Host restores the exact original question of that check; do not copy, paraphrase or invent its identity. For a question you have already answered, still give one row with its actual classification, publicReason and evidenceNumbers. On finish include every assigned check, including ordinary checks outside the bound-question list. This null is identity selection, not an answer, missing fact or approval. Checks not listed here use ordinary explicit question text, never null. In checkPatches this applies only to the explicitly replaced checks; all unpatched saved checks remain unchanged. No verdict, classification, fact or source is supplied by Host.';
  return {...request,assignedQuestionReviewState:state,
    promptNodes:[...request.promptNodes,{kind:'assigned_question_identity',version:1,
      checks:keyed?obligations.map(o=>({slot:byId.get(o.checkId),question:bindings.find(b=>b.checkId===o.checkId)?.question??o.question??o.criterion,carriedQuestion:boundIds.has(o.checkId)})):bindings.map(({handle,question})=>({checkId:handle,question})),instruction}],
    responseFormat:{kind:'provider_strict_json_schema',schemaName:contract.schemaName,
      outputContractRef:outputContractRefStarcraftTmgV1(contract),schema}};
}

// Decode only wire identity. Verdicts, quoted claims, sources and open questions
// still go through the ordinary reviewer and the original Plan semantics.
export function unpackRosterAssignedReviewTableV1(request,output){
  const state=request?.assignedQuestionReviewState;
  if(state?.selectionSchemaVersion!==3)return {output,projection:[],errors:[]};
  const validation=validate(request.responseFormat.schema,output);
  if(!validation.ok)return {output:null,projection:[],errors:[{code:'assigned_question_table_schema',issues:validation.issues}]};
  const finish=output.action==='finish';
  if(!finish&&output.action==='read'&&output.reads?.length&&output.checks
    &&Object.values(output.checks).every(row=>row.verdict==='needs_evidence')){
    return {output:{...output,checks:[]},projection:[{rule:'named_review_requested_read_before_findings',
      deferredHandles:Object.keys(output.checks),findingsAccepted:false}],errors:[]};
  }
  if(finish!==(output.checks!==null))return {output:null,projection:[],errors:[{code:'assigned_question_table_operation'}]};
  const bound=new Set(state.bindings.map(row=>row.handle));
  const checks=finish?state.identities.map(({handle})=>{
    const row=clone(output.checks[handle]);
    if(bound.has(handle))row.dataQuestions[0].question=null;
    return {checkId:handle,...row};
  }):[];
  return {output:{...output,checks},projection:[{rule:'host_assigned_review_table_v1',handles:checks.map(row=>row.checkId)}],errors:[]};
}

export function projectRosterAssignedQuestionOutputV1({request,wireOutput,output}){
  const state=request?.assignedQuestionReviewState;
  const unchanged=()=>({output,projection:[],errors:[]});
  if(state?.version!==1||output==null)return unchanged();
  const reject=(code,detail={})=>({output:null,projection:[],errors:[{code,...detail}]});
  let wireSchema=request.responseFormat.schema;
  if(state.selectionSchemaVersion===3){
    wireSchema=clone(state.originalResponseFormat.schema);
    const check=wireSchema.properties.checks.items;
    // The single scoped-coverage form omits the ID from its wire. The outer
    // named table has already restored exactly one assigned handle.
    const scope=request.scopedCoverageCheckIdentity;
    if(!check.properties.checkId&&scope?.version===1&&scope.obligationCount===1
      &&state.identities.length===1&&state.identities[0].checkId===scope.checkId){
      check.properties.checkId={type:'string',minLength:1,maxLength:65536,enum:[state.identities[0].handle]};
      check.required=[...check.required,'checkId'];
    }
    const props=check.properties.dataQuestions.items.properties;
    props.question={anyOf:[props.question,{type:'null'}]};
  }
  const checked=validate(wireSchema,wireOutput);
  if(!checked.ok)return reject('assigned_question_wire_schema',{issues:checked.issues});
  if(['read','catalogue'].includes(wireOutput.action))return unchanged();
  const patches=wireOutput.action==='repair';
  const rows=patches?wireOutput.checkPatches?.map(p=>({id:p.checkId,check:p.replacement}))
    :wireOutput.action==='finish'?wireOutput.checks?.map(check=>({id:check.checkId,check})):null;
  if(!Array.isArray(rows))return reject('assigned_question_operation_invalid');
  const identities=new Map(state.identities.flatMap(row=>[[row.handle,row.checkId],[row.checkId,row.checkId]]));
  const bindings=new Map(state.bindings.map(row=>[row.checkId,row]));
  const next=clone(output),projection=[],seen=new Set();
  for(const {id,check} of rows){
    const identity=identities.get(id);
    if(!identity||seen.has(identity))return reject('assigned_question_check_identity',{checkId:id});
    seen.add(identity);
    if(identities.get(check.checkId)!==identity)return reject('assigned_question_replacement_identity',{checkId:id});
    const binding=bindings.get(identity),questions=check.dataQuestions;
    if(!binding){
      if(questions?.some(q=>q.question===null))return reject('assigned_question_null_without_binding',{checkId:id});
      continue;
    }
    if(questions?.length!==1||questions[0].question!==null)
      return reject('assigned_question_requires_single_selection',{checkId:id});
    const indices=(next.checks??[]).flatMap((row,index)=>identities.get(row.checkId)===identity?[index]:[]);
    if(indices.length!==1)return reject('assigned_question_projected_check_missing',{checkId:id});
    const index=indices[0],target=next.checks[index];
    if(target.dataQuestions?.length!==1||target.dataQuestions[0].question!==null)
      return reject('assigned_question_projection_mismatch',{checkId:id});
    target.dataQuestions[0].question=binding.question;
    projection.push({to:'/checks/'+index+'/dataQuestions/0/question',original:null,value:binding.question,
      checkId:identity,rule:'host_assigned_question_identity_v1',semanticApprovalGranted:false});
  }
  // Patch merging retains the saved WIRE baseline, including Host-owned null
  // question handles. Restore those identities too, without changing any
  // unpatched judgment/reason/source. Only exact saved baseline rows qualify.
  if(patches){
    const baseline=request.promptNodes.find(n=>n.kind==='local_contract_feedback')?.originalOutput?.checks??[];
    for(const [index,target] of (next.checks??[]).entries()){
      const identity=identities.get(target.checkId);
      if(seen.has(identity)||!target.dataQuestions?.some(q=>q.question===null))continue;
      const binding=bindings.get(identity);
      const saved=baseline.filter(c=>identities.get(c.checkId)===identity);
      if(!binding||saved.length!==1||target.dataQuestions.length!==1
        ||saved[0].dataQuestions?.length!==1||saved[0].dataQuestions[0].question!==null)
        return reject('assigned_question_baseline_identity_missing',{checkId:target.checkId});
      target.dataQuestions[0].question=binding.question;
      projection.push({to:'/checks/'+index+'/dataQuestions/0/question',original:null,value:binding.question,
        checkId:identity,rule:'host_saved_baseline_question_identity_v1',semanticApprovalGranted:false});
    }
  }
  return {output:next,projection,errors:[]};
}
