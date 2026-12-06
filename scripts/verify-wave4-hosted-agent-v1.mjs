import assert from 'node:assert/strict';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import { openWave3EngineeringStoreV1 } from './support/wave3-room-boundary-fixture-v1.mjs';
import { atomicWrite } from './lib/development-context.mjs';
import { createWave4AgentMatchHostV1, loadWave4AgentMatchInputsV1, wave4AgentSelectionV1 } from './support/wave4-agent-match-host-v1.mjs';
import { createTicket20DeterministicSkillGuidedDecisionPortV1 } from './support/ticket20-human-agent-demo-fixture-v1.mjs';

const root = path.resolve(import.meta.dirname, '..');
const runRoot = path.join(root, 'build/wave4-hosted-agent');
const resume = process.argv[2];
if (resume && !/^[0-9a-f-]{36}$/.test(resume)) throw new TypeError('Pass a hosted verification run UUID');
const directory = path.join(runRoot, resume || randomUUID());
let roomId = 'wave4-hosted-' + randomUUID();
let matchId = randomUUID();
if (resume) {
  const database = openWave3EngineeringStoreV1({directory, filename: 'room.sqlite', readOnly: true});
  try {
    const files = (await fs.readdir(directory)).filter(name => /^wave4-hosted-[0-9a-f-]+\.seats\.private\.json$/.test(name));
    assert.equal(files.length, 1);
    const locator = files[0].split('.')[0];
    const binding = (await database.loadRoom(locator)).envelope.matchBinding;
    assert.equal(binding.roomId, locator);
    roomId = binding.roomId;
    matchId = binding.matchId;
  } finally { database.close(); }
}
const inputs = await loadWave4AgentMatchInputsV1(root);
const selection = await wave4AgentSelectionV1(root, inputs);
const requests = [];
const accepted = [];
const options = {
  root, roomId, matchId, directory, inputs, selection, decisionMode: 'hosted',
  automationConsent: {approved: true, approvedBy: 'human', scope: 'current_match_bot_seats'},
  createDecisionPort({scope}) {
    const fixture = createTicket20DeterministicSkillGuidedDecisionPortV1([], {
      agentLabel: scope.seatKey, ownFaction: 'Tal’darim', ownUnitName: 'Alarak',
      opponentFaction: 'Tal’darim', opponentUnitName: 'Alarak',
    });
    return {async decide(request) {
      const {roomProjection, legalSpace, spatialObservation, spatialActionSpace} = request;
      assert.equal(request.scope.seatKey, scope.seatKey);
      assert.equal(roomProjection.viewer.seatKey, scope.seatKey);
      assert.equal(roomProjection.matchBinding.releaseBinding.releaseId, selection.releaseId);
      assert.equal(request.matchMode, 'agent_vs_agent');
      assert.equal(request.promptPack, 'selfplay_agent_prompt');
      assert.equal(legalSpace.matchBindingHash, scope.matchBindingHash);
      assert.equal(spatialObservation.stateHash, roomProjection.room.stateHash);
      assert.equal(spatialActionSpace.authority.legalSpaceHash, legalSpace.legalSpaceHash);
      assert.equal(request.credentialMaterialIncluded, false);
      assert.doesNotMatch(JSON.stringify(request), /"(seatToken|recoveryToken|apiKey)"\s*:/i);
      requests.push({seat: scope.seatKey, revision: legalSpace.stateRevision, hash: legalSpace.stateHash,
        promptPack: request.promptPack, legalSpaceHash: legalSpace.legalSpaceHash});
      return fixture.decide(request);
    }};
  },
};

await assert.rejects(createWave4AgentMatchHostV1({...options, selection: {...selection, abilityScope: 'legacy'}}),
  /WAVE4_AGENT_FROZEN_SELECTION_MISMATCH/);
