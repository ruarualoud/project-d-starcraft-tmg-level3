#!/usr/bin/env node

import assert from "node:assert/strict";
import { mkdir, readFile, rm, stat } from "node:fs/promises";
import { isDeepStrictEqual } from "node:util";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { hashStarcraftTmgContract } from
  "../packages/authoritative-engine/referee-crypto-v1.mjs";
import {
  createOfficialStandardRoomInitialStateAuthorityV1,
  OFFICIAL_STANDARD_2000_ROOM_RECIPES_V1,
} from "../packages/product-composition/official-standard-room-factory-v1.mjs";
import { createOfficialCurrentProductMatchRuntimeV1 } from
  "../packages/product-composition/official-current-product-match-runtime-v1.mjs";
import { createOfficialUnitCompositionUpgradeDataBundleV1 } from
  "../packages/source-data/official-unit-composition-upgrade-data-bundle-v1.mjs";
import { loadOfficialDevelopmentTrancheSourceLockFixtureV1 } from
  "./support/official-development-tranche-source-lock-fixture-v1.mjs";
import { loadPortableFoundationalStrategyPackV2 } from
  "../packages/strategy-skills/portable-foundational-skill-pack-loader-v2.mjs";
import { STARCRAFT_TMG_TICKET_18_PORTABLE_STRATEGY_PACK_V2 as packManifest } from
  "../content/skill-generation/ticket-18-portable-strategy-pack-v2.mjs";
import {
  createOfficialArmyBuilderQueryPortV1,
} from "../packages/roster-strategist/army-builder-query-port-v1.mjs";
import {
  createPregameSceneLaboratoryV1,
  verifyPregameLabMathReceiptV1,
  verifyPregameLabMissionScoringAuthorityReceiptV1,
  verifyPregameLabMutationZeroProofV1,
  verifyPregameLabProbabilityReceiptV1,
  verifyPregameLabSameStateABReceiptV1,
  verifyPregameLabScenarioBranchReceiptV1,
  verifyPregameLabSpatialReceiptV1,
  verifyPregameLabThreatExchangeReceiptV1,
  verifyPregameSceneLaboratoryDescriptorV1,
} from "../packages/roster-strategist/pregame-scene-laboratory-v1.mjs";
import {
  createRosterStrategistRuntimeV1,
  createScriptedRosterDeliberationPortV1,
  ROSTER_STRATEGIST_DELIBERATION_SCHEMA,
  ROSTER_STRATEGIST_RUNTIME_VERSION,
  verifyRosterStrategistDescriptorV1,
  verifyRosterStrategistSessionReceiptV1,
} from "../packages/roster-strategist/roster-strategist-runtime-v1.mjs";
import {
  normalizeRosterStrategistPublicOutputV1,
  ROSTER_STRATEGIST_OUTPUT_ALIAS_REGISTRY_V1,
  verifyRosterStrategistOutputAliasRegistryV1,
  verifyRosterStrategistOutputNormalizationReceiptV1,
} from "../packages/roster-strategist/public-output-normalization-v1.mjs";
import {
  ROSTER_STRATEGIST_OUTPUT_CONTRACT_SET_V1,
  rosterStrategistRoundOutputContractV1,
  rosterStrategistRoundOutputContractRefV1,
  verifyRosterStrategistOutputContractSetV1,
} from "../packages/roster-strategist/roster-strategist-output-schemas-v1.mjs";
import {
  assertStarcraftTmgProviderJsonSchemaSubsetV1,
  validateStarcraftTmgProviderJsonSchemaValueV1,
} from "../packages/structured-generation/output-contract-registry-v1.mjs";
import {
  createPresetRosterNoPregamePlanV1,
  createRosterLossResourceBudgetV1,
  createRosterScoreRouteV1,
  parseRosterPlanV1,
  ROSTER_FORMAL_BUDGET_CONTRACT_V1,
  serializeRosterPlanV1,
  verifyRosterPlanRoundTripV1,
} from "../packages/roster-strategist/roster-plan-contracts-v1.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
// Fresh-worktree isolation (same rule as S271): the hash-locked source bytes
// are read-only frozen artifacts living in the integration checkout; pass
// TICKET27_S272_FIXTURE_ROOT explicitly. All outputs stay in this worktree.
const FIXTURE_ROOT = process.env.TICKET27_S272_FIXTURE_ROOT
  ? path.resolve(process.env.TICKET27_S272_FIXTURE_ROOT)
  : ROOT;
const HASH_RX = /^[a-f0-9]{64}$/u;
const checks = { slice269: 0, slice270: 0 };
function check(slice, condition, label) {
  assert(condition, label);
  checks[`slice${slice}`] += 1;
}
function expectFailure(slice, thunk, codePrefix, label) {
  return Promise.resolve()
    .then(thunk)
    .then(
      () => check(slice, false, `${label}: must throw`),
      (error) => {
        check(slice, String(error?.message || "").startsWith(`${codePrefix}`),
          `${label}: expected ${codePrefix}, got ${error?.message}`);
      },
    );
}

// ------------------------------------------- --narrative-recovery-only
// Minimal focused mode for sub-slice 269.17 (the round-10 narrative-capacity
// repair): validates only the three schedule-window field kinds, the general
// narrative-capacity policy and narrative transport into the domain plan
// contracts. It never initializes the battlefield, the Rules-owned menu, the
// strategy pack or any historical round replay, so it runs in constant small
// time; the full gate below is unchanged and keeps every existing check.
if (process.argv.includes("--narrative-recovery-only")) {
  const mini = { checks: 0 };
  const miniCheck = (condition, label) => {
    assert(condition, label);
    mini.checks += 1;
  };
  const miniFoundationSchema = rosterStrategistRoundOutputContractV1(
    "strategy_foundation").providerSchema;
  const miniComparisonSchema = rosterStrategistRoundOutputContractV1(
    "comparison_selection").providerSchema;
  const miniWindowNodes = {
    scoreRouteWindow: miniFoundationSchema.properties.scoreRoute.properties
      .targetVpSchedule.items.properties.window,
    lossBudgetWindow: miniComparisonSchema.properties.lossResourceBudget
      .properties.plannedLossBudget.items.properties.window,
    mathPlannedWindow: miniFoundationSchema.properties.informationNeeds.items
      .properties.toolRequest.properties.inputs.properties.planned.items
      .properties.window,
    mathProjectedWindow: miniFoundationSchema.properties.informationNeeds.items
      .properties.toolRequest.properties.inputs.properties.projected.items
      .properties.window,
  };
  // The three schedule-window field kinds (score route, loss budget and the
  // math planned/projected schedules) carry the transport-level overall
  // safety ceiling, never an arbitrary per-field cap, and publish the
  // display target as a soft-warning policy.
  miniCheck(Object.values(miniWindowNodes).every((node) => (
    node.type === "string" && node.minLength === 1
      && node.maxLength === 65_536
      && String(node.description || "").includes("display target 64")
      && String(node.description || "").includes("soft warning")
      && String(node.description || "").includes(
        "full public text is preserved")
      && String(node.description || "").includes("transport-level"))),
    "all three schedule-window field kinds must carry the transport-level "
      + "overall safety ceiling with the soft-warning display-target policy");
  // The policy is general: every free public narrative field follows it.
  const miniNarrativeNodes = [
    miniFoundationSchema.properties.scoreRoute.properties.routeText,
    miniFoundationSchema.properties.scoreRoute.properties.fallbackRouteText,
    miniFoundationSchema.properties.scoreRouteAuthority.properties
      .authorityText,
    miniFoundationSchema.properties.opponentHypotheses.items.properties
      .hypothesisText,
    miniFoundationSchema.properties.invalidationTriggers.items.properties
      .revisionRequiredText,
    miniFoundationSchema.properties.informationNeeds.items.properties
      .questionText,
    rosterStrategistRoundOutputContractV1("candidate_proposals")
      .providerSchema.properties.proposals.items.properties.rationaleText,
    miniComparisonSchema.properties.componentPurposes.items.properties
      .publicPurposeText,
    miniComparisonSchema.properties.deploymentConcept.properties
      .deploymentConceptText,
    miniComparisonSchema.properties.resourceUtilization.properties
      .retainedResourceJustificationText,
    miniComparisonSchema.properties.publicSummaryText,
    rosterStrategistRoundOutputContractV1("revision").providerSchema
      .properties.publicSummaryText,
  ];
  miniCheck(miniNarrativeNodes.every((node) => (
    node.maxLength === 65_536
      && String(node.description || "").includes("soft warning"))),
    "every free public narrative field must follow the same capacity policy");
  miniCheck(miniComparisonSchema.properties.comparison.properties.basisTexts
    .items.maxLength === 65_536
    && miniFoundationSchema.properties.opponentHypotheses.items.properties
      .expectedCounterTexts.items.maxLength === 65_536,
    "narrative list items must follow the same capacity policy");
  // Identity, enum and legality-adjacent bounds are not loosened.
  miniCheck(isDeepStrictEqual(miniFoundationSchema.properties.scoreRoute
      .properties.routeKind.enum,
      ["mission_marker_control", "attrition", "hybrid", "unknown"])
    && miniFoundationSchema.properties.scoreRoute.properties.scheduleStatus
      .maxLength === 8
    && miniFoundationSchema.properties.opponentHypotheses.items.properties
      .hypothesisId.maxLength === 200
    && miniComparisonSchema.properties.comparison.properties
      .selectedCandidateId.maxLength === 200
    && miniComparisonSchema.properties.componentPurposes.items.properties
      .instanceId.maxLength === 200
    && miniComparisonSchema.properties.deploymentConcept.properties
      .activationOrder.items.properties.phase.enum.length === 3
    && miniComparisonSchema.properties.resourceUtilization.properties
      .retainedResourceJustificationStatus.maxLength === 14
    && miniComparisonSchema.properties.componentPurposes.items
      .additionalProperties === false,
    "identifier, enum, identity and legality bounds must be unchanged");
  // Wire transport: long window labels and long narrative pass; an
  // over-ceiling string still fails the transport bound.
  const miniLongWindow = `round:2-marker-scoring-starts:${"x".repeat(200)}`;
  const miniFoundationValue = {
    schemaVersion: ROSTER_STRATEGIST_DELIBERATION_SCHEMA,
    roundKind: "strategy_foundation",
    scoreRoute: { routeKind: "mission_marker_control",
      routeText: "hold central markers behind a Marine screen",
      scheduleStatus: "declared",
      targetVpSchedule: [
        { window: "round:2", plannedCumulativeVp: 2 },
        { window: miniLongWindow, plannedCumulativeVp: 4 }],
      fallbackRouteText: "attrition through goliath trades" },
    scoreRouteAuthority: { status: "mission_grounded",
      authorityText: "sealed Hold Position mission-scoring authority" },
    opponentHypotheses: [{ hypothesisId: "hyp-1",
      archetypeLabel: "zerg_early_pressure", hypothesisText: "cheap race",
      confidence: "medium", expectedCounterTexts: [], ownCounterResponseIds: [],
      falsificationText: "no cheap runner by round 2" }],
    counterResponses: [],
    invalidationTriggers: [{ triggerId: "trg-1", observationKind: "vp_deficit",
      triggerText: "two VP behind", revisionRequiredText: "re-route" }],
    informationNeeds: [{ needId: "need-1", kind: "math",
      questionText: "schedule arithmetic",
      toolRequest: { branchIdRef: "", attackerUnitId: "", targetUnitId: "",
        seatKey: "", intent: "", subjectUnitIds: [], targetIds: [],
        sampleBudget: 0, mathKind: "vp_schedule_delta", inputs: {
          mineralBudget: 0, mineralSpent: 0, vespeneSpent: 0,
          vespeneLimitNumerator: 0, vespeneLimitDenominator: 0,
          planned: [{ window: miniLongWindow, plannedCumulativeVp: 4 }],
          projected: [{ window: miniLongWindow, cumulativeVp: 3 }],
          values: [] },
        spec: { kind: "", lifecycleSteps: 0, phase: "", activeSideKey: "",
          isolateToPlacedPieces: false, clearTerrain: false, placements: [] },
        followUps: [] } }],
  };
  const miniWire = validateStarcraftTmgProviderJsonSchemaValueV1(
    miniFoundationSchema, miniFoundationValue);
  miniCheck(miniWire.ok === true,
    "long schedule-window narrative must pass the repaired wire schema");
  const miniOverCeiling = JSON.parse(JSON.stringify(miniFoundationValue));
  miniOverCeiling.scoreRoute.targetVpSchedule[1].window =
    `round:2:${"x".repeat(65_537)}`;
  miniCheck(validateStarcraftTmgProviderJsonSchemaValueV1(
      miniFoundationSchema, miniOverCeiling).ok === false,
    "an over-ceiling window must still fail the transport safety bound");
  // Narrative transports losslessly into the domain plan contracts: the
  // domain accepts the long labels and preserves the full public text.
  const miniScoreRoute = createRosterScoreRouteV1({
    routeKind: "mission_marker_control", routeText: "hold central markers",
    scheduleStatus: "declared",
    targetVpSchedule: [
      { window: "round:2", plannedCumulativeVp: 2 },
      { window: miniLongWindow, plannedCumulativeVp: 4 }],
    fallbackRouteText: "attrition through goliath trades" });
  const miniLossBudget = createRosterLossResourceBudgetV1({
    lossBudgetStatus: "declared",
    plannedLossBudget: [{ resourceKind: "supply", window: miniLongWindow,
      plannedMaximumLoss: 4 }],
    mineralSpendIntent: { status: "declared", mineralBudget: 2000,
      plannedMineralSpend: 1870 } });
  miniCheck(miniScoreRoute.targetVpSchedule.some((entry) => (
      entry.window === miniLongWindow))
    && miniLossBudget.plannedLossBudget[0].window === miniLongWindow,
    "the domain plan contracts must accept and preserve the full public "
      + "narrative text");
  // Contract set version and integrity.
  miniCheck(verifyRosterStrategistOutputContractSetV1(
      ROSTER_STRATEGIST_OUTPUT_CONTRACT_SET_V1) === true
    && ROSTER_STRATEGIST_OUTPUT_CONTRACT_SET_V1.version === "1.5.1"
    && ROSTER_STRATEGIST_OUTPUT_CONTRACT_SET_V1.invariants
      .narrativeTransportCeilingIsOverallSafetyBound === true,
    "the contract set must be versioned 1.5.0 with the narrative-capacity "
      + "policy invariants");
  process.stdout.write(`${JSON.stringify({
    schema: "ticket27_slices_269_270_narrative_recovery_report_v1",
    ok: true,
    checks: mini.checks,
    contractSetVersion:
      ROSTER_STRATEGIST_OUTPUT_CONTRACT_SET_V1.version,
    contractSetHash:
      ROSTER_STRATEGIST_OUTPUT_CONTRACT_SET_V1.contractSetHash,
    providerCalls: 0,
    paidCostCny: 0,
    trainingTruth: false,
  }, null, 2)}\n`);
  process.exit(0);
}

// ---------------------------------------- --nesting-reassignment-only
// Minimal focused mode for the round-11 comparison nesting drift
// (selectedCandidateId lifted to the top level while the contracted home
// comparison.selectedCandidateId was absent). Uses the REAL persisted
// sanitized public answer from the round-11 paid call (zero new Provider
// cost) as the red evidence, plus synthetic negative shapes for the
// reassignment rule's fail-closed edges. Never initializes the battlefield,
// the Rules-owned menu, the strategy pack or any historical round replay.
if (process.argv.includes("--nesting-reassignment-only")) {
  const mini = { checks: 0 };
  const miniCheck = (condition, label) => {
    assert(condition, label);
    mini.checks += 1;
  };
  const r11Root = path.join(ROOT,
    "build/ticket-27-slices-269-270-live-roster-plan-v1");
  const r11Outputs = JSON.parse(await readFile(
    path.join(r11Root, "recovery-public-round-outputs.json"), "utf8"));
  const r11Report = JSON.parse(await readFile(
    path.join(r11Root, "recovery-report.json"), "utf8"));
  const comparisonEntry = r11Outputs.publicOutputs.find((entry) => (
    entry.roundKind === "comparison_selection"));
  // Artifact integrity and binding: the real paid answers are intact
  // (sanitized output hashes match the recorded pre-sanitization hashes,
  // nothing was dropped), and the saved failure is the nesting drift.
  miniCheck(r11Report.status === "failed"
    && r11Report.failureCode
      === "ROSTER_STRATEGIST_STRUCTURED_OUTPUT_SCHEMA_INVALID"
    && r11Report.failureDetail === "ROSTER_STRATEGIST_STRUCTURED_OUTPUT_SCHEMA_INVALID:"
      + "$.comparison.selectedCandidateId:required_field_missing,"
      + "$.selectedCandidateId:additional_property_forbidden"
    && comparisonEntry
    && r11Outputs.publicOutputs.length === 3
    && r11Outputs.publicOutputs.every((entry) => (
      entry.droppedForbiddenKeyPaths.length === 0
        && hashStarcraftTmgContract(entry.sanitizedOutput)
          === entry.outputHash)),
    "the persisted round-11 public answers must be intact and bound to the "
      + "saved nesting-drift failure");
  const realComparison = comparisonEntry.sanitizedOutput;
  const comparisonSchema = rosterStrategistRoundOutputContractV1(
    "comparison_selection").providerSchema;
  const reassignmentRequest = {
    roundKind: "comparison_selection",
    schemaVersion: ROSTER_STRATEGIST_DELIBERATION_SCHEMA,
    contractSchema: comparisonSchema,
  };
  // Red evidence with the REAL payload: before the repair this normalization
  // is an identity and the wire check reproduces the saved failure; after
  // the repair the schema-unique reassignment moves the stray field home.
  // Contract set v1.5.0 (Slice 272) added two required budget-floor echo
  // fields the round-11 paid answer predates, so the wire check now passes
  // only when its sole remaining issues are exactly those two absent
  // post-round-11 fields; the reassignment itself is unchanged.
  const normalization = normalizeRosterStrategistPublicOutputV1({
    output: realComparison, request: reassignmentRequest });
  const wire = validateStarcraftTmgProviderJsonSchemaValueV1(
    comparisonSchema, normalization.output);
  const { selectedCandidateId: _moved, ...comparisonRest } =
    normalization.output.comparison;
  const wireIssueSet = wire.ok ? "ok" : wire.issues.map((issue) => (
    `${issue.path}:${issue.code}`)).sort().join(",");
  miniCheck((wire.ok === true || wireIssueSet === [
    "$.resourceUtilization.budgetFloorCandidateAvailable:required_field_missing",
    "$.resourceUtilization.selectedCandidateMeetsBudgetFloor:required_field_missing",
  ].sort().join(","))
    && normalization.receipt.operations.some((operation) => (
      operation.kind === "schema_unique_field_reassignment"
        && operation.path === "$.selectedCandidateId"
        && operation.to === "$.comparison.selectedCandidateId"))
    && normalization.output.comparison.selectedCandidateId
      === realComparison.selectedCandidateId
    && normalization.output.selectedCandidateId === undefined
    && verifyRosterStrategistOutputNormalizationReceiptV1(
      normalization.receipt) === true
    && normalization.receipt.registryVersion === "1.2.0"
    && normalization.receipt.semanticContentModified === false
    && isDeepStrictEqual(comparisonRest, realComparison.comparison)
    && Object.keys(realComparison).every((key) => (
      key === "selectedCandidateId" || key === "comparison"
        || isDeepStrictEqual(
          normalization.output[key], realComparison[key]))),
    "the real round-11 comparison output must be repaired by a schema-unique "
      + "reassignment that moves the value unchanged, keeps every other "
      + "strategy field and records provenance (red: identity normalization "
      + "reproduces the saved failure before the repair)");
  // Conflict: a present contracted target is never overwritten; the stray
  // key stays in place so strict validation fails closed.
  const conflictInput = JSON.parse(JSON.stringify(normalization.output));
  conflictInput.selectedCandidateId = "cand_a_marker_floor_elite_anchor";
  const conflictNormalization = normalizeRosterStrategistPublicOutputV1({
    output: conflictInput, request: reassignmentRequest });
  miniCheck(conflictNormalization.output.comparison.selectedCandidateId
      === realComparison.selectedCandidateId
    && conflictNormalization.output.selectedCandidateId
      === "cand_a_marker_floor_elite_anchor"
    && conflictNormalization.receipt.operations.every((operation) => (
      operation.kind !== "schema_unique_field_reassignment"))
    && validateStarcraftTmgProviderJsonSchemaValueV1(comparisonSchema,
      conflictNormalization.output).ok === false,
    "a present contracted target must never be overwritten and the conflict "
      + "must fail closed");
  // Ambiguous name: `window` names more than one contracted field, so a
  // top-level stray `window` is not uniquely assignable and stays put.
  const ambiguousInput = JSON.parse(JSON.stringify(normalization.output));
  ambiguousInput.window = "round:2";
  const ambiguousNormalization = normalizeRosterStrategistPublicOutputV1({
    output: ambiguousInput, request: reassignmentRequest });
  miniCheck(ambiguousNormalization.output.window === "round:2"
    && ambiguousNormalization.receipt.operations.every((operation) => (
      operation.kind !== "schema_unique_field_reassignment"))
    && validateStarcraftTmgProviderJsonSchemaValueV1(comparisonSchema,
      ambiguousNormalization.output).ok === false,
    "a schema-ambiguous stray field must stay untouched and fail closed");
  // Unknown name: a field the schema does not declare anywhere is never
  // relocated or deleted — it stays so validation fails closed on it.
  const unknownInput = JSON.parse(JSON.stringify(normalization.output));
  unknownInput.unrelatedPublicNote = "not a contracted field";
  const unknownNormalization = normalizeRosterStrategistPublicOutputV1({
    output: unknownInput, request: reassignmentRequest });
  miniCheck(unknownNormalization.output.unrelatedPublicNote
      === "not a contracted field"
    && unknownNormalization.receipt.operations.every((operation) => (
      operation.kind !== "schema_unique_field_reassignment"))
    && validateStarcraftTmgProviderJsonSchemaValueV1(comparisonSchema,
      unknownNormalization.output).ok === false,
    "a field the schema never declares must be preserved in place and fail "
      + "closed (strategy content is never deleted)");
  // Missing parent: the unique home's parent object does not exist, so the
  // boundary never invents structure to receive the stray field.
  const orphanInput = {
    schemaVersion: ROSTER_STRATEGIST_DELIBERATION_SCHEMA,
    roundKind: "comparison_selection",
    selectedCandidateId: "cand_b_hero_raynor_double_elite",
  };
  const orphanNormalization = normalizeRosterStrategistPublicOutputV1({
    output: orphanInput, request: reassignmentRequest });
  miniCheck(orphanNormalization.output.comparison === undefined
    && orphanNormalization.output.selectedCandidateId
      === "cand_b_hero_raynor_double_elite"
    && orphanNormalization.receipt.operations.every((operation) => (
      operation.kind !== "schema_unique_field_reassignment")),
    "a missing contracted parent must never be invented to receive a stray "
      + "field");
  process.stdout.write(`${JSON.stringify({
    schema: "ticket27_slices_269_270_nesting_reassignment_report_v1",
    ok: true,
    checks: mini.checks,
    realArtifactHash: hashStarcraftTmgContract(r11Outputs),
    savedFailureDetail: r11Report.failureDetail,
    registryVersion:
      ROSTER_STRATEGIST_OUTPUT_ALIAS_REGISTRY_V1.version,
    providerCalls: 0,
    paidCostCny: 0,
    trainingTruth: false,
  }, null, 2)}\n`);
  process.exit(0);
}

