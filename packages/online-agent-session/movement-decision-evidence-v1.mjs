// Prompt projections of prior intentions are advisory; the durable plan stays sealed.
function priorGoal(record) {
  if (!record || !Object.hasOwn(record, 'currentGoal')) return record;
  const {currentGoal, ...rest} = record;
  return {...rest, previousDecisionGoal:currentGoal};
}


function projectSuggestedFocus(record, source, room, seatKey) {
  if (!record?.nextDecisionFocus || !room?.stateHash) return record;
  const sameDecision = source?.stateHash === room.stateHash && source.stateRevision === room.stateRevision
    && (!source.roomId || source.roomId === room.roomId) && (!source.seatKey || source.seatKey === seatKey);
  if (sameDecision) return record;
  const {nextDecisionFocus, ...rest} = record;
  return {...rest, priorSuggestedFocus: {
    text: nextDecisionFocus, sourceRevision: source?.stateRevision ?? null,
    instruction: 'Check this earlier suggestion against the current legal menu and board before using it.'
  }};
}

export function projectDecisionGoalsForPromptV1({planState, matchMemory, roomProjection}) {
  const room = roomProjection?.room;
  const seatKey = roomProjection?.viewer?.seatKey;
  const assessment = planState?.lastAssessment;
  const source = assessment?.authority;
  const current = Boolean(room?.stateHash && source?.stateHash && source.roomId === room.roomId
    && source.stateRevision === room.stateRevision && source.stateHash === room.stateHash
    && source.seatKey === roomProjection?.viewer?.seatKey && !planState.reflectionRequired);
  // Observing a successor refreshes lastValidatedAuthority even before the seat
  // has authored an intention. Only the assessment dates its actual decision.
  const plan = !current && planState?.plan ? {...planState,
    plan:priorGoal(planState.plan), lastAssessment:projectSuggestedFocus(priorGoal(assessment), source, room, seatKey),
    decisionGoalStatus:'derive_from_current_menu',
    previousAssessmentRevision:source?.stateRevision ?? null} : planState;
  const working = matchMemory?.workingMemory;
  let memory = matchMemory;
  if (working) {
    const prior = working.planAssessment;
    const latestIntent = working.commitments?.at(-1);
    // workingMemoryProjection picks the reflection first, then the latest intent, then its goal fallback.
    const focusRecord = [prior, latestIntent].find(record => record?.payload?.nextDecisionFocus)
      ?? [prior, latestIntent, working.overallPlan].find(record => record?.payload?.currentGoal || record?.payload?.objective);
    const focusValue = focusRecord?.payload?.nextDecisionFocus || focusRecord?.payload?.currentGoal || focusRecord?.payload?.objective;
    const focusAuthority = focusValue === working.nextDecisionFocus ? focusRecord?.authority : null;
    const projectHistoricalGoal=record=>{
      if(!record?.payload || !Object.hasOwn(record.payload,'currentGoal') || !room?.stateHash
        || !record.authority?.stateHash || record.authority.stateHash===room.stateHash && record.authority.stateRevision===room.stateRevision) return record;
      return {...record,payload:priorGoal(record.payload),goalScope:'historical_decision',
        goalSourceRevision:record.authority.stateRevision};
    };
    const projectRecord = record => {
      const result = projectHistoricalGoal(record);
      const payload = projectSuggestedFocus(result?.payload, record?.authority, room, seatKey);
      return payload === result?.payload ? result : {...result, payload};
    };
    memory = {...matchMemory, workingMemory:{...projectSuggestedFocus(priorGoal(working), focusAuthority, room, seatKey),
      ...(working.overallPlan ? {overallPlan:projectRecord(working.overallPlan)} : {}),
      ...(Array.isArray(working.commitments) ? {commitments:working.commitments.map(projectRecord)} : {}),
      ...(prior?.payload ? {planAssessment:{...prior, payload:projectSuggestedFocus(priorGoal(prior.payload), prior.authority, room, seatKey)}} : {})}};
  }
  return {planState:plan ?? null, matchMemory:memory ?? null};
}

export function isMovementOption(option) {
  return ['move','run','disengage'].includes(option?.geometryActionType || option?.actionType);
}

