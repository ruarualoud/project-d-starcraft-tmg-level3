import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { hash, seal } from '../packages/skill-production/common.mjs';
import { createSqliteStarcraftTmgPostgameReviewStoreV2 } from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import { createPostgameLearningAssetServiceV1 } from '../packages/strategy-skills/postgame-learning-assets-v1.mjs';
import { createPostgameEvaluationBundleServiceV1, assertPostgameEvaluationBundleV1 } from '../packages/strategy-skills/postgame-evaluation-bundle-v1.mjs';
import { createPostgameProductBranchExecutorV1 } from '../packages/strategy-skills/postgame-product-branch-executor-v1.mjs';
import { createSlice249ProductBranchFactoryV1 } from './support/slice249-product-branch-factory-v1.mjs';
import { resolveOfficialDevelopmentTrancheFixtureRootV1 } from './support/official-development-tranche-source-lock-fixture-v1.mjs';
import { createTicket20DeterministicSkillGuidedDecisionPortV1 } from './support/ticket20-human-agent-demo-fixture-v1.mjs';
import { routedStrategySnapshot } from '../packages/online-agent-session/live-opponent-provider-stack-v1.mjs';

const out = path.resolve(process.argv[2]);
await fs.mkdir(out, { recursive: true });
const report = { status: 'running', checks: [], realModelCalls: 0, nativeActions: 0, originalRoomWrites: 0,
  scope: 'Saved injected RW candidate through real bundle compiler, product routing and one Native action. No strategy effectiveness claim.' };