// ------------------------------------ --s272-redundant-strip-forensics-only
// Minimal focused mode for the Slice 272 failure-forensics contract and the
// registry-1.2.0 redundant-alias strip (the saved fresh-attempt-3 wire
// failure class: $.proposals[0..3].rationaleTextNote:
// additional_property_forbidden). 0 Provider calls; never initializes the
// battlefield, the Rules menu, the strategy pack or any historical replay;
// the full gate below is unchanged and keeps every existing check.
if (process.argv.includes("--s272-redundant-strip-forensics-only")) {
  const mini = { checks: 0 };
  const miniCheck = (condition, label) => {
    assert(condition, label);
    mini.checks += 1;
  };
  const proposalsSchema = rosterStrategistRoundOutputContractV1(
    "candidate_proposals").providerSchema;
  const proposalsRequest = {
    roundKind: "candidate_proposals",
    schemaVersion: ROSTER_STRATEGIST_DELIBERATION_SCHEMA,
    contractSchema: proposalsSchema,
  };
  const miniProposal = (candidateId) => ({
    candidateId,
    tacticalCardRecordKeys: [],
    units: [{ recordKey: "army_units:marine", compositionKind: "small",
      upgrades: [] }],
    rationaleText: `contracted rationale for ${candidateId}`,
  });
  // The exact attempt-3 shape: every proposal carries the contracted
  // rationaleText AND the contract-free rationaleTextNote.
  const attempt3Shape = {
    schemaVersion: ROSTER_STRATEGIST_DELIBERATION_SCHEMA,
    roundKind: "candidate_proposals",
    proposals: [0, 1, 2, 3].map((index) => ({
      ...miniProposal(`cand-${index}`),
      rationaleTextNote: `redundant side note ${index}`,
    })),
  };
  // Fail-first reproduction of the saved paid failure.
  const attempt3Wire = validateStarcraftTmgProviderJsonSchemaValueV1(
    proposalsSchema, attempt3Shape);
  miniCheck(attempt3Wire.ok === false && [0, 1, 2, 3].every((index) => (
    attempt3Wire.issues.some((issue) => (
      issue.path === `$.proposals[${index}].rationaleTextNote`
        && issue.code === "additional_property_forbidden")))),
    "the exact attempt-3 shape must reproduce the wire failure before "
      + "normalization (fail-first, OFFLINE_REPLAY_CLOSES_S272_ATTEMPT3)");
  // Registry 1.2.0 integrity and strip invariants.
  miniCheck(verifyRosterStrategistOutputAliasRegistryV1(
      ROSTER_STRATEGIST_OUTPUT_ALIAS_REGISTRY_V1) === true
    && ROSTER_STRATEGIST_OUTPUT_ALIAS_REGISTRY_V1.version === "1.2.0"
    && ROSTER_STRATEGIST_OUTPUT_ALIAS_REGISTRY_V1.invariants
      .stripsOnlyRegistryAdmittedRedundantAliases === true
    && ROSTER_STRATEGIST_OUTPUT_ALIAS_REGISTRY_V1.invariants
      .stripRequiresCanonicalFieldPresent === true
    && ROSTER_STRATEGIST_OUTPUT_ALIAS_REGISTRY_V1.invariants
      .stripNeverRenamesOrFabricatesWhenCanonicalMissing === true
    && ROSTER_STRATEGIST_OUTPUT_ALIAS_REGISTRY_V1.invariants
      .stripRecordsExplicitReceiptWithStrippedValueHash === true
    && ROSTER_STRATEGIST_OUTPUT_ALIAS_REGISTRY_V1.invariants
      .uncertainOrUnregisteredExtraFieldsIsolatedUntouched === true,
    "registry 1.2.0 must carry the redundant-alias-strip invariants");
  // Canonical present: the redundant note is stripped ONLY with an explicit
  // receipt; the contracted content is untouched and the wire validates.
  const attempt3Normalization = normalizeRosterStrategistPublicOutputV1({
    output: attempt3Shape, request: proposalsRequest });
  const stripOps = attempt3Normalization.receipt.operations.filter((op) => (
    op.kind === "admitted_redundant_alias_strip"));
  miniCheck(validateStarcraftTmgProviderJsonSchemaValueV1(
      proposalsSchema, attempt3Normalization.output).ok === true
    && stripOps.length === 4
    && stripOps.every((op) => op.strippedField === "rationaleTextNote"
      && op.canonicalField === "rationaleText"
      && /^[a-f0-9]{64}$/u.test(String(op.strippedValueHash || "")))
    && attempt3Normalization.output.proposals.every((proposal, index) => (
      proposal.rationaleText === `contracted rationale for cand-${index}`
        && proposal.rationaleTextNote === undefined))
    && attempt3Normalization.receipt.admittedRedundantAliasStripCount === 4
    && attempt3Normalization.receipt.redundantNonContractedFieldsStripped
      === true
    && verifyRosterStrategistOutputNormalizationReceiptV1(
      attempt3Normalization.receipt) === true,
    "canonical present: strip the redundant note only with an explicit "
      + "receipt (value hash recorded, contracted content byte-identical)");
  // Canonical missing: never rename into the empty contracted slot and never
  // fabricate — the shape stays untouched and fails closed (isolation).
  const canonicalMissingShape = {
    ...attempt3Shape,
    proposals: attempt3Shape.proposals.map((proposal) => {
      const { rationaleText: _dropped, ...rest } = proposal;
      return rest;
    }),
  };
  const canonicalMissingNormalization = normalizeRosterStrategistPublicOutputV1(
    { output: canonicalMissingShape, request: proposalsRequest });
  const canonicalMissingWire = validateStarcraftTmgProviderJsonSchemaValueV1(
    proposalsSchema, canonicalMissingNormalization.output);
  miniCheck(canonicalMissingNormalization.output.proposals.every((
      proposal) => proposal.rationaleText === undefined
      && proposal.rationaleTextNote !== undefined)
    && canonicalMissingNormalization.receipt.operations.every((op) => (
      op.kind !== "admitted_redundant_alias_strip"))
    && canonicalMissingWire.ok === false
    && canonicalMissingWire.issues.some((issue) => (
      issue.path === "$.proposals[0].rationaleText"
        && issue.code === "required_field_missing"))
    && verifyRosterStrategistOutputNormalizationReceiptV1(
      canonicalMissingNormalization.receipt) === true,
    "canonical missing: never renamed or fabricated; the shape is isolated "
      + "untouched and fails closed");
  // Unregistered extra field: never stripped even with the canonical present.
  const unregisteredShape = {
    ...attempt3Shape,
    proposals: attempt3Shape.proposals.map((proposal) => ({
      ...proposal, plannerSideNote: "unregistered extra",
    })),
  };
  const unregisteredNormalization = normalizeRosterStrategistPublicOutputV1({
    output: unregisteredShape, request: proposalsRequest });
  miniCheck(unregisteredNormalization.output.proposals.every((proposal) => (
      proposal.plannerSideNote === "unregistered extra"))
    && unregisteredNormalization.receipt.operations.every((op) => (
      op.strippedField !== "plannerSideNote"))
    && validateStarcraftTmgProviderJsonSchemaValueV1(proposalsSchema,
      unregisteredNormalization.output).ok === false,
    "an unregistered extra field is never stripped; it fails closed");
  // Round isolation: the same field name in another round is untouched.
  const wrongRoundNormalization = normalizeRosterStrategistPublicOutputV1({
    output: attempt3Shape,
    request: { ...proposalsRequest, roundKind: "comparison_selection" } });
  miniCheck(wrongRoundNormalization.output.proposals[0].rationaleTextNote
      !== undefined
    && wrongRoundNormalization.receipt.operations.every((op) => (
      op.kind !== "admitted_redundant_alias_strip")),
    "the strip context is bound to candidate_proposals and never leaks");
  // Secure failure-forensics contract (private 0700 dir / 0600 files,
  // byte-exact raw text, FULL untruncated issue paths, credential tripwire
  // quarantine, hashed receipt).
  const forensics = await import(
    "../packages/roster-strategist/roster-strategist-failure-forensics-v1.mjs");
  const forensicsDir = path.join(ROOT,
    "build/ticket-27-slices-269-270-roster-strategy-v1/mini-forensics");
  await rm(forensicsDir, { recursive: true, force: true });
  const manyIssues = Array.from({ length: 12 }, (_, index) => ({
    path: `$.proposals[${index}].rationaleTextNote`,
    code: "additional_property_forbidden" }));
  const rawText = "{\"schemaVersion\":\"…\",\"proposals\":[原文保留,不做修改]}\n"
    + "trailing whitespace kept  ";
  const forensicReceipt = await forensics
    .writeRosterStrategistFailureForensicsV1({
      directory: forensicsDir, sessionId: "mini-session",
      roundKind: "candidate_proposals", roundIndex: 2,
      failureCode: "ROSTER_STRATEGIST_STRUCTURED_OUTPUT_SCHEMA_INVALID",
      validationIssues: manyIssues, rawOutputText: rawText,
      normalizationReceiptHash:
        attempt3Normalization.receipt.receiptHash });
  miniCheck(forensics.verifyRosterStrategistFailureForensicsReceiptV1(
      forensicReceipt) === true
    && forensicReceipt.directoryMode === 0o700
    && forensicReceipt.fileMode === 0o600
    && forensicReceipt.issueCount === 12
    && forensicReceipt.rawTextQuarantined === false,
    "the forensics receipt must verify with 0700/0600 modes and the full "
      + "issue count");
  const persistedForensic = JSON.parse(await readFile(
    path.join(forensicsDir, forensicReceipt.fileName), "utf8"));
  miniCheck(persistedForensic.rawOutputText === rawText
    && persistedForensic.validationIssues.length === 12
    && persistedForensic.validationIssues[11].path
      === "$.proposals[11].rationaleTextNote"
    && persistedForensic.rawTextPolicy === "byte_exact_unmodified",
    "the raw text is persisted byte-exact and the structural error paths "
      + "are never truncated");
  const quarantineReceipt = await forensics
    .writeRosterStrategistFailureForensicsV1({
      directory: forensicsDir, sessionId: "mini-session",
      roundKind: "candidate_proposals", roundIndex: 3,
      failureCode: "ROSTER_STRATEGIST_STRUCTURED_OUTPUT_SCHEMA_INVALID",
      validationIssues: manyIssues,
      rawOutputText: "prefix sk-abcdefghijklmnop suffix" });
  const persistedQuarantine = JSON.parse(await readFile(
    path.join(forensicsDir, quarantineReceipt.fileName), "utf8"));
  miniCheck(quarantineReceipt.rawTextQuarantined === true
    && persistedQuarantine.rawOutputText === null
    && persistedQuarantine.rawTextPolicy
      === "credential_shaped_string_detected_raw_text_not_persisted"
    && !JSON.stringify(persistedQuarantine).includes("sk-abcdefghijklmnop")
    && forensics.verifyRosterStrategistFailureForensicsReceiptV1(
      quarantineReceipt) === true,
    "a credential-shaped string quarantines the artifact to hashes — the "
      + "raw text is never persisted or inline-redacted");
  process.stdout.write(`${JSON.stringify({
    schema: "ticket27_s272_redundant_strip_forensics_report_v1",
    ok: true,
    checks: mini.checks,
    registryVersion: ROSTER_STRATEGIST_OUTPUT_ALIAS_REGISTRY_V1.version,
    savedFailureDetail: "$.proposals[0..3].rationaleTextNote:"
      + "additional_property_forbidden",
    providerCalls: 0,
    paidCostCny: 0,
    trainingTruth: false,
  }, null, 2)}\n`);
  process.exit(0);
}

