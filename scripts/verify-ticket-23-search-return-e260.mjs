import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import { decodeStarcraftTmgLiveDecisionRecordV1 } from '../packages/online-agent-session/sqlite-live-decision-store-v1.mjs';
import { createStarcraftTmgLiveFlashDecisionPortV1, projectStarcraftTmgSubmittedPlanningV1 } from '../packages/online-agent-session/live-flash-decision-port-v1.mjs';

const [room, out] = process.argv.slice(2);
await fs.mkdir(out, { recursive: true });
const results = [];
for (const mode of ['formation', 'asset']) {
  const seat = mode === 'formation' ? 'player1' : 'player2';
  const revision = mode === 'formation' ? 21 : 6;
  const db = new DatabaseSync(`${room}/seats/${seat}/provider/live-decisions.sqlite`, { readOnly: true });
  let record;
  try { record = decodeStarcraftTmgLiveDecisionRecordV1(db.prepare('SELECT record_json FROM sc_live_decision_records').get().record_json); }
  finally { db.close(); }
  const original = Object.values(record.decisions).find(c => c.authority.stateRevision === revision);
  const choice = structuredClone(original), a = choice.authority;
  const actionSpace = { authority: { stateRevision: a.stateRevision, stateHash: a.stateHash, legalSpaceHash: a.legalSpaceHash },
    actionSpaceHash: a.spatialActionSpaceHash,
    finiteActions: choice.actionIndex.filter(x => x.kind === 'finite').map(x => ({ candidateId: x.id, action: x.action })),
    parameterDomains: choice.actionIndex.filter(x => x.kind === 'parameterized').map(x => x.action) };
  const input = { scope: record.scope, planState: { plan: structuredClone(choice.currentPlan) },
    roomProjection: { room: { roomId: a.roomId, stateRevision: a.stateRevision, stateHash: a.stateHash },
      matchBinding: { bindingHash: a.matchBindingHash }, viewer: { seatKey: a.seatKey },
      state: { phase: 'movement', round: 1, pieces: [], terrain: [], markers: [] } },
    legalSpace: { roomId: a.roomId, matchBindingHash: a.matchBindingHash, stateRevision: a.stateRevision,
      stateHash: a.stateHash, legalSpaceHash: a.legalSpaceHash, actions: [] },
    spatialActionSpace: actionSpace,
    spatialObservation: { observationHash: a.spatialObservationHash, units: [], offTableUnits: [], terrain: [] },
  };
  const plannerKey = [...choice.attemptKeys].reverse().find(k => choice.attempts[k].stage === 'planning' && choice.attempts[k].status === 'completed');
  assert(plannerKey);
  const planning = mode === 'formation'
    ? projectStarcraftTmgSubmittedPlanningV1(choice.attempts[plannerKey].safeOutput, input)
    : structuredClone(original.plannerResult);
  assert(planning.recommendedCandidateId);
  const prefixKeys = choice.attemptKeys.slice(0, choice.attemptKeys.indexOf(plannerKey) + 1);
  const setBoundary = c => {
    c.status = 'generating'; c.stage = 'action'; c.plannerResult = structuredClone(planning);
    c.completedDecision = null; c.completedAt = null;
    c.attemptKeys = [...prefixKeys]; c.attempts = Object.fromEntries(prefixKeys.map(k => [k, structuredClone(original.attempts[k])]));
    c.processedAttemptKeys = [...prefixKeys];
  };
  setBoundary(choice);
  const queryKind = mode === 'formation' ? 'space.solve_formation' : 'legal_asset_placement_options';
  const realUnknown = original.queryReceipts.find(r => r.queryKind === queryKind && r.status === 'unknown');
  choice.queryReceipts = choice.queryReceipts.filter(r => r.queryKind !== queryKind);
  choice.unavailableCandidateIds = []; // Fresh failure branch, not legacy migration (already proved separately).
  record.decisions = { [choice.choiceKey]: choice };
  let calls = 0, queries = 0, prompt;
  const stateFile = `${out}/${mode}-state.private.json`;
  const makePort = () => createStarcraftTmgLiveFlashDecisionPortV1({
    profileCandidates: [record.selectedProfile], providerInteractionMode: record.providerInteractionMode,
    providerSupervisor: { readState: async () => ({ ok: true }), sendTurn: async () => {
      calls++; return { ok: false, reason: 'LOCAL_E260_CAPTURE', requestDefinitelyNotSent: true };
    } },
    promptArtifactStore: { put: ({ artifact }) => { prompt = structuredClone(artifact);
      return { ok: true, bytes: Buffer.byteLength(JSON.stringify(artifact)), ref: { id: mode, hash: artifact.promptArtifactHash } }; }, release() {} },
    profileAvailabilityPort: { check: async () => ({ ok: true }) }, strategySkillPort: { resolve: async () => ({ ok: true }) },
    spatialQueryPort: { query: async ({ request }) => {
      assert.equal(request.queryKind, queryKind); queries++;
      if (mode === 'formation') return structuredClone(realUnknown);
      // Explicit unavailable-tool injection, not a fabricated Native asset verdict.
      throw Error('E260_INJECTED_ASSET_QUERY_UNAVAILABLE');
    } },
    store: { durability: 'isolated_product_record', load: async () => record,
      commit: async (key, expected, next) => {
        assert.equal(key, record.scope.scopeKey); assert.equal(expected, record.revision);
        record = next; await fs.writeFile(stateFile, JSON.stringify(record), { mode: 0o600 });
        return { ok: true, revision: record.revision };
      } },
  });
  const first = await makePort().decide(input);
  await fs.writeFile(`${out}/${mode}-prompt.json`, JSON.stringify(prompt), { mode: 0o600 });
  assert.equal(calls, 1, JSON.stringify(first));
  assert.equal(queries, 1);
  assert.equal(prompt.nodes.find(n => n.nodeId === 'agent-stage').content.stage, 'planning');
  const failure = record.decisions[choice.choiceKey].placementSearchFailures?.[0];
  assert.equal(failure?.candidateId, planning.recommendedCandidateId);
  assert.equal(failure.provesNoLegalAction, false);
  assert.equal(failure.arguments.domainId, planning.recommendedCandidateId);
  assert.equal(prompt.nodes.find(n => n.nodeId === 'host-placement-search-results').content.entries.length, 1);
  assert.deepEqual(record.decisions[choice.choiceKey].unavailableCandidateIds, []);
  await fs.writeFile(`${out}/${mode}-first-result.json`, JSON.stringify({ ok: true, queries, calls, failure }, null, 2));
  // Cold-load the same stored search, then explicitly inject an identical next
  // Planner intent. This must reuse the unresolved result without another tool run.
  record = JSON.parse(await fs.readFile(stateFile, 'utf8'));
  setBoundary(record.decisions[choice.choiceKey]);
  const beforeQueries = queries, beforeCalls = calls;
  const repeated = await makePort().decide(input);
  assert.equal(queries, beforeQueries);
  assert.equal(calls, beforeCalls + 1, JSON.stringify(repeated));
  assert.equal(prompt.nodes.find(n => n.nodeId === 'agent-stage').content.stage, 'planning');
  assert.equal(record.decisions[choice.choiceKey].placementSearchFailures.length, 1);
  assert(record.decisions[choice.choiceKey].warnings.some(w => w.includes('PLACEMENT_SEARCH_REPEATED_WITHOUT_NEW_INTENT')));
  results.push({ mode, ok: true, queryCalls: queries, localProviderBoundaryCalls: calls,
    successor: 'planning', originalNativeResultUsed: mode === 'formation',
    injectedToolFailure: mode === 'asset', coldRecovery: true, duplicateSearchCalls: 0,
    realProviderCalls: 0, nativeCalls: 0, originalWrites: 0 });
  await fs.writeFile(`${out}/result.json`, JSON.stringify({ ok: results.length === 2, results }, null, 2));
}
console.log(JSON.stringify({ ok: true, results }));
