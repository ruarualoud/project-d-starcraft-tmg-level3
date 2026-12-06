import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { createSqliteStarcraftTmgPostgameReviewStoreV2 as openStore } from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import { createStarcraftTmgPostgameScenarioReviewRuntimeV2 as runtime } from '../packages/strategy-skills/postgame-scenario-review-runtime-v2.mjs';
const out = path.resolve(process.argv[2]); await fs.mkdir(out, { recursive: true });
const filename = path.join(out, 'review.sqlite'); let store = openStore({ filename }); store.close();
const source = new DatabaseSync('build/ticket-23-slice-249-wiki-maintenance-v1/green/review.sqlite', { readOnly: true });
const dest = new DatabaseSync(filename);
const old = JSON.parse(source.prepare('select record_json from sc_postgame_review_v2 where review_id=?').get('rw-navigate').record_json);
for (const id of [old.reviewId, old.wikiRef.wikiId]) {
  const r = source.prepare('select * from sc_postgame_review_v2 where review_id=?').get(id);
  dest.prepare('insert into sc_postgame_review_v2 values(?,?,?,?)').run(r.review_id, r.revision, r.record_json, r.updated_at);
}
source.close(); dest.close(); store = openStore({ filename });
const seed = JSON.parse(await fs.readFile('build/ticket-23-slice-249-input-assets-v1/seed.json', 'utf8'));
const input = { ...seed, reviewId: 'repair-wiki-owner', assetScope: old.assetScope,
  parentWikiId: old.wikiRef.wikiId, wikiProposerMode: 'wiki_react_navigation_v2', wikiMaintenanceMode: 'wiki_maintenance_v2' };
const report = { status: 'running', realModelCalls: 0, nativeActions: 0, checks: [] };
let calls = 0, propose = 0;
const forbidden = () => { throw Error('No real Provider or Native'); };
const bad = { wikiEdits: [{ topic: '条件差异', conditions: ['真实来源'], lesson: '关系选择测试', limitations: ['工程注入'],
  assessment: 'unresolved', sourceEvidenceHandles: ['episode-1/action-1'], relatedTopicHandles: ['not-in-index'] }] };
const make = (port = store) => runtime({ store: port, experimentPort: { cloneCheckpoint: forbidden, executeArm: forbidden },
  reviewer: { async wiki(request) {
    calls++; await fs.writeFile(path.join(out, `wiki-${calls}.json`), JSON.stringify(request, null, 2));
    if (calls === 1) return bad;
    assert.equal(request.correction.code, 'POSTGAME_WIKI_RELATION_NOT_DELIVERED');
    assert.deepEqual(request.correction.choice, bad);
    assert.equal(request.role, 'research_wiki_editor');
    return { wikiEdits: [{ ...bad.wikiEdits[0], relatedTopicHandles: ['topic-1'] }] };
  }, async propose() { propose++; return { operation: 'retain', reason: '知识维护通过后只做保留决策' }; } } });
try {
  const waiting = await make().run(input);
  assert.equal(waiting.phase, 'wiki'); assert.equal(waiting.status, 'running');
  assert.equal(waiting.wikiMaintenance.lastError.code, 'POSTGAME_WIKI_RELATION_NOT_DELIVERED');
  assert.equal(propose, 0); assert.equal(calls, 1);
  let crash = true;
  const crashStore = { load: (...a) => store.load(...a), async commit(id, rev, next) {
    const saved = await store.commit(id, rev, next);
    if (saved.ok && crash && id === input.reviewId && next.calls.wiki_edit_2?.status === 'completed') {
      crash = false; throw Error('SAVED_CORRECTED_REPLY');
    } return saved;
  } };
  await assert.rejects(make(crashStore).advance(input.reviewId), /SAVED_CORRECTED_REPLY/);
  store.close(); store = openStore({ filename });
  const done = await make().advance(input.reviewId);
  assert.equal(done.status, 'completed_review_ready'); assert.equal(calls, 2); assert.equal(propose, 1);
  assert.deepEqual(done.calls.wiki.result, bad); assert(done.calls.wiki_edit_2.result);
  assert.equal(done.wikiMaintenance.events.length, 2);
  report.checks.push('关系误选只交回Wiki作者，保留原回复/当前来源；提案角色未被提前调用');
  report.checks.push('修正回复已保存后冷恢复→知识编译→提案→候选后继，未再买答复');
  report.status = 'passed';
} catch (error) { report.status = 'failed'; report.error = { message: error.message, stack: error.stack }; process.exitCode = 1; }
finally { store.close(); await fs.writeFile(path.join(out, 'result.json'), JSON.stringify(report, null, 2)); }
console.log(JSON.stringify(report));