// ----------------------------------- --s272-budget-floor-feedback-only
// Minimal focused mode for the runtime-1.4.1 typed budget-floor feedback
// iteration (the saved fresh-attempt-4 paid failure class: all Rules-legal
// candidates severely underspent — 1,100/2,000 and 1,190/2,000 minerals —
// while the model believed them near-cap, so the plan honestly closed as
// draft/unmet_severe_underspend) and the runtime-1.4.2 typed rejection-
// detail echo plus comparison required-subfield enumeration (the saved
// fresh-attempt-5 paid failure classes: four slot-overflow "near-cap"
// proposals against bare ARMY_SLOT_CAPACITY_EXCEEDED codes, and a
// comparison output omitting the schema-required selectedCandidateId).
// 0 Provider calls. Uses the real
// Rules-owned menu/port and laboratory (same loaders as the full gate) but
// no battlefield replay; the full gate below is unchanged and keeps every
// existing check. Fail-first: against the pre-1.4.1 runtime the first
// scenario below closes draft after ONE proposals round (no feedback
// iteration is ever requested); against the pre-1.4.2 runtime scenario 4's
// rejection entries carry no rulesErrorDetail key and the comparison
// response-schema node no comparisonRequiredFields.
if (process.argv.includes("--s272-budget-floor-feedback-only")) {
  const mini = { checks: 0 };
  const miniCheck = (condition, label) => {
    assert(condition, label);
    mini.checks += 1;
  };
  const miniSource = await loadOfficialDevelopmentTrancheSourceLockFixtureV1({
    root: FIXTURE_ROOT });
  const miniBundle = createOfficialUnitCompositionUpgradeDataBundleV1({
    dataset: miniSource.dataset });
  const miniPort = createOfficialArmyBuilderQueryPortV1({
    unitCompositionUpgradeDataBundle: miniBundle });
  const miniAuthority = createOfficialStandardRoomInitialStateAuthorityV1({
    dataset: miniSource.dataset, snapshot: miniSource.snapshot,
    serverSeatPlan: [
      { label: "player1", seatKey: "player1", roleMode: "supervisor",
        principalType: "human" },
      { label: "player2", seatKey: "player2", roleMode: "supervisor",
        principalType: "human" }],
    roomId: "ticket27-s272-budget-feedback-mini-room" });
  const miniRulesRuntime = createOfficialCurrentProductMatchRuntimeV1({
    dataset: miniSource.dataset,
    state: structuredClone(miniAuthority.state) });
  const miniMapTopologyHash = hashStarcraftTmgContract({
    widthInches: miniAuthority.state.board.widthInches,
    heightInches: miniAuthority.state.board.heightInches,
    terrain: miniAuthority.state.board.terrain,
    accessPoints: miniAuthority.state.board.accessPoints,
    battlefieldMapManifestHash:
      miniAuthority.compositionEvidence.battlefieldMapManifestHash });
  const miniPack = await loadPortableFoundationalStrategyPackV2({
    root: ROOT, manifest: packManifest });
  const miniLab = createPregameSceneLaboratoryV1({
    laboratoryId: "ticket27-s272-budget-feedback-mini-lab",
    sourceState: miniAuthority.state,
    sourceRoomRef: { roomId: "ticket27-s272-budget-feedback-mini-room",
      stateRevision: 0 },
    rulesRuntime: miniRulesRuntime,
    armyBuilderPort: miniPort,
    matchBinding: miniAuthority.matchBinding });
  const miniStrategist = createRosterStrategistRuntimeV1({
    armyBuilderPort: miniPort, laboratory: miniLab, strategyPack: miniPack });
  const miniRecipe = OFFICIAL_STANDARD_2000_ROOM_RECIPES_V1.player1;
  const miniUnitsFrom = (units) => units.map((unit) => ({
    recordKey: unit.recordKey, compositionKind: unit.compositionKind,
    upgrades: unit.upgradeNames.map((upgradeName) => ({ upgradeName })) }));
  const miniSessionInput = {
    sessionId: "ticket27-s272-budget-feedback-mini",
    sideKey: "player1",
    factionRecordKey: "tactical_cards:terran_armed_forces",
    opponentFactionRecordKey: "tactical_cards:kerrigan_s_swarm",
    engagementScale: "Standard",
    mineralBudget: 2000,
    missionBinding: {
      missionRecordKey:
        miniAuthority.compositionEvidence.selectedMissionRecordKey,
      deploymentRecordKey:
        miniAuthority.compositionEvidence.selectedDeploymentRecordKey,
      mapTopologyHash: miniMapTopologyHash,
    },
    opponentInformationBoundary: "open_roster",
    versionPins: {
      sourceLockHash: miniBundle.sourceLockHash,
      sourceSnapshotHash: miniBundle.sourceSnapshotHash,
      normalizedDatasetHash: miniBundle.normalizedDatasetHash,
      officialRulesVersion: miniBundle.officialRulesVersion,
      officialUnitsVersion: miniBundle.officialUnitsVersion,
      officialCardsVersion: miniBundle.officialCardsVersion,
    },
  };
  const miniFoundation = () => ({
    schemaVersion: ROSTER_STRATEGIST_DELIBERATION_SCHEMA,
    roundKind: "strategy_foundation",
    scoreRoute: {
      routeKind: "mission_marker_control",
      routeText: "hold own-affinity markers from round 2",
      scheduleStatus: "declared",
      targetVpSchedule: [{ window: "round:2", plannedCumulativeVp: 2 }],
      fallbackRouteText: "attrition trades" },
    scoreRouteAuthority: {
      status: "mission_grounded",
      authorityText: "sealed Hold Position mission-scoring authority" },
    opponentHypotheses: [{
      hypothesisId: "hyp-1", archetypeLabel: "zerg_early_pressure",
      hypothesisText: "cheap units race central markers",
      confidence: "medium",
      expectedCounterTexts: ["swarmling marker races"],
      ownCounterResponseIds: ["rsp-1"],
      falsificationText: "no cheap runner deployed by round 2" }],
    counterResponses: [{
      responseId: "rsp-1", triggerText: "early marker pressure",
      responseText: "hold center with Marine blocks",
      linkedHypothesisIds: ["hyp-1"] }],
    invalidationTriggers: [{
      triggerId: "trg-1", observationKind: "vp_deficit",
      triggerText: "two VP behind schedule after round 2",
      revisionRequiredText: "re-route to attrition" }],
    informationNeeds: [{
      needId: "need-budget", kind: "math",
      questionText: "exact budget fit of a 2000-mineral build",
      toolRequest: {
        branchIdRef: "", attackerUnitId: "", targetUnitId: "", seatKey: "",
        intent: "", subjectUnitIds: [], targetIds: [], sampleBudget: 0,
        mathKind: "budget_fit",
        inputs: { mineralBudget: 2000, mineralSpent: 2000, vespeneSpent: 115,
          vespeneLimitNumerator: 1, vespeneLimitDenominator: 10,
          planned: [], projected: [], values: [] },
        spec: { kind: "", lifecycleSteps: 0, phase: "", activeSideKey: "",
          isolateToPlacedPieces: false, clearTerrain: false, placements: [] },
        followUps: [] } }],
  });
  // The exact saved fresh-attempt-4 candidate shapes (public output of the
  // paid run, draft rws-e51c5835): two Rules-legal severe underspends
  // (1,100/2,000 and 1,190/2,000) and one Rules-illegal vespene overflow
  // (ARMY_VESPENE_BUDGET_EXCEEDED, 210 > 200).
  const attempt4Proposals = () => ({
    schemaVersion: ROSTER_STRATEGIST_DELIBERATION_SCHEMA,
    roundKind: "candidate_proposals",
    proposals: [
      { candidateId: "cand-a-marker-anvil",
        tacticalCardRecordKeys: ["tactical_cards:barracks__tech_lab_",
          "tactical_cards:factory", "tactical_cards:armory",
          "tactical_cards:academy", "tactical_cards:supply_depot"],
        units: [
          { recordKey: "army_units:marine", compositionKind: "large",
            upgrades: [{ upgradeName: "Combat Shield" },
              { upgradeName: "Grenades - Frag" },
              { upgradeName: "Slugthrower" }] },
          { recordKey: "army_units:marauder", compositionKind: "large",
            upgrades: [{ upgradeName: "Kinetic Foam" },
              { upgradeName: "Laser Targeting Systems" },
              { upgradeName: "Veteran of Tarsonis" }] },
          { recordKey: "army_units:goliath", compositionKind: "small",
            upgrades: [{ upgradeName: "Ares-Class Targeting System" },
              { upgradeName: "Haywire Missiles" },
              { upgradeName: "Scatter Missiles" }] },
          { recordKey: "army_units:medic", compositionKind: "small",
            upgrades: [{ upgradeName: "Stabilizer Medpacks" },
              { upgradeName: "A-13 Flash Grenade Launcher" }] }],
        rationaleText: "saved attempt-4 candidate A shape; computed mineral "
          + "total 1100/2000 (55%) — severe underspend" },
      { candidateId: "cand-b-marker-hammer",
        tacticalCardRecordKeys: ["tactical_cards:barracks__proxy_",
          "tactical_cards:barracks__tech_lab_", "tactical_cards:factory",
          "tactical_cards:armory", "tactical_cards:academy"],
        units: [
          { recordKey: "army_units:marine", compositionKind: "large",
            upgrades: [{ upgradeName: "Combat Shield" },
              { upgradeName: "Bayonet" },
              { upgradeName: "Grenades - Frag" },
              { upgradeName: "Slugthrower" }] },
          { recordKey: "army_units:marauder", compositionKind: "large",
            upgrades: [{ upgradeName: "Kinetic Foam" },
              { upgradeName: "Laser Targeting Systems" },
              { upgradeName: "Veteran of Tarsonis" }] },
          { recordKey: "army_units:goliath", compositionKind: "small",
            upgrades: [{ upgradeName: "Ares-Class Targeting System" },
              { upgradeName: "Haywire Missiles" },
              { upgradeName: "Scatter Missiles" }] },
          { recordKey: "army_units:medic", compositionKind: "small",
            upgrades: [{ upgradeName: "Advanced Medic Facilities" },
              { upgradeName: "Stabilizer Medpacks" },
              { upgradeName: "A-13 Flash Grenade Launcher" }] }],
        rationaleText: "saved attempt-4 candidate B shape; computed mineral "
          + "total 1190/2000 (59.5%) — severe underspend" },
      { candidateId: "cand-c-marker-command",
        tacticalCardRecordKeys: ["tactical_cards:orbital_command",
          "tactical_cards:barracks__tech_lab_", "tactical_cards:factory",
          "tactical_cards:armory", "tactical_cards:academy",
          "tactical_cards:supply_depot"],
        units: [
          { recordKey: "army_units:marine", compositionKind: "large",
            upgrades: [{ upgradeName: "Combat Shield" },
              { upgradeName: "Grenades - Frag" },
              { upgradeName: "Slugthrower" }, { upgradeName: "AGG-12" }] },
          { recordKey: "army_units:marauder", compositionKind: "large",
            upgrades: [{ upgradeName: "Kinetic Foam" },
              { upgradeName: "Laser Targeting Systems" },
              { upgradeName: "Veteran of Tarsonis" }] },
          { recordKey: "army_units:goliath", compositionKind: "small",
            upgrades: [{ upgradeName: "Ares-Class Targeting System" },
              { upgradeName: "Haywire Missiles" },
              { upgradeName: "Scatter Missiles" }] },
          { recordKey: "army_units:medic", compositionKind: "small",
            upgrades: [{ upgradeName: "Stabilizer Medpacks" },
              { upgradeName: "A-13 Flash Grenade Launcher" }] },
          { recordKey: "army_units:jim_raynor", compositionKind: "small",
            upgrades: [{ upgradeName: "C-14 rifle" }] }],
        rationaleText: "saved attempt-4 candidate C shape; vespene 210 "
          + "exceeds the formal 200 cap — Rules-illegal" }],
  });
  const recoveredProposals = () => ({
    schemaVersion: ROSTER_STRATEGIST_DELIBERATION_SCHEMA,
    roundKind: "candidate_proposals",
    proposals: [
      { candidateId: "cand-full",
        tacticalCardRecordKeys: [...miniRecipe.tacticalCardRecordKeys],
        units: miniUnitsFrom(miniRecipe.units),
        rationaleText: "revised after budget-floor feedback: full marker "
          + "build at exactly 2000 minerals" },
      { candidateId: "cand-cheap-core",
        tacticalCardRecordKeys: [...miniRecipe.tacticalCardRecordKeys],
        units: [{ recordKey: "army_units:marine", compositionKind: "small",
          upgrades: [] }],
        rationaleText: "minimal alternative (160/2000)" }],
  });
  const recoveredComparison = () => ({
    schemaVersion: ROSTER_STRATEGIST_DELIBERATION_SCHEMA,
    roundKind: "comparison_selection",
    comparison: {
      basisTexts: ["Rules legality is mandatory",
        "cand-full meets the formal budget contract at exactly 2000"],
      tradeoffTexts: ["cand-a/cand-b were returned as severe underspends",
        "cand-c is Rules-illegal (vespene cap) and discarded"],
      selectedCandidateId: "cand-full" },
    componentPurposes: [
      { componentKind: "faction_card",
        recordKey: "tactical_cards:terran_armed_forces",
        instanceId: "player1-faction",
        publicPurposeText: "faction anchor", scoringRole: "support" },
      { componentKind: "unit", recordKey: "army_units:marine",
        instanceId: "agent-unit-1",
        publicPurposeText: "central marker holder",
        scoringRole: "primary_scorer" },
      { componentKind: "upgrade", recordKey: "army_units:marine",
        instanceId: "agent-unit-1-upgrade-1",
        publicPurposeText: "first Marine upgrade extends the block",
        scoringRole: "counter" }],
    deploymentConcept: {
      deploymentConceptText: "Marines central, Goliaths flank",
      activationOrderStatus: "declared",
      activationOrder: [
        { ordinal: 1, unitInstanceId: "agent-unit-1", phase: "movement" }],
      reinforcementPolicyText: "reserve units enter round 2 at own edge",
      threatTradeText: "trade Marine models for marker control time",
      objectiveControlText: "hold two central markers through round 4" },
    resourceUtilization: {
      nearCapCandidateAvailable: true,
      selectedCandidateNearCap: true,
      unspentBudgetAcknowledgedLost: true,
      budgetFloorCandidateAvailable: true,
      selectedCandidateMeetsBudgetFloor: true,
      retainedResourceJustificationStatus: "not_applicable",
      retainedResourceJustificationText: "" },
    lossResourceBudget: {
      lossBudgetStatus: "declared",
      plannedLossBudget: [{ resourceKind: "supply", window: "round:2",
        plannedMaximumLoss: 4 }] },
    publicSummaryText: "budget-compliant marker-control roster at 2000/2000",
  });
  const miniMock = (overrides, recorded) => createScriptedRosterDeliberationPortV1({
    modelVersion: "scripted-mock-deepseek-flash-standin-v1",
    promptVersion: "ticket27.roster_strategist.multi_round.v1",
    handler: (request) => {
      recorded?.push(JSON.parse(JSON.stringify(request)));
      if (overrides[request.roundKind]) return overrides[request.roundKind](request);
      if (request.roundKind === "strategy_foundation") return miniFoundation();
      throw new Error(`unexpected round ${request.roundKind}`);
    },
  });
  const feedbackNodeOf = (request) => (request.promptNodes || []).find(
    (node) => node.nodeType === "proposal-feedback");

  // Scenario 1 (the saved attempt-4 class): an all-underspend legal
  // candidate set must trigger ONE typed budget-floor feedback iteration;
  // the revised round then closes active with a met budget contract.
  const scenario1Requests = [];
  let scenario1ProposalsCalls = 0;
  let scenario1 = null;
  let scenario1Error = null;
  try {
    scenario1 = await miniStrategist.planRoster(miniSessionInput, {
      deliberation: miniMock({
        candidate_proposals: () => {
          scenario1ProposalsCalls += 1;
          return scenario1ProposalsCalls === 1
            ? attempt4Proposals() : recoveredProposals();
        },
        comparison_selection: () => recoveredComparison(),
      }, scenario1Requests) });
  } catch (error) {
    scenario1Error = error;
  }
  const scenario1RoundKinds = scenario1Requests.map((entry) => entry.roundKind);
  miniCheck(scenario1Error === null && scenario1ProposalsCalls === 2
    && scenario1RoundKinds.join(">") === "strategy_foundation>"
      + "candidate_proposals>candidate_proposals>comparison_selection",
    "the all-underspend legal candidate set must request exactly ONE "
      + "budget-floor feedback proposals round (fail-first: the pre-1.4.1 "
      + "runtime closes after a single proposals round — got "
      + `${scenario1ProposalsCalls} proposals round(s), error `
      + `${scenario1Error?.message ?? "none"})`);
  const firstFeedback = feedbackNodeOf(scenario1Requests[1]);
  const secondFeedback = feedbackNodeOf(scenario1Requests[2]);
  miniCheck(firstFeedback && Array.isArray(firstFeedback.content.priorRejections)
    && firstFeedback.content.priorRejections.length === 0
    && secondFeedback
    && Array.isArray(secondFeedback.content.priorRejections),
    "the first proposals round carries empty feedback; the second carries "
      + "the typed feedback");
  const budgetEntries = secondFeedback.content.priorRejections.filter(
    (entry) => entry.rejectionKind === "budget_floor_unmet_severe_underspend");
  const vespeneRejection = secondFeedback.content.priorRejections.find(
    (entry) => entry.candidateId === "cand-c-marker-command");
  const budgetByCandidate = new Map(budgetEntries.map((entry) => [
    entry.candidateId, entry]));
  miniCheck(budgetEntries.length === 2
    && budgetByCandidate.get("cand-a-marker-anvil")?.mineralSpent === 1100
    && budgetByCandidate.get("cand-a-marker-anvil")?.mineralBudget === 2000
    && budgetByCandidate.get("cand-a-marker-anvil")?.utilizationBasisPoints
      === 5500
    && budgetByCandidate.get("cand-b-marker-hammer")?.mineralSpent === 1190
    && budgetByCandidate.get("cand-b-marker-hammer")?.utilizationBasisPoints
      === 5950
    && budgetEntries.every((entry) => (
      entry.rulesErrorCode === null && entry.portErrorCode === null
      && entry.utilizationFloorBasisPoints === 9000
      && entry.nearCapExemptionThresholdMinerals === 10
      && entry.unspentResourceDisposition === "lost"
      && typeof entry.guidance === "string" && entry.guidance.length > 0
      && entry.silentRepairAttempted === false))
    && vespeneRejection?.rulesErrorCode === "ARMY_VESPENE_BUDGET_EXCEEDED"
    && vespeneRejection?.rejectionKind === "resource_budget"
    && Object.hasOwn(vespeneRejection, "rulesErrorDetail")
    && Object.hasOwn(vespeneRejection, "portErrorDetail")
    && vespeneRejection.rulesErrorDetail === null
    && vespeneRejection.portErrorDetail === null,
    "the feedback must carry typed Rules-verdict budget numbers for every "
      + "underspent legal candidate (1100/1190 of 2000, floor 9000bp, "
      + "near-cap threshold 10) plus the unchanged vespene rejection — "
      + "never invented or padded content; runtime 1.4.2 rejection entries "
      + "also carry the verbatim (here empty) Rules/port detail fields");
  miniCheck(scenario1.plan.planStatus === "active"
    && scenario1.plan.budgetAcceptance?.status === "met_near_cap_exemption"
    && scenario1.plan.budgetAcceptance?.mineralSpent === 2000
    && scenario1.plan.budgetAcceptance?.mineralBudget === 2000
    && scenario1.plan.rosterCandidate?.legalityStatus === "legal"
    && scenario1.sessionReceipt?.budgetFloorCandidateAvailable === true
    && scenario1.sessionReceipt?.selectedCandidateMeetsFormalBudgetFloor
      === true
    && scenario1.sessionReceipt?.budgetAcceptanceStatus
      === "met_near_cap_exemption"
    && verifyRosterStrategistSessionReceiptV1(scenario1.sessionReceipt)
      === true
    && verifyRosterPlanRoundTripV1(scenario1.plan) === true,
    "after the feedback iteration the revised compliant selection must "
      + "close active with the budget contract met (OFFLINE_REPLAY_CLOSES_"
      + "S272_ATTEMPT4_UNDERSPEND_CLASS)");

  // Scenario 2 (bounded fail-closed): a persistently underspending
  // deliberation exhausts the single feedback iteration and still closes
  // draft — never active, and never a third proposals round.
  const scenario2Requests = [];
  const scenario2Comparison = () => {
    const base = recoveredComparison();
    return { ...base,
      comparison: { ...base.comparison,
        selectedCandidateId: "cand-b-marker-hammer" },
      resourceUtilization: { ...base.resourceUtilization,
        nearCapCandidateAvailable: false,
        selectedCandidateNearCap: false,
        budgetFloorCandidateAvailable: false,
        selectedCandidateMeetsBudgetFloor: false } };
  };
  const scenario2 = await miniStrategist.planRoster(
    { ...miniSessionInput, sessionId: "ticket27-s272-budget-feedback-mini-2" },
    { deliberation: miniMock({
      candidate_proposals: () => attempt4Proposals(),
      comparison_selection: scenario2Comparison,
    }, scenario2Requests) });
  miniCheck(scenario2Requests.map((entry) => entry.roundKind).join(">")
      === "strategy_foundation>candidate_proposals>candidate_proposals>"
        + "comparison_selection"
    && scenario2.plan.planStatus === "draft"
    && scenario2.plan.budgetAcceptance?.status === "unmet_severe_underspend"
    && scenario2.plan.budgetAcceptance?.mineralSpent === 1190
    && scenario2.sessionReceipt?.budgetFloorCandidateAvailable === false
    && verifyRosterStrategistSessionReceiptV1(scenario2.sessionReceipt)
      === true
    && verifyRosterPlanRoundTripV1(scenario2.plan) === true,
    "a persistently underspending deliberation gets exactly one feedback "
      + "iteration and still closes draft — bounded and fail-closed");

  // Scenario 3 (no regression): a compliant first proposals round never
  // triggers the feedback iteration — the round sequence is unchanged.
  const scenario3Requests = [];
  const scenario3 = await miniStrategist.planRoster(
    { ...miniSessionInput, sessionId: "ticket27-s272-budget-feedback-mini-3" },
    { deliberation: miniMock({
      candidate_proposals: () => recoveredProposals(),
      comparison_selection: () => recoveredComparison(),
    }, scenario3Requests) });
  miniCheck(scenario3Requests.map((entry) => entry.roundKind).join(">")
      === "strategy_foundation>candidate_proposals>comparison_selection"
    && scenario3.plan.planStatus === "active"
    && scenario3.plan.budgetAcceptance?.status === "met_near_cap_exemption"
    && feedbackNodeOf(scenario3Requests[2]) === undefined
    && verifyRosterPlanRoundTripV1(scenario3.plan) === true,
    "a compliant first proposals round keeps the exact three-round sequence "
      + "with no feedback iteration");
  miniCheck(miniStrategist.runtimeDescriptor().formalBudgetAcceptanceContract
      ?.severeUnderspendProposalsReturnedWithTypedBudgetFloorFeedback === true,
    "the descriptor must publish the typed budget-floor feedback capability");
  miniCheck(miniStrategist.runtimeDescriptor().typedProposalFeedbackContract
      ?.rulesRejectionDetailEchoedVerbatim === true
    && miniStrategist.runtimeDescriptor().typedProposalFeedbackContract
      ?.slotCapacityRejectionNamesOverflowingSlotKind === true
    && miniStrategist.runtimeDescriptor().typedProposalFeedbackContract
      ?.comparisonRequiredSubfieldsEnumeratedInResponseSchemaNode === true,
    "the descriptor must publish the runtime-1.4.2 typed rejection-detail "
      + "echo and comparison required-subfield enumeration capabilities");

  // Scenario 4 (the saved fresh-attempt-5 classes): a slot-capacity Rules
  // rejection must echo the receipt's verbatim rulesErrorDetail naming the
  // overflowing slot kind (the paid attempt proposed four slot-overflow
  // "near-cap" candidates against bare ARMY_SLOT_CAPACITY_EXCEEDED codes),
  // and the comparison round's sealed response-schema node must enumerate
  // the required comparison subfields (the paid attempt omitted the
  // schema-required selectedCandidateId). Fail-first: the pre-1.4.2
  // runtime's rejection entries carry no rulesErrorDetail key and the
  // comparison response-schema node no comparisonRequiredFields.
  const slotOverflowProposals = () => {
    const base = attempt4Proposals();
    const goliath = { recordKey: "army_units:goliath",
      compositionKind: "small",
      upgrades: [{ upgradeName: "Ares-Class Targeting System" },
        { upgradeName: "Haywire Missiles" },
        { upgradeName: "Scatter Missiles" }] };
    base.proposals.push({
      candidateId: "cand-d-slot-overflow",
      tacticalCardRecordKeys: ["tactical_cards:barracks__tech_lab_",
        "tactical_cards:factory", "tactical_cards:armory",
        "tactical_cards:academy", "tactical_cards:supply_depot"],
      units: [goliath, goliath, goliath, goliath].map((unit) => ({
        recordKey: unit.recordKey, compositionKind: unit.compositionKind,
        upgrades: unit.upgrades.map((upgrade) => ({ ...upgrade })) })),
      rationaleText: "saved attempt-5 slot-overflow shape: four small "
        + "Goliaths occupy 8 Elite slots against a 6-slot capacity "
        + "(probe-verified) — Rules-illegal ARMY_SLOT_CAPACITY_EXCEEDED" });
    return base;
  };
  const scenario4Requests = [];
  const scenario4 = await miniStrategist.planRoster(
    { ...miniSessionInput, sessionId: "ticket27-s272-budget-feedback-mini-4" },
    { deliberation: miniMock({
      candidate_proposals: (() => {
        let calls = 0;
        return () => {
          calls += 1;
          return calls === 1 ? slotOverflowProposals() : recoveredProposals();
        };
      })(),
      comparison_selection: () => recoveredComparison(),
    }, scenario4Requests) });
  const scenario4RoundKinds = scenario4Requests.map((entry) => entry.roundKind);
  const scenario4Feedback = feedbackNodeOf(scenario4Requests[2]);
  const slotRejection = scenario4Feedback?.content.priorRejections.find(
    (entry) => entry.candidateId === "cand-d-slot-overflow");
  miniCheck(scenario4RoundKinds.join(">") === "strategy_foundation>"
      + "candidate_proposals>candidate_proposals>comparison_selection"
    && slotRejection?.rulesErrorCode === "ARMY_SLOT_CAPACITY_EXCEEDED"
    && slotRejection?.rejectionKind === "army_slot_capacity"
    && slotRejection?.rulesErrorDetail === "Elite"
    && slotRejection?.portErrorCode === null
    && slotRejection?.portErrorDetail === null
    && typeof slotRejection?.guidance === "string"
    && slotRejection.guidance.includes("rulesErrorDetail")
    && slotRejection?.silentRepairAttempted === false
    && scenario4.plan.planStatus === "active"
    && verifyRosterPlanRoundTripV1(scenario4.plan) === true,
    "the slot-capacity rejection feedback must echo the verbatim Rules "
      + "detail naming the overflowing Elite slot kind (fail-first: "
      + "pre-1.4.2 entries carry no rulesErrorDetail key — got "
      + `${JSON.stringify(slotRejection ?? null)})`);
  const comparisonSchemaNode = (scenario4Requests[3].promptNodes || []).find(
    (node) => node.nodeType === "response-schema");
  miniCheck(comparisonSchemaNode
    && JSON.stringify(comparisonSchemaNode.content.comparisonRequiredFields)
      === JSON.stringify(["basisTexts", "tradeoffTexts",
        "selectedCandidateId"])
    && typeof comparisonSchemaNode.content.selectedCandidateIdRule === "string"
    && comparisonSchemaNode.content.selectedCandidateIdRule
      .includes("required")
    && scenario4Requests[3].userMessage.includes(
      "comparison.selectedCandidateId is REQUIRED"),
    "the comparison round must enumerate the required comparison subfields "
      + "and the selectedCandidateId copy rule in the sealed "
      + "response-schema node and the user message (fail-first: pre-1.4.2 "
      + "nodes carry neither)");

  // Scenario 5 (the persistent-underspend class closing attempts 4 and 5,
  // runtime pre-1.4.3 red): when every proposals round stays severely
  // underspent, the pre-integration runtime closes draft at 1,190/2,000 even
  // though one bounded Rules-backed budget-branch query (Codex 411a349,
  // cherry-picked) seeded from the best legal candidate finds 24/24
  // Rules-legal branches, five of them meeting the formal floor with a best
  // of 1,840/2,000 (offline probe s272-branch-query-probe-v1.mjs). The
  // branch candidates must join the evaluated set with full Rules/spend/
  // mutation/provenance receipts; the Agent (this branch-aware scripted
  // stand-in, reading only the sealed evaluated-candidates node exactly as
  // the live model would) selects the best compliant branch; the host never
  // ranks. The 2,000-point target is pursued, not replaced by the 90%
  // floor: the receipt reports the checked range, truncation and best legal
  // spend, and never claims exact-budget impossibility.
  const branchAwareComparison = (request) => {
    const node = (request.promptNodes || []).find((entry) => (
      entry.nodeType === "evaluated-candidates"));
    const candidates = node?.content.candidates || [];
    const legal = candidates.filter((entry) => (
      entry.legalityStatus === "legal"));
    const compliant = legal.filter((entry) => (
      entry.meetsFormalBudgetFloor === true));
    const branchCompliant = compliant.filter((entry) => entry.budgetBranch);
    const pool = branchCompliant.length > 0 ? branchCompliant : compliant;
    const chosen = (pool.length > 0 ? pool : legal).slice().sort(
      (left, right) => right.mineralSpent - left.mineralSpent)[0];
    const nearCapAvailable = legal.some((entry) => entry.nearCap === true);
    const justificationNeeded = nearCapAvailable && chosen.nearCap !== true;
    const firstUnit = chosen.units[0];
    const purposes = [
      { componentKind: "faction_card",
        recordKey: "tactical_cards:terran_armed_forces",
        instanceId: "player1-faction",
        publicPurposeText: "faction anchor", scoringRole: "support" },
      { componentKind: "unit", recordKey: firstUnit.recordKey,
        instanceId: firstUnit.unitInstanceId,
        publicPurposeText: "lead marker holder",
        scoringRole: "primary_scorer" }];
    if (firstUnit.upgrades.length > 0) {
      purposes.push({ componentKind: "upgrade",
        recordKey: firstUnit.recordKey,
        instanceId: `${firstUnit.unitInstanceId}-upgrade-1`,
        publicPurposeText: "first upgrade extends the block",
        scoringRole: "counter" });
    }
    return {
      schemaVersion: ROSTER_STRATEGIST_DELIBERATION_SCHEMA,
      roundKind: "comparison_selection",
      comparison: {
        basisTexts: ["Rules legality is mandatory",
          "the chosen candidate is the highest-spend Rules-legal compliant "
            + "option offered by the sealed evaluated-candidates node"],
        tradeoffTexts: ["persistent model underspends are superseded only "
          + "by Rules-verdict branch receipts, never by host preference"],
        selectedCandidateId: chosen.candidateId },
      componentPurposes: purposes,
      deploymentConcept: {
        deploymentConceptText: "Marines central, Goliaths flank",
        activationOrderStatus: "declared",
        activationOrder: [{ ordinal: 1,
          unitInstanceId: firstUnit.unitInstanceId, phase: "movement" }],
        reinforcementPolicyText: "reserve units enter round 2 at own edge",
        threatTradeText: "trade Marine models for marker control time",
        objectiveControlText: "hold two central markers through round 4" },
      resourceUtilization: {
        nearCapCandidateAvailable: nearCapAvailable,
        selectedCandidateNearCap: chosen.nearCap === true,
        unspentBudgetAcknowledgedLost: true,
        budgetFloorCandidateAvailable: compliant.length > 0,
        selectedCandidateMeetsBudgetFloor:
          chosen.meetsFormalBudgetFloor === true,
        retainedResourceJustificationStatus: justificationNeeded
          ? "declared" : "not_applicable",
        retainedResourceJustificationText: justificationNeeded
          ? "declined the near-cap option because the sealed branch "
            + "candidate is the compliant highest-utilization legal build "
            + "with the documented mutation provenance"
          : "" },
      lossResourceBudget: {
        lossBudgetStatus: "declared",
        plannedLossBudget: [{ resourceKind: "supply", window: "round:2",
          plannedMaximumLoss: 4 }] },
      publicSummaryText: "selected the best Rules-legal budget-branch "
        + "candidate offered with full verdict and mutation provenance",
    };
  };
  const scenario5Requests = [];
  const scenario5 = await miniStrategist.planRoster(
    { ...miniSessionInput, sessionId: "ticket27-s272-budget-feedback-mini-5" },
    { deliberation: miniMock({
      candidate_proposals: () => attempt4Proposals(),
      comparison_selection: branchAwareComparison,
    }, scenario5Requests) });
  const scenario5Query = scenario5.sessionReceipt?.budgetBranchQuery;
  miniCheck(scenario5Requests.map((entry) => entry.roundKind).join(">")
      === "strategy_foundation>candidate_proposals>candidate_proposals>"
        + "comparison_selection"
    && scenario5.plan.planStatus === "active"
    && scenario5.plan.budgetAcceptance?.status === "met"
    && scenario5.plan.budgetAcceptance?.mineralSpent === 1840
    && scenario5.plan.rosterCandidate?.candidateId
      .startsWith("budget-branch-")
    && scenario5.plan.rosterCandidate?.legalityStatus === "legal"
    && verifyRosterPlanRoundTripV1(scenario5.plan) === true,
    "the persistent-underspend session must close active on a Rules-legal "
      + "budget-branch candidate at the probe-verified best 1,840/2,000 "
      + "(fail-first: the pre-1.4.3 runtime has no branch query and closes "
      + "draft at 1,190/2,000 — got status "
      + `${scenario5.plan.planStatus} at `
      + `${scenario5.plan.budgetAcceptance?.mineralSpent})`);
  miniCheck(scenario5Query
    && scenario5Query.present === true
    && scenario5Query.sourceCandidateId === "cand-b-marker-hammer"
    && scenario5Query.sourceMineralSpent === 1190
    && scenario5Query.evaluatedMutationCount === 24
    && scenario5Query.branchesReturned === 24
    && scenario5Query.bestLegalMineralSpent === 1840
    && scenario5Query.exactBudgetBranchFound === false
    && scenario5Query.exactBudgetImpossibilityClaimed === false
    && scenario5Query.truncated === true
    && scenario5Query.strategyRankingPerformed === false
    && scenario5Query.hostBranchRankingPerformed === false
    && scenario5Query.providerCalls === 0
    && /^[a-f0-9]{64}$/u.test(String(scenario5Query.receiptHash || ""))
    && verifyRosterStrategistSessionReceiptV1(scenario5.sessionReceipt)
      === true,
    "the session receipt must honestly bind the checked branch range "
      + "(24 evaluated, 24 Rules-legal, truncated), the best legal spend "
      + "1,840 toward the 2,000 target, no exact-budget-impossibility "
      + "claim and no host ranking (fail-first: pre-1.4.3 receipts carry "
      + `no budgetBranchQuery — got ${JSON.stringify(scenario5Query ?? null)})`);
  process.stdout.write(`${JSON.stringify({
    schema: "ticket27_s272_budget_floor_feedback_report_v1",
    ok: true,
    checks: mini.checks,
    runtimeVersion: ROSTER_STRATEGIST_RUNTIME_VERSION,
    savedFailureClass: "fresh-attempt-4: legal candidates 1100/2000 and "
      + "1190/2000 (utilization 55%/59.5%, floor 90%) closed draft/"
      + "unmet_severe_underspend; fresh-attempt-5: four slot-overflow "
      + "near-cap proposals against bare ARMY_SLOT_CAPACITY_EXCEEDED codes "
      + "and a comparison output omitting the required "
      + "selectedCandidateId",
    providerCalls: 0,
    paidCostCny: 0,
    trainingTruth: false,
  }, null, 2)}\n`);
  process.exit(0);
}

