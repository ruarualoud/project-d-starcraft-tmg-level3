import { clone, fail, freeze, hash, seal, verifySeal } from
  "../skill-production/common.mjs";

export const STARCRAFT_TMG_ASSAULT_CHOICE_TEACH_PATCH_VERSION =
  "starcraft_tmg_assault_choice_teach_patch_v1_1";

const ASSAULT_SELECTION_REF =
  "core.iuUyObNTQ2M8xK4IUqzC.items.6.subItems.0";
const RUN_REF = "core.iuUyObNTQ2M8xK4IUqzC.items.7.subItems.0";
const HOLD_REF = "core.iuUyObNTQ2M8xK4IUqzC.items.7.subItems.1";
const RANGED_ATTACK_REF =
  "core.iuUyObNTQ2M8xK4IUqzC.items.7.subItems.2";
const CHARGE_REF = "core.iuUyObNTQ2M8xK4IUqzC.items.7.subItems.6";
const ACTUAL_MOVEMENT_REF = "faq-v1:10";

const EVIDENCE_DIMENSIONS = Object.freeze([
  "legality",
  "immediate_realized_value",
  "opportunity_cost",
  "position_mission_vp_effect",
  "exposure_and_counterplay",
  "next_round_plan_effect",
]);

const REQUIRED_QUERIES = Object.freeze([
  "legal_space",
  "phase",
  "activation_state",
  "viewer_state",
  "preview",
  "geometry",
  "threat",
  "probability",
  "fire_zone_exchange",
  "score_forecast",
]);

function actionProfile(action, legalWhen, immediateValue, opportunityCost,
  positionMissionVpEffect, exposureAndCounterplay, nextRoundPlanEffect,
  sourceRefs) {
  return freeze({
    action,
    evidenceDimensions: [...EVIDENCE_DIMENSIONS],
    requiredQueries: [...REQUIRED_QUERIES],
    legalWhen,
    immediateRealizedValue: immediateValue,
    opportunityCost,
    positionMissionVpEffect,
    exposureAndCounterplay,
    nextRoundPlanEffect,
    sourceRefs,
  });
}

