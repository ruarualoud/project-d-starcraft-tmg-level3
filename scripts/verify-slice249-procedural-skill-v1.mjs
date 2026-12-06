import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import zlib from 'node:zlib';
import { createSqliteStarcraftTmgRoomStore } from '../packages/room-store/sqlite-room-store-v1.mjs';
import { hash, seal } from '../packages/skill-production/common.mjs';
import { createStarcraftTmgPostgameScenarioReviewRuntimeV2 } from '../packages/strategy-skills/postgame-scenario-review-runtime-v2.mjs';
import { createSqliteStarcraftTmgPostgameReviewStoreV2 } from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import { createPostgameLearningAssetServiceV1 } from '../packages/strategy-skills/postgame-learning-assets-v1.mjs';
import { compilePostgameEvaluationBundleV1, assertPostgameEvaluationBundleV1 } from '../packages/strategy-skills/postgame-evaluation-bundle-v1.mjs';
import { POSTGAME_WIKI_NAVIGATION_V2 } from '../packages/strategy-skills/postgame-wiki-navigation-v1.mjs';
import { routeOfficialCurrentProductStrategySkillsV1 } from '../packages/strategy-skills/current-product-strategy-routing-v1.mjs';
import { createSlice249ProductBranchFactoryV1 } from './support/slice249-product-branch-factory-v1.mjs';
import { resolveOfficialDevelopmentTrancheFixtureRootV1 } from './support/official-development-tranche-source-lock-fixture-v1.mjs';
import { routedStrategySnapshot } from '../packages/online-agent-session/live-opponent-provider-stack-v1.mjs';
import { createStarcraftTmgLiveFlashDecisionPortV1 } from '../packages/online-agent-session/live-flash-decision-port-v1.mjs';
import { createSqliteStarcraftTmgLiveDecisionStoreV1 } from '../packages/online-agent-session/sqlite-live-decision-store-v1.mjs';
import { createInMemoryStarcraftTmgPromptArtifactStoreV1 } from '../packages/online-agent-session/prompt-artifact-store-v1.mjs';
import { STARCRAFT_TMG_TICKET_23_LIVE_FLASH_PROVIDER_PROFILE_V1 as flash } from '../content/provider/ticket-23-live-provider-profiles-v1.mjs';

const out = path.resolve(process.argv[2]);
const resume = process.argv.includes('--resume');
const finishSaved = process.argv.includes('--finish-saved-consumer');
await fs.mkdir(out, { recursive: true });
const prior = resume || finishSaved ? JSON.parse(await fs.readFile(out + '/result.json', 'utf8')) : null;
const report = { ...prior, status: 'running', checks: prior?.checks || [], realModelCalls: 0, nativeActions: 0,
  originalRoomWrites: 0, injection: 'Proposer semantics and external Provider replies only; actual product routing, Rules, scope, query, storage and recovery.' };
delete report.error;
const save = () => fs.writeFile(out + '/result.json', JSON.stringify(report, null, 2));
const seed = JSON.parse(await fs.readFile('build/ticket-23-slice-249-input-assets-v1/seed.json', 'utf8'));
const seedDb = new DatabaseSync('build/ticket-23-slice-249-paired-product-engineering-v1/review.sqlite', { readOnly: true });
const pair = JSON.parse(seedDb.prepare('select record_json from sc_postgame_review_v2 where review_id=?').get('product-pair').record_json);
seedDb.close();
const wikiDone = JSON.parse(await fs.readFile('build/ticket-23-slice-249-wiki-navigation-v1/completed-review.json', 'utf8'));
const scope = { experimentId: 'procedure-create-engineering', route: 'RW', ownerSeat: 'player1' };
const forbidden = () => { throw Error('Real Provider/Native forbidden'); };
const creation = { operation: 'create', basisSkillHandle: 'skill-2', title: '地形阻隔后的支援判断（工程样例）',
  description: '确认行动后哪些单位能够形成支援，未经效果评价。',
  steps: ['检索目标区域的合法到达与控制条件。', '根据可见对手比较支援与独行，记录尚未验证的假设。'],
  applicableWhen: ['所引用的局面条件满足时'], reviseIf: ['实际对局结果不支持时'],
  wikiTopicHandles: ['topic-1'], expectedBenefit: '验证新策略单元能进入对局Agent，非实测提升结论。', knownRisk: '来自注入语义，不能发布为有效策略。' };