const save = () => fs.writeFile(path.join(out, 'result.json'), JSON.stringify(report, null, 2));
const read = file => fs.readFile(file, 'utf8').then(JSON.parse);
let store;
try {
  const db = new DatabaseSync('build/ticket-23-slice-249-paired-product-engineering-v1/review.sqlite', { readOnly: true });
  const pair = JSON.parse(db.prepare('select record_json from sc_postgame_review_v2 where review_id=?').get('product-pair').record_json);
  db.close();
  const asset = await read('build/ticket-23-slice-249-input-assets-v1/wiki-direct-assets.json');
  const baseline = pair.bundles.baseline;
  const originalHash = hash(baseline);
  const open = () => {
    store = createSqliteStarcraftTmgPostgameReviewStoreV2({ filename: path.join(out, 'review.sqlite') });
    return createPostgameEvaluationBundleServiceV1({ store, assets: createPostgameLearningAssetServiceV1({ store }) });
  };
  let service = open();
  assert((await store.commit(asset.reviewId, null, asset)).ok);
  const input = { assetId: asset.reviewId, scope: asset.scope, baselineBundle: baseline };
  const prepared = await service.prepare(input);
  const bundle = prepared.bundle;
  assert.equal(bundle.runtimeAccepted, false);
  assert.equal(bundle.entries.length, baseline.entries.length);
  assert(bundle.changes.some(c => c.semanticEdit));
  assert(bundle.changes.some(c => !c.semanticEdit && c.reboundDependencies.length));
  assert.equal(hash(baseline), originalHash);
  assertPostgameEvaluationBundleV1(bundle, 'player1');
  for (const change of bundle.changes.filter(c => !c.semanticEdit)) {
    const old = baseline.entries.find(e => e.skill.hash === change.parentHash).skill;
    const next = bundle.entries.find(e => e.skill.hash === change.candidateHash).skill;
    for (const field of ['procedure', 'knowledge', 'sourceBinding', 'sourceRefs']) assert.deepEqual(next[field], old[field]);
  }
  report.checks.push('Saved RW semantic edit compiles a complete dependency-bound quarantine bundle; parent content unchanged');
  await save();
  store.close(); service = open();
  assert.deepEqual(await service.prepare(input), prepared);
  await assert.rejects(service.prepare({ ...input, baselineBundle: { entries: baseline.entries.slice(1) } }), /BASELINE_MISMATCH/);
  assert.throws(() => assertPostgameEvaluationBundleV1(bundle, 'player2'), /SCOPE_INVALID/);
  const { hash: _hash, ...body } = bundle;
  assert.throws(() => assertPostgameEvaluationBundleV1(seal({ ...body, memoryCandidates: [{ engineeringOnly: true }] }), 'player1'), /MEMORY_CONSUMER_NOT_CONNECTED/);
  report.checks.push('Cold preparation is identical; wrong baseline, wrong seat and incomplete joint memory consumption rejected before room creation');
  await save();
  let decisionCount = 0;
  const fixtureRoot = await resolveOfficialDevelopmentTrancheFixtureRootV1({ root: process.cwd() });
  const factory = createSlice249ProductBranchFactoryV1({ outputRoot: path.join(out, 'branches'), fixtureRoot,
    decisionPortFactory: async ({ seat, fixture, bundle: actualBundle, directory }) => {
      // Same full-text resolver used by the real Flash Provider stack. Only
      // the external decision is injected, not the route/Rules/action result.
      const snapshot = routedStrategySnapshot(actualBundle.entries, fixture.factionRecordKeysBySeat[seat],
        fixture.factionRecordKeysBySeat[seat === 'player1' ? 'player2' : 'player1']);
      await fs.writeFile(path.join(directory, 'received-strategy-snapshot.json'), JSON.stringify(snapshot));
      if (seat === 'player1') {
        assert.equal(snapshot.skills.find(s => s.skillId === bundle.entries[0].skill.skillId).hash, bundle.entries[0].skill.hash);
        assert(JSON.stringify(snapshot.skills).includes('工程注入：相关经验仍未验证'));
      } else assert.equal(hash(actualBundle), hash(pair.bundles.opponent));
      return { async decide(request) {
        decisionCount++;
        const pass = request.spatialActionSpace.finiteActions.find(c => c.action.actionType === 'pass');
        assert(pass);
        const response = await createTicket20DeterministicSkillGuidedDecisionPortV1(snapshot.skillRefs.map(r => ({ id: r.skillId, version: r.version, hash: r.hash }))).decide(request);
        assert(response.ok);
        await fs.writeFile(path.join(directory, 'request-summary.json'), JSON.stringify({
          actualRoom: request.roomProjection.room, skillSetHash: snapshot.skillSetHash,
          requestSchema: request.schemaVersion, injectedChoice: pass.candidateId }));
        return { ...response, proposal: { kind: 'finite', actionKey: pass.candidateId },
          selectedReason: '工程注入合法Pass，仅验证候选到产品消费，不评价策略。' };
      } };
    } });
  let executor = createPostgameProductBranchExecutorV1({ store, openBranch: factory });
  const execution = { executionKey: 'rw-candidate-product-consumption', armName: 'candidate', source: pair.source,
    subjectSeat: 'player1', strategyBundle: bundle, opponentBundle: pair.bundles.opponent,
    controls: pair.controls, horizon: pair.horizon, trainingTruth: false };
  const result = await executor.run(execution);
  assert.equal(result.status, 'completed'); assert(result.replayMatchesCurrent && result.sourceUnchanged);
  assert.equal(result.strategyBundleHash, hash(bundle)); assert.equal(result.actualActions, 1);
  report.nativeActions = result.actualActions;
  report.checks.push('Actual isolated product Room/seat/Native applies one legal action with candidate routing and frozen opponent; signed replay/source immutability pass');
  await save();
  const before = decisionCount;
  store.close(); open();
  executor = createPostgameProductBranchExecutorV1({ store, openBranch: async () => { throw Error('Must reuse completed execution'); } });
  assert.deepEqual(await executor.run(execution), { ...result, sourceEligibility: result.sourceEligibility });
  assert.equal(decisionCount, before);
  report.checks.push('Completed Native result cold-resumes without reopening Room or requesting another decision');
  report.status = 'passed';
  report.result = result;
} catch (error) {
  report.status = 'failed'; report.error = { message: error.message, stack: error.stack }; process.exitCode = 1;
} finally { store?.close(); await save(); console.log(JSON.stringify({ status: report.status, checks: report.checks,
  error: report.error, report: path.join(out, 'result.json') })); }
