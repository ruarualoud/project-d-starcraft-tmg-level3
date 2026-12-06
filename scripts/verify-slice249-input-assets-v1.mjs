import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { seal } from '../packages/skill-production/common.mjs';
import { createStarcraftTmgPostgameScenarioReviewRuntimeV2 } from '../packages/strategy-skills/postgame-scenario-review-runtime-v2.mjs';
import { createSqliteStarcraftTmgPostgameReviewStoreV2 } from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import { createPostgameLearningAssetServiceV1 } from '../packages/strategy-skills/postgame-learning-assets-v1.mjs';

const out = path.resolve(process.argv[2]);
const mode = process.argv[3] || 'red';
if (!['red', 'green', 'roles', 'wiki-direct'].includes(mode)) throw Error('Unknown gate mode');
await fs.mkdir(out, { recursive: true });
const report = { mode, status: 'running', checks: [], realModelCalls: 0,
  nativeActions: 0, originalRoomWrites: 0,
  injectionBoundary: 'Reviewer replies and scheduler crash only. Two real exported episodes are reduced to one original decision each; these are engineering samples, not strategic evaluation.' };
let store;
try {
  let seed;
  if (mode === 'red') {
    const db = new DatabaseSync('build/ticket-23-slice-249-paired-product-engineering-v1/review.sqlite', { readOnly: true });
    const pair = JSON.parse(db.prepare('select record_json from sc_postgame_review_v2 where review_id=?').get('product-pair').record_json);
    db.close();
    const targets = pair.bundles.baseline.entries.map(e => e.skill);
    const episodes = [];
    for (const arm of ['repair-20261109-r1-ds', 'repair-20261109-r1-known-enemy-a1']) {
      const source = `build/ticket-23-slice-248-standard-2000-aa-live-v1/${arm}/training/postgame-review-episode.json`;
      const original = JSON.parse(await fs.readFile(source, 'utf8'));
      const { hash: sourceHash, ...body } = original;
      episodes.push(seal({ ...body, decisions: [original.decisions[0]],
        engineeringSample: { source, sourceHash, originalDecisionCount: original.decisions.length } }));
    }
    const first = episodes[0].decisions[0];
    seed = { reviewId: 'input-assets-probe', episodes, targetSkills: targets,
      opponentPolicies: [{ policyId: 'opponent', seatKey: 'player2',
        strategySnapshotRef: first.skillSnapshotsBySeat.player2,
        modelSnapshotRef: first.modelSnapshotsBySeat.player2,
        promptPackSnapshotRef: first.promptPackSnapshotsBySeat.player2 }],
      budgets: { maxExperimentPairs: 1 } };
    await fs.writeFile(path.join(out, 'seed.json'), JSON.stringify(seed));
  } else seed = JSON.parse(await fs.readFile(path.join(out, 'seed.json'), 'utf8'));
  store = createSqliteStarcraftTmgPostgameReviewStoreV2({ filename: path.join(out, `${mode}.sqlite`) });
  const forbidden = () => { throw Error('No experiment or real model permitted'); };
  const runtime = createStarcraftTmgPostgameScenarioReviewRuntimeV2({ store,
    experimentPort: { cloneCheckpoint: forbidden, executeArm: forbidden },
    reviewer: { judge: forbidden, propose: forbidden, async discover(request) {
      await fs.writeFile(path.join(out, `${mode}-discover-request.json`), JSON.stringify(request));
      assert(request.targetSkills?.length === seed.targetSkills.length, 'ROLE_REQUEST_HAS_NO_SKILL_BODY');
      throw Error('INPUT_BOUNDARY_CAPTURED');
    } } });
  if (mode === 'wiki-direct') {
    const old = new DatabaseSync(path.join(out, 'wiki.sqlite'), { readOnly: true });
    const saved = JSON.parse(old.prepare('select record_json from sc_postgame_review_v2 where review_id=?').get('rw-first').record_json);
    old.close();
    const scope = saved.assetScope;
    let proposes = 0;
    const reviewer = { wiki: forbidden, async propose(request) {
      proposes++;
      assert.equal(request.researchWiki.topics[0].modelAssessment, 'unresolved');
      assert.equal(request.payoffClassification.length, 0);
      const topic = request.researchWiki.topics[0];
      const value = structuredClone(seed.targetSkills[0].procedure);
      value[0].risk = `${value[0].risk} 工程注入：相关经验仍未验证，需比较后才能发布。`;
      await fs.writeFile(path.join(out, 'wiki-direct-propose-request.json'), JSON.stringify(request));
      return { skillPatches: [{ skillHandle: request.targetSkills[0].handle,
        sectionHandle: 'procedure', value, wikiTopicHandles: [topic.handle],
        applicableWhen: topic.conditions, reviseIf: ['独立比较不支持时保留旧版'],
        expectedBenefit: '工程样例，检验知识到策略草稿交接', knownRisk: '没有策略有效性证明' }], mementos: [] };
    } };
    const open = (port = store, author = reviewer) => createStarcraftTmgPostgameScenarioReviewRuntimeV2({ store: port,
      reviewer: author, experimentPort: { cloneCheckpoint: forbidden, executeArm: forbidden } });
    const created = await open().start({ ...seed, reviewId: 'rw-direct', assetScope: scope });
    // Reuse the previously accepted injected semantic Wiki reply. Its source
    // handles still bind the same frozen engineering input; no new Wiki call.
    assert((await store.commit(created.reviewId, created.revision, { ...created,
      revision: created.revision + 1, calls: { ...created.calls,
        wiki: { ...created.calls.wiki, status: 'completed', result: saved.calls.wiki.result,
          engineeringReuseOf: 'wiki.sqlite/rw-first/calls/wiki' } },
      budgets: { ...created.budgets, reviewCallsUsed: 1 } })).ok);
    const interrupted = { load: (...args) => store.load(...args), async commit(id, rev, next) {
      if (id === 'rw-direct' && next.phase === 'proposing') throw Error('DIRECT_WIKI_PARENT_PENDING');
      return store.commit(id, rev, next);
    } };
    await assert.rejects(open(interrupted).advance('rw-direct'), /DIRECT_WIKI_PARENT_PENDING/);
    assert.equal(proposes, 0);
    store.close(); store = createSqliteStarcraftTmgPostgameReviewStoreV2({ filename: path.join(out, `${mode}.sqlite`) });
    const completed = await open().advance('rw-direct');
    assert.equal(completed.status, 'completed_review_ready');
    assert.equal(completed.budgets.reviewCallsUsed, 2);
    assert.equal(completed.budgets.maxReviewCalls, 2);
    assert.equal(proposes, 1); assert.equal(completed.pairs.length, 0);
    assert.deepEqual(Object.keys(completed.calls), ['wiki', 'propose']);
    const service = createPostgameLearningAssetServiceV1({ store });
    const asset = await service.read({ assetId: completed.learningAssetRef.assetId, scope });
    assert.equal(asset.materializedSkills.length, 1);
    assert.equal(asset.skillCandidates[0].evidence.wikiTopicRefs[0].wikiId, completed.wikiRef.wikiId);
    assert.equal(asset.skillCandidates[0].evidence.payoffMatrixHash, null);
    assert.equal(asset.skillCandidates[0].minimalTypedChange.findingIds.length, 0);
    assert.equal(asset.status, 'quarantined_candidate'); assert.equal(asset.runtimeAccepted, false);
    report.checks.push('RW Wiki commit cold-resumes directly to Skill proposer, no RS discovery/experiment/judge detour');
    report.checks.push('Model selects topic and Skill section handles; Host binds Wiki sources/parent/path; real draft saved as unvalidated, not promoted');
    await fs.writeFile(path.join(out, 'wiki-direct-completed.json'), JSON.stringify(completed));
    await fs.writeFile(path.join(out, 'wiki-direct-assets.json'), JSON.stringify(asset));
    const next = await open(store, { async wiki(request) {
      assert.equal(request.previousWiki.wikiId, completed.wikiRef.wikiId);
      return { wikiEdits: [], retentionReason: '无新证据，保留研究记录。' };
    }, async propose(request) {
      assert.equal(request.researchWiki.topics.length, 1);
      return { skillPatches: [], mementos: [], retentionReason: '无需为继续流程强制改Skill。' };
    } }).run({ ...seed, reviewId: 'rw-direct-retain', assetScope: scope, parentWikiId: completed.wikiRef.wikiId });
    assert.equal(next.learningAssetRef.status, 'retained_baseline');
    assert.equal(next.budgets.reviewCallsUsed, 2);
    store.close(); store = createSqliteStarcraftTmgPostgameReviewStoreV2({ filename: path.join(out, `${mode}.sqlite`) });
    assert.deepEqual(await store.load(completed.reviewId), completed);
    assert.deepEqual(await store.load(next.reviewId), next);
    report.checks.push('Final RW edit and retain branches both finish and survive cold read; parent knowledge persists without duplicated history');
    report.status = 'passed';
  } else if (mode === 'roles') {
    const semanticRuntime = createStarcraftTmgPostgameScenarioReviewRuntimeV2({ store,
      experimentPort: { async cloneCheckpoint() { throw Error('CAPTURED_EXPERIMENT_SUCCESSOR'); }, executeArm: forbidden },
      reviewer: { judge: forbidden, propose: forbidden, async discover(request) {
        return { hypotheses: [{ hypothesisId: 'semantic-choice', skillHandle: request.targetSkills[0].handle,
          subjectSeat: 'player1', decisionRefs: [seed.episodes[0].decisions[0].decisionId],
          claim: '工程验证语义选择', expectedEffect: '验证后继绑定', changeDraft: { engineeringOnly: true } }] };
      } } });
    await semanticRuntime.start({ ...seed, reviewId: 'semantic-discovery' });
    await assert.rejects(semanticRuntime.advance('semantic-discovery'), /CAPTURED_EXPERIMENT_SUCCESSOR/);
    const scheduled = await store.load('semantic-discovery');
    assert.equal(scheduled.hypotheses[0].targetSkillHash, seed.targetSkills[0].hash);
    assert.equal(scheduled.pairs.length, 1);
    assert.equal(scheduled.pairs[0].arms.baseline.subjectStrategyRef.hash, seed.targetSkills[0].hash);
    assert.equal(scheduled.budgets.reviewCallsUsed, 1);
    report.checks.push('Discovery semantic Skill handle reaches actual experiment successor with Host-bound identity; experiment not executed');
    await fs.writeFile(path.join(out, 'roles-progress.json'), JSON.stringify(report));

    // Only split/control metadata is injected. Unexecuted arms remain null;
    // no fake Native result is supplied to the reviewer or store.
    const base = structuredClone(scheduled.pairs[0]);
    base.status = 'planned';
    const hidden = { ...structuredClone(base), pairId: 'hidden-pair', evaluationSplit: 'heldout',
      scenarioContext: { ...base.scenarioContext, tags: ['HIDDEN_SCENARIO_SENTINEL'] } };
    const start = await runtime.start({ ...seed, reviewId: 'judge-scope' });
    const fixture = { ...start, revision: start.revision + 1, phase: 'judging',
      hypotheses: scheduled.hypotheses, pairs: [base, hidden],
      payoffMatrix: seal({ classifications: [], cells: [], trainingTruth: false }),
      engineeringInjection: 'Judge scope only, both experiment results absent',
      calls: { ...start.calls, discover: scheduled.calls.discover },
      budgets: { ...start.budgets, reviewCallsUsed: 1 } };
    assert((await store.commit(start.reviewId, start.revision, fixture)).ok);
    const judgeRuntime = createStarcraftTmgPostgameScenarioReviewRuntimeV2({ store,
      experimentPort: { cloneCheckpoint: forbidden, executeArm: forbidden },
      reviewer: { discover: forbidden, async judge(request) {
        assert.equal(request.experimentPairs.length, 1);
        assert.equal(request.experimentPairs[0].evaluationSplit, 'development');
        assert(!JSON.stringify(request).includes('HIDDEN_SCENARIO_SENTINEL'));
        assert.equal(request.payoffMatrix.cells.length, 0);
        await fs.writeFile(path.join(out, 'roles-judge-request.json'), JSON.stringify(request));
        return { findings: [] };
      }, async propose(request) {
        assert.deepEqual(request.findings, []);
        assert(!JSON.stringify(request).includes('HIDDEN_SCENARIO_SENTINEL'));
        throw Error('CAPTURED_PROPOSER_SUCCESSOR');
      } } });
    await assert.rejects(judgeRuntime.advance(start.reviewId), /CAPTURED_PROPOSER_SUCCESSOR/);
    const after = await store.load(start.reviewId);
    assert.equal(after.phase, 'proposing'); assert.equal(after.calls.judge.status, 'completed');
    store.close(); store = createSqliteStarcraftTmgPostgameReviewStoreV2({ filename: path.join(out, `${mode}.sqlite`) });
    assert.deepEqual(await store.load(start.reviewId), after);
    report.checks.push('Judge receives development-only material and reaches actual proposer; absent measurements remain absent; cold read equal');
    report.status = 'passed';
  } else {
    await runtime.start(seed);
    await assert.rejects(runtime.advance(seed.reviewId), mode === 'red'
      ? /ROLE_REQUEST_HAS_NO_SKILL_BODY/ : /INPUT_BOUNDARY_CAPTURED/);
    report.status = mode === 'red' ? 'reproduced' : 'passed';
    report.checks.push(mode === 'red' ? 'Confirmed actual outer V2 discovery lacks current Skill text' : 'Actual discovery receives current Skill text');
  }
  if (mode === 'green') {
    const scope = { experimentId: 'input-assets-engineering', route: 'RS', ownerSeat: 'player1' };
    const findings = [
      { findingId: 'visible', hypothesisId: 'engineering', pairIds: ['dev'], severity: 'Medium',
        claim: 'Injected semantic edit fixture; no strategic effectiveness claimed.', limitations: [], blocksIntegration: false },
      { findingId: 'hidden', hypothesisId: 'engineering', pairIds: ['hidden'], severity: 'Medium',
        claim: 'HIDDEN_OUTCOME_SENTINEL', limitations: [], blocksIntegration: false },
      { findingId: 'mixed', hypothesisId: 'engineering', pairIds: ['dev', 'hidden'], severity: 'Medium',
        claim: 'MIXED_HIDDEN_SENTINEL', limitations: [], blocksIntegration: false },
    ];
    const material = structuredClone(seed.targetSkills[0].procedure);
    material[0].risk = `${material[0].risk || ''} 工程注入的候选说明，不代表策略改善。`;
    const patch = { skillHandle: 'skill-1', sectionHandle: 'procedure', value: material,
      findingIds: ['visible'], applicableWhen: ['仅本次工程注入场景'], reviseIf: ['真实测量不支持时'],
      expectedBenefit: '验证接线而非证明收益', knownRisk: '未经独立效果评价' };
    const reply = { skillPatches: [patch], mementos: [{ findingId: 'visible',
      scenarioPredicate: { engineeringFixture: true }, lesson: '这是模型解释候选，不是已证明事实。', reviseIf: ['后续实际证据反驳'] }] };
    const capture = async request => {
      assert.deepEqual(request.targetSkills[0].content.procedure, seed.targetSkills[0].procedure);
      assert.equal(request.targetSkills.length, 11);
      assert.deepEqual(request.findings.map(f => f.findingId), ['visible']);
      assert(!JSON.stringify(request).includes('HIDDEN_SENTINEL'));
      assert(!JSON.stringify(request).includes('HIDDEN_OUTCOME_SENTINEL'));
      await fs.writeFile(path.join(out, 'green-propose-request.json'), JSON.stringify(request));
    };
    let replies = 0;
    const reviewer = { discover: forbidden, judge: forbidden, async propose(request) {
      await capture(request); replies++; return structuredClone(reply);
    } };
    const openRuntime = (port = store, author = reviewer) => createStarcraftTmgPostgameScenarioReviewRuntimeV2({
      store: port, reviewer: author, experimentPort: { cloneCheckpoint: forbidden, executeArm: forbidden } });
    async function prepare(id) {
      await openRuntime().start({ ...seed, reviewId: id, assetScope: scope });
      const r = await store.load(id);
      const fixture = { ...r, revision: r.revision + 1, phase: 'proposing',
        findings: structuredClone(findings), findingsSummary: { blocking: 0, trackedNonBlocking: 3 },
        pairs: [{ pairId: 'dev', evaluationSplit: 'development' }, { pairId: 'hidden', evaluationSplit: 'heldout' }],
        payoffMatrix: seal({ classifications: [], trainingTruth: false }),
        // Only role/control fixtures. No Native result or executed pair is fabricated.
        engineeringInjection: 'Proposer boundary; reviewer findings and pair split metadata only, no executed experiments.',
        budgets: { ...r.budgets, reviewCallsUsed: 2 },
        calls: { ...r.calls, discover: { ...r.calls.discover, status: 'completed', result: { hypotheses: [] } },
          judge: { ...r.calls.judge, status: 'completed', result: { findings } } } };
      assert((await store.commit(id, r.revision, fixture)).ok);
    }
    await prepare('saved-reply-and-asset');
    let stopAfterReply = true;
    const replyCrashStore = { load: (...args) => store.load(...args), async commit(id, expected, next) {
      const result = await store.commit(id, expected, next);
      if (result.ok && stopAfterReply && id === 'saved-reply-and-asset'
        && next.phase === 'proposing' && next.calls.propose.status === 'completed') {
        stopAfterReply = false; throw Error('INJECTED_AFTER_REPLY_SAVED');
      }
      return result;
    } };
    await assert.rejects(openRuntime(replyCrashStore).advance('saved-reply-and-asset'), /INJECTED_AFTER_REPLY_SAVED/);
    assert.equal(replies, 1);
    report.checks.push('Current full Skill delivered, hidden/mixed findings excluded, semantic reply durably saved');
    await fs.writeFile(path.join(out, 'green-progress.json'), JSON.stringify(report));
    store.close(); store = createSqliteStarcraftTmgPostgameReviewStoreV2({ filename: path.join(out, `${mode}.sqlite`) });
    const neverAuthor = { discover: forbidden, judge: forbidden, propose: forbidden };
    let stopParent = true;
    const parentCrashStore = { load: (...args) => store.load(...args), async commit(id, expected, next) {
      if (stopParent && id === 'saved-reply-and-asset' && next.phase === 'completed') {
        stopParent = false; throw Error('INJECTED_ASSET_SAVED_PARENT_NOT_COMMITTED');
      }
      return store.commit(id, expected, next);
    } };
    await assert.rejects(openRuntime(parentCrashStore, neverAuthor).advance('saved-reply-and-asset'), /INJECTED_ASSET_SAVED_PARENT_NOT_COMMITTED/);
    const pending = await store.load('saved-reply-and-asset');
    assert.equal(pending.phase, 'candidate_assets');
    assert.equal(pending.skillOptCandidates[0].minimalTypedChange.path, '/procedure');
    assert.equal(pending.skillOptCandidates[0].parentSkillRef.hash, seed.targetSkills[0].hash);
    assert.equal(pending.budgets.reviewCallsUsed, 3);
    report.checks.push('Saved reply cold-consumed once; Host binds selected section and parent; atomic candidate survives parent interruption');
    await fs.writeFile(path.join(out, 'green-progress.json'), JSON.stringify(report));
    store.close(); store = createSqliteStarcraftTmgPostgameReviewStoreV2({ filename: path.join(out, `${mode}.sqlite`) });
    const done = await openRuntime(store, neverAuthor).advance('saved-reply-and-asset');
    assert.equal(done.phase, 'completed'); assert.equal(done.status, 'completed_review_ready');
    assert.equal(done.budgets.reviewCallsUsed, 3); assert.equal(replies, 1);
    const service = createPostgameLearningAssetServiceV1({ store });
    const assets = await service.read({ assetId: done.learningAssetRef.assetId, scope });
    assert.equal(assets.revision, 0); assert.equal(assets.materializedSkills.length, 1);
    assert.deepEqual(assets.materializedSkills[0].procedure, material);
    assert.equal(assets.memoryCandidates.length, 1); assert.equal(assets.runtimeAccepted, false);
    await assert.rejects(service.read({ assetId: assets.reviewId, scope: { ...scope, ownerSeat: 'player2' } }), /SCOPE_MISMATCH/);
    await assert.rejects(service.read({ assetId: assets.reviewId, scope: { ...scope, route: 'RH' } }), /SCOPE_MISMATCH/);
    await assert.rejects(service.read({ assetId: assets.reviewId, scope, purpose: 'live' }), /NOT_RELEASED/);
    assert.deepEqual(done.targetSkills, seed.targetSkills);
    report.checks.push('Outer advance finishes after cold restart with no extra reply; cross-route/seat and live access denied; original Skills unchanged');
    await fs.writeFile(path.join(out, 'green-progress.json'), JSON.stringify(report));
    await prepare('retain');
    const retained = await openRuntime(store, { ...neverAuthor, async propose(request) {
      await capture(request); return { skillPatches: [], mementos: [], retentionReason: '工程样例：没有新证据，明确保留。' };
    } }).advance('retain');
    assert.equal(retained.learningAssetRef.status, 'retained_baseline');
    const retainedAssets = await service.read({ assetId: retained.learningAssetRef.assetId, scope });
    assert.equal(retainedAssets.materializedSkills.length, 0);
    report.checks.push('Explicit retain terminates without mandatory edit or another review');
    await prepare('conflicting-edits');
    await assert.rejects(openRuntime(store, { ...neverAuthor, async propose() {
      return { skillPatches: [patch, { ...patch, value: [] }], mementos: [] };
    } }).advance('conflicting-edits'), /POSTGAME_ASSET_EDIT_CONFLICT/);
    const conflict = await store.load('conflicting-edits');
    assert.equal(conflict.phase, 'candidate_assets'); assert(!conflict.learningAssetRef);
    assert.deepEqual(await service.read({ assetId: assets.reviewId, scope }), assets);
    report.checks.push('Conflicting edits fail before any partial asset commit; prior complete candidate unchanged');
    await fs.writeFile(path.join(out, 'completed-review.json'), JSON.stringify(done));
    await fs.writeFile(path.join(out, 'candidate-assets.json'), JSON.stringify(assets));
    store.close(); store = createSqliteStarcraftTmgPostgameReviewStoreV2({ filename: path.join(out, `${mode}.sqlite`) });
    assert.deepEqual(await store.load(done.reviewId), done);
    report.checks.push('Final parent record exactly survives disk cold read');
  }
} catch (error) {
  report.status = 'failed'; report.error = error.stack; process.exitCode = 1;
} finally {
  store?.close();
  await fs.writeFile(path.join(out, `${mode}-result.json`), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report));
}
