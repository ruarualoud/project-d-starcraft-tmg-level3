#!/usr/bin/env node

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { STARCRAFT_TMG_TICKET_18_PORTABLE_STRATEGY_PACK_V2 } from
  "../content/skill-generation/ticket-18-portable-strategy-pack-v2.mjs";
import {
  assaultChoiceEvidenceSymmetryV1,
  deriveAssaultChoiceTeachStrategyPackV1,
  STARCRAFT_TMG_ASSAULT_CHOICE_TEACH_PATCH_V1,
} from "../packages/strategy-skills/assault-choice-teach-patch-v1.mjs";
import { routeOfficialCurrentProductStrategySkillsV1 } from
  "../packages/strategy-skills/current-product-strategy-routing-v1.mjs";
import { loadPortableFoundationalStrategyPackV2 } from
  "../packages/strategy-skills/portable-foundational-skill-pack-loader-v2.mjs";
import { hash, verifySeal } from "../packages/skill-production/common.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUTPUT = path.join(ROOT,
  "build/ticket-23-slice-248-assault-choice-skill-v1/report.json");
const EXPECTED_ACTIONS = ["Run", "Hold", "Charge", "Ranged Attack"];

function ensure(condition, code, details = {}) {
  if (!condition) throw Object.assign(new Error(code), { code, ...details });
}

function fakeState(player1Faction, player2Faction) {
  return {
    players: { player1: {}, player2: {} },
    publicRosterDisclosureBySide: {
      player1: { publicCards: [{ cardKind: "faction", faceUp: true,
        public: true, recordKey: player1Faction }] },
      player2: { publicCards: [{ cardKind: "faction", faceUp: true,
        public: true, recordKey: player2Faction }] },
    },
    cardResources: {
      player1: [{ cardKind: "faction",
        officialCardRecordKey: player1Faction }],
      player2: [{ cardKind: "faction",
        officialCardRecordKey: player2Faction }],
    },
  };
}