// Options have the same frozen baseline. Use the option's own Native edge;
// omitted/unmeasured distances are never zero.
export function movementDistances(option) {
  const graph = option?.relationshipComparison;
  if (graph?.status !== 'available') return [];
  const deltas = new Map((graph?.deltas || []).map(row => [row.edgeId,row]));
  return (graph?.relationships || []).filter(row => row.targetId
    && (row.edgeKind === 'objective_relationship'
      || row.fromUnitId === (option.geometrySubjectUnitId || option.pieceId)))
    .map(row => ({targetId:row.targetId,
      distanceMilliInches:row.minimumBaseEdgeDistanceMilliInches ?? null,
      deltaFromCurrentMilliInches:deltas.get(row.edgeId)?.baseEdgeDistanceDeltaMilliInches ?? null}));
}

// Some frozen solver versions return native endpoint rows but omit baseline
// aggregates. Restore only fields present in that job's exact native graph.
export function withMovementBaseline(result,baseline) {
  if (result?.status!=='available'||!baseline?.relationshipGraphHash
    ||result.baselineRelationshipGraphHash!==baseline.relationshipGraphHash) return result;
  const sources=new Map((baseline.relationships||[]).map(r=>[r.edgeId,r]));
  const after=new Map((result.relationships||[]).map(r=>[r.edgeId,r]));
  const diff=(value,keys)=>Number.isInteger(value)&&Array.isArray(keys)?value-keys.length:null;
  return {...result,deltas:(result.deltas||[]).map(delta=>{
    const b=sources.get(delta.edgeId),a=after.get(delta.edgeId);
    if(!a||!b)return delta;
    return {...delta,baselineEligibleToContest:b.markerQualification?.eligibleToContest??null,
      currentRoundOutgoingProfileDelta:diff(a.currentRoundStationaryThreatProfileCount,b.threats?.fromTo?.currentRoundStationaryProfileKeys),
      currentRoundIncomingProfileDelta:diff(a.enemyCurrentRoundStationaryThreatProfileCount,b.threats?.toFrom?.currentRoundStationaryProfileKeys)};
  })};
}

export function movementEndpointFacts(option) {
  const g=option?.relationshipComparison;
  const deltas=new Map((g?.deltas||[]).map(d=>[d.edgeId,d]));
  const rows=(g?.relationships||[]).filter(e=>e.edgeKind==='objective_relationship'
    || e.fromUnitId===(option.geometrySubjectUnitId||option.pieceId));
  return {reference:'current_position',subjectUnitId:option.geometrySubjectUnitId||option.pieceId,
    status:g?.status||'unknown',paymentCardCount:Array.isArray(option.paymentCardInstanceIds) ? option.paymentCardInstanceIds.length
      : Array.isArray(option.canonicalParameters?.paymentCardInstanceIds) ? option.canonicalParameters.paymentCardInstanceIds.length:null,
    targets:rows.map(e=>{
      const delta=deltas.get(e.edgeId);
      const result={targetId:e.targetId,edgeDistanceDeltaMilliInches:delta?.baseEdgeDistanceDeltaMilliInches??null};
      if(e.edgeKind==='objective_relationship') return {...result,
        canContest:e.markerQualification?.eligibleToContest??null,
        effectiveSupply:e.markerQualification?.effectiveSupplyContribution??null,
        beforeCanContest:delta?.baselineEligibleToContest??null,
        modelsInRange:e.modelsWithinThreeInchesSameElevation??null};
      return {...result,engagementChanged:delta?.engagementChanged??null,
        outgoingProfiles:e.currentRoundStationaryThreatProfileCount??null,
        incomingProfiles:e.enemyCurrentRoundStationaryThreatProfileCount??null,
        outgoingProfileChange:delta?.currentRoundOutgoingProfileDelta??null,
        incomingProfileChange:delta?.currentRoundIncomingProfileDelta??null};
    }),scoreAwarded:null};
}

