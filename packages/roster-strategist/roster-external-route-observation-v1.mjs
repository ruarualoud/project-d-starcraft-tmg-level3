import {isDeepStrictEqual} from 'node:util';
import {hashStarcraftTmgContract as hash} from '../authoritative-engine/referee-crypto-v1.mjs';
import {projectRosterWorkflowDeclaredBlockersV1} from './roster-workflow-decision-records-v1.mjs';

function sealed(record){
  if(!record?.receiptHash)return false;
  const {receiptHash,...body}=record;
  return hash(body)===receiptHash;
}

// This is an explicit product-writer import of a local Native experiment. The
// author keeps ownership of the opening. The full receipts remain readable.
export async function supplyRosterExternalRouteObservationV1({run,report,sourceResultRef}){
  const state=await run.inspect(),draft=await run.currentDraft(),scope=state.scope;
  if(report.purpose!=='engineering_conditional_route_probe'||report.complete!==true||report.authorSelectedLine!==false
    ||report.planApproved!==false||report.draftRevision!==state.draftRevision||report.draftRef!==state.draftRef
    ||!isDeepStrictEqual(report.scope,scope)||!draft.candidateInput.units.some(u=>u.unitInstanceId===report.unitId))
    throw Error('ROSTER_EXTERNAL_ROUTE_SCOPE_MISMATCH');
  const proof=report.mutationProof;
  if(!sealed(proof)||proof.schema!=='starcraft_tmg_pregame_lab_mutation_zero_proof_v1'||proof.sourceStateHash!==scope.source
    ||proof.recomputedSourceStateHash!==scope.source||proof.sourceStateMutationCount!==0||proof.rulesRuntimeHash!==scope.rules
    ||proof.releaseBinding?.manifestHash!==scope.releaseManifest||!report.receipts.length
    ||!isDeepStrictEqual(proof.receiptLog,report.receipts.map(row=>row.receipt.receiptHash)))
    throw Error('ROSTER_EXTERNAL_ROUTE_PROOF_INVALID');
  const rows=report.receipts.map(({receipt:r,query:q})=>{
    if(!sealed(r)||r.schema!=='pregame_single_unit_temporal_receipt_v1'||r.sourceStateHash!==scope.source||r.baseStateHash!==scope.source
      ||r.rulesRuntimeHash!==scope.rules||r.releaseBinding?.manifestHash!==scope.releaseManifest||r.mutatesSourceState!==false
      ||r.realMatchHistory!==false||r.futureVictoryPointsProven!==false||r.providerCalls!==0||r.queryId!==q.queryId
      ||r.unitId!==report.unitId||r.unitId!==q.unitId||r.seatKey!==draft.candidateInput.sideKey||q.seatKey!==r.seatKey
      ||q.base?.kind!=='source'||q.start?.kind!=='reserve_entry'||!isDeepStrictEqual(q.start,r.conditions.start)
      ||r.conditions.phaseFirstActorSideKey!==q.phaseFirstActorSideKey||r.conditions.opponentAssumption!==q.opponentAssumption
      ||q.throughRound!==r.search?.throughRound||q.maximumStates!==r.search.maximumStates||q.maximumUnitActionsPerPath!==r.search.maximumUnitActionsPerPath
      ||q.markerId!==report.markerId||!r.markerSelectionBindings?.some(m=>m.field==='/markerId'&&m.selectedValue===q.markerId&&m.nativeId===r.markerId)
      ||!['witness_found','bounded_search_no_witness'].includes(r.outcome)
      ||(r.outcome==='witness_found'?r.resultStatus!=='ok'||!r.witness?.steps?.length:r.resultStatus!=='unknown'||r.witness!=null))
      throw Error('ROSTER_EXTERNAL_ROUTE_RECEIPT_INVALID');
    const {queryId,unitId,...comparisonQuery}=q;
    return {receiptId:'external-route-receipt:'+r.receiptHash,receiptHash:r.receiptHash,unitId:r.unitId,markerId:r.markerId,
      comparisonQueryHash:hash(comparisonQuery),
      entry:q.start.entrySegmentId,throughRound:r.search.throughRound,maximumStates:r.search.maximumStates,
      opponentAssumption:r.conditions.opponentAssumption,phaseFirstActorSideKey:r.conditions.phaseFirstActorSideKey,
      outcome:r.outcome,arrivalRound:r.witness?.arrivalRound??null,arrivalPhase:r.witness?.arrivalPhase??null,
      unitQualifies:r.witness?.unitQualifies??null,sideControls:r.witness?.sideControls??null,chanceConditions:r.witness?.chanceConditions??[],
      unitActionCount:r.witness?.unitActionCount??null,negativeReachabilityProven:r.search.negativeReachabilityProven};
  });
  if(!isDeepStrictEqual(rows.map(r=>r.entry),report.entries)||new Set(report.entries).size!==rows.length)
    throw Error('ROSTER_EXTERNAL_ROUTE_ENTRIES_INVALID');
  const id='external-route-observation:'+hash({sourceResultRef,draftRef:state.draftRef,proof:proof.receiptHash});
  if(state.evidence.some(e=>e.id===id))return {id,reused:true};
  const blocks=await projectRosterWorkflowDeclaredBlockersV1({state,readArtifact:run.readArtifact});
  let block=blocks.find(b=>b.sourceResultRef===sourceResultRef&&b.declaration.kind==='external_input_required');
  if(!block){
    const owner=state.work.find(w=>w.resultRef===sourceResultRef&&w.inputs?.initialRetentionReview&&w.inputs?.returnedReviewConcerns);
    block=blocks.find(b=>b.sourceWorkId===owner?.id&&b.sourceResultRef===sourceResultRef&&b.declaration.kind==='capability_unavailable');
  }
  if(!block){
    const review=state.work.findLast(w=>w.initialRetentionCycleId&&w.draftRevision===state.draftRevision
      &&isDeepStrictEqual(w.bindings,scope)&&w.status==='evidence_ready'&&w.resultRef);
    if(review?.resultRef===sourceResultRef){
      const checks=(await run.readArtifact(review.resultRef)).value?.checks??[];
      const questions=checks.filter(c=>c.verdict!=='supported').flatMap(c=>(c.dataQuestions??[])
        .filter(q=>q.classification==='necessary_fact').map(q=>q.question));
      if(questions.length)block={sourceWorkId:review.id,sourceOutcomeRef:null,questions};
    }
  }
  if(!block)throw Error('ROSTER_EXTERNAL_ROUTE_CURRENT_BLOCKER_REQUIRED');
  for(const [i,row]of report.receipts.entries())await run.publishEvidence({id:rows[i].receiptId,title:'External Native single-unit route: '+rows[i].entry,
    kind:'tool_receipt',bindings:scope,conditions:['Independently executed engineering query; not an authored opening or match.'],value:row.receipt});
  const value={schema:'roster_external_route_observation_v1',draftRef:state.draftRef,sourceWorkId:block.sourceWorkId,
    sourceResultRef,sourceOutcomeRef:block.sourceOutcomeRef,questions:block.questions,proofHash:proof.receiptHash,rows,
    authorSelectedLine:false,planApproved:false};
  await run.publishEvidence({id,title:'Conditional route evidence returned to the blocked Plan author',kind:'capability_result',bindings:scope,
    conditions:['Only the stated assumptions and bounded paths were tested. No victory points or release are awarded.'],value});
  return {id,reused:false};
}