async function main() {
  verifySeal(STARCRAFT_TMG_ASSAULT_CHOICE_TEACH_PATCH_V1);
  const portable = await loadPortableFoundationalStrategyPackV2({
    root: ROOT,
    manifest: STARCRAFT_TMG_TICKET_18_PORTABLE_STRATEGY_PACK_V2,
  });
  const parentEntries = portable.foundational.entries;
  const parentGeneral = parentEntries.find((entry) => entry.role === "general")
    .skill;
  const parentBodyHash = parentGeneral.hash;
  const derived = deriveAssaultChoiceTeachStrategyPackV1({
    manifest: portable.manifest,
    entries: parentEntries,
  });
  [derived.manifest, derived.layer, derived.receipt,
    ...derived.entries.map((entry) => entry.skill)].forEach(verifySeal);
  const general = derived.entries.find((entry) => entry.role === "general")
    .skill;
  const activation = general.procedure.find((row) =>
    row.axis === "activation_tempo");
  const symmetry = assaultChoiceEvidenceSymmetryV1();
  ensure(parentGeneral.hash === parentBodyHash,
    "SLICE248_PARENT_GENERAL_MUTATED");
  ensure(parentGeneral.hash
      === STARCRAFT_TMG_ASSAULT_CHOICE_TEACH_PATCH_V1.parentSkillHash
    && general.parentSkillHash === parentGeneral.hash
    && general.hash !== parentGeneral.hash,
  "SLICE248_GENERAL_DERIVATION_INVALID");
  ensure(general.procedure.length === parentGeneral.procedure.length
    && general.procedure.length === 7
    && new Set(general.procedure.map((row) => row.axis)).size === 7,
  "SLICE248_SEVEN_AXIS_CONTRACT_REGRESSED");
  const unchangedAxes = parentGeneral.procedure.filter((row) =>
    row.axis !== "activation_tempo");
  ensure(unchangedAxes.every((row) => hash(row) === hash(
    general.procedure.find((candidate) => candidate.axis === row.axis))),
  "SLICE248_UNRELATED_AXIS_CHANGED");
  ensure(JSON.stringify(symmetry.actionNames) === JSON.stringify(EXPECTED_ACTIONS)
    && new Set(symmetry.evidenceDimensionHashes).size === 1
    && new Set(symmetry.requiredQueryHashes).size === 1,
  "SLICE248_ASSAULT_INPUT_SYMMETRY_FAILED", { symmetry });
  const actionKeys = activation.actionProfiles.map((profile) =>
    Object.keys(profile).sort().join("|"));
  ensure(new Set(actionKeys).size === 1
    && activation.actionProfiles.length === EXPECTED_ACTIONS.length,
  "SLICE248_ACTION_PROFILE_SHAPE_DRIFT");
  const runProfile = activation.actionProfiles.find((profile) =>
    profile.action === "Run");
  const holdProfile = activation.actionProfiles.find((profile) =>
    profile.action === "Hold");
  ensure(holdProfile.opportunityCost.includes("消耗该单位本阶段的激活")
    && runProfile.positionMissionVpEffect.includes("移动上限加控制距离")
    && runProfile.nextRoundPlanEffect.includes("击杀 VP")
    && activation.steps.some((step) =>
      step.includes("底盘边距") && step.includes("不能断言")),
  "SLICE248_R34_ASSAULT_CHOICE_FACTS_MISSING");
  ensure([
    "core.iuUyObNTQ2M8xK4IUqzC.items.7.subItems.0",
    "core.iuUyObNTQ2M8xK4IUqzC.items.7.subItems.1",
    "core.iuUyObNTQ2M8xK4IUqzC.items.7.subItems.2",
    "core.iuUyObNTQ2M8xK4IUqzC.items.7.subItems.6",
    "faq-v1:10",
  ].every((ref) => general.sourceRefs.includes(ref)
    && activation.ruleRefs.includes(ref)),
  "SLICE248_ASSAULT_SOURCE_BINDING_INCOMPLETE");
  ensure(["tempo.act-first-v2", "tempo.respond-v2"].every((caseId) =>
    activation.developmentCaseIds.includes(caseId))
    && general.judgeTests.some((test) =>
      test.axis === "activation_tempo" && test.caseId === "tempo.private-v2"
      && test.passed === true),
  "SLICE248_OLD_TEMPO_REPLAY_EVIDENCE_LOST");
  const byFaction = new Map(derived.entries.filter((entry) =>
    entry.role === "faction").map((entry) => [entry.factionRecordKey, entry]));
  ensure(derived.entries.filter((entry) => entry.role === "faction")
    .every((entry) => entry.skill.dependencies.generalSkillHash === general.hash
      && entry.skill.dependencies.generalLayerHash === derived.layer.hash),
  "SLICE248_FACTION_DEPENDENCY_REWRITE_FAILED");
  ensure(derived.entries.filter((entry) => entry.role === "matchup")
    .every((entry) => entry.skill.dependencies.generalSkillHash === general.hash
      && entry.skill.dependencies.ownFactionSkillHash
        === byFaction.get(entry.ownFaction).skill.hash
      && entry.skill.dependencies.opponentFactionSkillHash
        === byFaction.get(entry.opponentFaction).skill.hash),
  "SLICE248_MATCHUP_DEPENDENCY_REWRITE_FAILED");
  const state = fakeState("tactical_cards:terran_armed_forces",
    "tactical_cards:kerrigan_s_swarm");
  const routes = ["player1", "player2"].map((seatKey) =>
    routeOfficialCurrentProductStrategySkillsV1({
      state,
      seatKey,
      manifest: derived.manifest,
      loadedEntries: derived.entries,
    }));
  ensure(routes.every((route) => route.skillRefs.length === 3
    && route.skillRefs[0].hash === general.hash),
  "SLICE248_DERIVED_ROUTE_FAILED");
  const report = {
    schema: "ticket23_slice248_assault_choice_skill_verification_v1",
    ok: true,
    ticket: 23,
    slice: 248,
    parentManifestHash: portable.manifest.hash,
    derivedManifestHash: derived.manifest.hash,
    parentGeneralSkillHash: parentGeneral.hash,
    generalSkillHash: general.hash,
    strategyLayerHash: derived.layer.hash,
    patchHash: STARCRAFT_TMG_ASSAULT_CHOICE_TEACH_PATCH_V1.hash,
    actionProfiles: activation.actionProfiles.map((profile) => ({
      action: profile.action,
      evidenceDimensions: profile.evidenceDimensions,
      requiredQueries: profile.requiredQueries,
      sourceRefs: profile.sourceRefs,
    })),
    symmetry,
    derivedSkillCount: derived.entries.length,
    unchangedAxisCount: unchangedAxes.length,
    routeSkillIdsBySeat: Object.fromEntries(routes.map((route) => [
      route.seatKey, route.skillRefs.map((ref) => ref.id),
    ])),
    ctx2skillLoopUsed: true,
    targetGames: ["starcraft-tmg"],
    roleRoutes: derived.receipt.roleRoutes,
    skillsRead: derived.receipt.skillsRead,
    skillsGenerated: derived.receipt.skillsGenerated,
    judgeTestsRun: derived.receipt.judgeTestsRun,
    crossTimeReplayResult: "passed_existing_tempo_cases_and_new_contract_checks",
    promotions: [],
    blocks: ["live_same_state_ab_pending"],
    remainingRuleGaps: [],
    harnessLoopUsed: true,
    promptPackRoutes: ["selfplay_agent_prompt"],
    harnessToolsCalled: activation.actionChoiceEvidenceContract.requiredQueries,
    uiTraceEvidence: "pending_live_same_state_ab",
    agentDecisionEvidence: "pending_live_same_state_ab",
    memoryTraceEvidence: "not_changed",
    trainingTraceCandidates: [],
    rollbackOrDemotionRules: derived.receipt.rollbackOrDemotionRules,
    userVisibleChecks: ["live_same_state_ab_pending"],
    sourceRefreshPerformed: false,
    runtimeAccepted: false,
    trainingTruth: false,
  };
  await mkdir(path.dirname(OUTPUT), { recursive: true });
  await writeFile(OUTPUT, `${JSON.stringify(report, null, 2)}\n`, "utf8");
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
}

main().catch((error) => {
  process.stderr.write(`${JSON.stringify({ ok: false,
    code: error.code || error.name,
    message: error.message,
  }, null, 2)}\n`);
  process.exitCode = 1;
});
