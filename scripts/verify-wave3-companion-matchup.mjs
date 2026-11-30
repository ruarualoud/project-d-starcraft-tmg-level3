import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { COMPANION_CATALOGUE_V1 } from '../content/characters/companion-catalogue-v1.mjs';
import { createStarcraftTmgCompanionProductModuleV1, companionProductPackageInputFromCatalogueEntryV1 }
  from '../packages/product-composition/companion-product-module-v1.mjs';
import { projectCompanionRequestedContextV1, selectCompanionRoomContextSectionsV1 }
  from '../packages/product-composition/companion-room-context-v1.mjs';
import { createCompanionMatchupReplyV1, createSharedCompanionStrategyV1 }
  from '../packages/product-composition/companion-matchup-reply-v1.mjs';
import { matchupTacticalPreferenceV1 } from '../packages/product-composition/companion-tactical-preferences-v1.mjs';
import { readStandardCharacterCardV1, standardWorldInfoScopeReasonV1 }
  from '../packages/companion-backend-module-v1/standard-roleplay-v1.mjs';
import { liveProviderRequestFromCompanion } from '../packages/secure-provider-runtime/companion-worker-adapter-v1.mjs';
import { createInMemoryPersistenceAdapter } from '../packages/companion-backend-module-v1/index.mjs';

const read = async path => JSON.parse(await readFile(path, 'utf8'));
const output = 'build/playtest-web/companion-matchup';
// Same wording and eras as the original P2 live comparison.
const question = '凯瑞甘和雷诺分别答，各限四句。用当前战桌、双方军表和任务规则：我方 P2 虫族怎么打对方 P1 人族攻城坦克？说清当前任务与阶段、坦克数量和是否已上桌；各提一处要争或要避的地形或标记，用我方军表里的单位给第一轮打法，并说明第一轮怎样拿分。未知的射线或落位用条件句。用你自己的口吻。';
const eraIds = {
  'starcraft-tmg.companion.sarah_kerrigan': 'hots.primal.post_zerus.pre_lotv',
  'starcraft-tmg.companion.jim_raynor': 'hots.mengsk_pursuit',
};
const { projection, workbench } = await read('build/playtest-web/companion-player-isolation/player2-projection-fixture.public.json');
const packageIds = Object.keys(eraIds);
const cardDirectory = 'content/characters/standard-cards/';
const manifest = await read(cardDirectory + 'manifest.json');
const standardRoleplayCards = await Promise.all(manifest.cards
  .filter(row => eraIds[row.companionPackageId] === row.eraId)
  .map(async row => ({ ...row, card: await readFile(cardDirectory + row.file, 'utf8') })));
const packages = COMPANION_CATALOGUE_V1.entries.map(companionProductPackageInputFromCatalogueEntryV1)
  .filter(pkg => packageIds.includes(pkg.packageId));
