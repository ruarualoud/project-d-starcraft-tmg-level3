import { clone, fail, freeze, hash } from '../skill-production/common.mjs';
import { normalizePostgameLearningScopeV1, createPostgameLearningAssetServiceV1 } from './postgame-learning-assets-v1.mjs';
import { createPostgameVersionSelectionV1 } from './postgame-version-selection-v1.mjs';
import { createStarcraftTmgPostgameScenarioReviewRuntimeV2 } from './postgame-scenario-review-runtime-v2.mjs';
import {compilePostgameSkillChangesV1,projectPostgameEvaluationFeedbackV1} from './postgame-learning-impact-v1.mjs';

// Durable outer product handoff. Selection owns the bundle; Wiki owns persistent
// knowledge. The caller supplies new development episodes, never a replacement
// for the selected assets, a model verdict, or hidden evaluator observations.
export function createPostgameWikiContinuationV1({ store, reviewer, experimentPort }) {
  const selections = createPostgameVersionSelectionV1({ store });
  const assets = createPostgameLearningAssetServiceV1({ store });
  const review = createStarcraftTmgPostgameScenarioReviewRuntimeV2({ store, reviewer, experimentPort });
  async function save(record, fields) {
    const next = { ...record, ...clone(fields), revision: record.revision + 1, updatedAt: new Date().toISOString() };
    const saved = await store.commit(record.reviewId, record.revision, next);
    if (!saved.ok) fail(saved.reason);
    return next;
  }
  async function read(id) {
    const record = await store.load(id);
    if (record?.schemaVersion !== 'postgame_wiki_continuation_v1') fail('POSTGAME_WIKI_CONTINUATION_MISSING');
    return freeze(clone(record));
  }
  async function start({ id, selectionId, scope, nextReview }) {
    scope = normalizePostgameLearningScopeV1(scope);
    if (scope.route !== 'RW' || typeof id !== 'string' || !id.trim()) fail('POSTGAME_WIKI_CONTINUATION_SCOPE_INVALID');
    if (!nextReview || Object.keys(nextReview).some(k => !['episodes', 'opponentPolicies', 'budgets'].includes(k))) {
      fail('POSTGAME_WIKI_CONTINUATION_HOST_FIELDS_FORBIDDEN');
    }
    const selection = await selections.read({ id: selectionId, scope });
    if (!['candidate_for_next_experiment', 'retain_baseline'].includes(selection.decision)) fail('POSTGAME_WIKI_SELECTION_KIND_INVALID');
    const evaluation = await store.load(selection.evaluationRef.id);
    const pair = evaluation?.pairIds?.length ? await store.load(evaluation.pairIds[0]) : null;
    const candidate = pair?.bundles?.candidate;
    if (!candidate?.wikiRef || hash(candidate) !== selection.candidateBundleHash) fail('POSTGAME_WIKI_SELECTION_SOURCE_MISSING');
    // Reuse the original selector's deterministic verification, without
    // executing another comparison or rewriting a saved evaluation.
    await selections.select({ id: selectionId, scope, evaluationId: selection.evaluationRef.id,
      baselineBundle: selection.baselineBundle, candidateBundle: candidate });
    await assets.readWiki({ wikiId: candidate.wikiRef.wikiId, scope });
    const input = { ...clone(nextReview), reviewId: `${id}:review`, assetScope: scope,
      targetSkills: selection.bundle.entries.map(entry => clone(entry.skill)),
      parentWikiId: candidate.wikiRef.wikiId,
      wikiProposerMode: 'wiki_react_navigation_v2', wikiMaintenanceMode: 'wiki_maintenance_v2' };
    const identity = hash({ selectionId, selectionHash: selection.contentHash, input });
    const existing = await store.load(id);
    if (existing) {
      if (existing.identity !== identity) fail('POSTGAME_WIKI_CONTINUATION_INPUT_CHANGED');
      return read(id);
    }
    const record = { schemaVersion: 'postgame_wiki_continuation_v1', reviewId: id, revision: 0,
      identity, scope, selectionId, selectedBundleHash: hash(selection.bundle), input,
      impact: { selectionId, decision: selection.decision, reason: selection.reason,
        selectedBundleHash: hash(selection.bundle), candidateBundleHash: selection.candidateBundleHash,
        evaluationRef: clone(selection.evaluationRef),
        changes:compilePostgameSkillChangesV1(selection.baselineBundle,candidate),
        feedback:projectPostgameEvaluationFeedbackV1(evaluation),
        evaluationScopes: evaluation.outcomes.map(outcome => clone(outcome.comparisonScope)),
        wholeGameImprovementProven: false, hiddenEvaluationContentsIncluded: false },
      phase: 'record_impact', status: 'running', realEvaluationRepeated: false,
      updatedAt: new Date().toISOString() };
    const saved = await store.commit(id, null, record);
    if (!saved.ok) fail(saved.reason);
    return freeze(clone(record));
  }
  async function recordImpact(record) {
    const id = `${record.input.parentWikiId}:impacts`;
    const old = await store.load(id);
    if (old && (old.schemaVersion !== 'postgame_wiki_impacts_v1' || hash(old.scope) !== hash(record.scope))) {
      fail('POSTGAME_WIKI_IMPACT_SCOPE_MISMATCH');
    }
    const exists = old?.entries.find(entry => entry.selectionId === record.selectionId);
    if (exists) {
      if (hash(exists) !== hash(record.impact)) fail('POSTGAME_WIKI_IMPACT_CONFLICT');
      return;
    }
    const next = { schemaVersion: 'postgame_wiki_impacts_v1', reviewId: id,
      revision: old ? old.revision + 1 : 0, scope: clone(record.scope),
      entries: [...(old?.entries || []), clone(record.impact)], updatedAt: new Date().toISOString() };
    const saved = await store.commit(id, old?.revision ?? null, next);
    if (!saved.ok) fail(saved.reason);
  }
  async function advance(id) {
    let record = await read(id);
    if (record.status !== 'running') return record;
    if (record.phase === 'record_impact') {
      await recordImpact(record);
      record = await save(record, { phase: 'next_review' });
    }
    await review.start(record.input);
    const next = await review.advance(record.input.reviewId);
    record = await save(record, { successor: { reviewId: next.reviewId, phase: next.phase, status: next.status,
      wikiRef: next.wikiRef || null, learningAssetRef: next.learningAssetRef || null },
      status: next.status === 'completed_review_ready' ? 'completed' : next.status === 'running' ? 'running' : 'paused_successor' });
    return freeze(clone(record));
  }
  return freeze({ start, advance, read });
}