// Commission a fresh owner decision only after the declared opening candidates have
// matching independent trials. These receipts cannot establish joint placement.
async function comparableOpeningReturn({state,readArtifact}){
  const blocks=await projectRosterWorkflowDeclaredBlockersV1({state,readArtifact});
  for(const block of blocks.filter(b=>b.declaration.kind==='capability_unavailable')){
    const prior=state.work.find(w=>w.id===block.sourceWorkId);
    if(!prior?.inputs?.initialRetentionReview||!prior.inputs.returnedReviewConcerns||prior.inputs.openingComparisonReturn)continue;
    const draft=await readArtifact(state.draftRef),order=draft.plan.deploymentConcept.activationOrder;
    const ids=[...new Set(order.map(row=>row.unitInstanceId))];
    if(ids.length<2)continue;
    const groups=new Map();
    for(const entry of state.evidence.filter(e=>e.id.startsWith('external-route-observation:')&&isDeepStrictEqual(e.bindings,state.scope))){
      const observed=await readArtifact(entry.artifactRef);
      if(observed.draftRef!==state.draftRef||observed.sourceWorkId!==prior.id||observed.sourceResultRef!==prior.resultRef
        ||observed.sourceOutcomeRef!==prior.draftOutcomeRef||!isDeepStrictEqual(observed.questions,block.questions))continue;
      for(const row of observed.rows){
        if(!ids.includes(row.unitId)||!row.comparisonQueryHash)continue;
        const evidence=state.evidence.find(e=>e.id===row.receiptId&&isDeepStrictEqual(e.bindings,state.scope));
        if(!evidence)continue;
        const receipt=await readArtifact(evidence.artifactRef);
        if(receipt.receiptHash!==row.receiptHash||receipt.sourceStateHash!==state.scope.source||receipt.unitId!==row.unitId)continue;
        const groupKey=hash({comparisonQueryHash:row.comparisonQueryHash,markerId:receipt.markerId,conditions:receipt.conditions,throughRound:receipt.search.throughRound,
          maximumStates:receipt.search.maximumStates,maximumUnitActionsPerPath:receipt.search.maximumUnitActionsPerPath});
        if(!groups.has(groupKey))groups.set(groupKey,new Map());
        groups.get(groupKey).set(row.unitId,{entryId:entry.id,receiptId:row.receiptId});
      }
    }
    for(const group of groups.values()){
      if(!ids.every(id=>group.has(id)))continue;
      const inputs={...structuredClone(prior.inputs),previousStrategicDecision:{source:'evidence',id:'role:'+prior.id,pointer:''},
        openingComparisonReturn:{source:'literal',value:{version:1,sourceWorkId:prior.id,sourceResultRef:prior.resultRef,
          sourceOutcomeRef:prior.draftOutcomeRef,unitIds:ids,receiptIds:ids.map(id=>group.get(id).receiptId),
          instruction:'Compare the returned single-unit opening witnesses under identical entry, objective, horizon, budgets and opponent assumptions. Decide how to assign the opening roles given the available Supply. A unit reaching alone does not prove the whole wave moves simultaneously, survives a response or scores. If the actual strategy requires joint positions, commission the specific joint test or revise the Plan to state its conditional fallback. Keep true unknowns and respond to each original question.'}}};
      ids.forEach((id,i)=>{inputs['openingComparison'+i]={source:'evidence',id:group.get(id).entryId,pointer:'/rows'};});
      return {id:prior.id+':opening-comparison',role:prior.role,draftRevision:state.draftRevision,bindings:structuredClone(prior.bindings),
        reconsidersDecisionOf:prior.id,inputs};
    }
  }
  return null;
}

