import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { seal } from '../packages/skill-production/common.mjs';
import { createStarcraftTmgPostgameScenarioReviewRuntimeV2 } from '../packages/strategy-skills/postgame-scenario-review-runtime-v2.mjs';
import { createSqliteStarcraftTmgPostgameReviewStoreV2 } from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import { createPostgameLearningAssetServiceV1 } from '../packages/strategy-skills/postgame-learning-assets-v1.mjs';
import { POSTGAME_WIKI_NAVIGATION_V1 } from '../packages/strategy-skills/postgame-wiki-navigation-v1.mjs';

// New capability acceptance, not a replay of the earlier asset/Rules gates.
const out = path.resolve(process.argv[2]);
await fs.mkdir(out, { recursive: true });
const report = { status: 'running', realModelCalls: 0, nativeActions: 0,
  originalRoomWrites: 0, checks: [], injection: 'Saved Wiki semantic reply plus proposer choices/crash points only. Real frozen episodes and Skill inputs; no fake game result.' };
const seed = JSON.parse(await fs.readFile('build/ticket-23-slice-249-input-assets-v1/seed.json', 'utf8'));
const previous = new DatabaseSync('build/ticket-23-slice-249-input-assets-v1/wiki.sqlite', { readOnly: true });
const wikiReply = JSON.parse(previous.prepare('select record_json from sc_postgame_review_v2 where review_id=?')
  .get('rw-first').record_json).calls.wiki.result;
previous.close();
// Only split metadata changes to exercise isolation; all original measurements
// remain intact and the engineering source reference remains visible.
const { hash: originalHash, ...heldout } = seed.episodes[1];
seed.episodes[1] = seal({ ...heldout, evaluationSplit: 'heldout',
  decisions: heldout.decisions.map(d => ({ ...d, evaluationSplit: 'heldout' })),
  engineeringSplitChangeFrom: originalHash });
