import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import { createStarcraftTmgPostgameScenarioReviewRuntimeV2 } from '../packages/strategy-skills/postgame-scenario-review-runtime-v2.mjs';
import { POSTGAME_WIKI_NAVIGATION_V2 } from '../packages/strategy-skills/postgame-wiki-navigation-v1.mjs';

// Concrete semantic-loss regression: repeating a step can be intentional.
const out = process.argv[2]; await fs.mkdir(out, { recursive: true });
const seed = JSON.parse(await fs.readFile('build/ticket-23-slice-249-input-assets-v1/seed.json', 'utf8'));
const previous = JSON.parse(await fs.readFile('build/ticket-23-slice-249-wiki-navigation-v1/completed-review.json', 'utf8'));
const steps = ['查当前条件', '查当前条件', '根据变化作决定'];
let count = 0;
const forbidden = () => { throw Error('No real model or Native'); };
const runtime = createStarcraftTmgPostgameScenarioReviewRuntimeV2({
  experimentPort: { cloneCheckpoint: forbidden, executeArm: forbidden },
  reviewer: { wiki: async () => structuredClone(previous.calls.wiki.result), propose: async () => ++count === 1
    ? { operation: 'read', handles: ['topic-1', 'skill-2'], reason: '读取依据' }
    : { operation: 'create', basisSkillHandle: 'skill-2', wikiTopicHandles: ['topic-1'],
      title: '顺序保留回归', description: '工程样例', steps,
      applicableWhen: ['只用于回归'], reviseIf: ['无效果证据'], expectedBenefit: '保留语义', knownRisk: '非策略证明' } } });
let report;
try {
  await runtime.run({ ...seed, reviewId: 'step-sequence', wikiProposerMode: POSTGAME_WIKI_NAVIGATION_V2,
    assetScope: { experimentId: 'step-order', route: 'RW', ownerSeat: 'player1' } });
  const result = await runtime.advance('step-sequence');
  const actual = result.createdSkills[0].procedure[0].steps;
  await fs.writeFile(out + '/actual.json', JSON.stringify({ expected: steps, actual }));
  assert.deepEqual(actual, steps, 'Host must preserve repeated steps and order');
  report = { status: 'passed', realModelCalls: 0, nativeActions: 0,
    check: '实际外层read→create→候选保存不去重模型步骤、不改变顺序' };
} catch (error) { report = { status: 'failed', reason: error.message }; process.exitCode = 1; }
await fs.writeFile(out + '/result.json', JSON.stringify(report)); console.log(JSON.stringify(report));
