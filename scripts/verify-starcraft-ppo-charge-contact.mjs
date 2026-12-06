import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {projectStarcraftTmgStateForViewerV3 as project} from '../packages/room-runtime/in-memory-room-v1.mjs';
import {encodeVisibleDecision} from '../packages/ppo/decision-port-v1.mjs';
import {loadPpoV31Inputs,openPpoV31Room,enumeratePpoCandidates,knowledgeAtEnvelope} from './support/starcraft-ppo-v31-host-v1.mjs';
import {applyAndReplayPpoBranch} from './support/starcraft-ppo-recovery-branch.mjs';
import {atomicWrite} from './lib/development-context.mjs';

const [dir, gapFile, output] = process.argv.slice(2);
const directory = path.resolve(dir), roomId = path.basename(directory);
const read = async file => JSON.parse(await fs.readFile(file, 'utf8'));
const gap = await read(gapFile), policy = await read(path.join(directory, 'behavior-checkpoint.json'));
const missing = gap.missing.find(d => d.actionType === 'resolve_charge' && d.accepted === 0);
assert.ok(missing);
const loaded = await loadPpoV31Inputs(fileURLToPath(new URL('../', import.meta.url)));
const host = await openPpoV31Room({ loaded, directory, roomId, matchId: roomId + '-chance', readOnly: true,
  sceneKind: policy.freeze.scenario, candidateVersion: policy.freeze.candidateVersion });
try {
  const {store,engine} = host.native, aggregate = await store.loadOwnedRoom(roomId), start = aggregate.envelope;
  assert.equal(start.stateRevision, gap.revision);
  assert.equal(start.stateHash, gap.stateHash);
  const actor = gap.seat, legal = engine.legalSpace(start, {internalServerAuthority: true, sideKey: actor});
  const domain = legal.parameterDomains.find(d => d.domainId === missing.domainId);
  const inner = domain.constraints?.delegateDomain ?? domain;
  const query = host.rulePort.bindParameterQuery(start.state, actor);
  for (const kind of inner.constraints.acceptedFailureProofs)
    assert.throws(() => query(domain, {outcome: 'failure', failureProof: {kind}}), /FAILURE_PROOF_INVALID/);
  const menu = enumeratePpoCandidates(host.rulePort, start, legal, policy.freeze.candidateVersion);
  const rows = menu.candidates.filter(c => c.proposal.domainId === domain.domainId);
  assert.ok(rows.length >= 2 && menu.coverage.every(c => c.accepted > 0));
  const projection = {viewer: {seatKey: actor}, room: {roomId, stateRevision: gap.revision, stateHash: gap.stateHash},
    matchBinding: {bindingHash: start.matchBindingHash}, state: project(start.state, actor)};
  const knowledge = knowledgeAtEnvelope(start, projection, loaded.inputs.dataset, policy.freeze.candidateVersion);
  const choices = [];
  const observation = encodeVisibleDecision({roomProjection: projection, knowledge, legalSpace: legal,
    candidates: menu.candidates, freeze: policy.freeze, onVisibleChoice: choice => choices.push(choice)});
  const branches = [];
  for (const row of rows) {
    const p = row.proposal.parameters, i = menu.candidates.indexOf(row);
    assert.equal(p.outcome, 'success');
    const leaderId = inner.constraints.leadingModelId, end = p.path.at(-1);
    const expected = [{modelId: leaderId, ...end}, ...p.placements];
    assert.equal(new Set(expected.map(p => p.modelId)).size, inner.constraints.exactRemainingPlacementCount + 1);
    const visible = choices[i].parameters;
    assert.deepEqual(visible.placements.map(p => p.modelId), p.placements.map(p => knowledge.refs.get(p.modelId)));
    assert.deepEqual(visible.path, p.path);
    if (!branches.length)
      assert.throws(() => query(domain, {...p, placements: p.placements.slice(1)}));
    const after = applyAndReplayPpoBranch({engine, aggregate, start, legal, proposal: row.proposal, actor,
      purpose: 'verify-charge-formation-' + i});
    for (const seat of ['player1','player2']) {
      const piece = project(after.state, seat).pieces.find(p => p.id === missing.pieceId);
      for (const placement of expected) {
        const model = piece.models.find(m => m.id === placement.modelId);
        assert.equal(Math.round(model.xInches * 1000), placement.xMilliInches);
        assert.equal(Math.round(model.yInches * 1000), placement.yMilliInches);
      }
    }
    branches.push({postStateHash: after.stateHash, models: expected.length, leaderEnd: end,
      actorInputKey: observation.candidates[i].key, bothSeatsSeeAllLandings: true});
  }
  assert.equal(new Set(branches.map(b => b.postStateHash)).size, branches.length);
  assert.equal((await store.loadRoom(roomId)).envelope.stateHash, start.stateHash);
  await atomicWrite(output, JSON.stringify({roomId, revision: gap.revision, stateHash: start.stateHash,
    receiptHash: start.journalHeadHash, actionType: domain.actionType, chargeRoll: inner.constraints.chargeRoll,
    maxDistanceMilliInches: inner.constraints.maxDistanceMilliInches, originalFailureProofsRejected: true,
    incompleteFormationRejected: true, allDomainsRepresented: true, branches, trainingTruth: false}, null, 2) + '\n');
  console.log(JSON.stringify({revision: gap.revision, branches: branches.length, models: branches[0].models}));
} finally { host.native.close(); }