// ------------------------------------------------------------ infra

const source = await loadOfficialDevelopmentTrancheSourceLockFixtureV1({
  root: FIXTURE_ROOT });
const bundle = createOfficialUnitCompositionUpgradeDataBundleV1({
  dataset: source.dataset });
check(270, Object.isFrozen(bundle), "official data bundle must be deep-frozen");
const bundleHashBefore = bundle.bundleHash;
const port = createOfficialArmyBuilderQueryPortV1({
  unitCompositionUpgradeDataBundle: bundle });
const seatPlan = [
  { label: "player1", seatKey: "player1", roleMode: "supervisor",
    principalType: "human" },
  { label: "player2", seatKey: "player2", roleMode: "supervisor",
    principalType: "human" },
];
const authority = createOfficialStandardRoomInitialStateAuthorityV1({
  dataset: source.dataset, snapshot: source.snapshot,
  serverSeatPlan: seatPlan, roomId: "ticket27-slices-269-270-lab-room" });
const rulesRuntime = createOfficialCurrentProductMatchRuntimeV1({
  dataset: source.dataset, state: structuredClone(authority.state) });
const mapTopologyHash = hashStarcraftTmgContract({
  widthInches: authority.state.board.widthInches,
  heightInches: authority.state.board.heightInches,
  terrain: authority.state.board.terrain,
  accessPoints: authority.state.board.accessPoints,
  battlefieldMapManifestHash:
    authority.compositionEvidence.battlefieldMapManifestHash,
});
const missionBinding = {
  missionRecordKey: authority.compositionEvidence.selectedMissionRecordKey,
  deploymentRecordKey: authority.compositionEvidence.selectedDeploymentRecordKey,
  mapTopologyHash,
};
const versionPins = {
  sourceLockHash: bundle.sourceLockHash,
  sourceSnapshotHash: bundle.sourceSnapshotHash,
  normalizedDatasetHash: bundle.normalizedDatasetHash,
  officialRulesVersion: bundle.officialRulesVersion,
  officialUnitsVersion: bundle.officialUnitsVersion,
  officialCardsVersion: bundle.officialCardsVersion,
};
const pack = await loadPortableFoundationalStrategyPackV2({
  root: ROOT, manifest: packManifest });
check(269, pack.foundational.entries.length === 11
  && pack.manifest.buildPathDependencies === false,
  "portable strategy pack must load from committed content only");

function createLab(id) {
  return createPregameSceneLaboratoryV1({
    laboratoryId: id,
    sourceState: authority.state,
    sourceRoomRef: { roomId: "ticket27-slices-269-270-lab-room", stateRevision: 0 },
    rulesRuntime,
    armyBuilderPort: port,
    matchBinding: authority.matchBinding,
  });
}

// ------------------------------------------------------------ Slice 270

const lab = createLab("ticket27-s269-270-lab");
const labDescriptor = lab.labDescriptor();
check(270, verifyPregameSceneLaboratoryDescriptorV1(labDescriptor) === true
  && labDescriptor.mutatesRoomState === false
  && labDescriptor.mutatesBuilderState === false
  && labDescriptor.resultsBoundToSourceState === true
  && labDescriptor.hostPreferenceWeightsApplied === false,
  "laboratory descriptor must prove read-only source-bound operation");
check(270, labDescriptor.sourceStateHash
    === hashStarcraftTmgContract(authority.state)
  && labDescriptor.builderBundleHash === bundle.bundleHash,
  "laboratory must bind the exact source Room state and Builder bundle");

// Unknown-not-zero on the reserve source state.
const spatialUnknown = lab.querySpatial({ queryId: "sq-source", seatKey: "player1" });
check(270, verifyPregameLabSpatialReceiptV1(spatialUnknown) === true
  && spatialUnknown.resultStatus === "unknown"
  && spatialUnknown.unknownReason === "no_active_relationships_in_base_state"
  && spatialUnknown.relationships.length === 0
  && spatialUnknown.baseStateHash === labDescriptor.sourceStateHash,
  "reserve source state must yield unknown spatial result, never zeroed distances");
const probabilityUnknown = lab.queryProbability({
  queryId: "pq-source-unknown", attackerUnitId: "player1-marine-1",
  targetUnitId: "player2-corpser" });
check(270, verifyPregameLabProbabilityReceiptV1(probabilityUnknown) === true
  && probabilityUnknown.resultStatus === "unknown"
  && probabilityUnknown.estimate === null
  && probabilityUnknown.unknownNotZero === true,
  "undeployed attacker must yield unknown probability with no fabricated estimate");
await expectFailure(270, () => lab.querySpatial({
  queryId: "sq-bad-branch", seatKey: "player1",
  base: { kind: "branch", branchStateHash: hashStarcraftTmgContract("absent") } }),
  "PREGAME_LAB_BRANCH_UNKNOWN", "query against an unregistered branch");

// Bounded scenario branches A/B from the same source state.
const branchA = lab.runScenarioBranch({ branchId: "branch-a", spec: {
  kind: "hypothetical_geometry", phase: "assault", activeSideKey: "player1",
  isolateToPlacedPieces: true, clearTerrain: true,
  placements: [
    { pieceId: "player1-marine-1", xInches: 27, yInches: 10 },
    { pieceId: "player2-corpser", xInches: 27, yInches: 16 },
  ] } });
const branchB = lab.runScenarioBranch({ branchId: "branch-b", spec: {
  kind: "hypothetical_geometry", phase: "assault", activeSideKey: "player1",
  isolateToPlacedPieces: true, clearTerrain: true,
  placements: [
    { pieceId: "player1-marine-1", xInches: 27, yInches: 10 },
    { pieceId: "player2-corpser", xInches: 27, yInches: 30 },
  ] } });
for (const [branch, label] of [[branchA, "A"], [branchB, "B"]]) {
  check(270, verifyPregameLabScenarioBranchReceiptV1(branch) === true
    && branch.parentStateHash === labDescriptor.sourceStateHash
    && branch.baseStateHash === labDescriptor.sourceStateHash
    && branch.advisoryOnly === true
    && branch.authorityClaim
      === "advisory_hypothetical_geometry_not_rules_legality",
    `branch ${label} must be hash-bound to the source state and advisory-typed`);
}
check(270, branchA.branchStateHash !== branchB.branchStateHash
  && branchA.branchStateHash !== labDescriptor.sourceStateHash,
  "A/B branches must diverge from each other and from the source state");

const spatialA = lab.querySpatial({
  queryId: "sq-branch-a", base: { kind: "branch", branchStateHash: branchA.branchStateHash },
  seatKey: "player1", intent: "threat_scan" });
const spatialB = lab.querySpatial({
  queryId: "sq-branch-b", base: { kind: "branch", branchStateHash: branchB.branchStateHash },
  seatKey: "player1", intent: "threat_scan" });
check(270, verifyPregameLabSpatialReceiptV1(spatialA) === true
  && spatialA.resultStatus === "ok" && spatialA.relationshipCount > 0,
  "branch A spatial query must return exact relationships");
const edgeA = spatialA.relationships.find((entry) => (
  entry.fromUnitId === "player1-marine-1"
    && entry.toUnitId === "player2-corpser"));
const edgeB = spatialB.relationships.find((entry) => (
  entry.fromUnitId === "player1-marine-1"
    && entry.toUnitId === "player2-corpser"));
check(270, Number.isFinite(edgeA?.nearestPhysicalEdges?.distanceMilliInches)
  && Number.isFinite(edgeB?.nearestPhysicalEdges?.distanceMilliInches)
  && edgeB.nearestPhysicalEdges.distanceMilliInches
    > edgeA.nearestPhysicalEdges.distanceMilliInches
  && edgeA.nearestPhysicalEdges.precision === "exact_physical_footprints",
  "A/B same-source branches must yield exact divergent geometry");

const probabilityA = lab.queryProbability({
  queryId: "pq-branch-a",
  base: { kind: "branch", branchStateHash: branchA.branchStateHash },
  attackerUnitId: "player1-marine-1", targetUnitId: "player2-corpser",
  sampleBudget: 36 });
check(270, verifyPregameLabProbabilityReceiptV1(probabilityA) === true
  && probabilityA.resultStatus === "ok"
  && HASH_RX.test(probabilityA.estimate.estimateHash)
  && probabilityA.estimate.rulesMechanicsPerOutcome === "exact"
  && Number(probabilityA.estimate.expectedDamage) > 0
  && probabilityA.estimate.chanceCount >= 1,
  "branch A probability must carry a Rules-mechanics estimate receipt");

const threatExchangeA = lab.queryThreatExchange({
  queryId: "tq-branch-a",
  base: { kind: "branch", branchStateHash: branchA.branchStateHash },
  seatKey: "player1", sampleBudget: 36,
  subjectUnitIds: ["player1-marine-1"], targetIds: ["player2-corpser"] });
check(270, verifyPregameLabThreatExchangeReceiptV1(threatExchangeA) === true
  && threatExchangeA.resultStatus === "ok"
  && threatExchangeA.exchange.unknownValuesNeverPromotedToZero === true
  && threatExchangeA.exchange.alternatives.some((entry) => (
    entry.kind === "attack" && entry.status === "current_attack_estimated"
      && entry.mayBeRankedAsKnownValue === true))
  && threatExchangeA.exchange.alternatives.every((entry) => (
    entry.expectedDamageReceived === null)),
  "threat exchange must estimate own attack while keeping return fire unknown");

const mathFit = lab.queryMath({ queryId: "mq-budget", mathKind: "budget_fit",
  inputs: { mineralBudget: 2000, mineralSpent: 1870, vespeneSpent: 115,
    vespeneLimitNumerator: 1, vespeneLimitDenominator: 10 } });
check(270, verifyPregameLabMathReceiptV1(mathFit) === true
  && mathFit.result.mineralRemaining === 130
  && mathFit.result.mineralWithinBudget === true
  && mathFit.result.vespeneWithinLimit === true
  && mathFit.result.exactIntegerArithmetic === true,
  "budget-fit math must be exact integer arithmetic");
const mathVp = lab.queryMath({ queryId: "mq-vp", mathKind: "vp_schedule_delta",
  inputs: { planned: [{ window: "round:2", plannedCumulativeVp: 2 }],
    projected: [] } });
check(270, mathVp.result.deltas[0].projectionStatus === "unknown"
  && mathVp.result.deltas[0].deltaVp === null,
  "missing VP projection must stay unknown, never zero");

// Authoritative mission task/scoring data (sub-slice 269.13): the
// laboratory projects the Rules-owned Hold Position scoring profile and the
// mission marker affinity placement out of the frozen source Room state,
// re-verified through the profile's own authoritative verifier; a missing
// authority stays unknown and names the missing authority.
const missionAuthority = lab.missionScoringAuthority();
check(270, verifyPregameLabMissionScoringAuthorityReceiptV1(
    missionAuthority) === true
  && missionAuthority.resultStatus === "derivable"
  && missionAuthority.baseStateHash === labDescriptor.sourceStateHash
  && missionAuthority.missionScoringProfile.recordKey
    === "faction_cards:mission_hold_position"
  && missionAuthority.missionScoringProfile.gameLengthRounds === 5
  && missionAuthority.missionScoringProfile.markerScoringStartsRound === 2
  && missionAuthority.missionScoringProfile.neutralOrOwnAffinityMarkerVp === 1
  && missionAuthority.missionScoringProfile.opponentAffinityMarkerVp === 2
  && missionAuthority.missionScoringProfile.destroyedEnemySupplyVpPerSupply
    === 1
  && missionAuthority.missionScoringProfile.specialLeadWinThreshold === 10
  && missionAuthority.missionScoringProfile.extraSupplyPerRound === 2
  && missionAuthority.missionScoringProfile.sourceText.scoringConditions
    .includes("Gain 1 VP")
  && missionAuthority.markerAffinity.status === "derivable"
  && isDeepStrictEqual(missionAuthority.markerAffinity.markers,
    authority.state.officialMissionMarkerPlacement.missionMarkers
      .map((marker) => ({
        number: marker.number,
        affinityPlayerId: marker.affinityPlayerId ?? null }))),
  "the laboratory must publish the authoritative mission task/scoring data "
    + "and marker affinity hash-bound to the frozen source state");
const profilelessState = structuredClone(authority.state);
delete profilelessState.officialGameplayDataBundle;
const profilelessLab = createPregameSceneLaboratoryV1({
  laboratoryId: "ticket27-s269-270-lab-no-authority",
  sourceState: profilelessState,
  sourceRoomRef: { roomId: "ticket27-slices-269-270-lab-room",
    stateRevision: 0 },
  rulesRuntime,
  armyBuilderPort: port,
  matchBinding: authority.matchBinding,
});
const missionAuthorityUnknown = profilelessLab.missionScoringAuthority();
check(270, verifyPregameLabMissionScoringAuthorityReceiptV1(
    missionAuthorityUnknown) === true
  && missionAuthorityUnknown.resultStatus === "unknown"
  && missionAuthorityUnknown.missionScoringProfile === null
  && String(missionAuthorityUnknown.unknownReason)
    .startsWith("missing_authority:official_mission_scoring_profile"),
  "a missing scoring authority must stay unknown and identify the missing "
    + "authority");

// Same-state A/B candidate comparison through the Rules-owned port.
const recipe = OFFICIAL_STANDARD_2000_ROOM_RECIPES_V1.player1;
const candidateInputFromRecipe = (mutate = null) => {
  const candidate = {
    sideKey: "player1", scaleId: "Standard", mineralBudget: 2000,
    factionRecordKey: recipe.factionRecordKey,
    tacticalCardRecordKeys: [...recipe.tacticalCardRecordKeys],
    units: recipe.units.map((unit) => ({
      unitInstanceId: unit.unitInstanceId, recordKey: unit.recordKey,
      compositionKind: unit.compositionKind,
      upgrades: unit.upgradeNames.map((upgradeName) => ({ upgradeName })),
    })),
  };
  if (mutate) mutate(candidate);
  return candidate;
};
const abReceipt = lab.compareCandidatesSameState({ comparisonId: "ab-preset",
  candidates: [
    { candidateRef: "full", candidateInput: candidateInputFromRecipe() },
    { candidateRef: "lean", candidateInput: candidateInputFromRecipe(
      (candidate) => {
        candidate.units[0].upgrades = candidate.units[0].upgrades.slice(0, 1);
      }) },
  ] });
check(270, verifyPregameLabSameStateABReceiptV1(abReceipt) === true
  && abReceipt.sameSourceStateHash === labDescriptor.sourceStateHash
  && abReceipt.sameBuilderBundleHash === bundle.bundleHash
  && abReceipt.candidates.every((entry) => entry.legalityStatus === "legal")
  && abReceipt.candidates[0].mineralSpent === 2000
  && abReceipt.candidates[1].mineralSpent < 2000
  && abReceipt.ranking === null,
  "same-state A/B comparison must bind both candidates to one source/builder "
    + "state and never rank them");

const mutationProof = lab.proveMutationZero();
check(270, verifyPregameLabMutationZeroProofV1(mutationProof) === true
  && mutationProof.sourceStateMutationCount === 0
  && mutationProof.operationCount === 12
  && mutationProof.receiptLog.length === 12,
  "mutation-zero proof must cover every laboratory operation");
check(270, bundle.bundleHash === bundleHashBefore && Object.isFrozen(bundle)
  && hashStarcraftTmgContract(authority.state)
    === labDescriptor.sourceStateHash,
  "source Room state and Builder bundle must be unchanged after all queries");

// ------------------------------------------------------------ Slice 269

const strategist = createRosterStrategistRuntimeV1({
  armyBuilderPort: port, laboratory: createLab("ticket27-s269-lab-a"),
  strategyPack: pack });
const strategistDescriptor = strategist.runtimeDescriptor();
check(269, verifyRosterStrategistDescriptorV1(strategistDescriptor) === true
  && strategistDescriptor.hostPreferenceWeights === false
  && strategistDescriptor.promptPreferenceWeights === false
  && strategistDescriptor.runtimeRanksOrScoresCandidates === false
  && strategistDescriptor.hiddenChainOfThoughtRequested === false,
  "strategist descriptor must prove strategy comes only from Skills and "
    + "Agent deliberation");

// Closed-superset toolRequest wire shape mandated by the strict
// generation-side schema (sub-slice 269.7). Fields a need kind does not
// consume carry the schema-mandated placeholders; the runtime's kind-driven
// canonicalization drops them, so the laboratory sees exactly the minimal
// per-kind request it always saw.
const PLACEHOLDER_MATH_INPUTS = {
  mineralBudget: 0, mineralSpent: 0, vespeneSpent: 0,
  vespeneLimitNumerator: 0, vespeneLimitDenominator: 0,
  planned: [], projected: [], values: [],
};
const PLACEHOLDER_SCENARIO_SPEC = {
  kind: "", lifecycleSteps: 0, phase: "", activeSideKey: "",
  isolateToPlacedPieces: false, clearTerrain: false, placements: [],
};
function toolRequestWire(overrides = {}) {
  return {
    branchIdRef: "", attackerUnitId: "", targetUnitId: "", seatKey: "",
    intent: "", subjectUnitIds: [], targetIds: [], sampleBudget: 0,
    mathKind: "", inputs: { ...PLACEHOLDER_MATH_INPUTS },
    spec: { ...PLACEHOLDER_SCENARIO_SPEC }, followUps: [],
    ...overrides,
  };
}
function followUpWire(overrides = {}) {
  return {
    kind: "", attackerUnitId: "", targetUnitId: "", sampleBudget: 0,
    seatKey: "", intent: "", subjectUnitIds: [], targetIds: [],
    ...overrides,
  };
}

// --------------------------------- strict generation-side output contracts
// Sub-slice 269.7: closes the saved live round-5 blocker (the model omitted
// contracted semantic fields outright; the alias boundary correctly refused
// to invent them). Every deliberation round is now requested through a
// strict Provider JSON schema so the contracted field set is structurally
// unavoidable at generation time; the normalization boundary and full
// schema/Rules validation still run afterwards.
check(269, verifyRosterStrategistOutputContractSetV1(
    ROSTER_STRATEGIST_OUTPUT_CONTRACT_SET_V1) === true
  && ROSTER_STRATEGIST_OUTPUT_CONTRACT_SET_V1.version === "1.5.1"
  && ROSTER_STRATEGIST_OUTPUT_CONTRACT_SET_V1.invariants
      .bindsOnlyFieldNamesTypesBoundsAndEnums === true
  && ROSTER_STRATEGIST_OUTPUT_CONTRACT_SET_V1.invariants
      .narrativeDisplayTargetExceededIsSoftWarningOnly === true
  && ROSTER_STRATEGIST_OUTPUT_CONTRACT_SET_V1.invariants
      .identifierEnumLegalityIdentityBoundsUnchanged === true
  && ROSTER_STRATEGIST_OUTPUT_CONTRACT_SET_V1.invariants
      .neverBindsRosterContentCandidateIdentityOrStrategy === true,
  "the strict output contract set must be explicit, versioned (1.5.0 after "
    + "the 269.9 integer-domain and 269.10 instance-identity repairs, the "
    + "269.13 schedule-grounding and 269.14 budget-utilization contracts, "
    + "the 269.17 narrative-capacity policy and the Slice-272 formal budget "
    + "acceptance floor echoes) and content-free");
check(269, strategistDescriptor.structuredGenerationOutput?.contractSetHash
    === ROSTER_STRATEGIST_OUTPUT_CONTRACT_SET_V1.contractSetHash
  && strategistDescriptor.structuredGenerationOutput
      ?.normalizationBoundaryStillRunsAfterDecoding === true
  && strategistDescriptor.structuredGenerationOutput
      ?.fullSchemaAndRulesValidationStillRunsAfterDecoding === true,
  "the runtime descriptor must bind the strict output contract set while "
    + "keeping the normalization boundary and full validation in force");
const foundationContract = rosterStrategistRoundOutputContractV1(
  "strategy_foundation");
check(269, foundationContract.schemaName === "roster_strategy_foundation_v1"
  && rosterStrategistRoundOutputContractRefV1("strategy_foundation").hash
    === foundationContract.contractHash,
  "each round kind must resolve one versioned strict output contract");

const route = strategist.selectSkillRoute({
  ownFactionRecordKey: "tactical_cards:terran_armed_forces",
  opponentFactionRecordKey: "tactical_cards:kerrigan_s_swarm" });