export async function projectRosterExternalRouteReturnV1({state,readArtifact}){
  const comparison=await comparableOpeningReturn({state,readArtifact});if(comparison)return comparison;
  for(const entry of state.evidence.filter(e=>e.id.startsWith('external-route-observation:')&&isDeepStrictEqual(e.bindings,state.scope))){
    const value=await readArtifact(entry.artifactRef);
    if(value.schema!=='roster_external_route_observation_v1'||value.draftRef!==state.draftRef)continue;
    const prior=state.work.find(w=>w.id===value.sourceWorkId&&w.resultRef===value.sourceResultRef&&w.draftOutcomeRef===value.sourceOutcomeRef);
    if(!prior||prior.status!=='evidence_ready'||!prior.investigationFrontierOf||prior.inputs.externalRouteObservation)continue;
    if(state.work.some(w=>w.reconsidersDecisionOf===prior.id&&w.status!=='superseded'))continue;
    const block=(await projectRosterWorkflowDeclaredBlockersV1({state,readArtifact})).find(b=>b.sourceWorkId===prior.id);
    if(block?.declaration.kind!=='external_input_required'||!isDeepStrictEqual(block.questions,value.questions))continue;
    const inputs={...structuredClone(prior.inputs),previousStrategicDecision:{source:'evidence',id:'role:'+prior.id,pointer:''},
      externalRouteObservation:{source:'evidence',id:entry.id,pointer:''},
      externalRouteDecision:{source:'literal',value:{instruction:'The requested timing input is now available. The returned independent observations concern this specific first unit, entry, objective and initiative/opponent assumptions. Decide whether to adopt a concrete conditional line in the actual deploymentConcept, choose a different line and explicitly commission it, or explain a specific remaining gap. An untested opponent response is a future contingency unless your present claim requires it. The earlier Plan provided activation order only. Host does not choose a route. An unsuccessful bounded search cannot demonstrate impossibility.'}}};
    for(const [i,row]of value.rows.entries()){
      if(!state.evidence.some(e=>e.id===row.receiptId&&isDeepStrictEqual(e.bindings,state.scope)))throw Error('ROSTER_EXTERNAL_ROUTE_ORIGINAL_MISSING');
      inputs['externalRouteResult'+i]={source:'evidence',id:row.receiptId,pointer:'/outcome'};
      if(row.arrivalRound!==null)inputs['externalRouteArrival'+i]={source:'evidence',id:row.receiptId,pointer:'/witness/arrivalRound'};
    }
    return {id:prior.id+':external-route-result',role:prior.role,draftRevision:state.draftRevision,bindings:structuredClone(prior.bindings),
      investigationFrontierOf:prior.investigationFrontierOf,investigationOwnerId:prior.investigationOwnerId,
      reconsidersFrontierOf:prior.id,reconsidersDecisionOf:prior.id,inputs};
  }
  return null;
}
