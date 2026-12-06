import {readActiveSandboxTrialEvidenceV1} from './active-sandbox-evidence-projection-v1.mjs';
// Offline exploration control, not a second game engine. All mutations use a
// room port; persistent state uses the existing CAS review store.
import {catalogueActiveSandboxExperiencesV1,readActiveSandboxExperienceV1} from './active-sandbox-experience-v1.mjs';
import {summarizeActiveSandboxFactsV1,readActiveSandboxUnitFactsV1} from './active-sandbox-facts-v1.mjs';
import {ACTIVE_SANDBOX_STUDY_CONTRACT_V1,compileActiveSandboxStudyV1,
  projectActiveSandboxStudyV1} from './active-sandbox-study-v1.mjs';
import {buildActiveSandboxObservationLedgerV1,buildActiveSandboxPriorBeliefsV1,
  projectActiveSandboxAssetManifestV1,projectActiveSandboxStateFactsV1,
  buildActiveSandboxTransitionEvidenceV1,evaluateActiveSandboxTrialBoundaryV1} from './active-sandbox-evidence-v1.mjs';
export const ACTIVE_SANDBOX_VERSION = 'starcraft_active_sandbox_v1';
const copy = value => structuredClone(value);
const requireValue = (condition, code) => { if (!condition) throw new Error(code); };
const seats = ['player1', 'player2'];

