import {applyAndReplayPpoBranch} from './support/starcraft-ppo-recovery-branch.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {evaluate, randomStream, sample, verifyPolicy} from '../packages/ppo/actor-critic-v1.mjs';
import {encodeVisibleDecision} from '../packages/ppo/decision-port-v1.mjs';
import {createEntityPolicy, encodeEntityDecision, entityForward} from '../packages/ppo/entity-policy-pilot.mjs';
import {projectStarcraftTmgStateForViewerV3 as project} from '../packages/room-runtime/in-memory-room-v1.mjs';
import {readOfficialBeforeCasualtyContinuationV1} from '../packages/product-composition/official-before-casualty-runtime-v1.mjs';
import {resolveStarcraftTmgEffectiveActingSideV1} from '../packages/online-agent-session/effective-acting-side-v1.mjs';
import {officialAttackChoiceFactsHashV1} from '../packages/product-composition/official-ranged-choice-context-v1.mjs';
import {atomicWrite} from './lib/development-context.mjs';
import {currentRosterJobRoom, withRosterCollectorLease} from './support/starcraft-roster-campaign-scheduler.mjs';
import {loadPpoV31Inputs, openPpoV31Room, enumeratePpoCandidates, knowledgeAtEnvelope} from './support/starcraft-ppo-v31-host-v1.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [sourceArg, outputArg, option] = process.argv.slice(2);
assert.ok(option === undefined || option === '--queue-retry');
assert.ok(sourceArg && outputArg, 'supply original room and report path');
const directory = path.resolve(sourceArg), roomId = path.basename(directory);
const read = async name => JSON.parse(await fs.readFile(path.join(directory, name), 'utf8'));
const failure = await read('failure.public.json'), progress = await read('progress.public.json');
assert.equal(failure.infrastructureFailure, true);
assert.ok(failure.message.startsWith('HOST_DRIVE_REJECTED:'));
const issue = JSON.parse(failure.message.slice('HOST_DRIVE_REJECTED:'.length)).issue;
assert.equal(issue.message, 'PPO_ACTION_PARAMETER_VISIBILITY_UNREVIEWED:casualtySelectionHash');
const policy = await read('behavior-checkpoint.json'), entity = createEntityPolicy();
verifyPolicy(policy);
let loaded = await loadPpoV31Inputs(root);
const {native, rulePort} = await openPpoV31Room({loaded, directory, roomId, matchId: roomId + '-chance', readOnly: true,
  sceneKind: policy.freeze.scenario, candidateVersion: policy.freeze.candidateVersion});