check(269, route.skillRefs.map((entry) => entry.role).join(",")
    === "general,faction,matchup"
  && route.skillRefs.every((entry) => HASH_RX.test(entry.skillHash))
  && route.skillRefs[2].skillId
    === "starcraft-tmg.matchup.terran_armed_forces-to-kerrigan_s_swarm"
  && route.projections.general.guidance.length > 0
  && route.projections.faction.guidance.length > 0
  && route.projections.matchup.guidance.length > 0,
  "skill route must bind the exact General, faction and directed matchup Skills");
await expectFailure(269, async () => strategist.selectSkillRoute({
  ownFactionRecordKey: "tactical_cards:terran_armed_forces",
  opponentFactionRecordKey: "tactical_cards:nonexistent" }),
  "ROSTER_STRATEGIST_SKILL_ROUTE_UNAVAILABLE",
  "missing directed matchup Skill must fail closed");

const unitsFrom = (units) => units.map((unit) => ({
  recordKey: unit.recordKey, compositionKind: unit.compositionKind,
  upgrades: unit.upgradeNames.map((upgradeName) => ({ upgradeName })) }));

function foundationOutput() {
  return {
    schemaVersion: ROSTER_STRATEGIST_DELIBERATION_SCHEMA,
    roundKind: "strategy_foundation",
    scoreRoute: {
      routeKind: "mission_marker_control",
      routeText: "win central marker windows behind Marine blocks",
      scheduleStatus: "declared",
      targetVpSchedule: [
        { window: "round:2", plannedCumulativeVp: 2 },
        { window: "round:4", plannedCumulativeVp: 5 }],
      fallbackRouteText: "attrition through goliath trades" },
    scoreRouteAuthority: {
      status: "mission_grounded",
      authorityText: "sealed Hold Position mission-scoring authority "
        + "hash-bound to the frozen source Room state" },
    opponentHypotheses: [{
      hypothesisId: "hyp-zerg-pressure", archetypeLabel: "zerg_early_pressure",
      hypothesisText: "Kerrigan's Swarm races cheap units onto central markers",
      confidence: "medium",
      expectedCounterTexts: ["swarmling marker races", "creep-enabled flanks"],
      ownCounterResponseIds: ["rsp-hold-center"],
      falsificationText: "opponent deploys no cheap runner unit by round 2" }],
    counterResponses: [{
      responseId: "rsp-hold-center",
      triggerText: "early cheap-unit marker pressure",
      responseText: "hold central high ground with Marine blocks and "
        + "Goliath overwatch",
      linkedHypothesisIds: ["hyp-zerg-pressure"] }],
    invalidationTriggers: [{
      triggerId: "trg-vp-deficit", observationKind: "vp_deficit",
      triggerText: "two or more VP behind schedule after round 2",
      revisionRequiredText: "re-route to attrition scoring" }],
    informationNeeds: [
      { needId: "need-budget", kind: "math",
        questionText: "exact budget fit of a 2000-mineral build",
        toolRequest: toolRequestWire({ mathKind: "budget_fit", inputs: {
          ...PLACEHOLDER_MATH_INPUTS,
          mineralBudget: 2000, mineralSpent: 2000, vespeneSpent: 115,
          vespeneLimitNumerator: 1, vespeneLimitDenominator: 10 } }) },
      { needId: "need-central-exchange", kind: "scenario",
        questionText: "Marine block vs Corpser central exchange",
        toolRequest: toolRequestWire({
          spec: { kind: "hypothetical_geometry", lifecycleSteps: 0,
            phase: "assault", activeSideKey: "player1",
            isolateToPlacedPieces: true, clearTerrain: true,
            placements: [
              { pieceId: "player1-marine-1", xInches: 27, yInches: 10 },
              { pieceId: "player2-corpser", xInches: 27, yInches: 16 }] },
          followUps: [
            followUpWire({ kind: "probability",
              attackerUnitId: "player1-marine-1",
              targetUnitId: "player2-corpser", sampleBudget: 36 }),
            followUpWire({ kind: "spatial", seatKey: "player1",
              intent: "threat_scan" })] }) },
    ],
  };
}
function proposalsOutput() {
  return {
    schemaVersion: ROSTER_STRATEGIST_DELIBERATION_SCHEMA,
    roundKind: "candidate_proposals",
    proposals: [
      { candidateId: "cand-full",
        tacticalCardRecordKeys: [...recipe.tacticalCardRecordKeys],
        units: unitsFrom(recipe.units),
        rationaleText: "maximum firepower at exactly 2000 minerals" },
      { candidateId: "cand-lean",
        tacticalCardRecordKeys: [...recipe.tacticalCardRecordKeys],
        units: unitsFrom(recipe.units).map((unit, index) => (index === 0
          ? { ...unit, upgrades: unit.upgrades.slice(0, 1) } : unit)),
        rationaleText: "trade one Marine upgrade for mineral headroom" },
      { candidateId: "cand-over",
        tacticalCardRecordKeys: [...recipe.tacticalCardRecordKeys],
        units: [...unitsFrom(recipe.units), {
          recordKey: "army_units:goliath", compositionKind: "small",
          upgrades: [] }],
        rationaleText: "stress candidate expected to fail Rules legality" },
    ],
  };
}
function comparisonOutput() {
  return {
    schemaVersion: ROSTER_STRATEGIST_DELIBERATION_SCHEMA,
    roundKind: "comparison_selection",
    comparison: {
      basisTexts: ["Rules legality is mandatory",
        "cand-lean keeps central marker plan with 130-mineral headroom",
        "probability receipt supports Marine block holding the center"],
      tradeoffTexts: ["cand-full has more upgrades but zero headroom",
        "cand-over is Rules-illegal and discarded"],
      selectedCandidateId: "cand-lean" },
    componentPurposes: [
      { componentKind: "faction_card",
        recordKey: "tactical_cards:terran_armed_forces",
        instanceId: "player1-faction",
        publicPurposeText: "faction anchor for the Terran build",
        scoringRole: "support" },
      { componentKind: "unit", recordKey: "army_units:marine",
        instanceId: "agent-unit-1",
        publicPurposeText: "central marker holder",
        scoringRole: "primary_scorer" },
      { componentKind: "upgrade", recordKey: "army_units:marine",
        instanceId: "agent-unit-1-upgrade-1",
        publicPurposeText: "retained Specialist extends anti-air reach",
        scoringRole: "counter" }],
    deploymentConcept: {
      deploymentConceptText: "Marines deploy central, Goliaths flank",
      activationOrderStatus: "declared",
      activationOrder: [
        { ordinal: 1, unitInstanceId: "agent-unit-1", phase: "movement" }],
      reinforcementPolicyText: "reserve units enter round 2 at own edge",
      threatTradeText: "trade Marine models for marker control time",
      objectiveControlText: "hold two central markers through round 4" },
    resourceUtilization: {
      nearCapCandidateAvailable: true,
      selectedCandidateNearCap: false,
      unspentBudgetAcknowledgedLost: true,
      budgetFloorCandidateAvailable: true,
      selectedCandidateMeetsBudgetFloor: true,
      retainedResourceJustificationStatus: "declared",
      retainedResourceJustificationText:
        "declared: cand-lean knowingly forfeits the lost 130-mineral "
        + "residue for its named legal retained use — keeping the Marine "
        + "unit's rules-owned specialist assignment nominations open "
        + "instead of locking them into the dropped second upgrade" },
    lossResourceBudget: {
      lossBudgetStatus: "declared",
      plannedLossBudget: [{ resourceKind: "supply", window: "round:2",
        plannedMaximumLoss: 4 }] },
    publicSummaryText:
      "lean central marker-control roster with mineral headroom",
  };
}

function createMock(handlerOverrides = {}, recordedRequests = null) {
  return createScriptedRosterDeliberationPortV1({
    modelVersion: "scripted-mock-deepseek-flash-standin-v1",
    promptVersion: "ticket27.roster_strategist.multi_round.v1",
    handler: (request) => {
      if (recordedRequests) {
        recordedRequests.push(JSON.parse(JSON.stringify(request)));
      }
      if (handlerOverrides[request.roundKind]) {
        return handlerOverrides[request.roundKind](request);
      }
      if (request.roundKind === "strategy_foundation") return foundationOutput();
      if (request.roundKind === "candidate_proposals") return proposalsOutput();
      if (request.roundKind === "comparison_selection") return comparisonOutput();
      throw new Error(`unexpected round ${request.roundKind}`);
    },
  });
}

for (const [roundKind, output] of [
  ["strategy_foundation", foundationOutput()],
  ["candidate_proposals", proposalsOutput()],
  ["comparison_selection", comparisonOutput()],
]) {
  const contract = rosterStrategistRoundOutputContractV1(roundKind);
  const validation = validateStarcraftTmgProviderJsonSchemaValueV1(
    contract.providerSchema, output);
  check(269, validation.ok === true
    && validation.schemaHash.length === 64,
    `the scripted ${roundKind} output must satisfy its strict generation `
      + "schema, proving schema and runtime validator field sets agree");
}

const sessionInput = {
  sessionId: "ticket27-s269-270-deterministic",
  sideKey: "player1",
  factionRecordKey: "tactical_cards:terran_armed_forces",
  opponentFactionRecordKey: "tactical_cards:kerrigan_s_swarm",
  engagementScale: "Standard",
  mineralBudget: 2000,
  missionBinding,
  opponentInformationBoundary: "open_roster",
  versionPins,
};

const labA = createLab("ticket27-s269-lab-run-a");
const strategistA = createRosterStrategistRuntimeV1({
  armyBuilderPort: port, laboratory: labA, strategyPack: pack });
const recordedRequests = [];
const result = await strategistA.planRoster(sessionInput, {
  deliberation: createMock({}, recordedRequests) });
const { plan } = result;

check(269, recordedRequests.map((entry) => entry.roundKind).join(">")
    === "strategy_foundation>candidate_proposals>comparison_selection"
  && recordedRequests.every((entry) => {
    const contract = rosterStrategistRoundOutputContractV1(entry.roundKind);
    return entry.responseFormat?.kind === "provider_strict_json_schema"
      && entry.responseFormat.schemaName === contract.schemaName
      && entry.responseFormat.outputContractRef?.hash
        === contract.contractHash
      && isDeepStrictEqual(entry.responseFormat.schema,
        JSON.parse(JSON.stringify(contract.providerSchema)));
  }),
  "every deliberation round request must carry the round's strict Provider "
    + "JSON schema, schema name and versioned output contract reference");
check(269, result.planningTrace.every((entry) => (
    entry.outputContractRef?.hash === rosterStrategistRoundOutputContractV1(
      entry.roundKind).contractHash))
  && result.sessionReceipt.outputContractSetHash
    === ROSTER_STRATEGIST_OUTPUT_CONTRACT_SET_V1.contractSetHash
  && result.sessionReceipt.structuredGenerationEnforced === true,
  "round receipts and the session receipt must bind the strict output "
    + "contract set actually requested");

check(269, verifyRosterStrategistSessionReceiptV1(result.sessionReceipt) === true
  && result.sessionReceipt.deliberationCallCount === 3
  && result.sessionReceipt.deliberationKind === "scripted_mock_deterministic"
  && result.sessionReceipt.selectedByAgentDeliberation === true,
  "session receipt must record three mock deliberation rounds");
check(269, verifyRosterPlanRoundTripV1(plan) === true
  && plan.planStatus === "active"
  && isDeepStrictEqual(parseRosterPlanV1(serializeRosterPlanV1(plan)), plan),
  "final RosterPlan must round-trip losslessly");
check(269, plan.rosterCandidate.legalityStatus === "legal"
  && plan.rosterCandidate.candidateId === "cand-lean"
  && result.finalVerdict.summary.mineralSpent === 1870
  && result.finalVerdict.summary.mineralSpent <= 2000
  && result.finalVerdict.summary.scaleId === "Standard",
  "final roster must be a Rules-legal Standard-2000 roster chosen by the Agent");
check(269, result.comparison.candidateHashes.length === 3
  && result.comparison.selectedCandidateHash
    === plan.rosterCandidate.candidateHash
  && result.candidates[0].candidateId === "cand-full"
  && plan.rosterCandidate.candidateId !== result.candidates[0].candidateId,
  "the Agent must select a non-first candidate, proving no host preference");
check(269, plan.provenance.missionBinding.status === "frozen"
  && plan.provenance.missionBinding.missionRecordKey
    === missionBinding.missionRecordKey
  && plan.provenance.missionBinding.mapTopologyHash === mapTopologyHash
  && plan.provenance.opponentInformationBoundary === "open_roster"
  && plan.provenance.skillVersions.length === 3
  && plan.provenance.modelVersion === "scripted-mock-deepseek-flash-standin-v1"
  && plan.provenance.unitCompositionUpgradeDataBundleHash === bundle.bundleHash,
  "provenance must freeze mission, map, boundary and all version pins");
const needKinds = plan.toolReceiptReferences.map((entry) => entry.receiptKind)
  .sort().join(",");
check(269, needKinds === "math,probability,simulation,spatial"
  && plan.toolReceiptReferences.every((entry) => entry.status === "attached"
    && HASH_RX.test(entry.receiptHash) && entry.unknownNotZero === true),
  "plan must attach probability, spatial, math and simulation tool receipts");
const labAProof = labA.proveMutationZero();
check(269, plan.toolReceiptReferences.every((entry) => (
  labAProof.receiptLog.includes(entry.receiptHash)))
  && labAProof.sourceStateMutationCount === 0,
  "every plan tool receipt must exist in the laboratory receipt log with "
    + "mutation-zero source state");
check(269, plan.opponentHypotheses.length === 1
  && plan.counterResponses.length === 1
  && plan.invalidationTriggers.length === 1
  && plan.opponentHypotheses[0].ownCounterResponseIds[0]
    === plan.counterResponses[0].responseId
  && plan.counterResponses[0].linkedHypothesisIds[0]
    === plan.opponentHypotheses[0].hypothesisId,
  "public hypotheses, predicted counters and counter-responses must link");
check(269, plan.componentPurposes.length === 3
  && plan.deploymentConcept.activationOrder[0].unitInstanceId === "agent-unit-1"
  && plan.lossResourceBudget.mineralSpendIntent.plannedMineralSpend === 1870,
  "component purposes, deployment concept and loss budget must bind the "
    + "selected roster");
check(269, result.rejections.length === 1
  && result.rejections[0].silentRepairAttempted === false
  && result.rejections[0].fallbackApplied === false
  && result.candidates[2].legalityStatus === "illegal"
  && result.candidates[2].legalityReceipt.rulesErrorCode
    === "ARMY_SLOT_CAPACITY_EXCEEDED",
  "the over-capacity candidate must carry a typed Rules rejection, never "
    + "silent repair");
check(269, result.planningTrace.map((entry) => entry.roundKind).join(">")
    === "strategy_foundation>candidate_proposals>comparison_selection"
  && result.planningTrace.every((entry) => (
    entry.hiddenChainOfThoughtRequested === false
      && entry.hostPreferenceWeightsApplied === false))
  && result.planningTrace[0].informationNeedOutcomes.every((outcome) => (
    outcome.status === "answered")),
  "planning trace must record typed rounds and answered information needs");
const serializedEvidence = JSON.stringify(plan) + JSON.stringify(result.planningTrace);
check(269, !/"chain_of_thought"|"scratchpad"|"reasoning"|"internal_monologue"/iu
  .test(serializedEvidence)
  && plan.hiddenChainOfThoughtIncluded === false
  && plan.planFabricated === false,
  "no hidden chain-of-thought may be requested or persisted");

// Determinism: an identical scripted session must reproduce the plan hash.
// A fresh laboratory instance with the same identity and source state must
// produce byte-identical receipts.
const strategistB = createRosterStrategistRuntimeV1({
  armyBuilderPort: port, laboratory: createLab("ticket27-s269-lab-run-a"),
  strategyPack: pack });
const resultB = await strategistB.planRoster(sessionInput, {
  deliberation: createMock() });
check(269, resultB.plan.planHash === plan.planHash
  && resultB.sessionReceipt.receiptHash === result.sessionReceipt.receiptHash,
  "the deterministic mocked session must reproduce identical plan and "
    + "session hashes");

// Revision chain.
function revisionOutput() {
  return {
    schemaVersion: ROSTER_STRATEGIST_DELIBERATION_SCHEMA,
    roundKind: "revision",
    publicSummaryText: "revised toward attrition after VP deficit",
    revisedScoreRoute: {
      routeKind: "hybrid",
      routeText: "blend marker control with Goliath attrition trades",
      scheduleStatus: "declared",
      targetVpSchedule: [{ window: "round:4", plannedCumulativeVp: 4 }],
      fallbackRouteText: "pure attrition" },
    // The strict schema has no null type; the runtime applies only the
    // sections named by the declared revision triggers, so this complete
    // object is emitted but unused for a scoreRoute-only revision.
    revisedDeploymentConcept: {
      deploymentConceptText: "central Marine deployment unchanged",
      activationOrderStatus: "unknown",
      activationOrder: [],
      reinforcementPolicyText: "reserve policy unchanged",
      threatTradeText: "threat trades unchanged",
      objectiveControlText: "central marker plan unchanged" },
  };
}
const revisionRequests = [];
const revised = await strategistA.reviseRosterPlan({
  plan,
  reasonText: "declared VP schedule missed at round 2",
  triggerIds: ["trg-vp-deficit"],
  revisedSectionKeys: ["scoreRoute"],
}, {
  deliberation: createMock({ revision: () => revisionOutput() },
    revisionRequests),
});
check(269, verifyRosterPlanRoundTripV1(revised.plan) === true
  && revised.plan.planStatus === "revised"
  && revised.plan.planVersion === 2
  && revised.plan.revisions.length === 1
  && revised.plan.revisions[0].previousPlanHash === plan.planHash
  && revised.plan.scoreRoute.routeKind === "hybrid"
  && revised.plan.rosterCandidate.candidateHash
    === plan.rosterCandidate.candidateHash,
  "revision must hash-bind the previous plan version and keep the legal roster");
check(269, revisionRequests.length === 1
  && revisionRequests[0].roundKind === "revision"
  && revisionRequests[0].responseFormat?.schemaName
    === "roster_strategy_revision_v1"
  && revisionRequests[0].responseFormat?.outputContractRef?.hash
    === rosterStrategistRoundOutputContractV1("revision").contractHash
  && validateStarcraftTmgProviderJsonSchemaValueV1(
    rosterStrategistRoundOutputContractV1("revision").providerSchema,
    revisionOutput()).ok === true,
  "the revision round must also carry and satisfy its strict output schema");

// Cheap math-only foundation for negative gates: the gate under test never
// depends on scenario tool execution, so these sessions skip it.
function cheapFoundationOutput() {
  return {
    ...foundationOutput(),
    informationNeeds: [foundationOutput().informationNeeds[0]],
  };
}

// Negative gates.
await expectFailure(269, () => strategistA.planRoster(sessionInput, {
  deliberation: createMock({
    strategy_foundation: () => ({
      ...cheapFoundationOutput(),
      chain_of_thought: "hidden reasoning must be rejected",
    }),
  }),
}), "ROSTER_STRATEGIST_HIDDEN_COT_REJECTED",
  "hidden chain-of-thought output field");
await expectFailure(269, () => strategistA.planRoster(sessionInput, {
  deliberation: createMock({
    strategy_foundation: () => cheapFoundationOutput(),
    comparison_selection: () => ({
      ...comparisonOutput(),
      comparison: { ...comparisonOutput().comparison,
        selectedCandidateId: "cand-over" },
    }),
  }),
}), "ROSTER_STRATEGIST_SELECTION_NOT_RULES_LEGAL",
  "selecting a Rules-illegal candidate");
await expectFailure(269, () => strategistA.planRoster(sessionInput, {
  deliberation: createMock({
    strategy_foundation: () => cheapFoundationOutput(),
    comparison_selection: () => ({
      ...comparisonOutput(),
      comparison: { ...comparisonOutput().comparison,
        selectedCandidateId: "cand-nonexistent" },
    }),
  }),
}), "ROSTER_STRATEGIST_SELECTION_UNKNOWN",
  "selecting an unevaluated candidate");
await expectFailure(269, () => strategistA.planRoster(sessionInput, {
  deliberation: createMock({
    strategy_foundation: () => cheapFoundationOutput(),
    candidate_proposals: () => ({
      schemaVersion: ROSTER_STRATEGIST_DELIBERATION_SCHEMA,
      roundKind: "candidate_proposals",
      proposals: [
        { candidateId: "bad-1", tacticalCardRecordKeys: [],
          units: [{ recordKey: "army_units:not_in_menu",
            compositionKind: "small", upgrades: [] }],
          rationaleText: "off-menu unit" },
        { candidateId: "bad-2", tacticalCardRecordKeys: [],
          units: [{ recordKey: "army_units:also_not_in_menu",
            compositionKind: "small", upgrades: [] }],
          rationaleText: "off-menu unit" },
      ],
    }),
  }),
}), "ROSTER_STRATEGIST_PROPOSALS_INVALID",
  "proposals must use only enumerated legal choices");

// ------------------------------------------------ round-4 alias drift
// Focused regression for the saved live round-4 blocker
// (repair-round-4-report.json,
// ROSTER_STRATEGIST_FOUNDATION_INVALID:hypothesis,implication,observable).
check(269, verifyRosterStrategistOutputAliasRegistryV1(
    ROSTER_STRATEGIST_OUTPUT_ALIAS_REGISTRY_V1) === true
  && ROSTER_STRATEGIST_OUTPUT_ALIAS_REGISTRY_V1.version === "1.2.0"
  && strategistDescriptor.publicOutputNormalization?.aliasRegistryHash
    === ROSTER_STRATEGIST_OUTPUT_ALIAS_REGISTRY_V1.registryHash
  && strategistDescriptor.publicOutputNormalization
      .neverFillsMissingSemanticContent === true,
  "the alias registry must be explicit, versioned and bound by the descriptor");
const identityNormalization = normalizeRosterStrategistPublicOutputV1({
  output: foundationOutput(),
  request: { roundKind: "strategy_foundation",
    schemaVersion: ROSTER_STRATEGIST_DELIBERATION_SCHEMA } });
check(269, verifyRosterStrategistOutputNormalizationReceiptV1(
    identityNormalization.receipt) === true
  && identityNormalization.receipt.changed === false
  && identityNormalization.receipt.operations.length === 0
  && isDeepStrictEqual(identityNormalization.output, foundationOutput()),
  "an already-contracted answer must normalize as an identity with a "
    + "provenance receipt");
function capturedRound4HypothesisOutput() {
  return {
    ...cheapFoundationOutput(),
    opponentHypotheses: [{
      hypothesis: "Kerrigan's Swarm races cheap units onto central markers",
      implication: "central marker pressure forces early Marine commitment",
      observable: "opponent deploys no cheap runner unit by round 2" }],
  };
}
const capturedNormalization = normalizeRosterStrategistPublicOutputV1({
  output: capturedRound4HypothesisOutput(),
  request: { roundKind: "strategy_foundation",
    schemaVersion: ROSTER_STRATEGIST_DELIBERATION_SCHEMA } });
