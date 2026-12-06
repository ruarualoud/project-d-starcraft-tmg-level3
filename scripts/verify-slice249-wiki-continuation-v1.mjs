import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { createSqliteStarcraftTmgPostgameReviewStoreV2 as openStore } from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import { createPostgameWikiContinuationV1 } from '../packages/strategy-skills/postgame-wiki-continuation-v1.mjs';
import { createPostgameLearningAssetServiceV1 } from '../packages/strategy-skills/postgame-learning-assets-v1.mjs';
import { hash } from '../packages/skill-production/common.mjs';

const out = path.resolve(process.argv[2]); await fs.mkdir(out, { recursive: true });
const report = { status: 'running', checks: [], realModelCalls: 0, newNativeActions: 0,
  reusedEvidence: 'joint-memory-product-v1: two actual Native arms, invalid-source evaluation and retain; not rerun',
  limitations: ['No positive promotion proof or full autonomous evaluation matrix in this gate.'] };
const filename = path.join(out, 'review.sqlite');
let store = openStore({ filename }); store.close();
const dest = new DatabaseSync(filename);
for (const [sourceFile, ids] of [
  ['build/ticket-23-slice-249-joint-memory-product-v1/review.sqlite', ['joint-memory-pair', 'joint-memory-evaluation', 'joint-selection']],
  ['build/ticket-23-slice-249-input-assets-v1/wiki-direct.sqlite', ['rw-direct']],
]) {
  const source = new DatabaseSync(sourceFile, { readOnly: true });
  if (ids.includes('rw-direct')) {
    const r = JSON.parse(source.prepare('select record_json from sc_postgame_review_v2 where review_id=?').get('rw-direct').record_json);
    ids.push(r.wikiRef.wikiId);
  }
  for (const id of ids) {
    const row = source.prepare('select * from sc_postgame_review_v2 where review_id=?').get(id);
    dest.prepare('insert into sc_postgame_review_v2 values(?,?,?,?)').run(row.review_id, row.revision, row.record_json, row.updated_at);
  }
  source.close();
}
dest.close(); store = openStore({ filename });
const seed = JSON.parse(await fs.readFile('build/ticket-23-slice-249-input-assets-v1/seed.json', 'utf8'));
const selection = await store.load('joint-selection');
const before = Object.fromEntries(await Promise.all(['joint-memory-pair', 'joint-memory-evaluation', 'joint-selection']
  .map(async id => [id, hash(await store.load(id))])));
const forbidden = () => { throw Error('No real Provider / Native / reevaluation allowed'); };
const input = { id: 'wiki-next-generation', selectionId: selection.reviewId, scope: selection.scope,
  nextReview: { episodes: seed.episodes, opponentPolicies: seed.opponentPolicies, budgets: seed.budgets } };
let wikiCalls = 0, proposerCalls = 0;
const reviewer = {
  async wiki(request) {
    wikiCalls++;
    assert.equal(request.previousWiki.impacts.length, 1);
    assert.equal(request.previousWiki.impacts[0].reason, 'inconclusive_invalid_evidence');
    assert.equal(request.previousWiki.impacts[0].hiddenEvaluationContentsIncluded, false);
    assert(!JSON.stringify(request.previousWiki.impacts).includes('opponentResponseTrace'));
    await fs.writeFile(path.join(out, 'wiki-request.json'), JSON.stringify(request, null, 2));
    return { wikiEdits: [], retentionReason: '评价没有合格收益证据，保留知识并继续研究。' };
  },
  async propose(request) {
    proposerCalls++;
    await fs.writeFile(path.join(out, 'proposer-' + proposerCalls + '.json'), JSON.stringify(request, null, 2));
    if (proposerCalls === 1) return { operation: 'read', handles: ['skill-1', 'wiki:impacts'], reason: '核对选中版本与评价范围' };
    assert.deepEqual(request.delivered.find(p => p.handle === 'skill-1').body.content.procedure,
      selection.bundle.entries[0].skill.procedure);
    assert.equal(request.delivered.find(p => p.handle === 'wiki:impacts').body[0].decision, 'retain_baseline');
    return { operation: 'retain', reason: '当前选择依据不足以改动，保留原Skill。' };
  },
};
const open = (port = store) => createPostgameWikiContinuationV1({ store: port, reviewer,
  experimentPort: { cloneCheckpoint: forbidden, executeArm: forbidden } });
try {
  await assert.rejects(open().start({ ...input, nextReview: { ...input.nextReview, targetSkills: seed.targetSkills } }), /HOST_FIELDS_FORBIDDEN/);
  await assert.rejects(open().start({ ...input, scope: { ...input.scope, ownerSeat: 'player2' } }), /SCOPE_INVALID/);
  await open().start(input);
  let crash = true;
  const crashStore = { load: (...args) => store.load(...args), async commit(id, rev, row) {
    const saved = await store.commit(id, rev, row);
    if (saved.ok && crash && row.schemaVersion === 'postgame_wiki_impacts_v1') { crash = false; throw Error('IMPACT_SAVED_CALLER_LOST'); }
    return saved;
  } };
  await assert.rejects(open(crashStore).advance(input.id), /IMPACT_SAVED_CALLER_LOST/);
  assert.equal(wikiCalls, 0); assert.equal(proposerCalls, 0);
  store.close(); store = openStore({ filename });
  let next = await open().advance(input.id);
  assert.equal(next.status, 'running'); assert.equal(next.successor.phase, 'wiki_navigation');
  const actual = await store.load(next.successor.reviewId);
  assert.deepEqual(actual.targetSkills, selection.bundle.entries.map(entry => entry.skill));
  next = await open().advance(input.id);
  assert.equal(next.status, 'completed'); assert.equal(next.successor.learningAssetRef.status, 'retained_baseline');
  assert.equal(wikiCalls, 1); assert.equal(proposerCalls, 2);
  report.checks.push('真实保存选择→整包版本Host绑定→实际Wiki/Proposer读取；无手填历史Plan或替代Skill');
  report.checks.push('影响记录保存后中断，外层冷恢复自动进入后继，无重复评价/模型/Native');
  const wiki = await createPostgameLearningAssetServiceV1({ store }).readWiki({ wikiId: next.successor.wikiRef.wikiId, scope: input.scope });
  assert.equal(wiki.impacts.length, 1); assert.equal(wiki.impacts[0].selectionId, selection.reviewId);
  assert(wiki.topics.length > 0); assert.equal(wiki.version, 2);
  for (const [id, digest] of Object.entries(before)) assert.equal(hash(await store.load(id)), digest);
  store.close(); store = openStore({ filename });
  assert.deepEqual(await open().advance(input.id), next);
  assert.equal(wikiCalls, 1); assert.equal(proposerCalls, 2);
  assert.deepEqual(await open().start(input), next);
  report.checks.push('候选未采用仍保留Wiki及影响史；旧评价/配对/选择原件不变，终态幂等冷读');
  await fs.writeFile(path.join(out, 'continuation.json'), JSON.stringify(next, null, 2));
  await fs.writeFile(path.join(out, 'wiki.json'), JSON.stringify(wiki, null, 2));
  report.status = 'passed';
} catch (error) { report.status = 'failed'; report.error = { message: error.message, stack: error.stack }; process.exitCode = 1; }
finally { store.close(); await fs.writeFile(path.join(out, 'result.json'), JSON.stringify(report, null, 2)); }
console.log(JSON.stringify(report));