const dataset = loaded.inputs.dataset;
loaded = null;
const {engine, store} = native;
function view(envelope, seat) {
  const roomProjection = {viewer: {seatKey: seat}, room: {roomId, stateHash: envelope.stateHash, stateRevision: envelope.stateRevision},
    matchBinding: {bindingHash: envelope.matchBindingHash}, state: project(envelope.state, seat)};
  const knowledge = knowledgeAtEnvelope(envelope, roomProjection, dataset, policy.freeze.candidateVersion);
  return {roomProjection, knowledge};
}
function decision(envelope, seat) {
  const legalSpace = engine.legalSpace(envelope, {internalServerAuthority: true, sideKey: seat});
  const menu = enumeratePpoCandidates(rulePort, envelope, legalSpace, policy.freeze.candidateVersion);
  assert.ok(menu.candidates.length && menu.coverage.every(r => r.accepted > 0 && !r.unsampledChoices?.length));
  const input = {...view(envelope, seat), legalSpace, candidates: menu.candidates, freeze: policy.freeze};
  const choices = [];
  const observation = encodeVisibleDecision({...input, onVisibleChoice: v => choices.push(v)});
  const output = evaluate(policy, observation), frame = encodeEntityDecision(input), challenger = entityForward(entity, frame);
  return {input, observation, choices, features: observation.candidates.map(r => r.features), global: observation.global,
    scores: [output.probabilities, output.value, challenger.probabilities, challenger.value]};
}
let phase = 'original room';
function inspectSelection(envelope, pending, seat, other) {
  phase = 'original legal menu and both networks';
  const observed = decision(envelope, seat);
  const {input} = observed;
  const outer = input.legalSpace.parameterDomains.find(d => d.actionType === 'choose_automatic_hits_casualties');
  assert.ok(outer);
  const domain = outer.constraints?.delegateDomain ?? outer;
  const selections = pending.casualtyDomain.legalSelections;
  const options = input.candidates.filter(r => r.proposal.domainId === outer.domainId);
  assert.deepEqual(options.map(o => o.proposal.parameters.casualtySelectionHash).sort(), selections.map(s => s.selectionHash).sort());
  const selectedModels = [];
  for (const option of options) {
    const index = input.candidates.indexOf(option);
    const selection = selections.find(s => s.selectionHash === option.proposal.parameters.casualtySelectionHash);
    const models = selection.casualtyModelIds.map(id => input.knowledge.refs.get(id));
    const target = input.knowledge.refs.get(pending.targetPieceId);
    assert.ok(target.startsWith('self/unit/') && models.every(m => m.startsWith(target + '/model/')));
    const expected = domain.constraints.selectionContract.orderedRemovalRequired ? {casualtyRemovalOrder: models} : {casualtyModelIds: models};
    assert.deepEqual(observed.choices[index].parameters, expected);
    assert.ok(observed.scores[0][index] > 0 && observed.scores[2][index] > 0);
    selectedModels.push(models);
  }
  assert.ok(new Set(selectedModels.map(hash)).size > 1);
  assert.equal(new Set(options.map(o => hash(observed.features[input.candidates.indexOf(o)]))).size, options.length);
  const first = options[0], invalid = structuredClone(first);
  invalid.proposal.parameters.casualtySelectionHash = 'unknown-selection';
  assert.throws(() => encodeVisibleDecision({...input, candidates: [invalid]}));
  const opponentRefs = view(envelope, other).knowledge.refs;
  assert.throws(() => encodeVisibleDecision({...input, knowledge: {...input.knowledge, refs: opponentRefs}}));
  phase = 'other seat legal space';
  const opponentLegal = engine.legalSpace(envelope, {internalServerAuthority: true, sideKey: other});
  assert.ok(!opponentLegal.parameterDomains.some(d => d.actionType === domain.actionType));
  phase = 'hidden-reserve menu and both networks';
  let hiddenReserveTested = false, opaqueOrderChanged = null;
  if (input.knowledge.observation.mode === 'closed') {
    const hidden = envelope.state.pieces.find(p => p.sideKey === other && p.isInReserves && !p.isOnField &&
      p.models?.length && !input.knowledge.refs.has(p.models[0].id));
    if (hidden) {
      const state = structuredClone(envelope.state), model = state.pieces.find(p => p.id === hidden.id).models[0];
      model.baseRotationDegrees = (Number(model.baseRotationDegrees || 0) + 90) % 360;
      // The casualty checkpoint seals the whole board, including reserves. A
      // counterfactual needs its own native facts binding before Rules can query it.
      const parentKey = 'pendingOfficialAutomaticHits';
      const {parentHash, ...parent} = state[parentKey];
      assert.equal(hash(parent), parentHash);
      assert.equal(parent.factsHash, officialAttackChoiceFactsHashV1(envelope.state, parentKey, parent.sideKey));
      const factsHash = officialAttackChoiceFactsHashV1(state, parentKey, parent.sideKey);
      assert.notEqual(factsHash, parent.factsHash);
      const bound = {...parent, factsHash};
      state[parentKey] = {...bound, parentHash: hash(bound)};
      const changed = {...envelope, state, stateHash: hash(state)}, rebuilt = decision(changed, seat);
      const legacyOrder = d => d.input.candidates.map((row, i) => ({key: row.key, selection: d.choices[i].parameters}))
        .sort((a, b) => a.key.localeCompare(b.key)).map(row => row.selection);
      opaqueOrderChanged = hash(legacyOrder(rebuilt)) !== hash(legacyOrder(observed));
      assert.notDeepEqual(view(changed, other).knowledge.observation, view(envelope, other).knowledge.observation);
      for (const key of ['choices', 'features', 'global', 'scores']) assert.deepEqual(rebuilt[key], observed[key]);
      for (const seed of [1,17,2101,2102]) {
        const draw = sample(policy, observed.observation, randomStream(seed));
        const counterfactual = sample(policy, rebuilt.observation, randomStream(seed));
        assert.deepEqual(rebuilt.choices[counterfactual.index], observed.choices[draw.index]);
        assert.equal(counterfactual.oldLogProb, draw.oldLogProb);
      }
      hiddenReserveTested = true;
    }
  }
  return {proposal: first.proposal, legalSpaceHash: input.legalSpace.legalSpaceHash,
    selected: observed.choices[input.candidates.indexOf(first)].parameters, domainId: outer.domainId,
    removed: selections.find(s => s.selectionHash === first.proposal.parameters.casualtySelectionHash).casualtyModelIds,
    legalChoices: options.length, selectedModels, hiddenReserveTested, opaqueOrderChanged};
}
try {
  const aggregate = await store.loadOwnedRoom(roomId), envelope = aggregate.envelope;
  assert.equal(hash(envelope.state), envelope.stateHash);
  assert.equal(envelope.stateHash, progress.stateHash);
  assert.equal(envelope.journalHeadHash, progress.receiptHash);
  assert.equal(envelope.stateRevision, failure.sampledDecisions);
  assert.equal(progress.revision, envelope.stateRevision);
  assert.equal(progress.replayMatches, true);
  const pending = envelope.state.pendingOfficialAutomaticHits;
  assert.equal(pending.stage, 'casualty');
  const seat = pending.defenderSideKey, other = seat === 'player1' ? 'player2' : 'player1';
  const {proposal, legalSpaceHash, selected, domainId, removed, legalChoices, selectedModels,
    hiddenReserveTested, opaqueOrderChanged} = inspectSelection(envelope, pending, seat, other);
  const applyAndReplay = (start, legal, proposal, actor) =>
    applyAndReplayPpoBranch({engine, aggregate, start, legal, proposal, actor, purpose: 'verify-visible-casualty'});
  phase = 'signed casualty selection and replay';
  let settled = applyAndReplay(envelope, {legalSpaceHash}, proposal, seat);
  const postStateHash = settled.stateHash;
  const targetIn = e => e.state.pieces.find(p => p.id === pending.targetPieceId);
  // The native choice may open a reaction instead of immediately removing a model.
  const checkpoint = {stage: 'signed_defender_choice', roomId, revision: envelope.stateRevision,
    stateHash: envelope.stateHash, options: legalChoices, selected,
    postStateHash, journalHead: settled.journalHeadHash, hiddenReserveTested, opaqueOrderChanged,
    pairedDraws: hiddenReserveTested ? 4 : 0, naturalTerminal: false, trainingTruth: false};
  await atomicWrite(path.resolve(outputArg) + '.selection-progress.json', JSON.stringify(checkpoint, null, 2) + '\n');
  const passes = [];
  if (!removed.every(id => targetIn(settled).models.find(m => m.id === id).isDestroyed)) {
    phase = 'reserved selection and before-casualty reactions';
    const frame = readOfficialBeforeCasualtyContinuationV1(settled.state);
    assert.equal(frame?.hostKind, 'automatic_hits');
    const row = frame.rows.find(r => r.targetPieceId === pending.targetPieceId);
    const reservation = targetIn(settled).officialBeforeCasualtyReservations.find(r => r.reservationHash === row.reservationHash);
    assert.deepEqual(reservation.modelIds, removed);
    while (readOfficialBeforeCasualtyContinuationV1(settled.state)) {
      assert.ok(passes.length < 4, 'before-casualty window did not settle after passing');
      const actor = resolveStarcraftTmgEffectiveActingSideV1(settled.state).sideKey;
      const legal = engine.legalSpace(settled, {internalServerAuthority: true, sideKey: actor});
      const type = 'pass_reaction_family_window';
      const passDomain = legal.parameterDomains.find(d => d.actionType === type);
      const passAction = legal.finiteActions.find(f => f.action.actionType === type);
      assert.ok(passDomain || passAction, 'expected native pass at ' + settled.stateRevision);
      const pass = passDomain ? {kind: 'parameterized', domainId: passDomain.domainId, parameters: {}}
        : {kind: 'finite', actionKey: passAction.actionKey};
      phase = 'signed before-casualty pass ' + (passes.length + 1);
      settled = applyAndReplay(settled, legal, pass, actor);
      passes.push(actor);
      await atomicWrite(path.resolve(outputArg) + '.selection-progress.json', JSON.stringify({...checkpoint,
        reactionPasses: passes, settledRevision: settled.stateRevision, settledStateHash: settled.stateHash,
        settledJournalHead: settled.journalHeadHash}, null, 2) + '\n');
    }
  }
  const before = targetIn(envelope), after = targetIn(settled);
  assert.deepEqual(after.models.filter(m => m.isDestroyed && !before.models.find(p => p.id === m.id).isDestroyed).map(m => m.id).sort(),
    [...removed].sort());
  const report = {kind: 'verified_defender_casualty_selection', roomId, jobId: path.basename(path.dirname(directory)),
    revision: envelope.stateRevision, stateHash: envelope.stateHash, receiptHash: progress.receiptHash,
    previousFailureHash: hash(failure), allDomainsRepresented: true, bothSeatVisibilityChecked: true, hiddenReserveTested, opaqueOrderChanged, pairedDraws: hiddenReserveTested ? 4 : 0,
    legalChoices, selectedModels, nativeBranchReplayed: true, postStateHash, reactionPasses: passes, settledRevision: settled.stateRevision, settledStateHash: settled.stateHash,
    behaviorAndEntityPoliciesChecked: true, trainingTruth: false};
  const gap = {stage: 'player_visible_candidate_encoding', diagnosedAfterFailure: true, revision: report.revision,
    stateHash: report.stateHash, seat, sourceFailureHash: report.previousFailureHash, domainId,
    nativeOptions: legalChoices, field: 'casualtySelectionHash', issue: issue.message, trainingTruth: false};
  report.previousGapHash = hash(gap);
  const outputFile = path.resolve(outputArg);
  if (option === '--queue-retry') {
    const jobDirectory = path.dirname(directory);
    assert.equal(path.dirname(outputFile), path.dirname(path.dirname(jobDirectory)));
    assert.equal(path.basename(path.dirname(jobDirectory)), 'games');
    await withRosterCollectorLease(jobDirectory, async () => {
      // The encoding failure occurred before the old collector could make a
      // diagnostic file. Record its provenance separately from original evidence.
      async function publish(file, value) {
        const previous = await fs.readFile(file, 'utf8').catch(e => {if (e.code !== 'ENOENT') throw e; return null;});
        if (previous !== null) assert.deepEqual(JSON.parse(previous), value);
        else await atomicWrite(file, JSON.stringify(value, null, 2) + '\n');
      }
      await publish(path.join(directory, 'candidate-gap-r' + report.revision + '.public.json'), gap);
      await publish(outputFile, report);
      await publish(path.join(jobDirectory, 'retry-' + roomId + '.public.json'), {
        schema: 'starcraft_verified_casualty_visibility_retry_v1', roomId, jobId: report.jobId,
        evidenceFile: path.basename(outputFile), evidenceHash: hash(report), trainingTruth: false});
      assert.notEqual(await currentRosterJobRoom(jobDirectory), directory);
    });
  } else await atomicWrite(outputFile, JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({roomId, choices: legalChoices, hiddenReserveTested, peakRSSKiB: process.resourceUsage().maxRSS}));
} catch (error) {
  console.error('Casualty check failed during ' + phase);
  throw error;
} finally { native.close(); }