check(269, verifyRosterStrategistOutputNormalizationReceiptV1(
    capturedNormalization.receipt) === true
  && capturedNormalization.receipt.operations.filter((operation) => (
    operation.kind === "admitted_alias_rename")).length === 2
  && capturedNormalization.output.opponentHypotheses[0].hypothesisText
    === "Kerrigan's Swarm races cheap units onto central markers"
  && capturedNormalization.output.opponentHypotheses[0].falsificationText
    === "opponent deploys no cheap runner unit by round 2"
  && capturedNormalization.output.opponentHypotheses[0].implication
    !== undefined
  && capturedNormalization.output.opponentHypotheses[0].hypothesisId
    === undefined,
  "the boundary renames only admitted aliases and never invents the "
    + "still-missing contracted content");
await expectFailure(269, () => strategistA.planRoster(sessionInput, {
  deliberation: createMock({
    strategy_foundation: () => capturedRound4HypothesisOutput() }),
}), "ROSTER_STRATEGIST_FOUNDATION_INVALID",
  "the captured under-specified round-4 shape must still fail closed after "
    + "normalization: missing semantic content is never filled");

// ---------------------------------------------- round-5 omitted fields
// Offline replay of the exact saved live round-5 failure
// (repair-round-5-report.json, failureDetail
// "ROSTER_STRATEGIST_FOUNDATION_INVALID:evidence,hypothesisText,implication"):
// the model answered hypothesis entries with only
// evidence/hypothesisText/implication, omitting the contracted strategy
// semantics, and the alias boundary correctly refused to invent them.
// 0 Provider calls.
function capturedRound5HypothesisOutput() {
  return {
    ...cheapFoundationOutput(),
    opponentHypotheses: [{
      evidence: "open roster shows cheap fast units and creep-spread cards",
      hypothesisText: "Kerrigan's Swarm races cheap units onto central markers",
      implication: "central marker pressure forces early Marine commitment" }],
  };
}
const round5SchemaValidation = validateStarcraftTmgProviderJsonSchemaValueV1(
  foundationContract.providerSchema, capturedRound5HypothesisOutput());
check(269, round5SchemaValidation.ok === false
  && round5SchemaValidation.issues.some((issue) => (
    issue.path === "$.opponentHypotheses[0].hypothesisId"
      && issue.code === "required_field_missing"))
  && round5SchemaValidation.issues.some((issue) => (
    issue.path === "$.opponentHypotheses[0].confidence"
      && issue.code === "required_field_missing"))
  && round5SchemaValidation.issues.some((issue) => (
    issue.path === "$.opponentHypotheses[0].evidence"
      && issue.code === "additional_property_forbidden"))
  && round5SchemaValidation.issues.some((issue) => (
    issue.path === "$.opponentHypotheses[0].implication"
      && issue.code === "additional_property_forbidden")),
  "the captured round-5 omitted-field shape must be a wire-level rejection "
    + "under the strict generation schema: omitted contracted fields and "
    + "unadmitted keys are both structurally excluded at generation time");
let round5ReplayError = null;
try {
  await strategistA.planRoster(sessionInput, {
    deliberation: createMock({
      strategy_foundation: () => capturedRound5HypothesisOutput() }) });
} catch (error) {
  round5ReplayError = error;
}
check(269, String(round5ReplayError?.message || "")
    === "ROSTER_STRATEGIST_FOUNDATION_INVALID:evidence,hypothesisText,"
      + "implication",
  "offline replay must reproduce the exact saved round-5 failure "
    + "byte-identically (OFFLINE_REPLAY_MATCHES_SAVED_ROUND5_FAILURE)");
function aliasedEnvelopeFoundationOutput() {
  const base = cheapFoundationOutput();
  return { channels: { roster_strategy: {
    scoreRoute: base.scoreRoute,
    scoreRouteAuthority: base.scoreRouteAuthority,
    opponentHypotheses: [{
      id: "hyp-zerg-pressure",
      archetype: "zerg_early_pressure",
      hypothesis: "Kerrigan's Swarm races cheap units onto central markers",
      confidence: "medium",
      expectedCounters: ["swarmling marker races", "creep-enabled flanks"],
      counterResponseIds: ["rsp-hold-center"],
      observable: "opponent deploys no cheap runner unit by round 2" }],
    counterResponses: [{
      id: "rsp-hold-center",
      trigger: "early cheap-unit marker pressure",
      response: "hold central high ground with Marine blocks and "
        + "Goliath overwatch",
      hypothesisIds: ["hyp-zerg-pressure"] }],
    invalidationTriggers: [{
      id: "trg-vp-deficit",
      observationKind: "vp_deficit",
      trigger: "two or more VP behind schedule after round 2",
      revisionRequired: "re-route to attrition scoring" }],
    informationNeeds: base.informationNeeds,
  } } };
}
const aliasSession = await strategistA.planRoster(sessionInput, {
  deliberation: createMock({
    strategy_foundation: () => aliasedEnvelopeFoundationOutput() }) });
check(269, verifyRosterPlanRoundTripV1(aliasSession.plan) === true
  && aliasSession.plan.rosterCandidate.legalityStatus === "legal"
  && aliasSession.plan.opponentHypotheses[0].hypothesisId
    === "hyp-zerg-pressure"
  && aliasSession.plan.opponentHypotheses[0].ownCounterResponseIds[0]
    === aliasSession.plan.counterResponses[0].responseId
  && aliasSession.plan.counterResponses[0].linkedHypothesisIds[0]
    === aliasSession.plan.opponentHypotheses[0].hypothesisId
  && verifyRosterStrategistSessionReceiptV1(aliasSession.sessionReceipt)
    === true,
  "a fully alias-drifted but content-complete foundation inside the admitted "
    + "transport envelope must validate and plan normally after normalization");
const aliasRoundReceipt =
  aliasSession.planningTrace[0].outputNormalizationReceipt;
check(269, verifyRosterStrategistOutputNormalizationReceiptV1(
    aliasRoundReceipt) === true
  && aliasRoundReceipt.changed === true
  && aliasRoundReceipt.semanticContentModified === false
  && aliasRoundReceipt.missingSemanticContentFilled === false
  && aliasRoundReceipt.operations.some((operation) => (
    operation.kind === "transport_envelope_unwrap"
      && operation.path === "channels.roster_strategy"))
  && aliasRoundReceipt.operations.filter((operation) => (
    operation.kind === "request_owned_constant_stamp")).length === 2
  && aliasRoundReceipt.operations.filter((operation) => (
    operation.kind === "admitted_alias_rename")).length === 13
  && aliasSession.planningTrace.every((entry) => (
    verifyRosterStrategistOutputNormalizationReceiptV1(
      entry.outputNormalizationReceipt) === true))
  && aliasSession.sessionReceipt.outputNormalizationAliasRegistryVersion
    === "1.2.0",
  "the provenance receipt must record the unwrap, both constant stamps and "
    + "every admitted rename for the alias-drifted round");
await expectFailure(269, () => strategistA.planRoster(sessionInput, {
  deliberation: createMock({
    strategy_foundation: () => ({
      ...cheapFoundationOutput(),
      opponentHypotheses: [{
        hypothesisId: "hyp-zerg-pressure",
        archetypeLabel: "zerg_early_pressure",
        hypothesis: "alias naming must never merge or drop keys",
        hypothesisText: "canonical value already present",
        confidence: "medium",
        expectedCounterTexts: ["swarmling marker races"],
        ownCounterResponseIds: ["rsp-hold-center"],
        falsificationText: "opponent deploys no cheap runner unit by round 2" }],
    }) }),
}), "ROSTER_STRATEGIST_FOUNDATION_INVALID",
  "an alias conflicting with a present canonical field must fail closed; "
    + "the boundary never merges or drops keys");

// --------------------------------------- round-6 schema integer bound
// Offline replay of the exact saved live round-6 failure (live-report.json
// repairRound 6, failureDetail
// "ROSTER_STRATEGIST_STRUCTURED_OUTPUT_SCHEMA_INVALID:$.informationNeeds[2]
// .toolRequest.inputs.vespeneLimitNumerator:integer_too_large"): the strict
// foundation schema's host-authored vespeneLimitNumerator cap of 1,000 was
// tighter than the laboratory domain (any safe integer), so a domain-legal
// value was rejected at the wire. The exact value the model wrote was never
// persisted (rawResponsePersisted: false; the failure detail carries
// path:code only), so the replay uses the smallest representative over-bound
// value consistent with the saved path: 2000, the session's own mineral
// budget. 0 Provider calls.
const ROUND6_SAVED_FAILURE_DETAIL =
  "ROSTER_STRATEGIST_STRUCTURED_OUTPUT_SCHEMA_INVALID:$.informationNeeds[2]"
    + ".toolRequest.inputs.vespeneLimitNumerator:integer_too_large";
function capturedRound6FoundationOutput() {
  const base = foundationOutput();
  return {
    ...base,
    informationNeeds: [
      ...base.informationNeeds,
      { needId: "need-vespene-ratio", kind: "math",
        questionText: "vespene ceiling ratio against the full mineral budget",
        toolRequest: toolRequestWire({ mathKind: "budget_fit", inputs: {
          ...PLACEHOLDER_MATH_INPUTS,
          mineralBudget: 2000, mineralSpent: 1870, vespeneSpent: 115,
          vespeneLimitNumerator: 2000, vespeneLimitDenominator: 10 } }) },
    ],
  };
}
// Reproduce the saved failure byte-identically against the preserved round-6
// (contract set v1.0.0) bound: restoring the documented maximum of 1,000 on
// exactly the implicated field must yield exactly the saved issue at the
// saved path, formatted exactly as the runner records it.
const round6SavedBoundSchema = JSON.parse(JSON.stringify(
  foundationContract.providerSchema));
round6SavedBoundSchema.properties.informationNeeds.items.properties
  .toolRequest.properties.inputs.properties.vespeneLimitNumerator = {
  type: "integer", minimum: 0, maximum: 1_000 };
const round6SavedValidation = validateStarcraftTmgProviderJsonSchemaValueV1(
  round6SavedBoundSchema, capturedRound6FoundationOutput());
const round6SavedDetail = "ROSTER_STRATEGIST_STRUCTURED_OUTPUT_SCHEMA_INVALID:"
  + round6SavedValidation.issues.slice(0, 8)
    .map((issue) => `${issue.path}:${issue.code}`).join(",");
check(269, round6SavedValidation.ok === false
  && round6SavedValidation.issues.length === 1
  && round6SavedDetail === ROUND6_SAVED_FAILURE_DETAIL,
  "offline replay must reproduce the exact saved round-6 schema-bound "
    + "failure byte-identically "
    + "(OFFLINE_REPLAY_MATCHES_SAVED_ROUND6_FAILURE)");
// Post-repair acceptance (fail-first under the v1.0.0 bound): the identical
// captured shape must satisfy the repaired strict schema, and every superset
// math integer bound must be the domain-owned safe-integer rule clipped to
// the strict-subset ceiling — never a re-authored value-specific cap.
const round6RepairedValidation = validateStarcraftTmgProviderJsonSchemaValueV1(
  foundationContract.providerSchema, capturedRound6FoundationOutput());
const round6MathInputs = foundationContract.providerSchema.properties
  .informationNeeds.items.properties.toolRequest.properties.inputs.properties;
check(269, round6RepairedValidation.ok === true
  && ["mineralBudget", "mineralSpent", "vespeneSpent",
    "vespeneLimitNumerator", "vespeneLimitDenominator"].every((key) => (
    round6MathInputs[key].minimum === 0
      && round6MathInputs[key].maximum === 1_000_000_000))
  && round6MathInputs.planned.items.properties.plannedCumulativeVp.minimum === 0
  && round6MathInputs.planned.items.properties.plannedCumulativeVp.maximum
    === 1_000_000_000
  && round6MathInputs.projected.items.properties.cumulativeVp.minimum === 0
  && round6MathInputs.projected.items.properties.cumulativeVp.maximum
    === 1_000_000_000
  && round6MathInputs.values.items.minimum === -1_000_000_000
  && round6MathInputs.values.items.maximum === 1_000_000_000,
  "the captured round-6 shape must pass the repaired schema, whose superset "
    + "integer bounds are the domain safe-integer rules clipped to the "
    + "strict-subset ceiling (no value-specific cap)");
// The subset ceiling is the widest domain-faithful bound: the registry
// rejects any schema declaring a wider integer range, while the domain rules
// the bounds derive from accept any (non-negative/positive) safe integer.
let round6SubsetCeilingError = null;
try {
  assertStarcraftTmgProviderJsonSchemaSubsetV1({
    type: "object", additionalProperties: false,
    properties: { probe: { type: "integer", minimum: 0,
      maximum: 1_000_000_001 } },
    required: ["probe"] });
} catch (error) {
  round6SubsetCeilingError = error;
}
check(269, round6SubsetCeilingError !== null,
  "1,000,000,000 must be the strict subset's widest expressible integer "
    + "bound, so the repaired schema sits exactly on the domain ceiling");
// The domain computes the value the v1.0.0 schema rejected: the laboratory
// accepts the captured numerator directly with exact integer arithmetic.
const round6Lab = createLab("ticket27-s269-270-lab-round6");
const round6DomainMath = round6Lab.queryMath({ queryId: "mq-round6-vespene",
  mathKind: "budget_fit",
  inputs: { mineralBudget: 2000, mineralSpent: 1870, vespeneSpent: 115,
    vespeneLimitNumerator: 2000, vespeneLimitDenominator: 10 } });
check(270, verifyPregameLabMathReceiptV1(round6DomainMath) === true
  && round6DomainMath.result.vespeneLimit.numerator === 4_000_000
  && round6DomainMath.result.vespeneWithinLimit === true
  && round6DomainMath.result.exactIntegerArithmetic === true,
  "the laboratory domain must compute the value the v1.0.0 schema rejected");
// End-to-end: the captured round-6 foundation plans normally through the
// runtime — canonicalization forwards the domain-legal integer unchanged and
// the laboratory answers, proving only the generation schema was too tight.
const round6Session = await strategistA.planRoster(sessionInput, {
  deliberation: createMock({
    strategy_foundation: () => capturedRound6FoundationOutput() }) });
const round6NeedOutcome = round6Session.planningTrace[0]
  .informationNeedOutcomes.find((entry) => (
    entry.needId === "need-vespene-ratio"));
check(269, verifyRosterPlanRoundTripV1(round6Session.plan) === true
  && round6Session.plan.rosterCandidate.legalityStatus === "legal"
  && round6Session.planningTrace[0].informationNeedOutcomes.length === 3
  && round6NeedOutcome?.status === "answered",
  "the captured round-6 foundation must plan end-to-end: canonicalization "
    + "forwards the domain-legal integer and the laboratory answers");

// ------------------------------------- round-7 component identity drift
// Offline replay of the exact saved live round-7 failure
// (repair-round-7-report.json, failureDetail
// "ROSTER_STRATEGIST_COMPARISON_INVALID:faction_card_instance:mission_hold
// _position" — recorded without the line break): the model invented a
// semantic instanceId for the faction-card purpose instead of the
// runtime-owned deterministic identity. The strict subset cannot express
// per-value patterns, so the generation schema must publish the
// deterministic instance-identity convention in its field descriptions; the
// runtime's binding rule stays strict either way. 0 Provider calls.
function capturedRound7ComparisonOutput() {
  const base = comparisonOutput();
  return {
    ...base,
    componentPurposes: base.componentPurposes.map((purpose, index) => (
      index === 0 ? { ...purpose, instanceId: "mission_hold_position" }
        : purpose)),
  };
}
// The captured shape satisfies the wire schema (the subset cannot express
// the convention) and still fails closed at the runtime's strict binding,
// byte-identically to the saved report.
const comparisonContract = rosterStrategistRoundOutputContractV1(
  "comparison_selection");
const round7SchemaValidation = validateStarcraftTmgProviderJsonSchemaValueV1(
  comparisonContract.providerSchema, capturedRound7ComparisonOutput());
check(269, round7SchemaValidation.ok === true,
  "the captured round-7 drifted-instance shape is well-formed at the wire; "
    + "only the runtime's deterministic binding rule rejects it");
let round7ReplayError = null;
try {
  await strategistA.planRoster(sessionInput, {
    deliberation: createMock({
      comparison_selection: () => capturedRound7ComparisonOutput() }) });
} catch (error) {
  round7ReplayError = error;
}
check(269, String(round7ReplayError?.message || "")
    === "ROSTER_STRATEGIST_COMPARISON_INVALID:faction_card_instance:"
      + "mission_hold_position",
  "offline replay must reproduce the exact saved round-7 failure "
    + "byte-identically (OFFLINE_REPLAY_MATCHES_SAVED_ROUND7_FAILURE); the "
    + "runtime binding rule stays strict after the generation-side repair");
// Fail-first under the pre-repair schema: the comparison schema must publish
// the runtime-owned deterministic instance-identity convention for every
// component kind and for the activation order, so the wire contract itself
// documents the formats the subset cannot pattern-enforce.
const round7PurposeProps = comparisonContract.providerSchema.properties
  .componentPurposes.items.properties;
const round7ActivationProps = comparisonContract.providerSchema.properties
  .deploymentConcept.properties.activationOrder.items.properties;
check(269, String(round7PurposeProps.instanceId.description || "")
    .includes("<sideKey>-faction")
  && String(round7PurposeProps.instanceId.description || "")
    .includes("<sideKey>-tactical-<n>")
  && String(round7PurposeProps.instanceId.description || "")
    .includes("agent-unit-<n>")
  && String(round7PurposeProps.instanceId.description || "")
    .includes("-composition")
  && String(round7PurposeProps.instanceId.description || "")
    .includes("-upgrade-<n>")
  && String(round7ActivationProps.unitInstanceId.description || "")
    .includes("agent-unit-<n>"),
  "the comparison schema must publish the runtime-owned deterministic "
    + "instance-identity convention for every component kind and the "
    + "activation order (fail-first before the contract repair)");

// ------------------------------------- round-8 unit identity mismatch
// Offline replay of the exact saved live round-8 failure
// (repair-round-8-report.json, failureDetail
// "ROSTER_STRATEGIST_COMPARISON_INVALID:unit_binding:agent-unit-1"): the
// faction-card identity was correct after 269.10, but the model paired a
// unit purpose recordKey with the wrong deterministic unit id. The sealed
// comparison-round context published only candidate hashes and verdicts —
// never the candidates' unit lists — so the runtime-owned identities
// (agent-unit-<n> positions, tactical positions, faction id) were not
// derivable from the request at all. The exact recordKey the model wrote
// was not persisted (rawResponsePersisted: false), so the replay uses the
// smallest representative mismatch: the menu-known goliath recordKey
// against agent-unit-1, whose true recordKey is marine. 0 Provider calls.
function capturedRound8ComparisonOutput() {
  const base = comparisonOutput();
  return {
    ...base,
    componentPurposes: base.componentPurposes.map((purpose, index) => (
      index === 1 ? { ...purpose, recordKey: "army_units:goliath" }
        : purpose)),
  };
}
const round8SchemaValidation = validateStarcraftTmgProviderJsonSchemaValueV1(
  comparisonContract.providerSchema, capturedRound8ComparisonOutput());
check(269, round8SchemaValidation.ok === true,
  "the captured round-8 mismatched-binding shape is well-formed at the "
    + "wire; only the runtime's deterministic binding rule rejects it");
let round8ReplayError = null;
try {
  await strategistA.planRoster(sessionInput, {
    deliberation: createMock({
      comparison_selection: () => capturedRound8ComparisonOutput() }) });
} catch (error) {
  round8ReplayError = error;
}
check(269, String(round8ReplayError?.message || "")
    === "ROSTER_STRATEGIST_COMPARISON_INVALID:unit_binding:agent-unit-1",
  "offline replay must reproduce the exact saved round-8 failure "
    + "byte-identically (OFFLINE_REPLAY_MATCHES_SAVED_ROUND8_FAILURE); the "
    + "runtime binding rule stays strict after the context repair");
// Fail-first under the pre-repair context: the comparison-round request must
// seal the runtime-owned deterministic component identities of every
// evaluated candidate into the evaluated-candidates node, so the identities
// the strict binding rule requires are derivable from the request itself.
const round8RecordedRequests = [];
await strategistA.planRoster(sessionInput, {
  deliberation: createMock({}, round8RecordedRequests) });
const round8CandidatesNode = (round8RecordedRequests.find((entry) => (
  entry.roundKind === "comparison_selection"))?.promptNodes || []).find(
  (node) => node.nodeType === "evaluated-candidates");
check(269, Array.isArray(round8CandidatesNode?.content?.candidates)
  && round8CandidatesNode.content.candidates.length === 3
  && round8CandidatesNode.content.candidates.every((candidate) => (
    candidate.factionCardInstanceId === "player1-faction"
      && Array.isArray(candidate.tacticalCards)
      && candidate.tacticalCards.every((card, index) => (
        card.instanceId === `player1-tactical-${index + 1}`
          && typeof card.recordKey === "string" && card.recordKey.length > 0))
      && Array.isArray(candidate.units)
      && candidate.units.every((unit, unitIndex) => (
        unit.unitInstanceId === `agent-unit-${unitIndex + 1}`
          && typeof unit.recordKey === "string" && unit.recordKey.length > 0
          && unit.compositionInstanceId === `${unit.unitInstanceId}-composition`
          && unit.upgrades.every((upgrade, upgradeIndex) => (
            upgrade.instanceId
              === `${unit.unitInstanceId}-upgrade-${upgradeIndex + 1}`)))))),
  "the comparison-round request must seal every evaluated candidate's "
    + "deterministic faction/tactical/unit/composition/upgrade identities "
    + "into the evaluated-candidates node (fail-first before the context "
    + "repair)");

// ----------------------- round-9 list-quality reopening (269.13–269.15)
// The passed live round-9 plan was Rules-legal but strategically
// insufficient: 940/2000 minerals spent (unspent budget is lost, so 1,060
// minerals of capability were silently discarded as "re-plan headroom")
// and the victory-point schedule stayed unknown even though the
// authoritative Hold Position scoring data was frozen in the source Room
// state all along. Diagnosis: candidate enumeration, budget arithmetic and
// the Rules boundary all worked; the defects were (a) model instructions
// never stated the lost-unspent rule or the near-cap/justification
// requirement, (b) the comparison context published mineralSpent without
// the menu-derived near-cap frame, and (c) the authoritative mission
// task/scoring data was never surfaced to deliberation. The checks below
// bind the two general contracts closing those gaps; the captured round-9
// output shapes are replayed offline (0 Provider calls).

