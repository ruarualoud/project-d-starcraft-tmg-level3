import fs from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { hash } from '../packages/skill-production/common.mjs';
import { createStarcraftTmgPrivatePayloadCodec } from '../packages/room-store/room-store-v1.mjs';
import { createSqliteStarcraftTmgPostgameReviewStoreV2 as openStore } from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import { createPostgameEvaluationMatrixV1 } from '../packages/strategy-skills/postgame-evaluation-matrix-v1.mjs';
import { createPostgameProductBranchExecutorV1 } from '../packages/strategy-skills/postgame-product-branch-executor-v1.mjs';
import { createPostgameVersionSelectionV1 } from '../packages/strategy-skills/postgame-version-selection-v1.mjs';
import { createPostgameWikiContinuationV1 } from '../packages/strategy-skills/postgame-wiki-continuation-v1.mjs';
import { createSlice249ProductBranchFactoryV1 } from './support/slice249-product-branch-factory-v1.mjs';
import { createTicket20DeterministicSkillGuidedDecisionPortV1 } from './support/ticket20-human-agent-demo-fixture-v1.mjs';
import { routedStrategySnapshot } from '../packages/online-agent-session/live-opponent-provider-stack-v1.mjs';
import { resolveOfficialDevelopmentTrancheFixtureRootV1 } from './support/official-development-tranche-source-lock-fixture-v1.mjs';