function checkContestClaim(option,statements,fail) {
  const facts=movementEndpointFacts(option);
  for (const statement of statements) {
    if(typeof statement!=='string') continue;
    for(const clause of statement.split(/[.;!?。；！？]/u)) {
      if(/\b(if|could|would|might|later|next|cannot|not|alternative|previously)\b|可能|下轮|如果|不能|未能/iu.test(clause)) continue;
      for(const m of clause.matchAll(/(?:\b(?:this unit|this endpoint|we|the selected formation) (?:now )?(?:can contest|contests?)\s+|(?:本单位|该落点|所选队形)(?:现在)?(?:可以争夺|能争夺))\s*([\w:-]+)/giu)) {
        if(facts.targets.some(e=>e.targetId===m[1]&&e.canContest===false))
          throw fail('ACTION_MOVEMENT_PUBLIC_QUALIFICATION_CONTRADICTED','Native reports this unit is ineligible to contest '+m[1]+' at the selected endpoint.');
      }
    }
  }
}

// Check affirmative distance statements whose subject and reference are explicit.
// Qualitative lane pressure, predictions and comparisons to other options stay advisory.
function checkPublicMovementFacts(rows, statements, fail) {
  const directionWords = /\b(?:this (?:unit|formation|endpoint|move)|the (?:selected|chosen) (?:endpoint|formation|move)|we)\s+(?:(?:ends? up|is|moves?|gets?|brings us)\s+)?(closer to|farther from|further from)\s+(?:the\s+)?([\w:-]+)|(?:本单位|所选队形|该落点|我方这支单位)(?:现在)?(更靠近|更接近|更远离)\s*([\w:-]+)/giu;
  for (const text of statements) {
    if (typeof text !== 'string') continue;
    for (const clause of text.split(/[.;!?。；！？]/u)) {
      if (/\b(?:if|would|could|might|later|next|other option|alternative|than|instead of|not|no longer|previous(?:ly)?)\b|(?:如果|若|假如|可能|下轮|另一|相比|并未|没有|并不)/iu.test(clause)) continue;
      for (const match of clause.matchAll(directionWords)) {
        const row = rows.find(r => r.targetId === (match[2] || match[4]));
        if (!row || !Number.isFinite(row.deltaFromCurrentMilliInches)) continue;
        const closer = /^(?:closer|更靠近|更接近)/iu.test(match[1] || match[3]);
        if (closer ? row.deltaFromCurrentMilliInches >= 0 : row.deltaFromCurrentMilliInches <= 0)
          throw fail('ACTION_MOVEMENT_PUBLIC_DISTANCE_CONTRADICTED',
            'The selected endpoint changes distance to '+row.targetId+' by '+row.deltaFromCurrentMilliInches+
            ' milli-inches from the current position. Revise the factual statement or the selection.');
      }
    }
  }
}

// Compare the displacement of every assigned model. A leading base alone cannot
// identify a small move when the rest of the formation has changed substantially.
export function smallMovementReview(option, observation, assignments=[]) {
  if (!isMovementOption(option)||!Array.isArray(option.slots)||!option.slots.length) return null;
  if(!Array.isArray(assignments))return null;
  const ids=new Map(assignments.filter(a=>a?.slotId&&a.modelId).map(a=>[a.slotId,a.modelId]));
  const origins=new Map((observation?.models||[]).map(m=>[m.modelId,m.position]));
  let maximum=0;
  for(const slot of option.slots) {
    const from=origins.get(ids.get(slot.slotId)||slot.defaultModelId),to=slot.position;
    if(![from?.xMilliInches,from?.yMilliInches,to?.xMilliInches,to?.yMilliInches].every(Number.isSafeInteger))return null;
    maximum=Math.max(maximum,Math.hypot(to.xMilliInches-from.xMilliInches,to.yMilliInches-from.yMilliInches));
  }
  if(maximum>100.5)return null;
  const targets=movementEndpointFacts(option).targets;
  const changes=targets.filter(t=>typeof t.beforeCanContest==='boolean'&&typeof t.canContest==='boolean'&&t.beforeCanContest!==t.canContest
    ||t.engagementChanged===true||[t.incomingProfileChange,t.outgoingProfileChange].some(v=>Number.isInteger(v)&&v!==0))
    .map(t=>t.targetId);
  for(const e of option.relationshipComparison?.relationships||[]) {
    const delta=option.relationshipComparison?.deltas?.find(d=>d.edgeId===e.edgeId);
    if(Number.isInteger(delta?.visibleModelPairDelta)&&delta.visibleModelPairDelta!==0&&!changes.includes(e.targetId))changes.push(e.targetId);
  }
  return {maximumModelShiftMilliInches:Math.round(maximum),verifiedStateChanges:changes};
}