export const STARCRAFT_TMG_ASSAULT_CHOICE_TEACH_PATCH_V1 = seal({
  schema: STARCRAFT_TMG_ASSAULT_CHOICE_TEACH_PATCH_VERSION,
  gameId: "starcraft-tmg",
  targetSkillId: "starcraft-tmg.general-rules-and-strategy",
  targetAxis: "activation_tempo",
  parentSkillHash:
    "e06b28c385c12d278d5e3d6ff2a777ef8d20cd520ea8e27e4449afa26218b10b",
  purpose:
    "用相同证据维度和查询机会比较突击阶段的 Run、Hold、Charge 与 Ranged Attack；校正激活消耗和控制距离的事实判断，不向任一选项注入默认偏好。",
  equalEvidenceContract: {
    evidenceDimensions: [...EVIDENCE_DIMENSIONS],
    requiredQueries: [...REQUIRED_QUERIES],
    unavailableEvidencePolicy:
      "同一局面中不可取得的证据对所有候选统一标记 unknown，不用缺失值替任一候选加分或减分。",
    candidateEnumerationPolicy:
      "先由 LegalSpace 枚举当前单位的合法候选；只比较合法候选，但每个合法候选获得同一证据维度与查询机会。",
    selectionPolicy:
      "按当前计划的可兑现净任务价值选择，不把最远移动、最安全位置、立即攻击或保留位置设为默认答案。",
  },
  actionProfiles: [
    actionProfile(
      "Run",
      "当前为 Assault Phase，单位未 engaged，且 Rules/LegalSpace 返回 Run；实际位移必须大于0并遵守普通 Move 的路径、底盘、边界、连贯性和敌方 engagement 限制。",
      "以一次至多等于 Speed 的标准 Move 改善射界、任务控制、掩护、增援通道或下一回合起点。",
      "放弃本次突击激活原本可执行的 Hold、合法 Charge 或合法 Ranged Attack；Run 本身不附带攻击。",
      "比较终点在本回合计分、控制权、火力圈和后续可达性上的净变化；底盘边距大于移动上限加控制距离才可仅凭距离排除本次控制，反之只表示路径与队形允许时可能进入；只走得更远不构成收益。",
      "对每个候选终点比较敌方走打、原地射击、冲锋和能力威胁，以及己方反制和撤离空间。",
      "记录 Run 为下一阶段或下一回合创造的具体射界、击杀 VP、位置和任务窗口，比较承受后手反制后的净交换，并写明对手回应使窗口失效时的改计划条件。",
      [ASSAULT_SELECTION_REF, RUN_REF, ACTUAL_MOVEMENT_REF],
    ),
    actionProfile(
      "Hold",
      "当前为 Assault Phase，Rules/LegalSpace 返回 Hold；若单位没有发生实际位移，不得把该选择记作 Run。",
      "保留当前位置、任务控制、掩护、射界、编队结构或拒止区域，并避免为低价值位移承担额外暴露。",
      "Hold 消耗该单位本阶段的激活；放弃 Run 带来的重定位，以及当前合法 Charge 或 Ranged Attack 的即时交换机会，不能声称保留该单位的本阶段激活。",
      "比较当前位置在本回合计分与后续行动中的价值，不能把 Hold 当作无需论证的默认空动作。",
      "比较留守后会承受的敌方射击、冲锋、集火和控制压力，也比较移动后可能新增的风险。",
      "记录保留位置服务的后续计划；若对手改变射界、控制或接敌关系，下一次决策必须重估。",
      [ASSAULT_SELECTION_REF, HOLD_REF, ACTUAL_MOVEMENT_REF],
    ),
    actionProfile(
      "Charge",
      "当前为 Assault Phase，Rules/LegalSpace 返回 Charge，并且目标、路径、落点、engagement 与编队均通过 Preview。",
      "以合法冲锋建立接敌并兑现近战、任务拒止、锁定目标或位置交换价值。",
      "放弃 Run 的自由重定位、Hold 的位置保持，以及合法 Ranged Attack 的远程交换。",
      "比较冲锋后控制权、近战覆盖、阻挡与预计伤亡，而不是仅以能接触更多模型为优。",
      "比较失败风险、冲锋后被反击/包围/集火的损失，以及目标或相邻单位的反应能力。",
      "记录冲锋成功或失败分别如何影响总体计划、后续激活顺序和下一回合脱离/续战选择。",
      [ASSAULT_SELECTION_REF, CHARGE_REF, ACTUAL_MOVEMENT_REF],
    ),
    actionProfile(
      "Ranged Attack",
      "当前为 Assault Phase，Rules/LegalSpace 返回 Ranged Attack，武器、目标、射程、视线与其他限制均通过 Preview。",
      "按命中、伤害和伤亡分布兑现削减补给、移除关键模型、改变控制或压低反击能力的价值。",
      "放弃 Run 的重定位、Hold 的位置保持，以及合法 Charge 的接敌和近战位置价值。",
      "比较预期单位损失、补给/控制变化与任务净收益，不能用一次骰点或仅有射程替代概率。",
      "比较攻击后对手可用的移动、射击、冲锋、反应与集火，纳入己方关键功能损失。",
      "记录攻击结果各分支对总体计划的影响；实际结果与预测不符时在下一次激活前校准并重新规划。",
      [ASSAULT_SELECTION_REF, RANGED_ATTACK_REF, ACTUAL_MOVEMENT_REF],
    ),
  ],
  teachLoop: {
    role: "rule_skill_builder",
    challenger:
      "用可攻击但应重定位、可 Run 但应 Hold、可冲锋但交换不利、无合法攻击但 Run 与 Hold 都有意义的局面挑战默认偏好。",
    reasoner:
      "只使用 Rules/LegalSpace、当前可见局面和四个候选完全相同的证据维度；不向 Run 单独补充威胁、得分或位置材料。",
    judge:
      "规则事实由来源与 Preview 判定；策略判断检查是否比较所有合法候选、是否说明机会成本、风险与计划延续。",
    proposer:
      "只修 activation_tempo 轴的突击阶段选择，不新增第八策略轴，不修改规则器或 Provider 通用 Prompt。",
    generator:
      "派生新的总规则 Skill，并自动派生依赖它的势力与对抗 Skill；旧版本保持冻结和可回放。",
    crossTimeReplay:
      "保留既有 tempo.act-first-v2、tempo.respond-v2 与 tempo.private-v2，再增加四选项对称性及 Run/Hold 规则来源检查。",
  },
  sourceRefs: [
    ASSAULT_SELECTION_REF,
    RUN_REF,
    HOLD_REF,
    RANGED_ATTACK_REF,
    CHARGE_REF,
    ACTUAL_MOVEMENT_REF,
  ],
  canAffectStrategy: true,
  canAffectRules: false,
  runtimeAccepted: false,
  published: false,
  trainingTruth: false,
});