const requests = [];
let adversarial = false;
let failSharedRaynorOnce = false;
let invalidStrategy = false;
let workbenchReads = 0;
const makeService = (options = {}) => createStarcraftTmgCompanionProductModuleV1({
  ...options,
  packages, standardRoleplayCards,
  persistence: createInMemoryPersistenceAdapter(),
  roomRuntime: {
    async readRoom() { return { ok: true, projection }; },
    async readCharacterPresentation() { return { ok: true, projection: { principalScopeHash: 'a'.repeat(64) } }; },
    async readBattleWorkbench() { workbenchReads++; return { ok: true, snapshot: workbench }; },
  },
  provider: {
    portId: 'companion_provider_port_v1', adapterId: 'offline-matchup-fixture', implementsRealProvider: false, network: 'none',
    async complete(request) {
      requests.push({ request, wire: liveProviderRequestFromCompanion(request, 96 * 1024) });
      const isKerrigan = request.companionRef.id.endsWith('sarah_kerrigan');
      if (request.metadata.responseMode === 'matchup_strategy') {
        if (invalidStrategy) return fixtureReply({ options: [
          { approach: 'force_position', unitIds: ['vileling__zergling_'], markerId: 'mission-marker-5' },
          { approach: 'cut_support', unitIds: ['player1-unit-7', 'overseer'], markerId: 'mission-marker-5' },
          { approach: 'protect_supply', unitIds: ['made-up-zerg'], markerId: 'mission-marker-5' },
        ] });
        return fixtureReply({ options: [
          { approach: 'force_position', unitIds: ['Hydralisk', 'u7'], markerId: 'mission-marker-5' },
          { approach: 'cut_support', unitIds: ['player2-unit-1', 'player2-unit-9'], markerId: 'mission-marker-5' },
          { approach: 'protect_supply', unitIds: ['player2-unit-3', 'player2-unit-9'], markerId: 'mission-marker-5' },
          { approach: 'cut_support', unitIds: ['player1-unit-7', 'overseer'], markerId: 'imaginary-bridge' },
          { approach: 'force_position', unitIds: ['player2-unit-6', 'player2-unit-3'], markerId: 'mission-marker-5' },
        ] });
      }
      if (request.messages.some(message => message.content.includes('same server-validated'))) {
        if (failSharedRaynorOnce && !isKerrigan) {
          failSharedRaynorOnce = false;
          return { ok: false, reason: 'OFFLINE_SPEAKER_INTERRUPTED' };
        }
        return fixtureReply({ optionId: 'option-1', reason: isKerrigan ? 'reveal_deployment' : 'keep_options_open',
          voice: isKerrigan ? 'pressure' : 'fireline' });
      }
      const proposal = {
        approach: isKerrigan ? 'force_position' : 'cut_support',
        unitIds: isKerrigan ? ['player2-unit-3', 'player2-unit-6'] : ['player2-unit-1', 'player2-unit-9'],
        markerId: 'mission-marker-5',
        voice: isKerrigan ? 'pressure' : 'fireline',
      };
      if (adversarial && isKerrigan)
        Object.assign(proposal, { unitIds: ['roach', 'overlord'], markerId: 'nonexistent-bridge',
          scoring: '打掉一个编组就得分', sightline: '坦克已架炮，压住大桥' });
      if (adversarial && !isKerrigan)
        Object.assign(proposal, { unitIds: ['overseer', 'player1-unit-7'], voice: '爆虫发射器控制桥头' });
      return fixtureReply(proposal);
    },
  },
}).service;
function fixtureReply(value) {
  return { ok: true, response: { content: JSON.stringify(value), rationale: '', uncertainty: 'unknown',
    usage: { promptTokens: 0, completionTokens: 0, reportedCostUnits: 0 } },
    receipt: { networkAttempts: 0, paidInference: 'not_performed', reportedCostUnits: 0 } };
}
const service = makeService();
const binding = { roomId: projection.room.roomId, seatToken: 'synthetic-room-proof-token', packageIds, eraIds };
const opened = await service.openConversation(binding);
assert.equal(opened.ok, true, opened.reason);
const submit = async content => {
  const reply = await service.sendMessage({ ...binding, conversationId: opened.conversationId, content });
  assert.equal(reply.ok, true, reply.reason);
  return reply;
};
const replies = await submit(question);
const readPacket = row => JSON.parse(row.request.messages.find(message => message.content.startsWith('{"roomContext":')).content).roomContext;
const probes = [];
function check(name, verify) {
  try { verify(); probes.push({ name, passed: true }); }
  catch (error) { probes.push({ name, passed: false, reason: error.message }); }
}
const packet = readPacket(requests[0]);
const plan = text => projectCompanionRequestedContextV1(projection, workbench,
  { question: text, sections: selectCompanionRoomContextSectionsV1(text) });
