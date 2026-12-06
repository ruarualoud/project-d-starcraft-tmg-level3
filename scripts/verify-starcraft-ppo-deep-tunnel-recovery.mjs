import {applyAndReplayPpoBranch} from './support/starcraft-ppo-recovery-branch.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {projectStarcraftTmgStateForViewerV3 as project} from '../packages/room-runtime/in-memory-room-v1.mjs';
import {encodeVisibleDecision} from '../packages/ppo/decision-port-v1.mjs';
import {evaluate, verifyPolicy} from '../packages/ppo/actor-critic-v1.mjs';
import {loadPpoV31Inputs, openPpoV31Room, enumeratePpoCandidates, knowledgeAtEnvelope} from './support/starcraft-ppo-v31-host-v1.mjs';
import {atomicWrite} from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [directoryArg, outputArg] = process.argv.slice(2);
assert.ok(directoryArg && outputArg);
const directory = path.resolve(directoryArg), roomId = path.basename(directory);
const read = async file => JSON.parse(await fs.readFile(path.join(directory, file), 'utf8'));
const failure = await read('failure.public.json'), gap = await read('candidate-gap-r' + failure.sampledDecisions + '.public.json');
const progress = await read('progress.public.json'), policy = await read('behavior-checkpoint.json');
const missing = gap.missing.find(r => r.actionType === 'set_deep_tunnel_burrow');
assert.ok(missing && missing.accepted === 0 && failure.infrastructureFailure === true);
verifyPolicy(policy);
const loaded = await loadPpoV31Inputs(root);
const host = await openPpoV31Room({loaded, directory, roomId, matchId: roomId+'-chance', readOnly: true,
  sceneKind: policy.freeze.scenario, candidateVersion: policy.freeze.candidateVersion});
const {store, engine} = host.native;
try {
  const aggregate = await store.loadOwnedRoom(roomId), envelope = aggregate.envelope;
  assert.equal(hash(envelope.state), gap.stateHash);assert.equal(envelope.stateHash, gap.stateHash);
  assert.equal(envelope.stateRevision, gap.revision);assert.equal(progress.receiptHash, envelope.journalHeadHash);
  const seat = gap.seat, other = seat === 'player1' ? 'player2' : 'player1';
  function view(e, side) {
    const roomProjection = {viewer: {seatKey: side}, room: {roomId, stateHash: e.stateHash, stateRevision: e.stateRevision},
      matchBinding: {bindingHash: e.matchBindingHash}, state: project(e.state, side)};
    return {roomProjection, knowledge: knowledgeAtEnvelope(e, roomProjection, loaded.inputs.dataset, policy.freeze.candidateVersion)};
  }
  const legal = engine.legalSpace(envelope, {internalServerAuthority: true, sideKey: seat});
  const menu = enumeratePpoCandidates(host.rulePort, envelope, legal, policy.freeze.candidateVersion);
  assert.ok(menu.coverage.every(r => r.accepted > 0 && !r.unsampledChoices?.length));
  const options = menu.candidates.filter(r => r.proposal.domainId === missing.domainId);
  assert.ok(options.length);
  const input = view(envelope, seat), choices = [];
  const observation = encodeVisibleDecision({...input, legalSpace: legal, candidates: menu.candidates,
    freeze: policy.freeze, onVisibleChoice: v => choices.push(v)});
  const scores = evaluate(policy, observation).probabilities;
  const coordinates = new Set();
  for (const row of options) {
    const index = menu.candidates.indexOf(row), params = row.proposal.parameters;
    assert.ok(scores[index] > 0 && params.paymentCardInstanceIds.length);
    const cards = params.paymentCardInstanceIds.map(id => input.knowledge.refs.get(id));
    assert.ok(cards.every(id => id?.startsWith('self/card/')));
    assert.deepEqual(choices[index].parameters, {paymentCardInstanceIds: cards, coordinate: params.coordinate});
    assert.ok(choices[index].actor.startsWith('self/unit/'));
    coordinates.add(hash(params.coordinate));
  }
  assert.ok(coordinates.size > 1);
  const opposite = engine.legalSpace(envelope, {internalServerAuthority: true, sideKey: other});
  assert.ok(!opposite.parameterDomains.some(d => d.domainId === missing.domainId));
  const selected = options[0].proposal;
  const settled = applyAndReplayPpoBranch({engine, aggregate, start: envelope, legal, proposal: selected, actor: seat, purpose: 'verify-deep-tunnel'});
  const state = settled.state;
  const token = state.board.tokens.find(t => t.tokenKind === 'ravager_burrow' && t.createdByPieceId === missing.pieceId);
  const {xMilliInches, yMilliInches} = selected.parameters.coordinate;
  assert.equal(token.baseDiameterMm, 32);assert.equal(Math.round(token.coordinate.x*1000), xMilliInches);
  assert.equal(Math.round(token.coordinate.y*1000), yMilliInches);
  assert.ok(selected.parameters.paymentCardInstanceIds.every(id => state.cardResources[seat].find(c => c.cardInstanceId === id)?.readiness === 'exhausted'));
  const projections = [view(settled, seat), view(settled, other)];
  assert.ok(projections.every(v => v.knowledge.refs.has(token.tokenId)));
  const report = {roomId, jobId: path.basename(path.dirname(directory)), revision: gap.revision, stateHash: gap.stateHash,
    previousFailureHash: hash(failure), previousGapHash: hash(gap), allDomainsRepresented: true, nativeOptions: options.length,
    distinctCoordinates: coordinates.size, tokenDiameterMm: token.baseDiameterMm, originalBranchReplayed: true,
    tokenVisibleToBoth: true, postStateHash: settled.stateHash, trainingTruth: false};
  await atomicWrite(path.resolve(outputArg), JSON.stringify(report, null, 2)+'\n');
  console.log(JSON.stringify(report));
} finally {host.native.close();}