function withoutHash(value) {
  return Object.fromEntries(Object.entries(value).filter(([key]) =>
    key !== "hash"));
}

function appendUnique(values, additions) {
  return [...new Set([...(values || []), ...additions])];
}

function patchedActivationTempo(parent) {
  const actionProfiles = clone(
    STARCRAFT_TMG_ASSAULT_CHOICE_TEACH_PATCH_V1.actionProfiles,
  );
  return {
    ...clone(parent),
    title: "按阶段约束、机会窗口与等权候选证据决定激活和突击行动",
    objective: `${parent.objective} 在 Assault Phase，对 Run、Hold、Charge 与 `
      + "Ranged Attack 使用同一证据维度和查询机会比较；合法不等于应选，且不设置默认动作。",
    steps: [
      ...parent.steps.slice(0, 2),
      "进入 Assault Phase 的单位决策时，先由 LegalSpace 枚举 Run、Hold、Charge、Ranged Attack 中当前合法的候选；不得因某候选更容易生成参数而优先它。",
      "对每个合法候选使用完全相同的六个维度：合法性、即时可兑现价值、其他候选的机会成本、位置/任务/VP影响、暴露与对手反制、下一回合计划影响；缺失证据统一记为 unknown。",
      "核对底盘边距与 Run 的移动上限、任务控制距离：只有底盘边距大于移动上限加控制距离才能仅凭距离排除本次控制；若小于等于，只能说几何上可能，实际路径、队形、地形和任务资格仍须 Host 验证，不能断言无法到达或已经到达。",
      "Hold 与 Run 都会消耗所选单位当前 Assault 激活；比较其当前位置与重定位时，分别计算任务 VP、未来击杀 VP、己方损失和后手反制，不得把本回合没有可攻击目标等同于下一回合没有交战收益。",
      "给所有合法候选同等调用 Preview、几何、威胁、攻击概率、火力圈交换与得分预测的机会；只调用与当前候选可解释相关的查询时，也必须允许其他候选取得等价决策证据，不得给 Run 单独增加材料。",
      "根据当前总体计划选择净任务价值最高且风险可接受的候选，并公开说明胜过其他合法候选的原因；不能以走得最远、最安全、能攻击或不移动作为默认答案。",
      ...parent.steps.slice(2),
    ],
    actionChoiceEvidenceContract: clone(
      STARCRAFT_TMG_ASSAULT_CHOICE_TEACH_PATCH_V1.equalEvidenceContract,
    ),
    actionProfiles,
    requiredQueries: appendUnique(parent.requiredQueries, REQUIRED_QUERIES),
    ruleRefs: appendUnique(parent.ruleRefs,
      STARCRAFT_TMG_ASSAULT_CHOICE_TEACH_PATCH_V1.sourceRefs),
    developmentCaseIds: appendUnique(parent.developmentCaseIds, [
      "assault.run-vs-hold-v1",
      "assault.run-vs-ranged-v1",
      "assault.charge-vs-ranged-v1",
      "assault.equal-evidence-symmetry-v1",
    ]),
    risk: `${parent.risk} 本增量只补齐四类突击行动的对称比较合同，不声称任何一类动作通常更优；` 
      + "若整局证据显示偏向某动作，应在复盘 Skill 中按明确场景修条件，而不是向通用输入增加单边材料。",
  };
}

function deriveVersion(parentVersion, suffix) {
  return `${String(parentVersion || "0.0.0")}+${suffix}`;
}

function deriveChild(entry, generalSkill, factionByRecordKey) {
  const parent = entry.skill;
  const dependencies = clone(parent.dependencies || {});
  dependencies.generalSkillHash = generalSkill.hash;
  if (entry.role === "faction") {
    dependencies.generalLayerHash = generalSkill.strategyLayerHash;
  }
  if (entry.role === "matchup") {
    dependencies.ownFactionSkillHash = factionByRecordKey.get(
      entry.ownFaction,
    ).skill.hash;
    dependencies.opponentFactionSkillHash = factionByRecordKey.get(
      entry.opponentFaction,
    ).skill.hash;
  }
  const skill = seal({
    ...withoutHash(parent),
    version: deriveVersion(parent.version, "assault-choice-teach-v1.1"),
    dependencies,
    parentSkillHash: parent.hash,
    dependencyAdaptation: {
      schema: "assault_choice_dependency_adaptation_v1",
      patchHash: STARCRAFT_TMG_ASSAULT_CHOICE_TEACH_PATCH_V1.hash,
      strategySemanticsChanged: false,
      generalDependencyChanged: true,
      automaticCompatibilityRewrite: true,
    },
    runtimeAccepted: false,
    published: false,
    trainingTruth: false,
  });
  return freeze({ ...entry, skill });
}

