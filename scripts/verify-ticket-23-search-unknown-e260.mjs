import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import { decodeStarcraftTmgLiveDecisionRecordV1 } from '../packages/online-agent-session/sqlite-live-decision-store-v1.mjs';
import { createStarcraftTmgLiveFlashDecisionPortV1 } from '../packages/online-agent-session/live-flash-decision-port-v1.mjs';

const [room, out] = process.argv.slice(2);
await fs.mkdir(out, { recursive: true });
const db = new DatabaseSync(`${room}/seats/player1/provider/live-decisions.sqlite`, { readOnly: true });
let record;
try { record = decodeStarcraftTmgLiveDecisionRecordV1(db.prepare('SELECT record_json FROM sc_live_decision_records').get().record_json); }
finally { db.close(); }
const original = Object.values(record.decisions).find(c => c.authority.stateRevision === 21);
assert.equal(original.unavailableCandidateIds.length, 5);
assert(original.queryReceipts.some(r => r.status === 'unknown' && r.reason === 'RULES_QUERY_NO_LEGAL_FORMATION_OPTION'));
// Isolated replay of the saved pre-completion boundary; no original state is edited.
const choice = structuredClone(original);
choice.status = 'generating'; choice.completedDecision = null; choice.completedAt = null;
record.decisions = { [choice.choiceKey]: choice };
const authority = choice.authority;
const actionSpace = {
  authority: { stateRevision: authority.stateRevision, stateHash: authority.stateHash, legalSpaceHash: authority.legalSpaceHash },
  actionSpaceHash: authority.spatialActionSpaceHash,
  finiteActions: choice.actionIndex.filter(x => x.kind === 'finite').map(x => ({ candidateId: x.id, action: x.action })),
  parameterDomains: choice.actionIndex.filter(x => x.kind === 'parameterized').map(x => x.action),
};
const input = {
  scope: record.scope,
  roomProjection: {
    room: { roomId: authority.roomId, stateRevision: authority.stateRevision, stateHash: authority.stateHash },
    matchBinding: { bindingHash: authority.matchBindingHash }, viewer: { seatKey: authority.seatKey },
    // No geometry is inferred from this minimal control-flow fixture.
    state: { phase: 'movement', round: 1, pieces: [], markers: [], terrain: [] },
  },
  legalSpace: { roomId: authority.roomId, matchBindingHash: authority.matchBindingHash,
    stateRevision: authority.stateRevision, stateHash: authority.stateHash, legalSpaceHash: authority.legalSpaceHash, actions: [] },
  spatialActionSpace: actionSpace,
  spatialObservation: { observationHash: authority.spatialObservationHash, units: [], offTableUnits: [], terrain: [] },
};
let prompt, calls = 0;
const port = createStarcraftTmgLiveFlashDecisionPortV1({
  profileCandidates: [record.selectedProfile], providerInteractionMode: record.providerInteractionMode,
  providerSupervisor: { readState: async () => ({ ok: true }), sendTurn: async () => {
    calls += 1; return { ok: false, reason: 'LOCAL_E260_REQUEST_CAPTURE', requestDefinitelyNotSent: true };
  } },
  promptArtifactStore: { put: ({ artifact }) => { prompt = structuredClone(artifact);
    return { ok: true, bytes: Buffer.byteLength(JSON.stringify(artifact)), ref: { id: 'e260', hash: artifact.promptArtifactHash } }; }, release() {} },
  profileAvailabilityPort: { check: async () => ({ ok: true }) },
  strategySkillPort: { resolve: async () => ({ ok: true }) },
  spatialQueryPort: { query: async () => { throw Error('unexpected query: stored result must remain unknown'); } },
  store: { durability: 'isolated_product_record', load: async () => record,
    commit: async (key, expected, next) => {
      assert.equal(key, record.scope.scopeKey); assert.equal(expected, record.revision);
      record = next; await fs.writeFile(`${out}/state.private.json`, JSON.stringify(record), { mode: 0o600 });
      return { ok: true, revision: record.revision };
    } },
});
try {
  const result = await port.decide(input);
  if (prompt) await fs.writeFile(`${out}/prompt.json`, JSON.stringify(prompt), { mode: 0o600 });
  const observation = { originalRevision: 21, originalAction: 22, providerBoundaryCalls: calls,
    hostSelectedReason: result.selectedReason ?? result.decision?.selectedReason ?? null,
    realProviderCalls: 0, nativeCalls: 0, originalWrites: 0 };
  await fs.writeFile(`${out}/observation.json`, JSON.stringify(observation, null, 2));
  assert.equal(calls, 1, 'unknown formation search must return to Planner, never force Pass');
  const index = prompt.nodes.find(n => n.nodeId === 'current-action-index')?.content;
  const candidateCount = index.finiteActions.length + index.parameterDomains.length;
  assert.equal(candidateCount, 6, 'all five unproven domains and Pass remain available');
  const facts = prompt.nodes.find(n => n.nodeId === 'host-placement-search-results')?.content;
  assert.equal(facts.entries.length, 5);
  assert.equal(facts.provesNoLegalAction, false);
  const cold = JSON.parse(await fs.readFile(`${out}/state.private.json`, 'utf8'));
  assert.deepEqual(cold.decisions[choice.choiceKey].unavailableCandidateIds, original.unavailableCandidateIds,
    'historical record is retained; only its consumer meaning is corrected');
  assert.deepEqual(cold.decisions[choice.choiceKey].queryReceipts, original.queryReceipts);
  await fs.writeFile(`${out}/result.json`, JSON.stringify({ ok: true, ...observation,
    originalCandidatesVisible: candidateCount, legacyFailuresDelivered: facts.entries.length,
    unknownPreserved: true, coldRead: true }, null, 2));
  console.log(JSON.stringify({ ok: true, ...observation }));
} catch (error) {
  await fs.writeFile(`${out}/result.json`, JSON.stringify({ ok: false, message: error.message, calls,
    realProviderCalls: 0, originalWrites: 0 }, null, 2));
  throw error;
}