const scope = { experimentId: 'wiki-navigation-engineering', route: 'RW', ownerSeat: 'player1' };
const file = path.join(out, 'review.sqlite');
let store = createSqliteStarcraftTmgPostgameReviewStoreV2({ filename: file });
let calls = 0;
const forbidden = () => { throw Error('Real Provider/Native forbidden'); };
function open(propose, port = store, readCall) {
  return createStarcraftTmgPostgameScenarioReviewRuntimeV2({ store: port,
    experimentPort: { cloneCheckpoint: forbidden, executeArm: forbidden },
    reviewer: { async wiki() { return structuredClone(wikiReply); },
      ...(readCall ? { readCall } : {}),
      async propose(request) {
        calls++;
        await fs.writeFile(path.join(out, `${request.callId}.request.json`), JSON.stringify(request, null, 2));
        assert(!JSON.stringify(request).includes(seed.episodes[1].episodeId), 'hidden episode leaked');
        const result = await propose(request);
        await fs.writeFile(path.join(out, `${request.callId}.reply.json`), JSON.stringify(result, null, 2));
        return result;
      } } });
}
const input = id => ({ ...seed, reviewId: id, assetScope: scope, wikiProposerMode: POSTGAME_WIKI_NAVIGATION_V1 });
const read = handles => ({ operation: 'read', handles, reason: '验证条件、原件及当前策略正文' });
function edit(request) {
  const target = request.delivered.find(p => p.handle === 'skill-1').body;
  const value = structuredClone(target.content.procedure);
  value[0].risk = `${value[0].risk || ''} 工程注入：该经验未验证，不作为优越性的事实。`;
  return { operation: 'edit', skillHandle: 'skill-1', edits: [{ sectionHandle: 'procedure', value }],
    wikiTopicHandles: ['topic-1'], applicableWhen: ['引用的原始局面'], reviseIf: ['独立比较不支持'],
    expectedBenefit: '仅验证按需阅读到草稿的产品交接', knownRisk: '不声明实测策略改善' };
}
async function cold() { store.close(); store = createSqliteStarcraftTmgPostgameReviewStoreV2({ filename: file }); }
async function saveProgress() { await fs.writeFile(path.join(out, 'result.json'), JSON.stringify(report, null, 2)); }
try {
  const main = 'rw-navigate';
  await open(forbidden).start(input(main));
  let crashSaved = true;
  const crashPort = { load: (...a) => store.load(...a), async commit(id, rev, next) {
    const result = await store.commit(id, rev, next);
    if (result.ok && id === main && crashSaved && next.calls.wiki_navigation_1?.status === 'completed') {
      crashSaved = false; throw Error('INJECTED_SAVED_REPLY');
    }
    return result;
  } };
  await assert.rejects(open(request => {
    assert.equal(request.delivered.length, 0);
    assert(request.index.some(p => p.kind === 'raw'));
    assert(!request.index.some(p => Object.hasOwn(p, 'body')));
    return read(['topic-1', 'skill-1']);
  }, crashPort).advance(main), /INJECTED_SAVED_REPLY/);
  assert.equal(calls, 1);
  await cold();
  const firstRead = await open(forbidden).advance(main);
  assert.equal(calls, 1); assert.equal(firstRead.wikiNavigation.delivered.length, 2);
  report.checks.push('外层新协议给索引；保存回复后冷恢复→按需正文，零重复请求');
  await saveProgress();

  let crashRead = true;
  const readCrashPort = { load: (...a) => store.load(...a), async commit(id, rev, next) {
    const result = await store.commit(id, rev, next);
    if (result.ok && id === main && crashRead && next.wikiNavigation?.delivered.length === 3) {
      crashRead = false; throw Error('INJECTED_READ_COMMITTED');
    }
    return result;
  } };
  await assert.rejects(open(request => {
    assert.equal(request.delivered[0].body.modelAssessment, 'unresolved');
    return read(['trace:episode-1/action-1']);
  }, readCrashPort).advance(main), /INJECTED_READ_COMMITTED/);
  await cold();
  const done = await open(request => {
    assert.equal(request.delivered.length, 3);
    assert.deepEqual(request.delivered[2].body.action, seed.episodes[0].decisions[0].actualAction);
    return edit(request);
  }).advance(main);
  assert.equal(calls, 3); assert.equal(done.status, 'completed_review_ready');
  assert.equal(done.budgets.reviewCallsUsed, 4); // Wiki + three proposer choices.
  const assets = createPostgameLearningAssetServiceV1({ store });
  const asset = await assets.read({ assetId: done.learningAssetRef.assetId, scope });
  assert.equal(asset.materializedSkills.length, 1);
  assert.equal(asset.skillCandidates[0].parentSkillRef.hash, seed.targetSkills[0].hash);
  assert.equal(asset.skillCandidates[0].minimalTypedChange.path, '/procedure');
  assert.equal(asset.runtimeAccepted, false); assert.equal(asset.canAffectRules, false);
  await fs.writeFile(path.join(out, 'completed-review.json'), JSON.stringify(done));
  await fs.writeFile(path.join(out, 'candidate-assets.json'), JSON.stringify(asset));
  await cold();
  assert.equal((await open(forbidden).advance(main)).learningAssetRef.assetId, asset.reviewId);
  report.checks.push('原件读取后冷恢复→单Skill修改→实际候选存储；Host绑定来源/路径/版本；终态不重发');
  await saveProgress();

  const retain = await open(() => ({ operation: 'retain', reason: '目前没有足够依据改变策略。' }))
    .run(input('rw-retain'));
  assert.equal(retain.learningAssetRef.status, 'retained_baseline');
  assert(retain.wikiRef?.wikiId);
  await cold();
  assert.equal((await open(forbidden).advance('rw-retain')).status, 'completed_review_ready');
  report.checks.push('明确保留能终结；Wiki持久保留，未强迫改Skill');
  await saveProgress();

  const wrong = 'rw-semantic';
  const firstWrong = await open(() => read(['trace:episode-2/action-1'])).run(input(wrong));
  assert.equal(firstWrong.wikiNavigation.lastError.code, 'POSTGAME_WIKI_CHOICE_HANDLE_UNAVAILABLE');
  assert.equal(firstWrong.wikiNavigation.lastError.details.handle, 'trace:episode-2/action-1');
  assert.equal(firstWrong.wikiNavigation.delivered.length, 0);
  await open(request => {
    assert.equal(request.correction.code, 'POSTGAME_WIKI_CHOICE_HANDLE_UNAVAILABLE');
    return read(['topic-1', 'skill-1']);
  }).advance(wrong);
  const multi = await open(request => {
    const choice = edit(request); choice.edits[0].skillHandle = 'skill-2'; return choice;
  }).advance(wrong);
  assert.equal(multi.wikiNavigation.lastError.code, 'POSTGAME_WIKI_CHOICE_MULTIPLE_SKILLS');
  assert.equal(multi.skillOptCandidates.length, 0);
  const corrected = await open(request => {
    assert.equal(request.correction.code, 'POSTGAME_WIKI_CHOICE_MULTIPLE_SKILLS');
    assert.equal(request.delivered.length, 2); return edit(request);
  }).advance(wrong);
  assert.equal(corrected.status, 'completed_review_ready');
  assert.equal(corrected.wikiNavigation.correctionFailures, 2);
  report.checks.push('隐藏/无权句柄拒绝；跨Skill写入拒绝且无半写；只纠正语义选择，已读材料与原答保留');
  await saveProgress();

  const stalled = 'rw-no-progress';
  await open(() => read(['topic-1'])).run(input(stalled));
  await open(request => { assert.equal(request.delivered.length, 1); return read(['topic-1']); }).advance(stalled);
  const stopped = await open(() => read(['topic-1'])).advance(stalled);
  assert.equal(stopped.status, 'paused_no_progress');
  assert.equal(stopped.wikiNavigation.delivered.length, 1);
  assert.equal(stopped.learningAssetRef, undefined);
  await cold();
  assert.equal((await open(forbidden).advance(stalled)).status, 'paused_no_progress');
  report.checks.push('重复读取复用正文；连续无新信息后停在原断点，不生成伪保留结论或无限付费纠错');
  await saveProgress();

  const unknown = 'rw-transport';
  await assert.rejects(open(() => { throw Error('INJECTED_TRANSPORT_UNKNOWN'); }).run(input(unknown)), /INJECTED_TRANSPORT_UNKNOWN/);
  await cold();
  let seenKind;
  const transportRecovered = await open(forbidden, store, async request => {
    seenKind = request.kind;
    return { status: 'completed', result: { operation: 'retain', reason: '已保存答复，现恢复消费。' } };
  }).advance(unknown);
  assert.equal(seenKind, 'propose');
  assert.equal(transportRecovered.status, 'completed_review_ready');
  assert.equal(transportRecovered.budgets.reviewCallsUsed, 2);
  report.checks.push('在途回复读取使用真实propose角色与原callId，恢复后自动进入候选后继，无重复计次');
  report.status = 'passed';
} catch (error) {
  report.status = 'failed'; report.error = { code: error.code || null, message: error.message, stack: error.stack };
  process.exitCode = 1;
} finally { store.close(); await saveProgress(); }
console.log(JSON.stringify(report, null, 2));