// Descriptor binding of both quality contracts.
check(269, strategistDescriptor.missionScoringAuthority
    ?.sealedIntoFoundationRound === true
  && strategistDescriptor.missionScoringAuthority
    ?.declaredGroundedScheduleRequiredWhenDerivable === true
  && strategistDescriptor.missionScoringAuthority
    ?.unknownPreservedAndMissingAuthorityIdentifiedOtherwise === true
  && strategistDescriptor.budgetUtilizationContract
    ?.nearCapThresholdDerivation
    === "cheapest_positive_purchasable_increment_in_rules_owned_menu"
  && strategistDescriptor.budgetUtilizationContract
    ?.unspentResourceDisposition === "lost"
  && strategistDescriptor.budgetUtilizationContract
    ?.nearCapSelectionOrDeclaredJustificationRequired === true
  && strategistDescriptor.budgetUtilizationContract
    ?.runtimeNeverRanksCandidates === true,
  "the runtime descriptor must bind the schedule-grounding and "
    + "budget-utilization contracts");

// The foundation-round request must seal the authoritative mission
// task/scoring data so a mission-grounded VP schedule is derivable.
const foundationRequest = recordedRequests.find((entry) => (
  entry.roundKind === "strategy_foundation"));
const authorityNode = (foundationRequest?.promptNodes || []).find(
  (node) => node.nodeType === "mission-scoring-authority");
check(269, authorityNode?.content?.resultStatus === "derivable"
  && authorityNode.content.missionScoringProfile?.recordKey
    === "faction_cards:mission_hold_position"
  && authorityNode.content.missionScoringProfile?.gameLengthRounds === 5
  && authorityNode.content.missionScoringProfile?.markerScoringStartsRound
    === 2
  && authorityNode.content.missionScoringProfile
    ?.neutralOrOwnAffinityMarkerVp === 1
  && authorityNode.content.missionScoringProfile?.opponentAffinityMarkerVp
    === 2
  && authorityNode.content.missionScoringProfile
    ?.destroyedEnemySupplyVpPerSupply === 1
  && authorityNode.content.missionScoringProfile?.specialLeadWinThreshold
    === 10
  && authorityNode.content.missionScoringProfile?.extraSupplyPerRound === 2
  && HASH_RX.test(String(authorityNode.content.authorityReceiptHash || ""))
  && authorityNode.content.authorityReceiptHash
    === labA.missionScoringAuthority().receiptHash,
  "the foundation round must seal the authoritative mission task/scoring "
    + "data into the request");

// The strict schemas must publish both rules in field descriptions (the
// subset cannot pattern-enforce them).
const utilizationSchemaProps = comparisonContract.providerSchema.properties
  .resourceUtilization.properties;
check(269, String(
    utilizationSchemaProps.retainedResourceJustificationStatus.description
      || "").includes("near-cap")
  && String(utilizationSchemaProps.unspentBudgetAcknowledgedLost.description
    || "").includes("lost")
  && String(foundationContract.providerSchema.properties
    .scoreRouteAuthority.properties.status.description || "")
    .includes("unknown_missing_authority"),
  "the strict schemas must publish the schedule-grounding and "
    + "budget-utilization rules in field descriptions");

// The session receipt must bind both outcomes.
check(269, result.sessionReceipt.missionScoringAuthorityStatus === "derivable"
  && result.sessionReceipt.scoreRouteAuthorityStatus === "mission_grounded"
  && result.sessionReceipt.nearCapThresholdMinerals === 10
  && result.sessionReceipt.nearCapLegalCandidateAvailable === true
  && result.sessionReceipt.selectedCandidateNearCap === false
  && result.sessionReceipt.retainedResourceJustificationStatus === "declared"
  && HASH_RX.test(String(
    result.sessionReceipt.missionScoringAuthorityReceiptHash || "")),
  "the session receipt must bind the schedule grounding and "
    + "budget-utilization outcomes");

// The comparison-round context must publish per-candidate unspent budget,
// near-cap flags and the menu-derived threshold, with the lost-disposition
// fact and the selection rule.
check(269, round8CandidatesNode.content.budgetGuidance
    ?.nearCapThresholdMinerals === 10
  && round8CandidatesNode.content.budgetGuidance?.nearCapThresholdDerivation
    === "cheapest_positive_purchasable_increment_in_rules_owned_menu"
  && round8CandidatesNode.content.budgetGuidance
    ?.unspentResourceDisposition === "lost"
  && typeof round8CandidatesNode.content.budgetGuidance?.selectionRule
    === "string"
  && round8CandidatesNode.content.candidates.every((candidate) => (
    candidate.legalityStatus !== "legal"
      || (typeof candidate.mineralUnspent === "number"
        && typeof candidate.nearCap === "boolean")))
  && round8CandidatesNode.content.candidates.find((candidate) => (
    candidate.candidateId === "cand-full"))?.mineralUnspent === 0
  && round8CandidatesNode.content.candidates.find((candidate) => (
    candidate.candidateId === "cand-full"))?.nearCap === true
  && round8CandidatesNode.content.candidates.find((candidate) => (
    candidate.candidateId === "cand-lean"))?.mineralUnspent === 130
  && round8CandidatesNode.content.candidates.find((candidate) => (
    candidate.candidateId === "cand-lean"))?.nearCap === false,
  "the comparison context must publish per-candidate unspent budget, "
    + "near-cap flags and the menu-derived near-cap threshold");

// Offline replay of the captured round-9 foundation shape (scheduleStatus
// unknown, authority declared unconfirmed) — well-formed at the wire, but
// the grounding rule fails it closed because the authority is derivable.
function capturedRound9FoundationOutput() {
  const base = cheapFoundationOutput();
  return {
    ...base,
    scoreRoute: { ...base.scoreRoute, scheduleStatus: "unknown",
      targetVpSchedule: [] },
    scoreRouteAuthority: {
      status: "unknown_missing_authority",
      authorityText: "the exact Hold Position scoring windows, per-round "
        + "supply growth and immediate-victory threshold are not confirmed "
        + "in this pack" },
  };
}
const round9FoundationWire = validateStarcraftTmgProviderJsonSchemaValueV1(
  foundationContract.providerSchema, capturedRound9FoundationOutput());
check(269, round9FoundationWire.ok === true,
  "the captured round-9 unknown-schedule foundation is well-formed at the "
    + "wire; only the grounding rule rejects it");
let round9FoundationReplayError = null;
try {
  await strategistA.planRoster(sessionInput, {
    deliberation: createMock({
      strategy_foundation: () => capturedRound9FoundationOutput() }) });
} catch (error) {
  round9FoundationReplayError = error;
}
check(269, String(round9FoundationReplayError?.message || "")
    === "ROSTER_STRATEGIST_FOUNDATION_INVALID:schedule_grounding:"
      + "derivable_authority_requires_declared_mission_grounded_schedule",
  "offline replay of the captured round-9 foundation must fail closed: a "
    + "derivable scoring authority requires a declared mission-grounded "
    + "schedule (OFFLINE_REPLAY_CLOSES_SAVED_ROUND9_SCHEDULE_GAP)");

// Offline replay of the captured round-9 comparison shape (no
// resourceUtilization contract at all): a wire-level rejection under the
// v1.3.0 schema and a byte-exact fail-closed at the runtime validator.
function capturedRound9ComparisonOutput() {
  const base = comparisonOutput();
  const { resourceUtilization, ...rest } = base;
  return rest;
}
const round9ComparisonWire = validateStarcraftTmgProviderJsonSchemaValueV1(
  comparisonContract.providerSchema, capturedRound9ComparisonOutput());
check(269, round9ComparisonWire.ok === false
  && round9ComparisonWire.issues.some((issue) => (
    issue.path === "$.resourceUtilization"
      && issue.code === "required_field_missing")),
  "the captured round-9 comparison shape must be a wire-level rejection "
    + "under the v1.3.0 strict schema (resourceUtilization missing)");
let round9ComparisonReplayError = null;
try {
  await strategistA.planRoster(sessionInput, {
    deliberation: createMock({
      comparison_selection: () => capturedRound9ComparisonOutput() }) });
} catch (error) {
  round9ComparisonReplayError = error;
}
check(269, String(round9ComparisonReplayError?.message || "")
    === "ROSTER_STRATEGIST_COMPARISON_INVALID:comparison,"
      + "componentPurposes,deploymentConcept,lossResourceBudget,"
      + "publicSummaryText,roundKind,schemaVersion",
  "offline replay of the captured round-9 comparison must fail closed "
    + "byte-identically "
    + "(OFFLINE_REPLAY_CLOSES_SAVED_ROUND9_UTILIZATION_GAP)");

// The budget-utilization contract: declining an available near-cap
// candidate requires a declared public justification; the echoes must
// match the computed values; unspent-lost must be acknowledged.
let justificationReplayError = null;
try {
  await strategistA.planRoster(sessionInput, {
    deliberation: createMock({
      comparison_selection: () => ({
        ...comparisonOutput(),
        resourceUtilization: {
          ...comparisonOutput().resourceUtilization,
          retainedResourceJustificationStatus: "not_applicable",
          retainedResourceJustificationText: "" } }) }) });
} catch (error) {
  justificationReplayError = error;
}
check(269, String(justificationReplayError?.message || "")
    === "ROSTER_STRATEGIST_COMPARISON_INVALID:resourceUtilization:"
      + "justification_required_when_near_cap_available",
  "declining an available near-cap candidate without a declared "
    + "justification must fail closed");
await expectFailure(269, () => strategistA.planRoster(sessionInput, {
  deliberation: createMock({
    comparison_selection: () => ({
      ...comparisonOutput(),
      resourceUtilization: {
        ...comparisonOutput().resourceUtilization,
        nearCapCandidateAvailable: false } }) }),
}), "ROSTER_STRATEGIST_COMPARISON_INVALID",
  "a near-cap availability echo contradicting the computed value");
await expectFailure(269, () => strategistA.planRoster(sessionInput, {
  deliberation: createMock({
    comparison_selection: () => ({
      ...comparisonOutput(),
      resourceUtilization: {
        ...comparisonOutput().resourceUtilization,
        selectedCandidateNearCap: true } }) }),
}), "ROSTER_STRATEGIST_COMPARISON_INVALID",
  "a selected-near-cap echo contradicting the computed value");
await expectFailure(269, () => strategistA.planRoster(sessionInput, {
  deliberation: createMock({
    comparison_selection: () => ({
      ...comparisonOutput(),
      resourceUtilization: {
        ...comparisonOutput().resourceUtilization,
        unspentBudgetAcknowledgedLost: false } }) }),
}), "ROSTER_STRATEGIST_COMPARISON_INVALID",
  "refusing to acknowledge that unspent budget is lost");

// Positive: selecting the available near-cap candidate needs no
// justification and spends the full legal budget.
function nearCapComparisonOutput() {
  const base = comparisonOutput();
  return {
    ...base,
    comparison: { ...base.comparison, selectedCandidateId: "cand-full" },
    resourceUtilization: {
      ...base.resourceUtilization,
      selectedCandidateNearCap: true,
      retainedResourceJustificationStatus: "not_applicable",
      retainedResourceJustificationText: "" },
  };
}
const nearCapSession = await strategistA.planRoster(sessionInput, {
  deliberation: createMock({
    comparison_selection: () => nearCapComparisonOutput() }) });
check(269, verifyRosterPlanRoundTripV1(nearCapSession.plan) === true
  && nearCapSession.plan.rosterCandidate.candidateId === "cand-full"
  && nearCapSession.finalVerdict.summary.mineralSpent === 2000
  && nearCapSession.sessionReceipt.selectedCandidateNearCap === true
  && nearCapSession.sessionReceipt.retainedResourceJustificationStatus
    === "not_applicable",
  "selecting an available near-cap candidate needs no justification and "
    + "spends the full legal budget");

// Missing authority: the schedule stays unknown with the missing authority
// identified publicly, and a declared grounded schedule fails closed.
const strategistNoAuthority = createRosterStrategistRuntimeV1({
  armyBuilderPort: port, laboratory: profilelessLab, strategyPack: pack });
function unknownAuthorityFoundationOutput() {
  const base = cheapFoundationOutput();
  return {
    ...base,
    scoreRoute: { ...base.scoreRoute, scheduleStatus: "unknown",
      targetVpSchedule: [] },
    scoreRouteAuthority: {
      status: "unknown_missing_authority",
      authorityText: "missing authority: official mission scoring profile "
        + "not frozen in the source state" },
  };
}
const noAuthoritySession = await strategistNoAuthority.planRoster(
  sessionInput, {
    deliberation: createMock({
      strategy_foundation: () => unknownAuthorityFoundationOutput() }) });
check(269, verifyRosterPlanRoundTripV1(noAuthoritySession.plan) === true
  && noAuthoritySession.plan.scoreRoute.scheduleStatus === "unknown"
  && noAuthoritySession.plan.scoreRoute.targetVpSchedule.length === 0
  && noAuthoritySession.plan.rosterCandidate.legalityStatus === "legal"
  && noAuthoritySession.sessionReceipt.missionScoringAuthorityStatus
    === "unknown"
  && noAuthoritySession.sessionReceipt.scoreRouteAuthorityStatus
    === "unknown_missing_authority",
  "a missing scoring authority must preserve the unknown schedule and "
    + "identify the missing authority publicly");
await expectFailure(269, () => strategistNoAuthority.planRoster(
  sessionInput, { deliberation: createMock() }),
  "ROSTER_STRATEGIST_FOUNDATION_INVALID",
  "a declared mission-grounded schedule while the authority is missing "
    + "must fail closed");

// ----------------------- round-10 narrative-capacity policy (269.17)
// The single authorized round-10 live cycle (269.16+270.9) failed closed on
// its first locked call: now grounding the schedule in the sealed mission
// authority, the model wrote window labels above the strict schema's
// 64-character cap, which 269.7 had authored without a domain basis — the
// same defect class as the round-6 integer bound (269.9). The repair is the
// general narrative-capacity policy, not another per-field cap swap: free
// public narrative (scoring-window labels, plans, rationales,
// justifications, summaries) is bounded only by the transport-level overall
// safety ceiling (the strict subset's widest expressible string bound), the
// display target stays published as a soft warning, and the full public text
// is preserved; identifier/enum/legality/identity bounds are unchanged.
// Saved detail (repair-round-10-report.json, failureDetail recorded
// truncated to 200 characters by the runner's failure-report discipline).
// Honesty note: the round-10 model's original output body was never
// persisted (rawResponsePersisted: false), so the replay below uses
// synthetic smallest-representative over-bound values at the saved issue
// paths — it is a saved-detail replay, not the real round-10 payload.
const ROUND10_SAVED_FAILURE_DETAIL =
  "ROSTER_STRATEGIST_STRUCTURED_OUTPUT_SCHEMA_INVALID:$.scoreRoute"
    + ".targetVpSchedule[1].window:string_too_long,$.scoreRoute"
    + ".targetVpSchedule[2].window:string_too_long,$.scoreRoute"
    + ".targetVpSchedule[4].wind";
function capturedRound10FoundationOutput() {
  const base = cheapFoundationOutput();
  // The exact model window texts were never persisted
  // (rawResponsePersisted: false; the failure detail carries path:code
  // only), so the replay uses the smallest representative over-bound values
  // (65 characters against the preserved v1.3.0 cap of 64) at exactly the
  // saved issue paths [1], [2] and [4].
  const overBound = (label) => `${label}:${"x".repeat(65)}`.slice(0, 65);
  return {
    ...base,
    scoreRoute: { ...base.scoreRoute, scheduleStatus: "declared",
      targetVpSchedule: [
        { window: "round:2", plannedCumulativeVp: 2 },
        { window: overBound("round:2-marker-scoring-starts"),
          plannedCumulativeVp: 2 },
        { window: overBound("round:3-midgame-marker-rotation"),
          plannedCumulativeVp: 4 },
        { window: "round:4", plannedCumulativeVp: 5 },
        { window: overBound("round:5-final-marker-tally"),
          plannedCumulativeVp: 7 },
      ] },
  };
}
// Reproduce the saved failure byte-identically against the preserved
// round-10 (contract set v1.3.0) bound: restoring the documented maximum of
// 64 on exactly the implicated field must yield exactly the saved issues at
// the saved paths, formatted exactly as the runner records them (the saved
// detail is the runner's 200-character truncation).
const round10SavedBoundSchema = JSON.parse(JSON.stringify(
  foundationContract.providerSchema));
round10SavedBoundSchema.properties.scoreRoute.properties.targetVpSchedule
  .items.properties.window = { type: "string", minLength: 1, maxLength: 64 };
const round10SavedValidation = validateStarcraftTmgProviderJsonSchemaValueV1(
  round10SavedBoundSchema, capturedRound10FoundationOutput());
const round10SavedDetail =
  "ROSTER_STRATEGIST_STRUCTURED_OUTPUT_SCHEMA_INVALID:"
  + round10SavedValidation.issues.slice(0, 8)
    .map((issue) => `${issue.path}:${issue.code}`).join(",");
check(269, round10SavedValidation.ok === false
  && round10SavedValidation.issues.length === 3
  && round10SavedDetail.slice(0, 200) === ROUND10_SAVED_FAILURE_DETAIL,
  "offline replay must reproduce the exact saved round-10 schema-bound "
    + "failure byte-identically "
    + "(OFFLINE_REPLAY_MATCHES_SAVED_ROUND10_FAILURE)");
// Post-repair acceptance (fail-first under the v1.3.0 bound): the identical
// captured shape must satisfy the repaired strict schema; every schedule
// window field (score route, loss budget and the math toolRequest
// planned/projected schedules) carries the transport-level overall safety
// ceiling rather than an arbitrary per-field cap, with the display target
// published as a soft-warning policy; an over-ceiling string still fails the
// transport bound.
const round10RepairedValidation = validateStarcraftTmgProviderJsonSchemaValueV1(
  foundationContract.providerSchema, capturedRound10FoundationOutput());
const round10WindowNodes = [
  foundationContract.providerSchema.properties.scoreRoute.properties
    .targetVpSchedule.items.properties.window,
  comparisonContract.providerSchema.properties.lossResourceBudget.properties
    .plannedLossBudget.items.properties.window,
  foundationContract.providerSchema.properties.informationNeeds.items
    .properties.toolRequest.properties.inputs.properties.planned.items
    .properties.window,
  foundationContract.providerSchema.properties.informationNeeds.items
    .properties.toolRequest.properties.inputs.properties.projected.items
    .properties.window,
];
check(269, round10RepairedValidation.ok === true
  && round10WindowNodes.every((node) => node.maxLength === 65_536
    && node.minLength === 1
    && String(node.description || "").includes("display target 64")
    && String(node.description || "").includes("soft warning")
    && String(node.description || "").includes("full public text is preserved")
    && String(node.description || "").includes("transport-level")),
  "the captured round-10 shape must pass the repaired schema, whose "
    + "schedule-window fields carry the transport-level overall safety "
    + "ceiling with the display target published as a soft-warning policy "
    + "(no arbitrary per-field cap)");
// The transport ceiling is a real bound, not an unbounded field: a window
// label beyond it still fails closed.
const overCeilingFoundation = capturedRound10FoundationOutput();
overCeilingFoundation.scoreRoute.targetVpSchedule[1].window =
  `round:2:${"x".repeat(65_537)}`;
const round10CeilingValidation = validateStarcraftTmgProviderJsonSchemaValueV1(
  foundationContract.providerSchema, overCeilingFoundation);
check(269, round10CeilingValidation.ok === false
  && round10CeilingValidation.issues.some((issue) => (
    issue.path === "$.scoreRoute.targetVpSchedule[1].window"
      && issue.code === "string_too_long")),
  "a window label beyond the transport-level safety ceiling must still fail "
    + "closed (the ceiling is a transport bound, not an arbitrary per-field "
    + "content limit)");
// Identity, enum and legality-adjacent bounds are untouched by the policy.
check(269, isDeepStrictEqual(foundationContract.providerSchema.properties
    .scoreRoute.properties.routeKind.enum,
    ["mission_marker_control", "attrition", "hybrid", "unknown"])
  && foundationContract.providerSchema.properties.scoreRoute.properties
    .scheduleStatus.maxLength === 8
  && comparisonContract.providerSchema.properties.comparison.properties
    .selectedCandidateId.maxLength === 200
  && comparisonContract.providerSchema.properties.componentPurposes.items
    .properties.instanceId.maxLength === 200
  && comparisonContract.providerSchema.properties.resourceUtilization
    .properties.retainedResourceJustificationStatus.maxLength === 14
  && comparisonContract.providerSchema.properties.componentPurposes.items
    .additionalProperties === false,
  "identifier, enum and identity bounds must be unchanged by the narrative "
    + "policy");
// End-to-end: the captured round-10 foundation plans normally through the
// runtime — the runtime accepts the domain-legal window labels and the
// grounding contract is satisfied, proving only the generation schema was
// too tight.
const round10Session = await strategistA.planRoster(sessionInput, {
  deliberation: createMock({
    strategy_foundation: () => capturedRound10FoundationOutput() }) });
check(269, verifyRosterPlanRoundTripV1(round10Session.plan) === true
  && round10Session.plan.scoreRoute.scheduleStatus === "declared"
  && round10Session.plan.scoreRoute.targetVpSchedule.length === 5
  && round10Session.plan.rosterCandidate.legalityStatus === "legal"
  && round10Session.sessionReceipt.scoreRouteAuthorityStatus
    === "mission_grounded",
  "the captured round-10 foundation must plan end-to-end: only the "
    + "generation schema was too tight");

// ----------------------- Slice 272 formal budget acceptance (fail-first)
// Diagnosis (docs/ticket-27-slice-272-diagnosis-budget-underspend-and-\
// retained-closure-v1-2026-09-23.md): the passed live round-9 roster spent
// 940/2000 minerals (47%) and closed as planStatus "active", and the
// round-12 resumed plan (1,430/2000) closed the same way, because the
// 269.14 budget-utilization contract only polices a ~10-mineral near-cap
// band and has no utilization floor — a deliberation that never proposes a
// near-cap candidate satisfies it vacuously. The formal budget acceptance
// contract closes the class: the budget and the menu stay Rules/Builder
// owned, the tolerance (a 9/10 mineral-utilization floor) is a versioned
// product-contract value displayed in the UI, an active/revised/completed
// plan requires the contract met (floor or menu-derived near-cap
// exemption), and severe underspend closes as draft — never a final formal
// success. 0 Provider calls.

// Descriptor binding of the formal budget acceptance contract.
check(269, strategistDescriptor.formalBudgetAcceptanceContract
    ?.mineralUtilizationFloor?.numerator === 9
  && strategistDescriptor.formalBudgetAcceptanceContract
    ?.mineralUtilizationFloor?.denominator === 10
  && strategistDescriptor.formalBudgetAcceptanceContract
    ?.budgetAndMenuAuthority === "rules_owned_army_builder_port"
  && strategistDescriptor.formalBudgetAcceptanceContract
    ?.activeRequiresBudgetContractMet === true
  && strategistDescriptor.formalBudgetAcceptanceContract
    ?.severeUnderspendClosesAsDraftNeverActive === true
  && strategistDescriptor.formalBudgetAcceptanceContract
    ?.exactBudgetEqualityNeverForced === true
  && strategistDescriptor.formalBudgetAcceptanceContract
    ?.runtimeNeverRanksCandidates === true
  && typeof strategistDescriptor.formalBudgetAcceptanceContract
    ?.toleranceDisplayTextZh === "string"
  && typeof strategistDescriptor.formalBudgetAcceptanceContract
    ?.toleranceDisplayTextEn === "string"
  && HASH_RX.test(String(strategistDescriptor
    .formalBudgetAcceptanceContract?.contractHash || ""))
  && strategistDescriptor.formalBudgetAcceptanceContract?.contractHash
    === ROSTER_FORMAL_BUDGET_CONTRACT_V1.contractHash,
  "the runtime descriptor must bind the formal budget acceptance contract, "
    + "its Rules/Builder authority, its UI-displayed tolerance and the "
    + "product contract hash");