const out = path.resolve(process.argv[2]); await fs.mkdir(out, { recursive: true });
const report = await fs.readFile(out + '/result.json', 'utf8').then(JSON.parse).catch(error => {
  if (error.code !== 'ENOENT') throw error;
  return { status: 'running', checks: [], realModelCalls: 0, nativeActions: 0,
    interpretation: 'Injected Pass vs legal reserve deployment, measured by actual Native livingModels. Engineering positive-selection proof only; not proof that a learned Skill improves play.' };
});
if (report.status === 'passed') throw Error('Do not rerun passed gate');
if (report.error) { report.failures = [...(report.failures || []), report.error]; delete report.error; }
const save = () => fs.writeFile(out + '/result.json', JSON.stringify(report, null, 2));
let store = openStore({ filename: out + '/review.sqlite' });
try {
  const priorDb = new DatabaseSync('build/ticket-23-slice-249-evaluation-matrix-v1/review.sqlite', { readOnly: true });
  const prior = JSON.parse(priorDb.prepare('select record_json from sc_postgame_review_v2 where review_id=?').get('wiki-matrix-engineering').record_json);
  const pair = JSON.parse(priorDb.prepare('select record_json from sc_postgame_review_v2 where review_id=?').get(prior.cells[0].pairId).record_json);
  priorDb.close();
  const branchDirectory = pair.arms.baseline.result.trajectoryRef.directory;
  const secret = JSON.parse(await fs.readFile(branchDirectory + '/branch.private.json', 'utf8'));
  const roomDb = new DatabaseSync(branchDirectory + '/room.sqlite', { readOnly: true });
  const row = roomDb.prepare('select room_id,aggregate_cipher from sc_rooms where room_id=?')
    .get(pair.arms.baseline.result.trajectoryRef.roomId);
  roomDb.close();
  const codec = createStarcraftTmgPrivatePayloadCodec({ key: secret.key, keyId: JSON.parse(row.aggregate_cipher).keyId });
  const original = codec.decode(row.aggregate_cipher, 'room:' + row.room_id + ':aggregate');
  assert.equal(original.stateRevision, 1); assert.equal(original.envelope.state.activeSideKey, 'player1');
  const stateFile = out + '/source-state.json.gz';
  await fs.writeFile(stateFile, zlib.gzipSync(JSON.stringify(original.envelope.state)));
  const source = { ...prior.input.cases[0].source, ref: 'matrix-native-baseline:r1',
    stateFile, stateHash: hash(original.envelope.state), stateRevision: 1,
    predecessorEvidence: { pairId: pair.reviewId, sourceRef: pair.source.ref,
      executionKey: pair.arms.baseline.result.executionKey, replayMatchesCurrent: true } };
  const input = { ...prior.input, id: 'wiki-positive-matrix', cases: [{ id: 'next-legal-activation', source }],
    seeds: ['positive-native-20261110'], repetitions: 1, horizon: { kind: 'action_window', maxActions: 1 },
    criterion: { primary: 'livingModels', direction: 'increase', minDelta: 0, guards: [] },
    purpose: 'Verify positive whole-bundle selection from Native measured difference, not learned strategy efficacy' };
  await fs.writeFile(out + '/input.json', JSON.stringify(input, null, 2));
  if (!report.checks.includes('copied_wiki_sources')) {
    store.close();
    const src = new DatabaseSync('build/ticket-23-slice-249-input-assets-v1/wiki-direct.sqlite', { readOnly: true });
    const dest = new DatabaseSync(out + '/review.sqlite');
    for (const id of ['rw-direct', input.bundles.candidate.wikiRef.wikiId]) {
      const row = src.prepare('select * from sc_postgame_review_v2 where review_id=?').get(id); assert(row);
      dest.prepare('insert or ignore into sc_postgame_review_v2 values(?,?,?,?)')
        .run(row.review_id, row.revision, row.record_json, row.updated_at);
    }
    dest.close(); src.close(); store = openStore({ filename: out + '/review.sqlite' });
    report.checks.push('copied_wiki_sources'); await save();
  }
  const fixtureRoot = await resolveOfficialDevelopmentTrancheFixtureRootV1({ root: process.cwd() });
  const factory = createSlice249ProductBranchFactoryV1({ outputRoot: out + '/branches', fixtureRoot,
    decisionPortFactory: async ctx => {
      const snapshot = routedStrategySnapshot(ctx.bundle.entries, ctx.fixture.factionRecordKeysBySeat[ctx.seat],
        ctx.fixture.factionRecordKeysBySeat[ctx.seat === 'player1' ? 'player2' : 'player1'], ctx.experienceSnapshot);
      const base = createTicket20DeterministicSkillGuidedDecisionPortV1(snapshot.skillRefs.map(ref =>
        ({ id: ref.skillId, version: ref.version, hash: ref.hash })));
      return { async decide(request) {
        const response = await base.decide(request); assert(response.ok);
        let proposal;
        if (ctx.input.armName === 'baseline') {
          const pass = request.spatialActionSpace.finiteActions.find(entry => entry.action.actionType === 'pass');
          assert(pass); proposal = { kind: 'finite', actionKey: pass.candidateId };
        } else {
          const domain = request.spatialActionSpace.parameterDomains.find(entry =>
            entry.actionType === 'deploy' && entry.pieceId === 'marine_3');
          assert(domain, 'Current Native must offer marine_3 deployment');
          const query = await ctx.fixture.player1SpatialRuntime.query({ ...request,
            request: { queryKind: 'space.solve_formation', arguments: { domainId: domain.domainId,
              preferredAnchor: { xMilliInches: 34000, yMilliInches: 33000 }, maximumOptions: 1,
              formationObjectives: [], tacticalPurpose: '工程验证进场与Pass的可测差异；不推断策略优劣' } } });
          await fs.writeFile(out + '/formation-query.json', JSON.stringify(query, null, 2));
          assert.equal(query.status, 'exact', query.reason);
          const option = query.result.formationOptions[0]; assert(option);
          proposal = { kind: 'parameterized', domainId: domain.domainId, parameters: option.canonicalParameters };
          response.intent.unitIds = ['marine_3'];
        }
        const chosen = { ...response, proposal, selectedReason: '工程注入：同局面Pass与合法进场的确定性指标交接。',
          scoreOrPositionValue: '只观察在场模型数量，不宣称战术更优。' };
        await fs.writeFile(out + '/' + ctx.input.armName + '-decision.json', JSON.stringify({
          inputAuthority: request.authority || null, injected: true, proposal, reason: chosen.selectedReason }));
        return chosen;
      } };
    } });
  const executor = createPostgameProductBranchExecutorV1({ store, openBranch: factory });
  const matrix = createPostgameEvaluationMatrixV1({ store, executor });
  if (!report.checks.includes('native_positive_selection')) {
    let current = await matrix.create(input);
    while (current.status !== 'complete') {
      current = await matrix.step(input.id);
      report.matrixProgress = { status: current.status, completedPairs: current.completedPairIds }; await save();
    }
    const evaluation = await store.load(current.evaluationId);
    assert.equal(evaluation.decision, 'supported_in_tested_matrix');
    assert.equal(evaluation.aggregation.meanDeltas.livingModels, 6);
    const selected = await createPostgameVersionSelectionV1({ store }).select({ id: 'wiki-positive-selected',
      scope: input.bundles.candidate.scope, evaluationId: evaluation.reviewId,
      baselineBundle: input.bundles.baseline, candidateBundle: input.bundles.candidate });
    assert.equal(selected.decision, 'candidate_for_next_experiment');
    assert.deepEqual(selected.bundle, input.bundles.candidate); assert.equal(selected.acceptedForLiveStrategy, false);
    report.nativeActions = 2;
    await fs.writeFile(out + '/evaluation.json', JSON.stringify(evaluation, null, 2));
    await fs.writeFile(out + '/selection.json', JSON.stringify(selected, null, 2));
    report.checks.push('native_positive_selection'); await save();
  }
  if (!report.checks.includes('positive_next_generation')) {
    const seed = JSON.parse(await fs.readFile('build/ticket-23-slice-249-input-assets-v1/seed.json', 'utf8'));
    let wikiCalls = 0, proposalCalls = 0;
    const reviewer = {
      async wiki(request) {
        wikiCalls++;
        assert.equal(request.previousWiki.impacts.at(-1).decision, 'candidate_for_next_experiment');
        await fs.writeFile(out + '/next-wiki-request.json', JSON.stringify(request, null, 2));
        return { wikiEdits: [], retentionReason: '保留现有知识，接收已经固定的局部工程评价类别；不把它写成策略定理。' };
      },
      async propose(request) {
        proposalCalls++;
        await fs.writeFile(out + '/next-proposer-' + proposalCalls + '.json', JSON.stringify(request, null, 2));
        if (proposalCalls === 1) return { operation: 'read', handles: ['skill-1', 'wiki:impacts'], reason: '核对新选用Skill和影响范围' };
        assert.deepEqual(request.delivered.find(page => page.handle === 'skill-1').body.content.procedure,
          input.bundles.candidate.entries[0].skill.procedure);
        return { operation: 'retain', reason: '没有新的策略证据，不追加文字修改。' };
      },
    };
    const continuation = createPostgameWikiContinuationV1({ store, reviewer,
      experimentPort: { cloneCheckpoint() { throw Error('No new experiment'); }, executeArm() { throw Error('No new experiment'); } } });
    await continuation.start({ id: 'wiki-positive-next', selectionId: 'wiki-positive-selected',
      scope: input.bundles.candidate.scope,
      nextReview: { episodes: seed.episodes, opponentPolicies: seed.opponentPolicies, budgets: seed.budgets } });
    let next = await continuation.advance('wiki-positive-next');
    while (next.status === 'running') next = await continuation.advance('wiki-positive-next');
    assert.equal(next.status, 'completed'); assert.equal(wikiCalls, 1); assert.equal(proposalCalls, 2);
    const successor = await store.load(next.successor.reviewId);
    assert.deepEqual(successor.targetSkills, input.bundles.candidate.entries.map(entry => entry.skill));
    await fs.writeFile(out + '/next-generation.json', JSON.stringify(next, null, 2));
    report.checks.push('positive_next_generation'); await save();
  }
  report.status = 'passed';
} catch (error) { report.status = 'failed'; report.error = { message: error.message, stack: error.stack }; process.exitCode = 1; }
finally { store.close(); await save(); }
console.log(JSON.stringify(report));