export function createActiveSandboxExplorationV1({store, roomPort, framePort}) {
  async function load(id) {
    const state = await store.load(id);
    requireValue(state?.schemaVersion === ACTIVE_SANDBOX_VERSION, 'SANDBOX_NOT_FOUND');
    return state;
  }
  async function save(state, change) {
    const next = {...state, ...change, revision:state.revision + 1,
      updatedAt:new Date().toISOString()};
    const result = await store.commit(state.reviewId, state.revision, next);
    requireValue(result.ok, result.reason);
    return next;
  }
  async function create({id, source, branches, bundlesBySeat, maxActionsPerTrial,completionPolicy={kind:'fixed_action_budget_v1'},designTiming='trial_start_v1',experimentContract=null,experienceCollectionsBySeat=null}) {
    requireValue(source?.kind === 'real_incomplete_prefix' && source.ref, 'REAL_PREFIX_REQUIRED');
    requireValue(Number.isSafeInteger(maxActionsPerTrial) && maxActionsPerTrial > 0,
      'EXPLICIT_EXPERIMENT_HORIZON_REQUIRED');
    requireValue(branches?.length === 2 && new Set(branches.map(b=>b.branchId)).size === 2
      && branches.every((b,i)=>b.learnerSeat === seats[i] && b.branchId !== source.roomId),
    'TWO_ISOLATED_LEARNER_BRANCHES_REQUIRED');
    requireValue(seats.every(s=>bundlesBySeat[s]?.version), 'FROZEN_SEAT_BUNDLES_REQUIRED');
    requireValue(completionPolicy?.kind==='fixed_action_budget_v1'||(completionPolicy?.kind==='learner_action_resolved_v1'
      &&Array.isArray(completionPolicy.learnerActionTypes)&&completionPolicy.learnerActionTypes.length>0
      &&completionPolicy.learnerActionTypes.every(t=>typeof t==='string'&&t.trim())), 'EXPLICIT_COMPLETION_POLICY_REQUIRED');
    requireValue(['trial_start_v1','learner_decision_v1'].includes(designTiming),'EXPLICIT_DESIGN_TIMING_REQUIRED');
    requireValue(experimentContract===null||(experimentContract===ACTIVE_SANDBOX_STUDY_CONTRACT_V1
      &&designTiming==='learner_decision_v1'),'EXPLICIT_EXPERIMENT_CONTRACT_REQUIRED');
    if(experienceCollectionsBySeat){
      requireValue(designTiming==='learner_decision_v1','EXPERIENCE_REQUIRES_LEARNER_DECISION_WINDOW');
      for(const seat of seats)await catalogueActiveSandboxExperiencesV1({store,binding:experienceCollectionsBySeat[seat],seat});
    }
    const state = {schemaVersion:ACTIVE_SANDBOX_VERSION,reviewId:id,revision:0,
      source:copy(source),branches:copy(branches),bundlesBySeat:copy(bundlesBySeat),
      maxActionsPerTrial,completionPolicy:copy(completionPolicy),designTiming,experimentContract,
      ...(experienceCollectionsBySeat?{experienceCollectionsBySeat:copy(experienceCollectionsBySeat)}:{}),trialIndex:0,status:'ready',pending:null,events:[],
      candidateMemories:{player1:[],player2:[]},updatedAt:new Date().toISOString(),
      trainingTruth:false,automaticPromotion:false,modelEvidence:'not_yet_evaluated'};
    const result = await store.commit(id,null,state);
    requireValue(result.ok,result.reason);
    return copy(state);
  }
  async function observe(id) {
    let state = await load(id);
    requireValue(['ready','awaiting_reply'].includes(state.status), 'SANDBOX_NOT_OBSERVABLE');
    const branch = state.branches[state.trialIndex];
    if (!state.pending) {
      const observation = await roomPort.observe(branch.branchId);
      requireValue(seats.includes(observation.seat), 'RULES_ACTOR_REQUIRED');
      const frame = await framePort.capture(observation);
      requireValue(frame.stateHash === observation.stateHash && frame.seat === observation.seat
        && frame.mimeType === 'image/png' && frame.ref, 'FRAME_STATE_OR_SEAT_MISMATCH');
      state = await save(state,{status:'awaiting_reply',pending:{
        turnId:`${id}:trial${state.trialIndex}:step${state.events.length}`,
        trialIndex:state.trialIndex,observation,frame}});
    }
    const {turnId,observation,frame} = state.pending;
    const bytes = await framePort.read(frame);
    requireValue(bytes.length > 8 && Buffer.from(bytes).subarray(0,8).equals(
      Buffer.from([137,80,78,71,13,10,26,10])), 'PNG_BYTES_REQUIRED');
    return {turnId,seat:observation.seat,content:[{type:'text',text:JSON.stringify({
      role:observation.seat === branch.learnerSeat ? 'exploring_player' : 'frozen_opponent',
      task:'观察当前局面，选择合法动作并说明预期；不填写回执、状态或裁判事实。',
      mode:'isolated_sandbox',sourceMatchFinished:false,historyEndsAtPrefix:true,learnerSeat:branch.learnerSeat,
      experimentContract:state.experimentContract||null,
      facts:summarizeActiveSandboxFactsV1(observation.facts),choices:observation.choices,
      availableQueries:observation.availableQueries||[],
      uncoveredDomains:observation.uncoveredDomains,
      assets:state.bundlesBySeat[observation.seat],
      // Candidate discoveries are deliberately not hot-loaded into either policy.
      frozenWithinTrial:true,
      visualFrame:{ref:frame.ref,stateRevision:observation.stateRevision},
    })},{type:'image',mimeType:'image/png',data:Buffer.from(bytes).toString('base64')}]};
  }
  async function readFacts(id,turnId,request) {
    const state=await load(id);
    const designTurn=`${id}:trial${state.trialIndex}:design`;
    const designRead=turnId===designTurn&&!state.hypotheses?.[state.trialIndex]
      &&state.pending?.observation.seat===state.branches[state.trialIndex].learnerSeat;
    requireValue(state.status==='awaiting_reply'&&(state.pending?.turnId===turnId||designRead),
      'SANDBOX_FACT_TURN_NOT_CURRENT');
    const observed=state.pending.observation;
    const current=await roomPort.observe(observed.branchId);
    requireValue(current.stateHash===observed.stateHash&&current.seat===observed.seat,
      'SANDBOX_OBSERVATION_STALE');
    const prior=(state.factReads||[]).find(r=>r.turnId===turnId
      &&JSON.stringify(r.request)===JSON.stringify(request));
    if(prior) return copy(prior.result);
    const result=['spatial','attack_probability'].includes(request?.kind)
      ?{receipt:await roomPort.queryFacts(observed,request),stateRevision:observed.stateRevision,
        seat:observed.seat,source:'shared_native_spatial_runtime'}
      :{...readActiveSandboxUnitFactsV1(observed.facts,request),
        stateRevision:observed.stateRevision,seat:observed.seat,source:'native_player_projection'};
    // Store the actual delivered result and its responsibility separately from
    // the model's hypothesis/choice. No generated fact or fake receipt.
    await save(state,{factReads:[...(state.factReads||[]),{turnId,sourceStateHash:observed.stateHash,request:copy(request),result:copy(result)}]});
    return result;
  }
  async function readExperience(id,turnId,request){
    const state=await load(id),branch=state.branches[state.trialIndex],pending=state.pending;
    requireValue(state.status==='awaiting_reply'&&pending?.observation.seat===branch.learnerSeat,
      'EXPERIENCE_LEARNER_WINDOW_REQUIRED');
    const expected=state.hypotheses?.[state.trialIndex]?pending.turnId:
      `${id}:trial${state.trialIndex}:design`;
    requireValue(turnId===expected,'EXPERIENCE_TURN_NOT_CURRENT');
    const prior=(state.experienceReads||[]).find(r=>r.turnId===turnId
      &&JSON.stringify(r.request)===JSON.stringify(request));
    if(prior)return copy(prior.result);
    const result=await readActiveSandboxExperienceV1({store,
      binding:state.experienceCollectionsBySeat?.[branch.learnerSeat],seat:branch.learnerSeat,request});
    await save(state,{experienceReads:[...(state.experienceReads||[]),{
      turnId,trialIndex:state.trialIndex,seat:branch.learnerSeat,request:copy(request),result:copy(result)}]});
    return result;
  }
  async function learningContext(state,trialIndex,seat){
    if(state.branches[trialIndex].learnerSeat!==seat)return {};
    const binding=state.experienceCollectionsBySeat?.[seat];
    if(!binding)return {};
    return {experienceCatalogue:await catalogueActiveSandboxExperiencesV1({store,binding,seat}),
      deliveredExperiences:(state.experienceReads||[]).filter(r=>r.trialIndex===trialIndex&&r.seat===seat)
        .map(r=>({request:copy(r.request),result:copy(r.result)}))};
  }
  async function collectStudyMeasurements(id,timing){
    let state=await load(id);
    const trialIndex=state.trialIndex,study=state.studies?.[trialIndex];
    if(!study)return;
    const pendingMeasurements=study.observations.filter(row=>row.timing===timing||row.timing==='both');
    if(pendingMeasurements.every(row=>(state.studyMeasurements||[]).some(m=>m.trialIndex===trialIndex
      &&m.timing===timing&&m.measurementId===row.measurementId)))return;
    const observation=timing==='before'?state.pending?.observation
      :await roomPort.observe(state.branches[trialIndex].branchId,study.seat);
    requireValue(observation?.seat===study.seat,'STUDY_MEASUREMENT_VIEW_REQUIRED');
    if(timing==='before')requireValue(observation.stateHash===study.sourceStateHash,'STUDY_BASELINE_STALE');
    for(const row of pendingMeasurements){
      if((state.studyMeasurements||[]).some(m=>m.trialIndex===trialIndex&&m.timing===timing&&m.measurementId===row.measurementId))continue;
      const result=row.query.kind==='read_unit'
        ?{...readActiveSandboxUnitFactsV1(observation.facts,row.query),stateRevision:observation.stateRevision,
          seat:study.seat,source:'native_player_projection'}
        :{receipt:await roomPort.queryFacts(observation,row.query),stateRevision:observation.stateRevision,
          seat:study.seat,source:'shared_native_spatial_runtime'};
      // Persist each delivered measurement separately. A restart reuses completed
      // reads and never repeats a model request or Native action to obtain them.
      state=await save(state,{studyMeasurements:[...(state.studyMeasurements||[]),{
        trialIndex,timing,measurementId:row.measurementId,query:copy(row.query),
        stateRevision:observation.stateRevision,stateHash:observation.stateHash,result:copy(result)}]});
    }
  }
  async function consume(id) {
    let state = await load(id);
    requireValue(state.status === 'applying' && state.pending?.compiled,
      'SANDBOX_NO_SAVED_ACTION');
    // Room Apply retains its original idempotency key, preview and lease. If a
    // previous Apply committed but its reply was lost, this retrieves that result.
    const result = await roomPort.apply(state.pending.compiled);
    requireValue(result.ok && result.replayMatchesCurrent, result.reason || 'SANDBOX_REPLAY_FAILED');
    const event = {turnId:state.pending.turnId,trialIndex:state.trialIndex,
      seat:state.pending.observation.seat,frame:state.pending.frame,
      sourceRevision:state.pending.observation.stateRevision,
      beforeActionWindow:copy(state.pending.observation.facts?.actionWindow||null),
      choiceAction:copy(state.pending.observation.choices.find(c=>c.choice===state.pending.decision.choice)?.action||null),
      executedAction:copy(state.pending.compiled.executedAction
        ||state.pending.observation.choices.find(c=>c.choice===state.pending.decision.choice)?.action),
      decision:state.pending.decision,result,kind:'observed_transition'};
    event.afterStateFacts=copy(result.afterStateFacts||null);
    event.realizedStateChange=buildActiveSandboxTransitionEvidenceV1(
      projectActiveSandboxStateFactsV1(state.pending.observation.facts),event.afterStateFacts);
    const events = [...state.events,event];
    const boundary=evaluateActiveSandboxTrialBoundaryV1({...state,events},state.trialIndex);
    state = await save(state,{events,pending:null,
      status:boundary.shouldReflect ? 'awaiting_reflection' : 'ready'});
    return {status:state.status,event:copy(event)};
  }
  async function act(id,turnId,reply,{operationId}={}) {
    let state = await load(id);
    const prior = state.events.find(e=>e.turnId === turnId);
    if(prior) {
      requireValue(JSON.stringify(prior.decision) === JSON.stringify(reply), 'TURN_REPLY_CONFLICT');
      return {status:state.status,event:copy(prior),idempotentReplay:true};
    }
    requireValue(state.pending?.turnId === turnId, 'SANDBOX_STALE_TURN');
    requireValue(reply && Object.keys(reply).every(k=>['choice','parameters','purpose','expectedConsequence'].includes(k))
      && typeof reply.purpose === 'string' && typeof reply.expectedConsequence === 'string',
    'SEMANTIC_DECISION_ONLY');
    const priorRejection=(state.actionRejections||[]).find(r=>operationId&&r.operationId===operationId);
    if(priorRejection) {
      requireValue(JSON.stringify(priorRejection.decision)===JSON.stringify(reply),'TURN_REPLY_CONFLICT');
      return {status:state.status,feedback:copy(priorRejection.feedback),idempotentReplay:true};
    }
    if(state.status === 'applying') {
      requireValue(JSON.stringify(state.pending.decision) === JSON.stringify(reply), 'TURN_REPLY_CONFLICT');
      return consume(id);
    }
    requireValue(state.status === 'awaiting_reply', 'SANDBOX_NOT_AWAITING_REPLY');
    await collectStudyMeasurements(id,'before');
    state=await load(id);
    const compiled = await roomPort.prepare({
      branchId:state.branches[state.trialIndex].branchId,
      observation:state.pending.observation,choice:reply.choice,parameters:reply.parameters,operationId:turnId});
    if(compiled.ok===false) {
      const actionRejections=[...(state.actionRejections||[]),{turnId,operationId:operationId||null,
        decision:copy(reply),feedback:copy(compiled.feedback)}];
      const attempts=actionRejections.filter(r=>r.turnId===turnId).length;
      state=await save(state,{actionRejections,status:attempts>=3?'needs_attention':'awaiting_reply'});
      return {status:state.status,feedback:copy(compiled.feedback)};
    }
    await save(state,{status:'applying',pending:{...state.pending,decision:copy(reply),compiled}});
    return consume(id);
  }
  async function reflect(id,{condition,lesson,limitations}) {
    let state = await load(id);
    requireValue(state.status === 'awaiting_reflection', 'TRIAL_NOT_READY_TO_REFLECT');
    await collectStudyMeasurements(id,'after');
    state=await load(id);
    requireValue([condition,lesson,limitations].every(v=>typeof v === 'string' && v.trim()),
      'SCOPED_LESSON_REQUIRED');
    const branch = state.branches[state.trialIndex];
    // Only public execution facts are reusable across seats. Private rationale
    // of the opponent is never copied into the learner's conditional memory.
    const evidence = state.events.filter(e=>e.trialIndex === state.trialIndex).map(e=>({
      turnId:e.turnId,seat:e.seat,receipt:e.result.receipt,
      ...(e.executedAction?{executedAction:copy(e.executedAction)}:{}),
      ...(e.choiceAction?{choiceAction:copy(e.choiceAction)}:{}),
      beforeRevision:e.sourceRevision,afterRevision:e.result.stateRevision,
      ...(e.seat === branch.learnerSeat ? {ownDecision:e.decision} : {}),
    }));
    const candidate = {kind:'conditional_observation',status:'unvalidated_candidate',
      condition,lesson,limitations,evidence,source:state.source,
      experimentDesignContext:copy(state.hypothesisContexts?.[state.trialIndex]||null),
      ...(state.studies?.[state.trialIndex]?{experiment:projectActiveSandboxStudyV1(state,state.trialIndex,branch.learnerSeat)}:{}),
      trialBoundary:evaluateActiveSandboxTrialBoundaryV1(state,state.trialIndex),
      observationLedger:buildActiveSandboxObservationLedgerV1(state,state.trialIndex,branch.learnerSeat),
      interpretation:{status:'unverified_model_interpretation',condition,lesson,limitations},
      parentBundleVersion:state.bundlesBySeat[branch.learnerSeat].version,
      trainingTruth:false,canAffectRules:false,canAffectLiveStrategy:false};
    const candidateMemories = copy(state.candidateMemories);
    candidateMemories[branch.learnerSeat].push(candidate);
    const trialIndex = state.trialIndex + 1;
    state = await save(state,{candidateMemories,trialIndex,
      status:trialIndex === state.branches.length ? 'complete' : 'ready'});
    return {status:state.status,candidate:copy(candidate),nextLearner:
      state.branches[trialIndex]?.learnerSeat || null};
  }
  async function readTrialEvidence(id,turnId,request){
    const state=await load(id),branch=state.branches[state.trialIndex];
    const reflection=state.status==='awaiting_reflection'&&turnId===id+':trial'+state.trialIndex+':reflection';
    requireValue(reflection,'TRIAL_EVIDENCE_TURN_NOT_CURRENT');
    const seat=branch.learnerSeat;
    const prior=(state.trialEvidenceReads||[]).find(r=>r.turnId===turnId
      &&JSON.stringify(r.request)===JSON.stringify(request));
    if(prior)return copy(prior.result);
    const ledger=buildActiveSandboxObservationLedgerV1(state,state.trialIndex,seat);
    const result=readActiveSandboxTrialEvidenceV1({ledger,request});
    await save(state,{trialEvidenceReads:[...(state.trialEvidenceReads||[]),
      {turnId,seat,trialIndex:state.trialIndex,request:copy(request),result}]});
    return copy(result);
  }
  async function saveDesignDraft(id,trialIndex,operationId,hypothesis){
    const state=await load(id);
    requireValue(state.trialIndex===trialIndex&&state.status==='awaiting_reply'
      &&state.pending?.observation.seat===state.branches[trialIndex].learnerSeat
      &&!state.hypotheses?.[trialIndex],'PROVISIONAL_DESIGN_WINDOW_REQUIRED');
    requireValue(hypothesis&&typeof hypothesis==='object'&&!Array.isArray(hypothesis),
      'PROVISIONAL_DESIGN_OBJECT_REQUIRED');
    const prior=(state.designDrafts||[]).find(row=>row.operationId===operationId);
    if(prior){requireValue(JSON.stringify(prior.hypothesis)===JSON.stringify(hypothesis),'PROVISIONAL_DESIGN_CONFLICT');return copy(prior);}
    const row={trialIndex,operationId,hypothesis:copy(hypothesis),status:'provisional_not_committed',
      knowledgeStatus:'unverified_model_proposal'};
    await save(state,{designDrafts:[...(state.designDrafts||[]),row]});return copy(row);
  }
  async function propose(id,trialIndex,proposal){
    const state=await load(id);
    requireValue(state.trialIndex===trialIndex,'SANDBOX_STALE_TRIAL');
    const fields=['goal','hypothesis','expectedObservation','disconfirmingObservation','limits'];
    const measured=state.experimentContract===ACTIVE_SANDBOX_STUDY_CONTRACT_V1;
    requireValue(proposal&&Object.keys(proposal).length===fields.length+(measured?1:0)
      &&Object.keys(proposal).every(k=>fields.includes(k)||(measured&&k==='experiment'))
      &&fields.every(k=>typeof proposal[k]==='string'&&proposal[k].trim()),'SEMANTIC_HYPOTHESIS_REQUIRED');
    const prior=state.hypotheses?.[trialIndex];
    if(prior){requireValue(JSON.stringify(prior)===JSON.stringify(proposal),'HYPOTHESIS_CONFLICT');return prior;}
    let context=null;
    if(state.designTiming==='learner_decision_v1'){
      const pending=state.pending,observation=pending?.observation,learner=state.branches[trialIndex].learnerSeat;
      requireValue(state.status==='awaiting_reply'&&observation?.seat===learner
        &&observation.facts?.activeSideKey===learner&&observation.choices.length>0,
        'LEARNER_DECISION_WINDOW_REQUIRED');
      requireValue(!state.events.some(e=>e.trialIndex===trialIndex&&e.seat===learner),'HYPOTHESIS_MUST_PRECEDE_LEARNER_CHOICE');
      context={kind:'current_learner_decision',turnId:pending.turnId,seat:learner,
        stateRevision:observation.stateRevision,stateHash:observation.stateHash,frame:copy(pending.frame),
        choices:observation.choices.map(c=>({choice:c.choice,action:copy(c.action)})),precedingOpponentActions:state.events.filter(e=>e.trialIndex===trialIndex).length};
    }else requireValue(!state.events.some(e=>e.trialIndex===trialIndex),'HYPOTHESIS_MUST_PRECEDE_TRIAL');
    const study=measured?compileActiveSandboxStudyV1(proposal.experiment,state.pending.observation):null;
    await save(state,{hypotheses:{...state.hypotheses,[trialIndex]:copy(proposal)},
      ...(study?{studies:{...state.studies,[trialIndex]:study}}:{}),
      ...(context?{hypothesisContexts:{...state.hypothesisContexts,[trialIndex]:context}}:{})});
    return copy(proposal);
  }
  // Input of each role is built from its own player projection, never the
  // other participant's model transcript or the future source match history.
  async function modelObservation(id){
    let state=await load(id);
    const trialIndex=state.trialIndex;
    requireValue(state.status!=='complete','SANDBOX_ALREADY_COMPLETE');
    // Recover a saved post-Apply boundary using its Native facts. No room action
    // is repeated, and old events without those facts remain unclassified.
    if(state.status==='ready'&&!state.pending
      &&evaluateActiveSandboxTrialBoundaryV1(state,trialIndex).shouldReflect){
      state=await save(state,{status:'awaiting_reflection'});
    }
    if(state.studies?.[trialIndex]){
      await collectStudyMeasurements(id,state.status==='awaiting_reflection'?'after':'before');
      state=await load(id);
    }
    const branch=state.branches[trialIndex];
    const hypothesis=state.hypotheses?.[trialIndex];
    let role=state.status==='awaiting_reflection'?'reflection':!hypothesis?'design':'action';
    let currentTurn=null;
    if(role==='design'&&state.designTiming==='learner_decision_v1'){
      currentTurn=await observe(id);
      state=await load(id);
      role=currentTurn.seat===branch.learnerSeat?'design':'action';
      if(role==='design')requireValue(state.pending.observation.choices.length>0,'LEARNER_ACTION_CAPABILITY_GAP');
    }
    if(role==='action'){
      const result=currentTurn||await observe(id);
      const current=await load(id);
      const payload=JSON.parse(result.content[0].text);
      const reads=(current.factReads||[]).filter(r=>r.turnId===result.turnId||(r.sourceStateHash===current.pending.observation.stateHash&&r.result.seat===result.seat));
      // The learner's private experiment purpose is not shared with its rival.
      payload.observationLedger=buildActiveSandboxObservationLedgerV1(state,trialIndex,result.seat);
      payload.priorBeliefs=buildActiveSandboxPriorBeliefsV1(state,trialIndex,result.seat);
      payload.deliveredFacts=reads.map(r=>({request:r.request,result:r.result}));
      Object.assign(payload,await learningContext(current,trialIndex,result.seat));
      const rejections=(current.actionRejections||[]).filter(r=>r.turnId===result.turnId);
      payload.actionFeedback=rejections.map(r=>({submittedDecision:r.decision,feedback:r.feedback}));
      result.content[0].text=JSON.stringify(payload);
      return {...result,role,trialIndex,queryCount:reads.length+(current.experienceReads||[]).filter(r=>r.turnId===result.turnId).length,rejectionCount:rejections.length};
    }
    const observation=currentTurn?state.pending.observation:await roomPort.observe(branch.branchId,branch.learnerSeat);
    const frame=currentTurn?state.pending.frame:await framePort.capture(observation);
    requireValue(frame.stateHash===observation.stateHash&&frame.seat===branch.learnerSeat,'FRAME_STATE_OR_SEAT_MISMATCH');
    const bytes=await framePort.read(frame);
    return {role,trialIndex,queryCount:[...(state.experienceReads||[]),...(state.factReads||[]),...(state.trialEvidenceReads||[])].filter(r=>r.turnId===`${id}:trial${trialIndex}:${role}`).length,seat:branch.learnerSeat,turnId:`${id}:trial${trialIndex}:${role}`,
      content:[{type:'text',text:JSON.stringify({mode:'isolated_sandbox',role,learnerSeat:branch.learnerSeat,
        facts:summarizeActiveSandboxFactsV1(observation.facts),
        deliveredTrialEvidence:(state.trialEvidenceReads||[]).filter(r=>r.turnId===id+':trial'+trialIndex+':'+role).map(r=>copy(r)),
        ...await learningContext(state,trialIndex,branch.learnerSeat),
        ...(role==='design'?{deliveredFacts:(state.factReads||[]).filter(r=>r.sourceStateHash===observation.stateHash&&r.result.seat===branch.learnerSeat).map(r=>({request:copy(r.request),result:copy(r.result)}))}:{}),
        ...(role==='reflection'?{assetManifest:projectActiveSandboxAssetManifestV1(state.bundlesBySeat[branch.learnerSeat])}
          :{assets:state.bundlesBySeat[branch.learnerSeat]}),
        horizonActions:state.maxActionsPerTrial,
        designTiming:state.designTiming||'trial_start_v1',
        experimentContract:state.experimentContract||null,
        ...(role==='design'&&state.designTiming==='learner_decision_v1'?{experimentScope:{
          kind:'current_learner_decision',controlledSeat:branch.learnerSeat,
          controlledChoiceHandles:observation.choices.map(c=>c.choice),
          constraint:'Select a decision this learner can actually make now. Opponent choices are not controlled interventions. Legality is Native fact, not the strategy objective.'}}:{}),
        completionPolicy:state.completionPolicy||{kind:'fixed_action_budget_v1'},
        availableChoices:observation.choices,
        availableQueries:observation.availableQueries||[],
        uncoveredDomains:observation.uncoveredDomains,
        ...(role==='reflection'?{
          observationLedger:buildActiveSandboxObservationLedgerV1(state,trialIndex,branch.learnerSeat),
          priorBeliefs:buildActiveSandboxPriorBeliefsV1(state,trialIndex,branch.learnerSeat)}:{}),
        ...(role==='design'?(state.designDrafts||[]).filter(r=>r.trialIndex===trialIndex).length?{provisionalDesign:copy(state.designDrafts.filter(r=>r.trialIndex===trialIndex).at(-1))}:{}:{}),
        sourceMatchFinished:false,historyEndsAtPrefix:true,trainingTruth:false})},
      {type:'image',mimeType:frame.mimeType,data:Buffer.from(bytes).toString('base64')} ]};
  }
  return Object.freeze({create,observe,modelObservation,propose,saveDesignDraft,readFacts,readExperience,readTrialEvidence,act,resume:consume,reflect,read:load});
}