// The strict comparison schema must publish the budget-floor echoes (the
// subset cannot pattern-enforce the rule).
check(269, String(utilizationSchemaProps.budgetFloorCandidateAvailable
    ?.description || "").includes("budget floor")
  && String(utilizationSchemaProps.selectedCandidateMeetsBudgetFloor
    ?.description || "").includes("budget floor"),
  "the strict comparison schema must publish the formal budget-floor "
    + "echo fields and their sealed-copy rule");

// The default mock session selects cand-lean (1,870/2,000 = 93.5%): the
// contract is met through the floor (not the near-cap exemption) and the
// plan still closes active.
check(269, plan.planStatus === "active"
  && plan.budgetAcceptance?.schema
    === "starcraft_tmg_roster_plan_budget_acceptance_v1"
  && plan.budgetAcceptance?.status === "met"
  && plan.budgetAcceptance?.mineralBudget === 2000
  && plan.budgetAcceptance?.mineralSpent === 1870
  && plan.budgetAcceptance?.mineralUnspent === 130
  && plan.budgetAcceptance?.floorNumerator === 9
  && plan.budgetAcceptance?.floorDenominator === 10
  && plan.budgetAcceptance?.nearCapThresholdMinerals === 10
  && plan.budgetAcceptance?.vespeneWithinFormalCap === true
  && plan.budgetAcceptance?.contractHash
    === ROSTER_FORMAL_BUDGET_CONTRACT_V1.contractHash
  && result.sessionReceipt.budgetAcceptanceStatus === "met"
  && result.sessionReceipt.selectedCandidateMeetsFormalBudgetFloor === true
  && result.sessionReceipt.budgetFloorCandidateAvailable === true
  && result.sessionReceipt.mineralUtilizationBasisPoints === 9350
  && verifyRosterPlanRoundTripV1(plan) === true,
  "a floor-compliant selection must close active with a met budget "
    + "acceptance bound in the plan and the session receipt");

// Near-cap exemption: cand-full (2,000/2,000) closes active through the
// menu-derived near-cap exemption.
check(269, nearCapSession.plan.planStatus === "active"
  && nearCapSession.plan.budgetAcceptance?.status
    === "met_near_cap_exemption"
  && nearCapSession.sessionReceipt.budgetAcceptanceStatus
    === "met_near_cap_exemption"
  && verifyRosterPlanRoundTripV1(nearCapSession.plan) === true,
  "a near-cap selection must close active through the menu-derived "
    + "exemption, with exact budget equality never forced");

// Core defect replay (the 940/2000 class): every proposed legal candidate
// is severely underspent (160 and 320 of 2,000 minerals — the cheapest
// legal builds through the real Rules-owned port), so no compliant
// candidate exists. Under the pre-repair chain this closed as planStatus
// "active" — the final formal success. It must now close as draft with
// budgetAcceptance unmet, round-tripping losslessly.
function cheapProposalsOutput() {
  return {
    schemaVersion: ROSTER_STRATEGIST_DELIBERATION_SCHEMA,
    roundKind: "candidate_proposals",
    proposals: [
      { candidateId: "cand-cheap-core",
        tacticalCardRecordKeys: [...recipe.tacticalCardRecordKeys],
        units: [{ recordKey: "army_units:marine", compositionKind: "small",
          upgrades: [] }],
        rationaleText: "minimal legal marker presence; severe-underspend "
          + "stress candidate (160/2000)" },
      { candidateId: "cand-cheap-pair",
        tacticalCardRecordKeys: [...recipe.tacticalCardRecordKeys],
        units: [
          { recordKey: "army_units:marine", compositionKind: "small",
            upgrades: [] },
          { recordKey: "army_units:marine", compositionKind: "small",
            upgrades: [] }],
        rationaleText: "two minimal Marine units; still far below the "
          + "formal budget floor (320/2000)" }],
  };
}
function underspendComparisonOutput() {
  const base = comparisonOutput();
  return {
    ...base,
    comparison: { ...base.comparison,
      selectedCandidateId: "cand-cheap-pair" },
    componentPurposes: base.componentPurposes.filter((entry) => (
      entry.componentKind !== "upgrade")),
    resourceUtilization: {
      ...base.resourceUtilization,
      nearCapCandidateAvailable: false,
      selectedCandidateNearCap: false,
      budgetFloorCandidateAvailable: false,
      selectedCandidateMeetsBudgetFloor: false,
      retainedResourceJustificationStatus: "not_applicable",
      retainedResourceJustificationText: "" },
  };
}
let underspendSession = null;
let underspendError = null;
try {
  underspendSession = await strategistA.planRoster(sessionInput, {
    deliberation: createMock({
      candidate_proposals: () => cheapProposalsOutput(),
      comparison_selection: () => underspendComparisonOutput() }) });
} catch (error) {
  underspendError = error;
}
check(269, underspendError === null
  && underspendSession?.plan?.planStatus === "draft"
  && underspendSession?.plan?.budgetAcceptance?.status
    === "unmet_severe_underspend"
  && underspendSession?.plan?.budgetAcceptance?.mineralSpent === 320
  && underspendSession?.plan?.budgetAcceptance?.mineralUnspent === 1680
  && underspendSession?.plan?.rosterCandidate?.legalityStatus === "legal"
  && underspendSession?.sessionReceipt?.budgetAcceptanceStatus
    === "unmet_severe_underspend"
  && underspendSession?.sessionReceipt?.budgetFloorCandidateAvailable
    === false
  && verifyRosterPlanRoundTripV1(underspendSession.plan) === true,
  "a severe-underspend selection with no compliant candidate proposed "
    + "(the 940/2000 class) must close as draft with budgetAcceptance "
    + "unmet — never as an active final formal success "
    + "(OFFLINE_REPLAY_CLOSES_SEVERE_UNDERSPEND_ACTIVE_CLOSURE)");

// Declining a compliant candidate for a severe-underspend one fails closed
// even with a declared near-cap justification: the floor is not waivable.
function mixedProposalsOutput() {
  return {
    schemaVersion: ROSTER_STRATEGIST_DELIBERATION_SCHEMA,
    roundKind: "candidate_proposals",
    proposals: [
      { candidateId: "cand-full",
        tacticalCardRecordKeys: [...recipe.tacticalCardRecordKeys],
        units: unitsFrom(recipe.units),
        rationaleText: "maximum firepower at exactly 2000 minerals" },
      { candidateId: "cand-cheap-core",
        tacticalCardRecordKeys: [...recipe.tacticalCardRecordKeys],
        units: [{ recordKey: "army_units:marine", compositionKind: "small",
          upgrades: [] }],
        rationaleText: "severe-underspend alternative (160/2000)" }],
  };
}
function cheapSelectionComparisonOutput() {
  const base = comparisonOutput();
  return {
    ...base,
    comparison: { ...base.comparison,
      selectedCandidateId: "cand-cheap-core" },
    componentPurposes: base.componentPurposes.filter((entry) => (
      entry.componentKind !== "upgrade")),
    resourceUtilization: {
      ...base.resourceUtilization,
      nearCapCandidateAvailable: true,
      selectedCandidateNearCap: false,
      budgetFloorCandidateAvailable: true,
      selectedCandidateMeetsBudgetFloor: false,
      retainedResourceJustificationStatus: "declared",
      retainedResourceJustificationText:
        "declared: keeping maximal reserve flexibility for later "
        + "reinforcement purchases" },
  };
}
let declinedFloorError = null;
try {
  await strategistA.planRoster(sessionInput, {
    deliberation: createMock({
      candidate_proposals: () => mixedProposalsOutput(),
      comparison_selection: () => cheapSelectionComparisonOutput() }) });
} catch (error) {
  declinedFloorError = error;
}
check(269, String(declinedFloorError?.message || "")
    === "ROSTER_STRATEGIST_COMPARISON_INVALID:resourceUtilization:"
      + "budget_floor_candidate_available_declined",
  "selecting a severe-underspend candidate while a budget-floor-compliant "
    + "legal candidate is available must fail closed — a declared "
    + "justification cannot waive the formal floor");

// The budget-floor echoes must match the Rules-verdict recomputation.
await expectFailure(269, () => strategistA.planRoster(sessionInput, {
  deliberation: createMock({
    comparison_selection: () => ({
      ...comparisonOutput(),
      resourceUtilization: {
        ...comparisonOutput().resourceUtilization,
        budgetFloorCandidateAvailable: false } }) }),
}), "ROSTER_STRATEGIST_COMPARISON_INVALID",
  "a budget-floor availability echo contradicting the computed value");
await expectFailure(269, () => strategistA.planRoster(sessionInput, {
  deliberation: createMock({
    comparison_selection: () => ({
      ...comparisonOutput(),
      resourceUtilization: {
        ...comparisonOutput().resourceUtilization,
        selectedCandidateMeetsBudgetFloor: false } }) }),
}), "ROSTER_STRATEGIST_COMPARISON_INVALID",
  "a selected-meets-floor echo contradicting the computed value");

// The preset comparison arm carries no fabricated plan and no budget
// acceptance block; it round-trips with planStatus no_pregame_plan.
const presetArmPlan = createPresetRosterNoPregamePlanV1({
  planId: "preset-standard-2000-player1-s272-check",
  planVersion: 1,
  sideKey: "player1",
  presetBinding: {
    rosterHash: plan.planHash,
    armyAuditResultHash: result.finalVerdict.auditResultHash,
    presetSource: "fixed_standard_2000_recipe" },
});
check(269, presetArmPlan.planStatus === "no_pregame_plan"
  && presetArmPlan.presetRoster === true
  && presetArmPlan.budgetAcceptance === null
  && verifyRosterPlanRoundTripV1(presetArmPlan) === true,
  "the preset comparison arm must keep planStatus no_pregame_plan with a "
    + "null budget acceptance and round-trip losslessly");

// Slice 272 fresh-attempt-1 wire repairs (0 Provider calls; the real paid
// failure was ROSTER_STRATEGIST_STRUCTURED_OUTPUT_SCHEMA_INVALID:
// $.comparison.selectedCandidateId:required_field_missing,
// $.componentPurposes:array_too_long — the round-11 nesting-drift class
// plus a host-authored purposes cap tighter than the domain):
// (a) the componentPurposes bound is now domain-derived (1 faction card +
// 8 tactical cards + 24 units x (unit + composition + 8 upgrades) = 249);
// (b) the live deliberation port applies the admitted normalization
// boundary before any wire rejection, so a schema-unique reassignment
// repairs the lifted selectedCandidateId instead of failing the round.
const comparisonContractV151 = rosterStrategistRoundOutputContractV1(
  "comparison_selection");
const manyPurposes = (count) => ({
  ...comparisonOutput(),
  componentPurposes: Array.from({ length: count }, (_, index) => ({
    componentKind: "unit",
    recordKey: "army_units:marine",
    instanceId: `agent-unit-${index + 1}`,
    publicPurposeText: `purpose ${index + 1}`,
    scoringRole: "flex",
  })),
});
check(269, validateStarcraftTmgProviderJsonSchemaValueV1(
    comparisonContractV151.providerSchema, manyPurposes(128)).ok === true
  && validateStarcraftTmgProviderJsonSchemaValueV1(
    comparisonContractV151.providerSchema, manyPurposes(129)).ok === false,
  "the componentPurposes bound must be the domain-derived 249 clipped to "
    + "the strict subset ceiling 128 (a full-budget roster's 33+ purposes "
    + "pass; 129 fails closed)");
const liftedComparison = (() => {
  const base = comparisonOutput();
  const { comparison: cmp, ...rest } = base;
  const { selectedCandidateId, ...cmpRest } = cmp;
  return { ...rest, comparison: cmpRest, selectedCandidateId };
})();
const liftedWire = validateStarcraftTmgProviderJsonSchemaValueV1(
  comparisonContractV151.providerSchema, liftedComparison);
check(269, liftedWire.ok === false
  && liftedWire.issues.some((issue) => (
    issue.path === "$.comparison.selectedCandidateId"
      && issue.code === "required_field_missing"))
  && liftedWire.issues.some((issue) => (
    issue.path === "$.selectedCandidateId"
      && issue.code === "additional_property_forbidden")),
  "the lifted selectedCandidateId shape must reproduce the attempt-1 wire "
    + "failure before normalization");
const liftedNormalization = normalizeRosterStrategistPublicOutputV1({
  output: liftedComparison,
  request: { roundKind: "comparison_selection",
    schemaVersion: ROSTER_STRATEGIST_DELIBERATION_SCHEMA,
    contractSchema: comparisonContractV151.providerSchema },
});
check(269, liftedNormalization.output.comparison.selectedCandidateId
    === "cand-lean"
  && liftedNormalization.output.selectedCandidateId === undefined
  && liftedNormalization.receipt.operations.some((operation) => (
    operation.kind === "schema_unique_field_reassignment"))
  && liftedNormalization.receipt.semanticContentModified === false
  && validateStarcraftTmgProviderJsonSchemaValueV1(
    comparisonContractV151.providerSchema,
    liftedNormalization.output).ok === true,
  "the port-level admitted normalization must repair the lifted "
    + "selectedCandidateId to a wire-valid comparison without touching "
    + "strategy content (OFFLINE_REPLAY_CLOSES_S272_ATTEMPT1_NESTING)");
const liftedManyPurposes = { ...liftedComparison,
  componentPurposes: manyPurposes(40).componentPurposes };
const liftedManyNormalization = normalizeRosterStrategistPublicOutputV1({
  output: liftedManyPurposes,
  request: { roundKind: "comparison_selection",
    schemaVersion: ROSTER_STRATEGIST_DELIBERATION_SCHEMA,
    contractSchema: comparisonContractV151.providerSchema },
});
check(269, validateStarcraftTmgProviderJsonSchemaValueV1(
    comparisonContractV151.providerSchema,
    liftedManyNormalization.output).ok === true,
  "the exact attempt-1 combined shape (lifted selectedCandidateId plus a "
    + "full-budget component-purpose list) must be wire-valid after the "
    + "admitted normalization under the repaired bound");

// Slice 272 fresh-attempt-3 wire class (registry 1.2.0, 0 Provider calls;
// the saved paid failure was $.proposals[0..3].rationaleTextNote:
// additional_property_forbidden): a registry-admitted redundant note is
// stripped ONLY when the canonical field is present, with an explicit
// receipt; a missing canonical or an unregistered extra fails closed.
const proposalsContractV120 = rosterStrategistRoundOutputContractV1(
  "candidate_proposals");
const attempt3Class = proposalsOutput();
attempt3Class.proposals = attempt3Class.proposals.map((proposal, index) => ({
  ...proposal, rationaleTextNote: `redundant side note ${index}` }));
check(269, validateStarcraftTmgProviderJsonSchemaValueV1(
    proposalsContractV120.providerSchema, attempt3Class).ok === false,
  "the attempt-3 redundant-note shape must fail wire validation before "
    + "normalization (fail-first)");
const attempt3ClassNormalization = normalizeRosterStrategistPublicOutputV1({
  output: attempt3Class,
  request: { roundKind: "candidate_proposals",
    schemaVersion: ROSTER_STRATEGIST_DELIBERATION_SCHEMA,
    contractSchema: proposalsContractV120.providerSchema },
});
check(269, validateStarcraftTmgProviderJsonSchemaValueV1(
    proposalsContractV120.providerSchema,
    attempt3ClassNormalization.output).ok === true
  && attempt3ClassNormalization.receipt.operations.filter((operation) => (
    operation.kind === "admitted_redundant_alias_strip")).length === 3
  && attempt3ClassNormalization.receipt.admittedRedundantAliasStripCount === 3
  && attempt3ClassNormalization.output.proposals.every((proposal) => (
    proposal.rationaleTextNote === undefined
      && typeof proposal.rationaleText === "string"))
  && verifyRosterStrategistOutputNormalizationReceiptV1(
    attempt3ClassNormalization.receipt) === true,
  "canonical present: the redundant note is stripped only with an explicit "
    + "receipt and the round becomes wire-valid "
    + "(OFFLINE_REPLAY_CLOSES_S272_ATTEMPT3_STRIP)");
const attempt3MissingCanonical = {
  ...attempt3Class,
  proposals: attempt3Class.proposals.map((proposal) => {
    const { rationaleText: _dropped, ...rest } = proposal;
    return rest;
  }),
};
const attempt3MissingNormalization = normalizeRosterStrategistPublicOutputV1({
  output: attempt3MissingCanonical,
  request: { roundKind: "candidate_proposals",
    schemaVersion: ROSTER_STRATEGIST_DELIBERATION_SCHEMA,
    contractSchema: proposalsContractV120.providerSchema },
});
check(269, attempt3MissingNormalization.output.proposals.every((proposal) => (
    proposal.rationaleText === undefined
      && proposal.rationaleTextNote !== undefined))
  && attempt3MissingNormalization.receipt.operations.every((operation) => (
    operation.kind !== "admitted_redundant_alias_strip"))
  && validateStarcraftTmgProviderJsonSchemaValueV1(
    proposalsContractV120.providerSchema,
    attempt3MissingNormalization.output).ok === false,
  "canonical missing: never renamed into the contracted slot and never "
    + "fabricated; the shape is isolated untouched and fails closed");

check(269, bundle.bundleHash === bundleHashBefore
  && hashStarcraftTmgContract(authority.state)
    === labDescriptor.sourceStateHash,
  "source Room state and Builder bundle must be unchanged after planning");

const report = {
  schema: "ticket27_slices_269_270_roster_strategy_report_v1",
  ok: true,
  slice269: {
    strategistChecks: checks.slice269,
    runtimeDescriptorHash: strategistDescriptor.descriptorHash,
    skillRouteReceiptHash: route.receipt.receiptHash,
    skillRefs: route.skillRefs.map((entry) => ({
      role: entry.role, skillId: entry.skillId, version: entry.version,
      skillHash: entry.skillHash })),
    planHash: plan.planHash,
    revisedPlanHash: revised.plan.planHash,
    sessionReceiptHash: result.sessionReceipt.receiptHash,
    finalAuditResultHash: result.finalVerdict.auditResultHash,
    selectedCandidateId: plan.rosterCandidate.candidateId,
    mineralSpent: result.finalVerdict.summary.mineralSpent,
    vespeneSpent: result.finalVerdict.summary.vespeneSpent,
    deliberationRounds: result.planningTrace.map((entry) => entry.roundKind),
    toolReceiptKinds: plan.toolReceiptReferences.map((entry) => entry.receiptKind),
    rejectionRulesErrorCodes: result.rejections.map((entry) => (
      entry.rulesErrorCode || entry.portErrorCode)),
    determinismIdenticalPlanHash: resultB.plan.planHash === plan.planHash,
    outputNormalizationAliasRegistryVersion:
      ROSTER_STRATEGIST_OUTPUT_ALIAS_REGISTRY_V1.version,
    outputContractSetHash:
      ROSTER_STRATEGIST_OUTPUT_CONTRACT_SET_V1.contractSetHash,
    structuredGenerationEnforced: true,
    round5OfflineReplayFailureDetail: String(round5ReplayError?.message || ""),
    round6OfflineReplayFailureDetail: round6SavedDetail,
    round7OfflineReplayFailureDetail: String(round7ReplayError?.message || ""),
    round8OfflineReplayFailureDetail: String(round8ReplayError?.message || ""),
    missionScoringAuthorityStatus:
      result.sessionReceipt.missionScoringAuthorityStatus,
    scoreRouteAuthorityStatus:
      result.sessionReceipt.scoreRouteAuthorityStatus,
    nearCapThresholdMinerals:
      result.sessionReceipt.nearCapThresholdMinerals,
    nearCapLegalCandidateAvailable:
      result.sessionReceipt.nearCapLegalCandidateAvailable,
    selectedCandidateNearCap:
      result.sessionReceipt.selectedCandidateNearCap,
    retainedResourceJustificationStatus:
      result.sessionReceipt.retainedResourceJustificationStatus,
    round9FoundationReplayFailureDetail:
      String(round9FoundationReplayError?.message || ""),
    round9ComparisonReplayFailureDetail:
      String(round9ComparisonReplayError?.message || ""),
    round9JustificationReplayFailureDetail:
      String(justificationReplayError?.message || ""),
    round10OfflineReplayFailureDetail: round10SavedDetail,
    formalBudgetContractVersion: ROSTER_FORMAL_BUDGET_CONTRACT_V1.version,
    formalBudgetContractHash: ROSTER_FORMAL_BUDGET_CONTRACT_V1.contractHash,
    budgetAcceptanceStatus:
      result.sessionReceipt.budgetAcceptanceStatus ?? null,
    mineralUtilizationBasisPoints:
      result.sessionReceipt.mineralUtilizationBasisPoints ?? null,
    underspendReplayPlanStatus: underspendSession?.plan?.planStatus ?? null,
    underspendReplayBudgetAcceptanceStatus:
      underspendSession?.plan?.budgetAcceptance?.status ?? null,
    declinedFloorReplayFailureDetail:
      String(declinedFloorError?.message || ""),
    hiddenChainOfThoughtIncluded: false,
    hostPreferenceWeights: false,
  },
  slice270: {
    laboratoryChecks: checks.slice270,
    laboratoryDescriptorHash: labDescriptor.descriptorHash,
    sourceStateHash: labDescriptor.sourceStateHash,
    builderBundleHash: bundle.bundleHash,
    branchAStateHash: branchA.branchStateHash,
    branchBStateHash: branchB.branchStateHash,
    spatialDistanceMilliInchesAB: [
      edgeA.nearestPhysicalEdges.distanceMilliInches,
      edgeB.nearestPhysicalEdges.distanceMilliInches],
    probabilityEstimateHash: probabilityA.estimate.estimateHash,
    threatExchangeEstimateHash: threatExchangeA.exchange.estimateHash,
    sameStateABReceiptHash: abReceipt.receiptHash,
    mutationZeroProofHash: mutationProof.receiptHash,
    sourceStateMutationCount: mutationProof.sourceStateMutationCount,
    missionScoringAuthorityReceiptHash: missionAuthority.receiptHash,
    missionAuthorityMarkerCount:
      missionAuthority.markerAffinity.markers.length,
    unknownNotZero: true,
  },
  providerCalls: 0,
  paidCostCny: 0,
  trainingTruth: false,
};
process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