export function deriveAssaultChoiceTeachStrategyPackV1(input = {}) {
  verifySeal(STARCRAFT_TMG_ASSAULT_CHOICE_TEACH_PATCH_V1);
  const parentManifest = input.manifest;
  const parentEntries = input.entries;
  if (!Array.isArray(parentManifest?.entries)
    || !Array.isArray(parentEntries)
    || parentEntries.length !== parentManifest.entries.length) {
    fail("ASSAULT_CHOICE_TEACH_PACK_INPUT_INVALID");
  }
  const generalEntry = parentEntries.find((entry) => entry.role === "general");
  const parentGeneral = generalEntry?.skill;
  verifySeal(parentGeneral);
  if (parentGeneral.skillId
      !== STARCRAFT_TMG_ASSAULT_CHOICE_TEACH_PATCH_V1.targetSkillId
    || parentGeneral.hash
      !== STARCRAFT_TMG_ASSAULT_CHOICE_TEACH_PATCH_V1.parentSkillHash
    || parentGeneral.procedure?.filter((row) => row.axis === "activation_tempo")
      .length !== 1) {
    fail("ASSAULT_CHOICE_TEACH_PARENT_INVALID");
  }
  const procedure = parentGeneral.procedure.map((row) =>
    row.axis === "activation_tempo" ? patchedActivationTempo(row) : clone(row));
  const layer = seal({
    schema: "starcraft_strategy_incremental_layer_v1",
    gameId: "starcraft-tmg",
    targetAxis: "activation_tempo",
    parentLayerHash: parentGeneral.strategyLayerHash,
    patchHash: STARCRAFT_TMG_ASSAULT_CHOICE_TEACH_PATCH_V1.hash,
    policy: clone(procedure.find((row) => row.axis === "activation_tempo")),
    teachLoop: clone(STARCRAFT_TMG_ASSAULT_CHOICE_TEACH_PATCH_V1.teachLoop),
    status: "offline_replay_passed_candidate",
    assessment: {
      sourceReviewPassed: true,
      decisionCasesPassed: true,
      strategyEffectivenessProven: false,
      completeGamePassed: false,
      humanReviewed: false,
    },
    runtimeAccepted: false,
    published: false,
    trainingTruth: false,
  });
  const generalSkill = seal({
    ...withoutHash(parentGeneral),
    version: deriveVersion(parentGeneral.version, "assault-choice-teach-v1.1"),
    sourceRefs: appendUnique(parentGeneral.sourceRefs,
      STARCRAFT_TMG_ASSAULT_CHOICE_TEACH_PATCH_V1.sourceRefs),
    strategyLayerHash: layer.hash,
    procedure,
    illegalPatterns: appendUnique(parentGeneral.illegalPatterns, [
      "把 Run 当作免费额外移动或带攻击的动作",
      "仅因当前不能攻击就默认 Run，而不比较 Hold、任务价值、终点风险和下一回合计划",
      "实际位移为0却把行动声明为 Run；此时应选择 Rules/LegalSpace 允许的 Hold",
      "给 Run 单独补充威胁、得分或位置证据，却不让其他合法突击候选取得等价决策材料",
      "把当前底盘边距大于 Run 移动上限误判为无法进入移动上限加控制距离的任务控制区",
      "选择 Hold 后声称该单位仍保留当前 Assault 激活，或只因本动作不能立即攻击就忽略下一回合击杀 VP 与后手反制的净交换",
    ]),
    parentSkillHash: parentGeneral.hash,
    assaultChoiceTeachPatchHash:
      STARCRAFT_TMG_ASSAULT_CHOICE_TEACH_PATCH_V1.hash,
    status: "replay_passed",
    humanReviewed: false,
    canAffectStrategy: true,
    canAffectRules: false,
    runtimeAccepted: false,
    published: false,
    trainingTruth: false,
  });
  const derivedGeneralEntry = freeze({ ...generalEntry, skill: generalSkill });
  const factionEntries = parentEntries.filter((entry) => entry.role === "faction")
    .map((entry) => deriveChild(entry, generalSkill, new Map()));
  const factionByRecordKey = new Map(factionEntries.map((entry) => [
    entry.factionRecordKey, entry,
  ]));
  const matchupEntries = parentEntries.filter((entry) => entry.role === "matchup")
    .map((entry) => deriveChild(entry, generalSkill, factionByRecordKey));
  const bySkillId = new Map([
    derivedGeneralEntry,
    ...factionEntries,
    ...matchupEntries,
  ].map((entry) => [entry.skill.skillId, entry]));
  const entries = parentEntries.map((entry) => bySkillId.get(entry.skill.skillId));
  if (entries.some((entry) => !entry)) {
    fail("ASSAULT_CHOICE_TEACH_DERIVED_ENTRY_MISSING");
  }
  const manifest = seal({
    ...withoutHash(parentManifest),
    schema: "ticket23_assault_choice_teach_strategy_pack_manifest_v1",
    entries: parentManifest.entries.map((entry) => ({
      ...clone(entry),
      skillHash: bySkillId.get(entry.skillId).skill.hash,
    })),
    parentManifestHash: parentManifest.hash,
    patchHash: STARCRAFT_TMG_ASSAULT_CHOICE_TEACH_PATCH_V1.hash,
    selectionPolicy:
      "exact_derived_manifest_only_equal_assault_evidence_no_default_action",
    runtimeAccepted: false,
    trainingTruth: false,
  });
  const receipt = seal({
    schema: "assault_choice_teach_strategy_pack_derivation_receipt_v1",
    parentManifestHash: parentManifest.hash,
    manifestHash: manifest.hash,
    patchHash: STARCRAFT_TMG_ASSAULT_CHOICE_TEACH_PATCH_V1.hash,
    parentGeneralSkillHash: parentGeneral.hash,
    generalSkillHash: generalSkill.hash,
    generalLayerHash: layer.hash,
    derivedSkillHashes: entries.map((entry) => entry.skill.hash),
    ctx2skillLoopUsed: true,
    targetGames: ["starcraft-tmg"],
    roleRoutes: ["rule_skill_builder", "opponent", "selfplay_agent"],
    skillsRead: parentEntries.map((entry) => entry.skill.hash),
    skillsGenerated: entries.map((entry) => entry.skill.hash),
    judgeTestsRun: [
      "assault_action_source_binding",
      "equal_evidence_dimensions",
      "equal_query_opportunity",
      "seven_axis_preservation",
      "dependency_graph_rewrite",
      "old_tempo_case_preservation",
    ],
    crossTimeReplayResult: "deterministic_contract_passed_live_ab_pending",
    promotions: [],
    blocks: ["live_same_state_ab_pending"],
    remainingRuleGaps: [],
    harnessLoopUsed: true,
    promptPackRoutes: ["selfplay_agent_prompt"],
    harnessToolsCalled: REQUIRED_QUERIES,
    uiTraceEvidence: "pending_live_same_state_ab",
    agentDecisionEvidence: "pending_live_same_state_ab",
    memoryTraceEvidence: "not_changed",
    trainingTraceCandidates: [],
    rollbackOrDemotionRules: [
      "若同局面A/B出现非法动作、单边查询预算或既有激活节奏回归，则回退到父manifest。",
      "若只改变动作频率而不能提高公开理由与计划一致性，则不晋升为默认版本。",
    ],
    userVisibleChecks: ["live_same_state_ab_pending"],
    sourceRefreshPerformed: false,
    runtimeAccepted: false,
    trainingTruth: false,
  });
  return freeze({ manifest, entries: freeze(entries), layer, receipt });
}

export function assaultChoiceEvidenceSymmetryV1() {
  const profiles = STARCRAFT_TMG_ASSAULT_CHOICE_TEACH_PATCH_V1.actionProfiles;
  return freeze({
    actionCount: profiles.length,
    actionNames: profiles.map((profile) => profile.action),
    evidenceDimensionHashes: profiles.map((profile) =>
      hash(profile.evidenceDimensions)),
    requiredQueryHashes: profiles.map((profile) =>
      hash(profile.requiredQueries)),
  });
}
