import fs from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { hash } from '../packages/skill-production/common.mjs';
import { createStarcraftTmgPrivatePayloadCodec } from '../packages/room-store/room-store-v1.mjs';
import { createSqliteStarcraftTmgPostgameReviewStoreV2 as openStore } from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import { createPostgameEvaluationMatrixV1 as matrixRuntime } from '../packages/strategy-skills/postgame-evaluation-matrix-v1.mjs';
import { createPostgameProductBranchExecutorV1, postgameBranchHorizonCompleteV1 } from '../packages/strategy-skills/postgame-product-branch-executor-v1.mjs';
import { createPostgameVersionSelectionV1 } from '../packages/strategy-skills/postgame-version-selection-v1.mjs';
import { createSlice249ProductBranchFactoryV1 } from './support/slice249-product-branch-factory-v1.mjs';
import { createTicket20DeterministicSkillGuidedDecisionPortV1 } from './support/ticket20-human-agent-demo-fixture-v1.mjs';
import { routedStrategySnapshot } from '../packages/online-agent-session/live-opponent-provider-stack-v1.mjs';
import { resolveOfficialDevelopmentTrancheFixtureRootV1 } from './support/official-development-tranche-source-lock-fixture-v1.mjs';

const out = path.resolve(process.argv[2]); await fs.mkdir(out, { recursive: true });
const resultFile = out + '/result.json';
const prior = await fs.readFile(resultFile, 'utf8').then(JSON.parse).catch(error => {
  if (error.code !== 'ENOENT') throw error; return null;
});
if (prior?.status === 'passed') throw Error('Do not rerun passed validation');
const report = prior || { status: 'running', checks: [], realModelCalls: 0, nativeActions: 0,
  scope: 'New matrix outer product path; injected decision only, real Rules/Room. Not a strategy effectiveness experiment.' };