let store = createSqliteStarcraftTmgPostgameReviewStoreV2({ filename: out + '/review.sqlite' });
let branch, decisionStore;
function open(propose, port = store) {
  return createStarcraftTmgPostgameScenarioReviewRuntimeV2({ store: port,
    experimentPort: { cloneCheckpoint: forbidden, executeArm: forbidden },
    reviewer: { wiki: async () => structuredClone(wikiDone.calls.wiki.result),
      async propose(request) {
        await fs.writeFile(out + '/' + request.callId + '.request.json', JSON.stringify(request, null, 2));
        const result = await propose(request);
        await fs.writeFile(out + '/' + request.callId + '.reply.json', JSON.stringify(result, null, 2));
        return result;
      } } });
}
try {
  let bundle;
  if (!report.creationPassed) {
    const id = 'rw-create-procedure';
    const start = await open(() => structuredClone(creation)).run({ ...seed, reviewId: id, assetScope: scope,
      wikiProposerMode: POSTGAME_WIKI_NAVIGATION_V2 });
    assert.equal(start.wikiNavigation.lastError.code, 'POSTGAME_WIKI_CHOICE_TARGET_NOT_READ');
    await open(request => {
      assert(request.responseInterface.create);
      return { operation: 'read', handles: ['skill-2', 'topic-1'], reason: '读取创建依据与条件。' };
    }).advance(id);
    let crash = true;
    const port = { load: (...a) => store.load(...a), async commit(key, rev, next) {
      const result = await store.commit(key, rev, next);
      if (result.ok && crash && next.schemaVersion === 'starcraft_postgame_learning_assets_v1') {
        crash = false; throw Error('INJECTED_CREATION_ASSET_SAVED');
      }
      return result;
    } };
    await assert.rejects(open(() => structuredClone(creation), port).advance(id), /INJECTED_CREATION_ASSET_SAVED/);
    store.close(); store = createSqliteStarcraftTmgPostgameReviewStoreV2({ filename: out + '/review.sqlite' });
    const done = await open(forbidden).advance(id);
    assert.equal(done.status, 'completed_review_ready');
    const asset = await createPostgameLearningAssetServiceV1({ store }).read({ assetId: done.learningAssetRef.assetId, scope });
    assert.equal(asset.createdSkills.length, 1); assert.equal(asset.materializedSkills.length, 0);
    const created = asset.createdSkills[0];
    assert.deepEqual(created.applicabilityScope, { ownFaction: 'tactical_cards:terran_armed_forces', opponentFaction: null });
    assert.equal(created.dependencies.basisSkillHash, seed.targetSkills[1].hash);
    bundle = compilePostgameEvaluationBundleV1({ asset, baselineBundle: pair.bundles.baseline });
    assertPostgameEvaluationBundleV1(bundle, 'player1');
    assert.equal(bundle.entries.length, pair.bundles.baseline.entries.length + 1);
    assert.deepEqual(bundle.entries.slice(0, -1), pair.bundles.baseline.entries);
    const wrongScope = seal({ ...Object.fromEntries(Object.entries(created).filter(([k]) => k !== 'hash')),
      applicabilityScope: { ownFaction: 'tactical_cards:daelaam', opponentFaction: null } });
    assert.throws(() => compilePostgameEvaluationBundleV1({ asset: { ...asset, createdSkills: [wrongScope] },
      baselineBundle: pair.bundles.baseline }), /CREATION_BINDING_INVALID/);
    assert.throws(() => compilePostgameEvaluationBundleV1({ asset: { ...asset, createdSkills: [created, created] },
      baselineBundle: pair.bundles.baseline }), /CREATION_BINDING_INVALID/);
    const opponent = routedStrategySnapshot(bundle.entries, 'tactical_cards:kerrigan_s_swarm', 'tactical_cards:terran_armed_forces');
    assert(!opponent.skills.some(s => s.skillId === created.skillId));
    await fs.writeFile(out + '/candidate-assets.json', JSON.stringify(asset));
    await fs.writeFile(out + '/candidate-bundle.json', JSON.stringify(bundle));
    report.creationPassed = true;
    report.checks.push('外层创建→实际候选保存→冷恢复→评价包；旧11个Skill不变，新增1个；Host继承势力/依赖，错scope/重身份拒绝，对手不读该过程');
    await save();
  } else bundle = JSON.parse(await fs.readFile(out + '/candidate-bundle.json', 'utf8'));
  const created = bundle.entries.at(-1).skill;
  if (!report.consumerPassed && finishSaved) {
    const proof = JSON.parse(await fs.readFile(out + '/delivery-proof.json', 'utf8'));
    assert.equal(proof.localCalls, 2); assert.equal(proof.fullProcedureDelivered, true);
    const directory = out + '/branch/' + hash('procedure-consumer').slice(0, 20);
    const secret = JSON.parse(await fs.readFile(directory + '/branch.private.json', 'utf8'));
    const rooms = createSqliteStarcraftTmgRoomStore({ filename: directory + '/room.sqlite',
      encryption: { key: Buffer.from(secret.key, 'base64') } });
    try {
      const current = await rooms.loadRoom(proof.originalScope.roomId);
      const bytes = await fs.readFile(pair.source.stateFile);
      const parsed = JSON.parse(pair.source.stateFile.endsWith('.gz') ? zlib.gunzipSync(bytes).toString() : bytes.toString());
      assert.equal(current.stateRevision, 0);
      assert.equal(hash(current.envelope.state), hash(parsed.state || parsed));
      assert.equal(hash(parsed.state || parsed), pair.source.stateHash);
      report.consumerPassed = true;
      report.checks.push('保留已通过真实Planner/Skill查询证据；只做剩余冷读：房间r0/全态仍等于真实来源，零Native；外层重入并非重复Provider发送');
    } finally { rooms.close(); }
    await save();
  }
  if (!report.consumerPassed) {
    const fixtureRoot = await resolveOfficialDevelopmentTrancheFixtureRootV1({ root: process.cwd() });
    const prompts = []; let localCalls = 0, decisions = 0;
    const factory = createSlice249ProductBranchFactoryV1({ outputRoot: out + '/branch', fixtureRoot,
      decisionPortFactory: async ctx => {
        const { seat, fixture, bundle: actual, directory } = ctx;
        const snapshot = routedStrategySnapshot(actual.entries, fixture.factionRecordKeysBySeat[seat],
          fixture.factionRecordKeysBySeat[seat === 'player1' ? 'player2' : 'player1']);
        if (seat === 'player2') { assert(!snapshot.skills.some(s => s.skillId === created.skillId)); return { decide: forbidden }; }
        assert.equal(snapshot.skills.length, 4);
        return { async decide(request) {
          decisions++;
          if (decisions > 1) return { ok: false, reason: 'ENGINEERING_STOP_AFTER_SKILL_DELIVERY' };
          const providerScope = { gameId: 'starcraft-tmg', roomId: fixture.player1Scope.roomId,
            matchBindingHash: fixture.createdRoom.matchBinding.bindingHash, seatKey: seat };
          const artifacts = createInMemoryStarcraftTmgPromptArtifactStoreV1({ maxArtifacts: 8, maxArtifactBytes: 8 * 1024 * 1024 });
          decisionStore = createSqliteStarcraftTmgLiveDecisionStoreV1({ filename: directory + '/procedure-consumer.sqlite' });
          const provider = createStarcraftTmgLiveFlashDecisionPortV1({ providerInteractionMode: 'native_tools', store: decisionStore,
            profileCandidates: [{ providerId: flash.provider, model: flash.model,
              profileRef: { id: flash.providerProfileId, version: flash.version, hash: flash.integrity.hash }, maxOutputUnits: 2048 }],
            profileAvailabilityPort: { check: async () => ({ ok: true, available: true }) },
            strategySkillPort: { resolve: async () => ({ ok: true, snapshot }) },
            spatialQueryPort: fixture.player1SpatialRuntime,
            promptArtifactStore: { put(v) { prompts.push(structuredClone(v.artifact)); return artifacts.put(v); }, release: v => artifacts.release(v) },
            providerSupervisor: { readState: async () => ({}), sendTurn: async () => {
              localCalls++;
              return localCalls === 1 ? { ok: true, output: { providerTurn: { kind: 'tool_calls', toolCalls: [{
                callId: 'read-new-procedure', name: 'retrieve_strategy_skill', arguments: { query: creation.title, skillId: created.skillId, maximumEntries: 1 }, argumentIssue: null }] } },
                usageReceipt: { inputUnits: 10, outputUnits: 5, totalUnits: 15 }, providerEvidence: { reportedModel: flash.model } }
                : { ok: false, reason: 'ENGINEERING_STOP_AFTER_SKILL_DELIVERY' };
            } } });
          const preflight = await provider.preflight({ scope: providerScope, matchMode: 'agent_vs_agent' }); assert(preflight.ok, preflight.reason);
          const opened = await provider.openMatch({ scope: providerScope, preflightReceipt: preflight,
            providerSession: { sessionId: 'procedure-fixture', connectionEpoch: 1, sessionBindingHash: hash(providerScope) } }); assert(opened.ok, opened.reason);
          const result = await provider.decide({ ...request, scope: providerScope });
          assert.equal(localCalls, 2, result.reason);
          const visible = prompts[0].nodes.find(n => n.nodeId === 'strategy-skill-snapshot').content.snapshot;
          assert.deepEqual(visible.skills.find(s => s.skillId === created.skillId).proceduralSkill.procedure, created.procedure);
          assert(JSON.stringify(prompts[1]).includes(creation.steps[1]));
          assert(!JSON.stringify(prompts).includes('条件经验工程样例'), 'Wiki research page leaked to inference');
          await fs.writeFile(out + '/planner-prompts.json', JSON.stringify(prompts));
          await fs.writeFile(out + '/delivery-proof.json', JSON.stringify({ localCalls, decisions, newSkillId: created.skillId,
            fullProcedureDelivered: true, originalScope: providerScope, nativeActions: 0 }));
          return result;
        } };
      } });
    const input = { executionKey: 'procedure-consumer', source: pair.source, subjectSeat: pair.subjectSeat,
      strategyBundle: bundle, opponentBundle: pair.bundles.opponent, controls: pair.controls, horizon: pair.horizon };
    branch = await factory(input);
    const route = routeOfficialCurrentProductStrategySkillsV1({ state: branch.initialState, seatKey: 'player1',
      loadedEntries: bundle.entries, manifest: { entries: bundle.entries.map(e => ({ ...e, skillId: e.skill.skillId, skillHash: e.skill.hash })) } });
    assert(route.skillRefs.some(r => r.id === created.skillId), 'product route dropped new Skill reference');
    const before = await branch.read();
    await branch.driveOne();
    const after = await branch.read();
    // The outer orchestrator may re-enter after our injected stop; that is not
    // a new Provider request. Never make an artificial stop a game action.
    assert(decisions >= 1); assert.equal(localCalls, 2);
    assert.equal(after.stateHash, before.stateHash); assert.equal(after.stateRevision, before.stateRevision);
    assert(await branch.sourceUnchanged());
    report.consumerPassed = true;
    report.checks.push('正式Room/HostedOpponent路由→真实Planner完整新Skill→retrieve_strategy_skill→下一Planner；Wiki不进入对战、对手隔离、零Native变更');
    await save();
  }
  report.status = 'passed';
} catch (error) { report.status = 'failed'; report.error = { message: error.message, stack: error.stack }; process.exitCode = 1; }
finally { await branch?.close(); decisionStore?.close(); store.close(); await save(); }
console.log(JSON.stringify(report, null, 2));
