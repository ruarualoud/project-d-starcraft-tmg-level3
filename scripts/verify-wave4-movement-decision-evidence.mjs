import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { gunzipSync } from 'node:zlib';
import {decodeStarcraftTmgGeometryColumnReuseV2} from '../packages/online-agent-session/exact-geometry-column-reuse-v2.mjs';
import * as port from '../packages/online-agent-session/live-flash-decision-port-v1.mjs';

// For the r89 paused new-table room, pass its directory. Add --formation and
// preload that room's runtime-r46/original-room-seat-modules.mjs to use its
// frozen Rules factory and the active seat's solver, without opening a Room writer.
const room = process.argv[2];
const cases = new Map();
assert.ok(room, 'Supply the archived new-table room directory.');
for (const [seat, revision] of [['player1', 78], ['player2', 80]]) {
  const folder = path.join(room, seat);
  const db = new DatabaseSync(path.join(folder, 'live-decisions.sqlite'), {readOnly: true});
  const saved = JSON.parse(db.prepare('SELECT record_json FROM sc_live_decision_records LIMIT 1').get().record_json);
  db.close();
  const record = saved.encoding === 'gzip-base64'
    ? JSON.parse(gunzipSync(Buffer.from(saved.payload, 'base64'))) : saved;
  const choice = Object.values(record.decisions).find(c => c.authority.stateRevision === revision);
  for (const c of Object.values(record.decisions).filter(c =>
    c.authority.stateRevision >= 78 && c.authority.stateRevision <= 80 && c.completedDecision)) {
    cases.set(c.authority.stateRevision, {seat, hash:c.authority.stateHash,
      proposal:c.completedDecision.proposal, request:c.plannerResult.formationSearchRequest});
  }
  const attempt = choice.attemptKeys.map(k => choice.attempts[k]).find(a =>
    a.safeOutput?.providerTurn?.toolCalls?.some(t => t.name === 'submit_planning'));
  const prompt = JSON.parse(await readFile(path.join(folder, attempt.promptArtifactHash + '.prompt.json')));
  const content = id => prompt.nodes.find(n => n.nodeId === id).content;
  const planState = content('turn-plan-state'), matchMemory = content('same-match-memory');
  assert.ok(planState.plan.currentGoal);
  assert.equal(planState.plan.currentGoal, matchMemory.workingMemory.currentGoal);
  assert.ok(planState.lastAssessment.authority.stateRevision < revision);
  const input = {planState, matchMemory, roomProjection: content('player-room-projection')};
  const spatialActionSpace = {
    finiteActions:choice.actionIndex.filter(a => a.kind === 'finite').map(a => ({candidateId:a.id, action:a.action})),
    parameterDomains:choice.actionIndex.filter(a => a.kind === 'parameterized').map(a => a.action),
    spatialActionSpaceHash:choice.authority.spatialActionSpaceHash,
  };
  Object.assign(input,{spatialActionSpace,spatialObservation:content('current-spatial-observation'),
    legalSpace:content('current-legal-space')});
  const observation = input.spatialObservation;
  input.spatialObservation = {...observation,...observation.authority,
    terrain:decodeStarcraftTmgGeometryColumnReuseV2(observation.terrain)};
  const first = attempt.safeOutput.providerTurn.toolCalls.find(t => t.name === 'submit_planning').arguments;
  const initialSelection = choice.actionIndex.find(a => a.id === first.recommendedCandidateId);
  assert.equal(initialSelection.action.actionType,'pass');
  assert.throws(() => port.validateOpeningPassComparisonV1(input,initialSelection,[],[]),
    {code:'PLANNER_MOVEMENT_PASS_OPTION_UNEXAMINED'});
  if (seat === 'player2') assert.equal(port.inspectStarcraftTmgSelectedActionIdentityClaimsV1({
    spatialActionSpace,candidateId:initialSelection.id,stage:'planning',value:first}).status,'contradicted');
  if(seat==='player1'){
    const {proposeMovementOpportunity}=await import('../packages/online-agent-session/movement-opportunity-v1.mjs');
    const roach=spatialActionSpace.parameterDomains.find(d=>d.actionType==='move'&&d.pieceId==='roach');
    const marker=input.spatialObservation.markers.find(m=>m.objectId==='mission-marker-1');
    const focused={...input,spatialActionSpace:{...spatialActionSpace,parameterDomains:[roach]},
      spatialObservation:{...input.spatialObservation,markers:[marker]}};
    const count=roach.constraints.modelProfiles.length;
    assert.ok(count>1);assert.equal(proposeMovementOpportunity(focused,initialSelection,[])?.pieceId,'roach');
    // Controlled coverage fixture on real coordinates. Partial contest alone cannot close this search.
    const counted=n=>[{status:'exact',result:{domainId:roach.domainId,formationOptions:[{
      relationshipComparison:{relationships:[{targetId:marker.objectId,markerQualification:{eligibleToContest:true},
        modelsWithinThreeInchesSameElevation:n}]}}]}}];
    assert.equal(proposeMovementOpportunity(focused,initialSelection,counted(count-1))?.targetId,marker.objectId);
    assert.equal(proposeMovementOpportunity(focused,initialSelection,counted(count)),null);
  }
  const promptFor = (stage, receipts, mode) => port.buildStarcraftTmgLivePromptArtifactV1(
    {...record,providerInteractionMode:mode}, input, {...choice,providerContinuationMessages:[]}, 0, receipts, stage).artifact;
  const planning = promptFor('planning', [],'native_tools');
  if (seat === 'player1') {
    const skill = planning.nodes.find(n=>n.nodeId==='strategy-skill-snapshot');
    assert.ok(JSON.stringify(skill.content).includes('hostRuleClarification'));
  }
  const projected = Object.fromEntries([['planState','turn-plan-state'],['matchMemory','same-match-memory']]
    .map(([field,id])=>[field,planning.nodes.find(n=>n.nodeId===id).content]));
  assert.equal(projected.planState.plan.currentGoal, undefined);
  assert.equal(projected.planState.plan.previousDecisionGoal, planState.plan.currentGoal);
  assert.equal(projected.matchMemory.workingMemory.currentGoal, undefined);
  assert.equal(projected.planState.lastAssessment.previousDecisionGoal, planState.lastAssessment.currentGoal);
  assert.equal(projected.planState.plan.objective, planState.plan.objective);
  assert.ok(planState.plan.currentGoal, 'archived plan mutated');
  const now = structuredClone(input);
  now.planState.reflectionRequired = false;
  now.planState.lastAssessment.authority = choice.authority;
  assert.equal(port.projectDecisionGoalsForPromptV1(now).planState.plan.currentGoal, planState.plan.currentGoal);

  const action = choice.completedDecision;
  const receipt = choice.queryReceipts.find(q => q.queryReceiptHash === action.formationSelection.formationReceiptHash);
  const {formationReceiptMatchesRequestV1:matches} = await import('../packages/online-agent-session/formation-goal-review-v1.mjs');
  for (const recordedKey of [undefined,'old-search']) {
    assert.equal(matches(receipt,choice.plannerResult.formationSearchRequest,{
      recordedKey,currentKey:'current-search',compatibleRecordedKeys:['old-search'],
      requiredSolverVersion:'repaired-search'}),false);
  }
  const options = receipt.result.formationOptions;
  const selected = options.find(o => o.formationOptionId === action.formationSelection.formationOptionId);
  for (const mode of ['native_tools','json_channels_v1']) {
    const prompt = promptFor('action',[receipt],mode);
    const schema = mode === 'native_tools'
      ? prompt.agentLoop.tools.find(t => t.function.name === 'submit_decision').function.parameters
      : prompt.nodes.find(n => n.nodeId === 'json-agent-query-interface').content.terminalShape;
    assert.ok(schema.properties.selection.required.includes('movementComparison'));
    assert.ok(schema.properties.selection.properties.movementComparison.properties.targetId.enum.includes('mission-marker-1'));
  }
  const projection = content('current-spatial-observation');
  const bind = (comparison, selectedReason = action.selectedReason) => port.bindStarcraftTmgFormationSelectionV1({...action, selectedReason,
    formationSelection:{formationOptionId:selected.formationOptionId, publicReason:'Preserve flank spacing.',
      movementComparison:comparison}}, [receipt], projection);
  assert.throws(() => bind(undefined), {code:'ACTION_MOVEMENT_COMPARISON_REQUIRED'});
  const comparison = {reference:'current_position', targetId:'mission-marker-1',
    direction:'closer',smallMoveBasis:'conditional_purpose_only',opportunityCost:'Spends the movement opportunity and gives up a longer advance toward the marker.', tradeoff:'Keep the rear anchor at the cost of objective distance.'};
  assert.throws(() => bind(comparison), {code:'ACTION_MOVEMENT_DISTANCE_CONTRADICTED'});
  assert.throws(() => bind({...comparison, direction:'farther',tradeoff:'Preserve tempo.'}),
    {code:'ACTION_MOVEMENT_ENDPOINT_REASON_REQUIRED'});
  assert.throws(() => bind({...comparison, direction:'farther'},'This move is closer to mission-marker-1.'),
    {code:'ACTION_MOVEMENT_PUBLIC_DISTANCE_CONTRADICTED'});
  const endpoint = selected.relationshipComparison.relationships.find(r=>r.markerQualification?.eligibleToContest===false);
  if (endpoint) {
    assert.throws(()=>bind({...comparison,direction:'farther'},'This unit can contest '+endpoint.targetId+'.'),
      {code:'ACTION_MOVEMENT_PUBLIC_QUALIFICATION_CONTRADICTED'});
    bind({...comparison,direction:'farther'},'Next round this unit could contest '+endpoint.targetId+'.');
  }
  const genericSmall={...comparison,direction:'farther',smallMoveBasis:undefined,tradeoff:'Future lane pressure.'};
  const corrected=bind({...comparison,direction:'farther'});
  if(seat==='player1'){
    assert.throws(()=>bind(genericSmall),{code:'ACTION_SMALL_MOVE_BASIS_REQUIRED'});
    assert.equal(corrected.formationSelection.movementComparison.smallMoveBasis,'conditional_purpose_only');
  } else {
    // The Slayer leader moved 0.100 inches but its second model shifted over an inch.
    bind(genericSmall);
    assert.equal(corrected.formationSelection.movementComparison.smallMoveBasis,undefined);
  }
  bind({...comparison, direction:'farther'},'Next round this unit could be closer to mission-marker-1.');
  const alternative = options.find(o => o !== selected);
  const distance = o => o.relationshipComparison.relationships.find(r => r.targetId === comparison.targetId).minimumBaseEdgeDistanceMilliInches;
  const expected = distance(selected) - distance(alternative);
  const compared = bind({...comparison,reference:alternative.formationOptionId,
    direction: expected < 0 ? 'closer' : expected > 0 ? 'farther' : 'unchanged'});
  assert.equal(compared.formationSelection.movementComparison.distanceDeltaMilliInches,expected);
  assert.ok(corrected.formationSelection.movementComparison.distanceDeltaMilliInches > 0);
  assert.throws(() => bind({...comparison, reference:selected.formationOptionId}), {code:'ACTION_MOVEMENT_COMPARISON_REFERENCE_INVALID'});
  assert.throws(() => bind({...comparison, targetId:'invisible-target'}), {code:'ACTION_MOVEMENT_COMPARISON_TARGET_INVALID'});
  console.log(seat, 'r'+(revision+1), 'prior goal demoted; unsupported endpoint rejected; measured tradeoff accepted');
}

