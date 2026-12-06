import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { hash } from '../packages/skill-production/common.mjs';
import { createSqliteStarcraftTmgPostgameReviewStoreV2 as open } from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import { createPostgameLearningProductV1 } from '../packages/strategy-skills/postgame-learning-product-v1.mjs';
import { createPostgameLearningMethodsV1 } from '../packages/strategy-skills/postgame-learning-methods-v1.mjs';

const [root, mode] = process.argv.slice(2), out = root + '/candidate-preservation/' + mode;
await fs.mkdir(out, { recursive: true });
const report = { status: 'running', checks: [], realModelCalls: 0, nativeActions: 0, injections: 0,
  scope: 'Isolated reconstruction of saved candidate boundary; original study untouched.' };
let store;
try {
  store = open({ filename: out + '/store.sqlite' });
  const source = new DatabaseSync(root + '/RW/host/learning.sqlite', { readOnly: true });
  const target = new DatabaseSync(out + '/store.sqlite');
  for (const row of source.prepare('select * from sc_postgame_review_v2').iterate())
    target.prepare('insert into sc_postgame_review_v2 values(?,?,?,?)').run(row.review_id, row.revision, row.record_json, row.updated_at);
  source.close(); target.close();
  const id = 'three-goals-RW-20261111-v1', old = await store.load(id);
  const candidate = JSON.parse(await fs.readFile(root + '/RW/candidate-bundle.json'));
  const fixture = { ...old, revision: old.revision + 1, status: 'running', phase: 'methods', pending: null,
    stageIndex: 1, candidate, candidateFactReview: null };
  assert((await store.commit(id, old.revision, fixture)).ok);
  const review = { ...JSON.parse(await fs.readFile(root + '/RW/fact-review.json')),
    id: 'candidate-preservation-fixture', candidateHash: hash(candidate) };
  const wanted = candidate.entries.find(e => e.skill.procedure.some(p => p.axis === 'marker_control_eligibility')).skill.skillId;
  const methods = createPostgameLearningMethodsV1({ store, directory: out + '/methods',
    wikiExperimentPort: { cloneCheckpoint() { throw Error('UNEXPECTED_NATIVE'); }, executeArm() { throw Error('UNEXPECTED_NATIVE'); } },
    wikiReviewerFactory: async () => ({
      wiki: async () => { report.injections++; return { wikiEdits: [], retentionReason: 'Injected: candidate preservation only; no factual approval claimed.' }; },
      propose: async request => {
        report.injections++;
        const skill = request.index.find(p => p.title === wanted);
        if (!request.dispositionReadiness.ready) return { operation: 'read',
          handles: [skill.handle, request.index.find(p => p.kind === 'wiki').handle], reason: 'Injected current-candidate reading.' };
        const delivered = request.delivered.find(p => p.handle === skill.handle);
        assert.deepEqual(delivered.body.content.procedure, candidate.entries.find(e => e.skill.skillId === wanted).skill.procedure);
        return { operation: 'retain', reason: 'Injected: retain candidate for fact review, not publication.' };
      }
    }) });
  const product = createPostgameLearningProductV1({ store, definitions: { read: async () => old.definition },
    methods, evaluationMatrix: {}, factReviews: { read: async () => review } });
  let result = await product.reviseWikiCandidate({ id, reviewId: review.id });
  const child = result.pending.id, operation = await store.load(child + ':handoff');
  assert.deepEqual(operation.request.baselineBundle.entries, candidate.entries,
    'Fact-repair author must receive current candidate, including learned entry.');
  report.checks.push('Current candidate and its learned procedure reach prepared fact-repair request.');
  for (let n = 0; n < 8 && result.phase === 'wiki_fact_revision'; n++) {
    result = await product.advance(id);
    assert(result.status === 'running' || result.candidateFactReview?.status === 'candidate_fact_check_required');
  }
  assert.equal(result.phase, 'methods'); assert.equal(result.status, 'paused');
  assert.deepEqual(result.candidate.entries, candidate.entries);
  assert.equal(result.candidateFactReview.status, 'candidate_fact_check_required');
  report.checks.push('Actual Wiki -> author read/retain -> compiler -> outer fact check preserves prior learned entries.');
  store.close(); store = open({ filename: out + '/store.sqlite' });
  assert.deepEqual(await store.load(id), result);
  assert.equal((await store.load(child + ':handoff')).request.factReview.repairBasePolicy, 'current_candidate_v2');
  report.checks.push('Cold parent and immutable saved request preserved.'); report.status = 'passed';
} catch (error) {
  report.status = 'failed'; report.error = { message: error.message, stack: error.stack?.split('\n').slice(0, 4) };
  process.exitCode = 1;
} finally {
  store?.close(); await fs.writeFile(out + '/result.json', JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report));
}