check('actual P2 broadcast gets ten friendly profiles plus the visible opposing tank', () => {
  assert.equal(requests.length, 2);
  assert.deepEqual(packet, readPacket(requests[1]));
  assert.equal(packet.workbench.units.filter(row => row.sideKey === 'player2').length, 10);
  assert.deepEqual(packet.workbench.units.filter(row => row.sideKey === 'player1').map(row => row.unitId), ['siege_tank']);
  assert.equal(packet.workbench.units.find(row => row.unitId === 'hydralisk').weapons[0].name, 'Needle Spines');
  assert.equal(replies.replies[1].promptLayers.history.batchRepliesExcluded, 1);
});
check('short matchup query requests the planning packet while precise weapon queries stay narrow', () => {
  assert.equal(plan('怎么打对面坦克？').workbench.units.length, 11);
  assert.equal(plan('对面坦克射程是多少？').workbench.units.length, 1);
  assert.equal(plan('我的坦克射程是多少？').workbench.units.length, 0);
});
check('destroyed friendly groups and out-of-roster fictional units are unavailable', () => {
  const unavailable = { ...workbench, units: workbench.units.map(row =>
    row.unitId === 'hydralisk' ? { ...row, location: 'destroyed' } : row) };
  const projected = projectCompanionRequestedContextV1(projection, unavailable,
    { question, sections: selectCompanionRoomContextSectionsV1(question) });
  assert(!projected.workbench.units.some(row => ['hydralisk', 'baneling', 'overlord', 'overseer'].includes(row.unitId)));
});
check('tactical cards, unit status and line-of-sight coverage have explicit meanings', () => {
  assert(packet.workbench.matchup.tacticalCards.some(row => row.cardName === 'Overlord'));
  assert.equal(packet.workbench.matchup.opponentTargetOnField, false);
  assert.equal(packet.workbench.matchup.exactLineOfSightIncluded, false);
  assert.equal(packet.workbench.matchup.startingSupply, 5);
});
check('tabletop-only request suppresses incidental worldbook matches and adds advisory strategy', () => {
  for (const reply of replies.replies) {
    assert.deepEqual(reply.promptLayers.worldInfo.selectedIds, []);
    assert.equal(reply.promptLayers.worldInfo.routing, 'tabletop_only');
    assert(reply.promptLayers.standardRoleplay.layers.some(layer => layer.layer === 'strategy_guidance'));
    assert(reply.promptLayers.standardRoleplay.layers.some(layer => layer.layer === 'personality'));
  }
  for (const row of requests) {
    const skill = row.request.messages.find(message => message.content.startsWith('Tabletop strategy skill'));
    assert(skill?.content.includes('Rules Preview'));
    assert(row.wire.promptNodes.some(node => node.content === skill.content));
  }
});
check('server renders canonical units, bound scoring and unknown sightline in each persistent turn', () => {
  assert.equal(replies.replies.length, 2);
  for (const row of replies.replies) {
    assert.equal(row.promptLayers.matchupValidation.status, 'accepted');
    assert.match(row.content, /每摧毁 1 点敌方补给得 1 VP/u);
    assert.match(row.content, /在预备区/u);
    assert.match(row.content, /落位后用规则预览核对射线/u);
    assert.match(row.content, /5 号中立标记/u);
    assert.equal(replies.messages.find(message => message.participantId === row.participantId
      && message.turnSequence > 3)?.content, row.content);
  }
  assert.match(replies.replies[0].content, /Hydralisk/u);
  assert.match(replies.replies[1].content, /Bile Launcher/u);
  assert.notEqual(replies.replies[0].content.split('。')[0], replies.replies[1].content.split('。')[0]);
  assert(requests[0].wire.promptNodes.some(node => node.content.includes('JSON')));
});
const mixed = await submit('这局桌游现场怎么打对面坦克？另一个问题，凯瑞甘，当年你在星际争霸1为主宰做过什么具体任务？');
check('explicit mixed request keeps tabletop facts and scoped story retrieval', () => {
  assert.equal(readPacket(requests[2]).workbench.matchup.opponentTargetOnField, false);
  assert(mixed.replies[0].promptLayers.worldInfo.selectedIds.includes('sequence.sc1-amerigo'));
  assert.equal(mixed.replies[0].promptLayers.worldInfo.routing, 'tabletop_and_story');
});
const lore = await submit('凯瑞甘，当年你在星际争霸1为主宰做过什么具体任务？');
check('explicit story uses its original worldbook without reading today’s battlefield', () => {
  assert(lore.replies[0].promptLayers.worldInfo.selectedIds.includes('sequence.sc1-amerigo'));
  assert.equal(lore.replies[0].promptLayers.roomContext.battlefieldIncluded, false);
  assert.equal(workbenchReads, 2);
});
adversarial = true;
const badReplies = await submit(question);
check('invalid model proposals are withheld without leaking their text or retriggering either speaker', () => {
  assert.equal(requests.length, 8);
  assert.equal(badReplies.replies.length, 2);
  for (const row of badReplies.replies) {
    assert.equal(row.promptLayers.matchupValidation.status, 'withheld');
    assert(row.promptLayers.matchupValidation.issues.includes('UNIT_NOT_ON_FRIENDLY_ROSTER'));
    assert.match(row.content, /每摧毁 1 点敌方补给得 1 VP/u);
    assert.doesNotMatch(row.content, /roach|overlord|overseer|爆虫发射器|大桥|已架炮|打掉一个编组/u);
    assert(!badReplies.messages.some(message => /nonexistent-bridge|爆虫发射器控制桥头/u.test(message.content)));
  }
  assert(badReplies.replies[0].promptLayers.matchupValidation.issues.includes('UNSUPPORTED_FIELD'));
  assert(badReplies.replies[1].promptLayers.matchupValidation.issues.includes('VOICE_NOT_ALLOWED'));
});
const publishedPlan = { status: 'published_plan_bound', planHash: 'e'.repeat(64), objective: 'HOLD_MARKER_PLAN_FIXTURE' };
let planReads = 0;
const sharedService = makeService({
  enableSharedStrategy: true,
  async readAdvisoryPlan(source) {
    assert.equal(source.viewer.seatKey, 'player2');
    assert.equal(source.room.stateHash, projection.room.stateHash);
    planReads++;
    return publishedPlan;
  },
});
const sharedOpen = await sharedService.openConversation(binding);
assert.equal(sharedOpen.ok, true, sharedOpen.reason);
const callsBeforeShared = requests.length;
const sharedAnswer = await sharedService.sendMessage({ ...binding, conversationId: sharedOpen.conversationId, content: question });
check('one strategy call sees both the board and same-seat Plan; options are filtered before either speaker', () => {
  assert.equal(sharedAnswer.ok, true, sharedAnswer.reason);
  const calls = requests.slice(callsBeforeShared);
  assert.equal(calls.length, 3);
  assert.equal(planReads, 1);
  assert.equal(calls[0].wire.promptPack, 'companion_matchup_strategy_live_v1');
  const packet = JSON.parse(calls[0].request.messages[1].content).battlefieldAndPlan;
  assert.deepEqual(packet.ownPublishedPlan, publishedPlan);
  assert.equal(packet.companionEvaluationFocuses.length, 2);
  assert(packet.companionEvaluationFocuses.every(row => Object.keys(row).join(',') === 'role,focus'));
  assert.doesNotMatch(calls[0].request.messages[1].content,/母巢之战|查尔|roleMemoryZh/u);
  assert.equal(packet.opposingTargets[0].unitId, 'siege_tank');
  assert.equal(packet.ownProfiles.find(unit => unit.selectionKey === 'u7').id, 'player2-unit-6');
  assert.equal(packet.lineOfSight, 'unverified');
  assert.equal(sharedAnswer.sharedStrategy.options.length, 3);
  assert.deepEqual(sharedAnswer.sharedStrategy.options[0].unitIds, ['player2-unit-3', 'player2-unit-6']);
  assert.deepEqual(sharedAnswer.sharedStrategy.rejected, [
    ['UNIT_NOT_ON_FRIENDLY_ROSTER', 'MARKER_NOT_VISIBLE'], ['DUPLICATE_OPTION'],
  ]);
  assert(!calls.slice(1).some(row => row.request.messages.some(message => message.content.includes('imaginary-bridge'))));
  const menus = calls.slice(1).map(row => row.request.messages.flatMap(message =>
    message.content.split('\n').filter(line => line.startsWith('{"options":')))[0]);
  assert.equal(menus[0], menus[1]);
  assert.equal(JSON.parse(menus[0]).options.length, 3);
  assert.deepEqual(JSON.parse(menus[0]).ownPublishedPlan, publishedPlan);
  assert(!JSON.stringify(sharedAnswer.sharedStrategy).includes(publishedPlan.objective));
});
check('deployed target position and Plan reach the chooser without an obsolete predeployment reason', () => {
  const deployedProjection = structuredClone(projection);
  const deployedWorkbench = structuredClone(workbench);
  const tank = deployedProjection.state.pieces.find(unit => unit.unitId === 'siege_tank');
  assert(tank);
  Object.assign(tank.models[0], { isOnField: true, xInches: 19, yInches: 8 });
  deployedWorkbench.deployment.battlefield.push(tank.id);
  deployedWorkbench.units.find(unit => unit.id === tank.id).location = 'battlefield';
  const context = projectCompanionRequestedContextV1(deployedProjection, deployedWorkbench,
    {question,sections:selectCompanionRoomContextSectionsV1(question)});
  const expected = [{unitId:tank.id,xInches:19,yInches:8}];
  const strategy = createSharedCompanionStrategyV1(context, question, publishedPlan);
  assert.deepEqual(JSON.parse(strategy.messages[1].content).battlefieldAndPlan.opposingTargetPositions, expected);
  const runtime = createCompanionMatchupReplyV1(context, packageIds[0], question,
    {...sharedAnswer.sharedStrategy,advisoryPlan:publishedPlan});
  assert.match(runtime.outputGuidance, /HOLD_MARKER_PLAN_FIXTURE/u);
  assert.doesNotMatch(runtime.outputGuidance, /reveal_deployment/u);
  assert.match(runtime.outputGuidance, /pressure_deployed_position/u);
  const selected = runtime.resolve(JSON.stringify({optionId:'option-1',reason:'pressure_deployed_position',voice:'pressure'}));
  assert.equal(selected.validation.status, 'accepted');
  assert.match(selected.content, /坦克位置已经知道/u);
  assert.match(selected.content, /射线尚未核实/u);
});
check('both speakers may choose the same option independently with different verified reasons', () => {
  const replies = sharedAnswer.replies;
  assert.equal(replies.length, 2);
  assert(replies.every(row => row.promptLayers.matchupValidation.status === 'accepted'));
  const choices = replies.map(row => row.promptLayers.matchupValidation);
  assert.deepEqual(choices.map(choice => choice.optionId), ['option-1', 'option-1']);
  assert.deepEqual(choices.map(choice => choice.reason), ['reveal_deployment', 'keep_options_open']);
  assert.equal(replies[1].promptLayers.history.batchRepliesExcluded, 1);
  assert.match(replies[0].content, /先看坦克落哪边/u);
  assert.match(replies[1].content, /保留两路选择/u);
  assert.equal(plan('这局接下来怎么办？').workbench.matchup.ownUsableUnitIds.length, 10);
});
const resumedOpen = await sharedService.openConversation(binding);
assert.equal(resumedOpen.ok, true, resumedOpen.reason);
const resumedBinding = { ...binding, conversationId: resumedOpen.conversationId };
const startOfInterrupt = requests.length;
failSharedRaynorOnce = true;
const interrupted = await sharedService.sendMessage({ ...resumedBinding, content: question });
const resumed = await sharedService.continueConversation(resumedBinding);
check('explicit continuation of an interrupted speaker reuses the strategy for the same turn', () => {
  const calls = requests.slice(startOfInterrupt);
  assert.equal(interrupted.reason, 'OFFLINE_SPEAKER_INTERRUPTED');
  assert.equal(resumed.ok, true, resumed.reason);
  assert.equal(resumed.replies.length, 1);
  assert.equal(calls.filter(x => x.wire.promptPack === 'companion_matchup_strategy_live_v1').length, 1);
  assert.equal(calls.length, 4);
  assert.equal(resumed.sharedStrategy.options.length, 3);
  assert.equal(planReads, 2);
});
invalidStrategy = true;
const fallbackOpen = await sharedService.openConversation(binding);
const startOfFallback = requests.length;
const fallback = await sharedService.sendMessage({ ...binding, conversationId: fallbackOpen.conversationId, content: question });
check('all rejected planner references use a validated common board menu without additional calls', () => {
  assert.equal(fallback.ok, true, fallback.reason);
  assert.equal(requests.length - startOfFallback, 3);
  assert.equal(fallback.sharedStrategy.rejected.length, 3);
  assert.equal(fallback.sharedStrategy.options.length, 3);
  for (const option of fallback.sharedStrategy.options) {
    assert.equal(option.source, 'board_fallback');
    assert(option.unitIds.every(id => id.startsWith('player2-')));
    const supply = option.unitIds.reduce((sum, id) => sum + workbench.units.find(unit => unit.id === id).currentSupply, 0);
    assert(supply <= 5);
  }
  assert(fallback.replies.every(reply => reply.promptLayers.matchupValidation.optionId === 'option-1'));
});
const versionCoverage = await Promise.all(manifest.cards.map(async row => {
  const snapshot = readStandardCharacterCardV1(await readFile(cardDirectory + row.file, 'utf8'));
  const rank = snapshot.card.data.extensions.projectD.eraRank;
  const preference = matchupTacticalPreferenceV1(row.companionPackageId,row.eraId,snapshot,rank);
  const allowed = snapshot.card.data.character_book?.entries.find(entry => entry.id === preference?.memoryId);
  return {role:row.companionPackageId,era:row.eraId,preference,
    memoryEligible:!preference?.memoryId || allowed?.enabled && !standardWorldInfoScopeReasonV1({snapshot,entry:allowed,eraRank:rank})};
}));
check('all six officers and deployed era cards receive a role preference with age-gated memories', () => {
  assert.equal(new Set(versionCoverage.map(row=>row.role)).size,6);
  assert.equal(versionCoverage.length,manifest.cards.length);
  assert(versionCoverage.every(row=>row.preference?.guidance&&row.preference?.focus&&row.memoryEligible));
  const early=versionCoverage.find(row=>row.era==='sc1.terran_ghost.pre_tarsonis');
  const late=versionCoverage.find(row=>row.era==='hots.primal.post_zerus.pre_lotv');
  assert.match(early.preference.guidance,/人类幽灵训练/u);
  assert.notEqual(early.preference.memoryId,late.preference.memoryId);
});
check('same approach may offer six substantive choices, but mere order changes cannot create another candidate', () => {
  const strategy=createSharedCompanionStrategyV1(packet,question,publishedPlan);
  const options=Array.from({length:6},(_,i)=>({approach:'protect_supply',unitIds:['player2-unit-'+(i+1)],markerId:'mission-marker-5'}));
  const menu=strategy.resolve(JSON.stringify({options}));
  assert.equal(menu.options.length,6);
  assert.equal(menu.rejected.length,0);
  const sample={...sharedAnswer.sharedStrategy,options:menu.options};
  const role=versionCoverage.find(row=>row.role.endsWith('nova_terra'));
  const chooser=createCompanionMatchupReplyV1(packet,role.role,question,sample,role.preference.guidance);
  const a=chooser.resolve(JSON.stringify({optionId:'option-1',reason:'deny_supply',voice:'verify'}));
  const b=chooser.resolve(JSON.stringify({optionId:'option-2',reason:'deny_supply',voice:'verify'}));
  const unknownVoice=chooser.resolve(JSON.stringify({optionId:'option-2',reason:'deny_supply',voice:'made-up-opener'}));
  assert.equal(a.validation.status,'accepted');
  assert.equal(b.validation.status,'accepted');
  assert.match(a.content,/Bile Launcher/u);
  assert.match(b.content,/Defiler/u);
  assert.notDeepEqual(a.validation.unitIds,b.validation.unitIds);
  assert.equal(unknownVoice.validation.status,'accepted');
  assert.equal(unknownVoice.validation.voiceFallback,true);
  assert.deepEqual(unknownVoice.validation.unitIds,b.validation.unitIds);
  assert.equal(unknownVoice.content,b.content);
  assert(a.content.includes('射线')&&b.content.includes('射线'));
});
const report = { passed: probes.every(probe => probe.passed), probes, realProviderCalls: 0,
  fixtureProviderCalls: requests.length, promptBytes: requests.map(row => Buffer.byteLength(JSON.stringify(row.wire))),
  trainingTruth: false };
await mkdir(output, { recursive: true });
await writeFile(output + (process.argv.includes('--red') ? '/red.public.json' : '/green.public.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report));
if (!report.passed) process.exitCode = 1;