delete report.error;
const save = () => fs.writeFile(resultFile, JSON.stringify(report, null, 2));
let store = openStore({ filename: out + '/review.sqlite' });
let nativeCalls = 0;
try {
  const originals = new DatabaseSync('build/ticket-23-slice-249-joint-memory-product-v1/review.sqlite', { readOnly: true });
  const seed = JSON.parse(originals.prepare('select record_json from sc_postgame_review_v2 where review_id=?').get('joint-memory-pair').record_json);
  originals.close();
  const directory = path.resolve('build/ticket-23-slice-248-standard-2000-aa-live-v1/restart-20261110-daybreak-r1-v4');
  const secrets = JSON.parse(await fs.readFile(directory + '/runner-private.json', 'utf8'));
  const sourceDb = new DatabaseSync(directory + '/room.sqlite', { readOnly: true });
  const row = sourceDb.prepare('select room_id,aggregate_cipher from sc_rooms').get();
  const codec = createStarcraftTmgPrivatePayloadCodec({ key: secrets.storeEncryptionKeyBase64,
    keyId: JSON.parse(row.aggregate_cipher).keyId });
  const aggregate = codec.decode(row.aggregate_cipher, 'room:' + row.room_id + ':aggregate');
  sourceDb.close();
  assert.equal(aggregate.stateRevision, 51); assert.equal(aggregate.envelope.state.round, 2);
  const state = aggregate.envelope.state;
  const stateFile = out + '/source-state.json.gz';
  await fs.writeFile(stateFile, zlib.gzipSync(JSON.stringify(state)));
  const snapshot = JSON.parse(await fs.readFile(directory + '/decision-pregame-snapshot.json', 'utf8'));
  const source = { ref: 'daybreak-v4:r51', ancestryGroup: 'daybreak-v4-20261110', directory, stateFile,
    stateHash: hash(state), stateRevision: 51, auditComplete: true, engineeringFindings: [],
    auditScope: 'R1 read-only action/query audit; no known engineering High, not exhaustive rules coverage',
    pregamePlansBySeat: { player1: { plan: snapshot.plan, sessionReceipt: snapshot.sessionReceipt } } };
  const input = { id: 'wiki-matrix-engineering', cases: [{ id: 'daybreak-current', source }],
    seeds: ['new-matrix-engineering'], repetitions: 1, subjectSeat: 'player1', bundles: seed.bundles,
    controls: seed.controls, horizon: { kind: 'match_end', maxActions: 1 }, criterion: seed.criterion,
    purpose: 'New full-match matrix must not accept a one-action cutoff as complete',
    discoveryGroups: ['engineering-candidate-only'] };
  await fs.writeFile(out + '/config.json', JSON.stringify(input, null, 2));
  const fixtureRoot = await resolveOfficialDevelopmentTrancheFixtureRootV1({ root: process.cwd() });
  const factory = createSlice249ProductBranchFactoryV1({ outputRoot: out + '/branches', fixtureRoot,
    onBoundary: async ({ current, input }) => {
      nativeCalls++;
      await fs.writeFile(out + '/last-native-boundary.json', JSON.stringify({
        executionKey: input.executionKey, revision: current.stateRevision, stateHash: current.stateHash }));
    },
    decisionPortFactory: async ctx => {
      const snapshot = routedStrategySnapshot(ctx.bundle.entries, ctx.fixture.factionRecordKeysBySeat[ctx.seat],
        ctx.fixture.factionRecordKeysBySeat[ctx.seat === 'player1' ? 'player2' : 'player1'], ctx.experienceSnapshot);
      const port = createTicket20DeterministicSkillGuidedDecisionPortV1(snapshot.skillRefs.map(ref =>
        ({ id: ref.skillId, version: ref.version, hash: ref.hash })));
      return { async decide(request) {
        const pass = request.spatialActionSpace.finiteActions.find(entry => entry.action.actionType === 'pass');
        assert(pass, 'Concrete r51 legal Pass required; no invented action');
        const decision = await port.decide(request); assert(decision.ok);
        return { ...decision, proposal: { kind: 'finite', actionKey: pass.candidateId },
          selectedReason: '工程注入合法Pass，仅验证新矩阵终点与持久交接，不代表模型策略。' };
      } };
    } });
  const executor = () => createPostgameProductBranchExecutorV1({ store, openBranch: factory });
  const runtime = (storage = store) => matrixRuntime({ store: storage, executor: executor() });
  if (!report.checks.includes('predeclared_scope')) {
    const empty = await runtime().create(input);
    await assert.rejects(runtime().evaluate(input.id), /COVERAGE_INCOMPLETE|NOT_COMPLETE_OR_CHANGED/);
    await assert.rejects(runtime().create({ ...input, seeds: ['changed'] }), /INPUT_CHANGED/);
    await assert.rejects(runtime().create({ ...input, id: 'leak', discoveryGroups: [source.ancestryGroup] }), /ANCESTRY_LEAK/);
    assert.equal(empty.cells.length, 1);
    const matrix = await runtime().create({ ...input, id: 'matrix-shape-only',
      cases: [input.cases[0], { ...input.cases[0], id: 'second-scenario' }],
      seeds: ['seed-1', 'seed-2'], repetitions: 2 });
    assert.equal(matrix.cells.length, 8);
    await assert.rejects(runtime().evaluate(matrix.reviewId), /COVERAGE_INCOMPLETE|NOT_COMPLETE_OR_CHANGED/);
    report.checks.push('predeclared_scope'); await save();
  }
  if (!report.checks.includes('pair_commit_cold_recovery')) {
    let inject = true;
    const crashing = { load: (...args) => store.load(...args), async commit(id, revision, record) {
      if (inject && id === input.id && record.status === 'running') {
        inject = false; throw Error('PARENT_STOP_AFTER_ARM_SAVED');
      }
      return store.commit(id, revision, record);
    } };
    await assert.rejects(runtime(crashing).step(input.id), /PARENT_STOP_AFTER_ARM_SAVED/);
    const persisted = await runtime().read(input.id);
    const pair = await store.load(persisted.cells[0].pairId);
    assert.equal(pair.arms.baseline.status, 'completed'); assert(!pair.arms.candidate);
    await fs.writeFile(out + '/baseline-boundary.json', JSON.stringify(pair, null, 2));
    report.checks.push('pair_commit_cold_recovery'); await save();
  }
  store.close(); store = openStore({ filename: out + '/review.sqlite' });
  if (!report.checks.includes('matrix_to_selection')) {
    const completed = await runtime().step(input.id);
    assert.equal(completed.status, 'complete');
    const evaluation = await store.load(completed.evaluationId);
    assert.equal(evaluation.decision, 'inconclusive_invalid_evidence');
    assert.equal(evaluation.aggregation.completedCells, 1);
    assert.equal(evaluation.outcomes[0].windowComplete, false);
    const selected = await createPostgameVersionSelectionV1({ store }).select({ id: 'matrix-selection',
      scope: seed.bundles.candidate.scope, evaluationId: completed.evaluationId,
      baselineBundle: seed.bundles.baseline, candidateBundle: seed.bundles.candidate });
    assert.equal(selected.decision, 'retain_baseline');
    const pair = await store.load(completed.cells[0].pairId);
    assert.equal(pair.arms.baseline.result.actualActions, 1); assert.equal(pair.arms.candidate.result.actualActions, 1);
    report.nativeActions = 2;
    await fs.writeFile(out + '/evaluation.json', JSON.stringify(evaluation, null, 2));
    await fs.writeFile(out + '/selection.json', JSON.stringify(selected, null, 2));
    report.checks.push('matrix_to_selection'); await save();
  }
  if (!report.checks.includes('terminal_and_cold_no_replay')) {
    assert.equal(postgameBranchHorizonCompleteV1({ horizon: input.horizon, state, initial: state, count: 1 }), false);
    // Explicit injected terminal flag exercises only the pure predicate, never
    // a Native receipt, evaluation measurement or positive promotion proof.
    assert.equal(postgameBranchHorizonCompleteV1({ horizon: input.horizon,
      state: { ...state, terminal: true }, initial: state, count: 0 }), true);
    store.close(); store = openStore({ filename: out + '/review.sqlite' });
    const noCalls = matrixRuntime({ store, executor: {
      run() { throw Error('No replay of completed arm'); },
      readExecution() { throw Error('No replay of completed arm'); },
    } });
    const done = await noCalls.read(input.id);
    assert.deepEqual(await noCalls.step(input.id), done);
    assert.deepEqual(await noCalls.evaluate(input.id), done);
    const visible = await noCalls.publicView(input.id);
    assert(!JSON.stringify(visible).includes('pregamePlansBySeat'));
    assert.equal(visible.completedCells, 1);
    const sourceDb = new DatabaseSync(directory + '/room.sqlite', { readOnly: true });
    const current = sourceDb.prepare('select aggregate_cipher from sc_rooms').get();
    sourceDb.close(); assert.equal(current.aggregate_cipher, row.aggregate_cipher);
    report.checks.push('terminal_and_cold_no_replay'); await save();
  }
  report.status = 'passed';
} catch (error) {
  report.status = 'failed'; report.error = { message: error.message, stack: error.stack }; process.exitCode = 1;
} finally { store.close(); report.nativeCallsThisInvocation = nativeCalls; await save(); }
console.log(JSON.stringify(report));