let host = await createWave4AgentMatchHostV1(options);
try {
  if (resume) {
    for (const seat of ['player1','player2']) {
      const restored = await host.readSeat(seat);
      for (const trace of restored.hosted.projection.recentTraces) {
        assert.ok(trace.replayMatchesCurrent);
        assert.equal(trace.providerCalls, 0);
        accepted.push({seat, revision: trace.postStateRevision, postStateHash: trace.postStateHash,
          receiptHash: trace.applyReceiptHash});
      }
    }
    accepted.sort((a,b) => a.revision-b.revision);
  }
  for (let attempt = 0; !resume && attempt < 12 && new Set(accepted.map(a => a.seat)).size < 2; attempt++) {
    const side = attempt % 2 === 0 ? 'player1' : 'player2';
    const outcome = await host.drive(side);
    assert.ok(outcome.ok, JSON.stringify({reason: outcome.reason, issue: outcome.projection?.issues?.at(-1)}));
    if (outcome.outcome !== 'bot_action_applied') continue;
    const trace = outcome.trace;
    assert.ok(trace.replayMatchesCurrent);
    assert.ok(trace.applyReceiptHash);
    assert.equal(trace.providerCalls, 0);
    const state = await host.readSeat(side);
    assert.ok(state.plan.plan?.planHash);
    accepted.push({seat: side, revision: trace.postStateRevision, postStateHash: trace.postStateHash,
      receiptHash: trace.applyReceiptHash, planHash: state.plan.plan.planHash});
  }
  assert.equal(new Set(accepted.map(a => a.seat)).size, 2, 'both hosted seats must apply');
  const before = await host.current();
  const lastBySeat = Object.fromEntries(accepted.map(a => [a.seat, a]));
  const planFields = ['planId','version','parentVersion','objective','currentGoal','strategicApproach',
    'activationPriorities','resourcePolicy','initiativePolicy','reservePolicy','reviseIf','futureActionPlans'];
  const stablePlan = plan => Object.fromEntries(planFields.map(k=>[k,plan[k]]));
  const plans = {};
  for (const seat of Object.keys(lastBySeat)) {
    const {plan, hosted} = await host.readSeat(seat);
    plans[seat] = stablePlan(plan.plan);
    assert.ok(plan.plan.planId && plan.plan.objective);
    assert.equal(plan.intentCount, hosted.projection.actionCount);
    assert.equal(plan.outcomeCount, hosted.projection.actionCount);
  }
  await host.close();
  host = null;
  const callsBefore = requests.length;
  host = await createWave4AgentMatchHostV1(options);
  const after = await host.current();
  assert.equal(after.stateRevision, before.stateRevision);
  assert.equal(after.envelope.stateHash, before.envelope.stateHash);
  for (const [seat, last] of Object.entries(lastBySeat)) {
    const restored = await host.readSeat(seat);
    assert.deepEqual(stablePlan(restored.plan.plan), plans[seat]);
    assert.equal(restored.plan.reflectionRequired, true);
    assert.equal(restored.hosted.projection.lastReceiptHash, last.receiptHash);
    const replay = await host.replay(seat);
    assert.ok(replay.ok && replay.matchesCurrent);
  }
  assert.equal(requests.length, callsBefore);
  const result = {status: 'passed', roomId, matchId, selection, matchBindingHash: before.envelope.matchBindingHash,
    decisions: 'injected_local_fixture', providerCalls: 0, accepted, requests,
    restoredRevision: after.stateRevision, restoredHash: after.envelope.stateHash,
    planIds: Object.fromEntries(Object.entries(plans).map(([s,p])=>[s,p.planId])),
    resumedExistingReceipts: Boolean(resume), bothSeatPlansRecovered: true,
    bothSeatReplaysMatchCurrent: true, newActionsOnRecovery: 0, trainingTruth: false};
  await atomicWrite(path.join(directory,'hosted-acceptance.public.json'),JSON.stringify(result,null,2)+'\n');
  console.log(JSON.stringify({directory, accepted: accepted.length, restoredRevision: after.stateRevision}));
} finally {
  if (host) await host.close();
}