if (process.argv.includes('--formation')) {
  const {mkdir, mkdtemp} = await import('node:fs/promises');
  const {hashStarcraftTmgContract:hash} = await import('../packages/authoritative-engine/transition-v1.mjs');
  const {createStarcraftTmgPrivatePayloadCodec} = await import('../packages/room-store/room-store-v1.mjs');
  const {publishWave4DualAuthoredSimulation} = await import('./support/wave4-dual-authored-simulation-release.mjs');
  const {bindOfficialReleaseRulesRuntimeV2} = await import('../packages/source-data/official-release-context-v2.mjs');
  const {searchStarcraftTmgLegalFormationOptionsAsyncV1:search, STARCRAFT_TMG_LEGAL_FORMATION_SEARCH_VERSION:version} =
    await import('../packages/online-agent-session/legal-formation-search-v1.mjs');
  const {compareStarcraftTmgFormationBatchInWorkersV1:compare} = await import('../packages/online-agent-session/formation-comparison-worker-batch-v1.mjs');
  const {freeze} = await import('../packages/skill-production/common.mjs');
  const watch = path.resolve(room, '../../watch');
  const frozen = path.join(watch, 'runtime-r46');
  const host = JSON.parse(await readFile(path.join(room, 'host.private.json')));
  const codec = createStarcraftTmgPrivatePayloadCodec({key:host.storeKey,keyId:host.roomId+'-store'});
  const cipher = await readFile(path.join(watch,'r0078-movement-aggregate.private.cipher'),'utf8');
  const env = codec.decode(cipher,'room:'+host.roomId+':aggregate').envelope;
  const checkpoints = new DatabaseSync(path.join(room,'room.sqlite'), {readOnly:true});
  const scratch = path.resolve(import.meta.dirname,'../build/wave4-agent-f7/movement-regression');
  await mkdir(scratch,{recursive:true});
  const release = await publishWave4DualAuthoredSimulation({root:frozen,
    directory:await mkdtemp(path.join(scratch,'release-'))});
  try {
    const opening = JSON.parse(await readFile(path.join(room,'opening.public.json')));
    assert.equal(release.manifest.manifestHash,opening.identity.release.manifestHash);
    const context = await release.resolver.resolve({releaseId:release.manifest.releaseId,purpose:'simulation_battle'});
    assert.equal(hash(env.state),cases.get(78).hash);
    const {candidateRoomRecipe} = await import('../packages/product-composition/roster-planning-product-module-v1.mjs');
    const recipes = {};
    for (const [side,seat] of Object.entries(opening.identity.seats)) {
      const snap = JSON.parse(await readFile(path.resolve(room,'../../../..','workspace/decision-product-journeys',
        seat.workflowId,'acceptance.json.published/snapshot.json')));
      assert.equal(hash(snap.candidateInput),seat.armyHash);
      assert.equal(snap.plan.planHash,seat.planHash);
      recipes[side] = candidateRoomRecipe(snap.candidateInput);
    }
    assert.equal(hash(recipes),host.recipesHash);
    const initial = context.resources.roomFactory.create({roomId:host.roomId,recipes,
      mapConfiguration:opening.identity.mapConfiguration,releaseContext:context,
      serverSeatPlan:Object.keys(recipes).map(seatKey=>({seatKey,label:seatKey,roleMode:'player',principalType:'human'}))});
    context.resources.roomFactory.verifyAuthority(initial);
    const runtime = bindOfficialReleaseRulesRuntimeV2({context,runtime:context.resources.rulesRuntime.create({state:initial.state})});
    assert.equal(runtime.descriptor.runtimeHash,env.matchBinding.rulesRuntimeBinding.runtimeHash);
    const settings = {matchBinding:env.matchBinding};
    console.log('Frozen manifest, original armies and rules runtime hashes matched');
    const selector = process.argv.find(a => a.startsWith('--pre-revision='));
    const revisions = selector ? [Number(selector.split('=')[1])] : [78,80];
    for (const revision of revisions) {
      assert.ok([78,80].includes(revision));
      const {seat,hash:expectedHash,proposal,request} = cases.get(revision);
      const row = checkpoints.prepare('SELECT checkpoint_cipher, checkpoint_hash FROM sc_checkpoints WHERE room_id=? AND state_revision=?')
        .get(host.roomId,revision);
      const checkpoint = codec.decode(row.checkpoint_cipher,'room:'+host.roomId+':checkpoint:'+revision);
      assert.equal(checkpoint.checkpointHash,row.checkpoint_hash);
      assert.equal(checkpoint.stateRevision,revision);
      const state = freeze(checkpoint.state);
      assert.equal(hash(state), expectedHash, 'original signed state before r'+(revision+1));
      assert.equal(checkpoint.stateHash,expectedHash);
      console.log('Checking signed prestate r'+revision);
      const domain = runtime.enumerate(state,{...settings,sideKey:seat,includeDisabled:true})
        .parameterDomains.find(d => d.domainId === proposal.domainId);
      assert.ok(domain);
      if (request) {
        const accepted = new Set();
        const result = await search({state,domain,request,instantiate:(...args) => {
          const checked = runtime.instantiate(...args);
          accepted.add(hash(checked.action));
          return checked;
        },instantiateOptions:settings,observeProgress:event => {
          if (event.stage === 'rules_instantiation_completed') console.log('Native instance',revision,event.instantiatedCandidateCount);
        }}, {compareBatch:jobs => compare(jobs,{observeProgress:event=>{
          if (event.stage === 'worker_comparison_completed') console.log('Comparison',revision,event.solverVersion);
        }})});
        const samples = result.formationOptions.map(o => {
          assert.ok(accepted.has(o.actionHash),'option bound to Native acceptance');
          return {travel:Math.round(Math.hypot(o.anchor.xMilliInches-request.preferredAnchor.xMilliInches,
            o.anchor.yMilliInches-request.preferredAnchor.yMilliInches)),
            toMarker1:o.relationshipComparison.relationships.find(r => r.targetId === 'mission-marker-1')?.minimumBaseEdgeDistanceMilliInches};
        });
        console.log(JSON.stringify({revision,version,samples}));
        assert.ok(samples.some(s => s.travel <= 500), 'a short adjustment remains available');
        assert.ok(samples.some(s => s.travel >= 2000), 'a materially different endpoint is available');
        assert.ok(new Set(samples.map(s=>Math.round(s.travel/1000))).size >= 2);
        assert.equal(hash(state), expectedHash);
      }
    }
  } finally { checkpoints.close(); release.close(); }
}
