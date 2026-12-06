import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {resolveStarcraftTmgEffectiveActingSideV1} from '../packages/online-agent-session/effective-acting-side-v1.mjs';
import {projectStarcraftTmgStateForViewerV3 as project} from '../packages/room-runtime/in-memory-room-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {seatSamplingStreams,replaySampledDecision,sample} from '../packages/ppo/actor-critic-v1.mjs';
import {encodeVisibleDecision} from '../packages/ppo/decision-port-v1.mjs';
import {loadPpoV31Inputs,openPpoV31Room,enumeratePpoCandidates,knowledgeAtEnvelope} from './support/starcraft-ppo-v31-host-v1.mjs';
import {applyAndReplayPpoBranch} from './support/starcraft-ppo-recovery-branch.mjs';
import {atomicWrite} from './lib/development-context.mjs';

const [dir, schedule, jobId, output] = process.argv.slice(2);
const read = async file => JSON.parse(await fs.readFile(file, 'utf8'));
const directory = path.resolve(dir), roomId = path.basename(directory);
const policy = await read(path.join(directory, 'behavior-checkpoint.json'));
const job = (await read(schedule)).find(j => j.id === jobId);
const {id, ...jobBody} = job;
assert.equal(hash(jobBody), id);
assert.equal(job.pairHash, policy.freeze.rosterPairHash);
const loaded = await loadPpoV31Inputs(fileURLToPath(new URL('../', import.meta.url)));
const host = await openPpoV31Room({loaded, directory, roomId, matchId: roomId + '-chance', readOnly: true,
  sceneKind: policy.freeze.scenario, candidateVersion: policy.freeze.candidateVersion});
try {
  const {store,engine} = host.native, aggregate = await store.loadOwnedRoom(roomId), start = aggregate.envelope;
  const actor = resolveStarcraftTmgEffectiveActingSideV1(start.state).sideKey;
  const other = actor === 'player1' ? 'player2' : 'player1';
  const legal = engine.legalSpace(start, {internalServerAuthority: true, sideKey: actor});
  const declarations = legal.parameterDomains.filter(d => d.actionType === 'declare_ranged_attack');
  assert.ok(declarations.length);
  const opposing = engine.legalSpace(start, {internalServerAuthority: true, sideKey: other});
  assert.ok(opposing.parameterDomains.every(d => !declarations.some(a => a.domainId === d.domainId)));
  const menu = enumeratePpoCandidates(host.rulePort, start, legal, policy.freeze.candidateVersion);
  assert.ok(menu.coverage.every(d => d.accepted > 0));
  const projection = {viewer: {seatKey: actor}, room: {roomId, stateRevision: start.stateRevision, stateHash: start.stateHash},
    matchBinding: {bindingHash: start.matchBindingHash}, state: project(start.state, actor)};
  const knowledge = knowledgeAtEnvelope(start, projection, loaded.inputs.dataset, policy.freeze.candidateVersion);
  const choices = [];
  const encode = (candidates, k = knowledge, onVisibleChoice) => encodeVisibleDecision({roomProjection: projection,
    knowledge: k, legalSpace: legal, candidates, freeze: policy.freeze, onVisibleChoice});
  const observation = encode(menu.candidates, knowledge, row => choices.push(row));
  const variants = new Map(), names = new Set(), declarationsSeen = new Set();
  let paymentsChecked = 0, paidCards = 0;
  for (const [i,row] of menu.candidates.entries()) {
    const domain = declarations.find(d => d.domainId === row.proposal.domainId);
    if (!domain) continue;
    const native = domain.constraints?.delegateDomain ?? domain;
    const params = row.proposal.parameters;
    assert.equal(native.constraints.targetSelectedInSuccessor, true);
    assert.equal(native.constraints.attackDiceRolledAtDeclaration, false);
    assert.ok(knowledge.refs.get(native.pieceId).startsWith('self/unit/'));
    const expected = {reactionAbilityName: params.reactionAbilityName};
    if (params.paymentCardInstanceIds) {
      expected.paymentCardInstanceIds = params.paymentCardInstanceIds.map(card => knowledge.refs.get(card));
      assert.ok(expected.paymentCardInstanceIds.every(ref => ref.startsWith('self/card/')));
      paymentsChecked++;
      paidCards += expected.paymentCardInstanceIds.length;
      if (params.paymentCardInstanceIds.length) {
        const refs = new Map(knowledge.refs);
        refs.delete(params.paymentCardInstanceIds[0]);
        assert.throws(() => encode([row], {...knowledge, refs}), /visible card of the acting player/);
      }
    }
    assert.deepEqual(choices[i].parameters, expected);
    const unsupported = {...row, proposal: {...row.proposal, parameters: {...params, reactionAbilityName: 'outside native menu'}}};
    assert.throws(() => encode([unsupported]));
    names.add(params.reactionAbilityName);
    declarationsSeen.add(domain.domainId);
    variants.set(JSON.stringify(expected), i);
  }
  assert.equal(declarationsSeen.size, declarations.length);
  const streams = seatSamplingStreams(job.seed);
  let count = 0;
  for (const line of (await fs.readFile(path.join(directory, 'samples.ndjson'), 'utf8')).trim().split('\n')) {
    const stored = JSON.parse(line);
    assert.equal(stored.stateRevision, count++);
    assert.equal(stored.policyId, policy.policyId);
    replaySampledDecision(policy, stored.observation, streams[stored.toPlay], stored);
  }
  assert.equal(count, start.stateRevision);
  const draw = sample(policy, observation, streams[actor]);
  const branches = [];
  for (const i of new Set([draw.index, ...variants.values()])) {
    const row = menu.candidates[i];
    const after = applyAndReplayPpoBranch({engine, aggregate, start, legal, proposal: row.proposal, actor, purpose: 'verify-ranged-declaration-' + i});
    branches.push({index: i, type: row.semantic.actionType, choice: choices[i].parameters?.reactionAbilityName ?? null,
      postStateHash: after.stateHash});
  }
  assert.equal((await store.loadRoom(roomId)).envelope.stateHash, start.stateHash);
  await atomicWrite(output, JSON.stringify({roomId, revision: count, stateHash: start.stateHash,
    receiptHash: start.journalHeadHash, actor, seed: job.seed, verifiedPriorDraws: count,
    fullMenuSize: menu.candidates.length, allDomainsRepresented: true, declarationDomains: declarationsSeen.size,
    opposerCannotSubmitTheseDeclarations: true, names: [...names], paymentsChecked, paidCards,
    seededChoiceIndex: draw.index, seededPostStateHash: branches.find(b => b.index === draw.index).postStateHash,
    branches, trainingTruth: false}, null, 2) + '\n');
  console.log(JSON.stringify({revision: count, branches: branches.length, names: [...names]}));
} finally { host.native.close(); }
