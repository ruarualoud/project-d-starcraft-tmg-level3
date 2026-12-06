import assert from 'node:assert/strict';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { atomicWrite } from './lib/development-context.mjs';
import { createWave4AgentMatchHostV1, loadWave4AgentMatchInputsV1, wave4AgentSelectionV1 } from './support/wave4-agent-match-host-v1.mjs';
import { createStarcraftTmgLiveFlashDecisionPortV1 } from '../packages/online-agent-session/live-flash-decision-port-v1.mjs';
import { hashStarcraftTmgContract as hash } from '../packages/authoritative-engine/referee-crypto-v1.mjs';

// Capture the first planning request in an isolated development Room at the
// real prompt-store boundary. No credentials or transport are provided.
const root = path.resolve(import.meta.dirname, '..');
const directory = path.join(root, 'build/wave4-hosted-agent', randomUUID());
const roomId = 'wave4-prompt-' + randomUUID();
const inputs = await loadWave4AgentMatchInputsV1(root);
const selection = await wave4AgentSelectionV1(root, inputs);
const captureStop = 'WAVE4_LOCAL_PROMPT_CAPTURED';
const profile = {id: 'local-prompt-preview', version: '1', hash: hash('local-prompt-preview-v1')};
const noSkills = {skillRefs: [], skills: [], skillSetHash: hash([])};
let captured;
let dispatches = 0;
const host = await createWave4AgentMatchHostV1({
  root, roomId, directory, selection, inputs, matchId: randomUUID(), decisionMode: 'hosted',
  automationConsent: {approved: true, approvedBy: 'human', scope: 'current_match_bot_seats'},
  async createDecisionPort({scope, spatialQueryPort, memoryQueryPort}) {
    const port = createStarcraftTmgLiveFlashDecisionPortV1({
      spatialQueryPort, memoryQueryPort, providerInteractionMode: 'native_tools',
      profileCandidates: [{profileRef: profile, model: 'deepseek-flash', providerId: 'local-preview'}],
      profileAvailabilityPort: {check: async () => ({ok: true, available: true})},
      strategySkillPort: {resolve: async () => ({ok: true, snapshot: noSkills})},
      providerSupervisor: {readState: async () => ({}), async sendTurn() {
        dispatches++;
        throw new Error('Unexpected dispatch in local prompt preview');
      }},
      promptArtifactStore: {
        put({artifact}) {
          captured = {artifact, seatKey: scope.seatKey, matchBindingHash: scope.matchBindingHash};
          return {ok: false, reason: captureStop};
        },
        release() {},
      },
    });
    const preflight = await port.preflight({scope, matchMode: 'agent_vs_agent'});
    assert.ok(preflight.ok, preflight.reason);
    const opened = await port.openMatch({scope, preflightReceipt: preflight,
      providerSession: {sessionId: 'local-preview-' + scope.seatKey, connectionEpoch: 1, sessionBindingHash: hash(scope)}});
    assert.ok(opened.ok, opened.reason);
    return port;
  },
});
try {
  for (let tick = 0; tick < 8 && !captured; tick++) {
    const before = await host.current();
    const outcome = await host.drive(tick % 2 ? 'player2' : 'player1');
    if (!outcome.ok && outcome.reason !== captureStop) throw Error(JSON.stringify({
      reason: outcome.reason, issue: outcome.projection?.issues?.at(-1)}));
    if (!captured) continue;
    assert.equal(outcome.reason, captureStop);
    const {artifact, matchBindingHash, seatKey} = captured;
    const after = await host.current();
    assert.equal(after.envelope.stateHash, before.envelope.stateHash);
    assert.equal(artifact.receipt.stateHash, before.envelope.stateHash);
    assert.equal(artifact.promptPack, 'selfplay_agent_prompt');
    assert.equal(artifact.receipt.stage, 'planning');
    assert.ok(artifact.nodes.some(n => n.nodeId === 'current-action-index' || n.id === 'current-action-index'));
    assert.equal(matchBindingHash, before.envelope.matchBindingHash);
    assert.equal(dispatches, 0);
    const json = JSON.stringify(artifact);
    assert.doesNotMatch(json, /"(seatToken|recoveryToken|apiKey|privateKey)"\s*:/i);
    await atomicWrite(path.join(directory,'planning-prompt.public.json'),json+'\n');
    const result = {status: 'captured_before_dispatch', roomId, matchBindingHash, seatKey, selection,
      revision: before.stateRevision, stateHash: artifact.receipt.stateHash, legalSpaceHash: artifact.receipt.legalSpaceHash,
      promptHash: artifact.promptArtifactHash, bytes: Buffer.byteLength(json), nodes: artifact.nodes.length,
      profileAvailability: 'local_fixture', skillCount: 0, providerDispatches: dispatches,
      actionsAppliedAtCapture: 0, trainingTruth: false};
    await atomicWrite(path.join(directory,'prompt-preview.public.json'),JSON.stringify(result,null,2)+'\n');
    console.log(JSON.stringify({directory,...result}));
  }
  assert.ok(captured, 'No planning prompt was produced');
} finally {
  await host.close();
}