export function compareMovementSelection(options, option, claim, fail, publicStatements = [], observation=null, assignments=[]) {
  if (!isMovementOption(option)) return null;
  if (typeof claim?.tradeoff !== 'string' || !claim.tradeoff.trim())
    throw fail('ACTION_MOVEMENT_COMPARISON_REQUIRED',
      'Compare this endpoint with current_position or a different returned option. State its measured distance direction and why this tradeoff suits the unit.');
  // Acting now and choosing this particular endpoint are separate decisions.
  const generic = claim.tradeoff.trim().replace(/[.!。！]+$/u, '').trim().toLowerCase();
  const activationOnly = /^(?:(?:to |this move |it )?(?:(?:keep|maintain|preserve)s? (?:the |our |movement.phase )?(?:tempo|initiative)|avoid(?:s)? (?:a )?pass(?:ing)?|(?:is )?better than pass(?:ing)?|(?:is )?(?:legal|host.validated))|(?:为了)?(?:保留|保持|维持)(?:本阶段|移动阶段|行动)?(?:节奏|先手)|比\s*pass更好)$/iu;
  if (activationOnly.test(generic)) throw fail('ACTION_MOVEMENT_ENDPOINT_REASON_REQUIRED',
    'Explain the tradeoff specific to this endpoint versus the reference.');
  const other = options.find(item => item.formationOptionId === claim.reference);
  if (claim.reference !== 'current_position' && (!other || other === option))
    throw fail('ACTION_MOVEMENT_COMPARISON_REFERENCE_INVALID','Use current_position or a different option in this exact receipt.');
  checkContestClaim(option,[...publicStatements,claim.tradeoff],fail);
  const rows = movementDistances(option);
  checkPublicMovementFacts(rows, [...publicStatements, claim.tradeoff], fail);
  const row = rows.find(r => r.targetId === claim.targetId);
  if (!row && (claim.targetId !== 'unmeasured' || rows.length))
    throw fail('ACTION_MOVEMENT_COMPARISON_TARGET_INVALID','Choose a listed target of this option: '+JSON.stringify(rows));
  let delta = row?.deltaFromCurrentMilliInches ?? null;
  if (other) {
    const ref = movementDistances(other).find(r => r.targetId === claim.targetId);
    delta = Number.isFinite(row?.distanceMilliInches) && Number.isFinite(ref?.distanceMilliInches)
      ? row.distanceMilliInches - ref.distanceMilliInches : null;
  }
  const direction = !Number.isFinite(delta) ? 'unknown'
    : delta < 0 ? 'closer' : delta > 0 ? 'farther' : 'unchanged';
  if (claim.direction !== direction) throw fail('ACTION_MOVEMENT_DISTANCE_CONTRADICTED',
    'Chosen target '+claim.targetId+' vs '+claim.reference+': delta milli-inches='+delta+
    ', direction='+direction+'. Correct the claim or select another endpoint.');
  const small=smallMovementReview(option,observation,assignments);
  if (small) {
    const basis=claim.smallMoveBasis;
    const accepted=basis==='verified_state_change'&&small.verifiedStateChanges.includes(claim.targetId)
      ||basis==='measured_distance_only'&&Number.isFinite(row?.deltaFromCurrentMilliInches)&&row.deltaFromCurrentMilliInches!==0
      ||basis==='conditional_purpose_only';
    if(!accepted||!String(claim.opportunityCost||'').trim())
      throw fail('ACTION_SMALL_MOVE_BASIS_REQUIRED','The largest model shift from standing is '+small.maximumModelShiftMilliInches+
        ' milli-inches. Identify an actual state change for the named target, distance alone, or an unverified future purpose. Explain the opportunity given up to spend this move. State changes: '+JSON.stringify(small.verifiedStateChanges));
  }
  return {...(small?{smallMoveBasis:claim.smallMoveBasis,opportunityCost:claim.opportunityCost.trim(),...small}:{}),reference:claim.reference,targetId:claim.targetId,direction,
    distanceDeltaMilliInches:delta,tradeoff:claim.tradeoff.trim()};
}
