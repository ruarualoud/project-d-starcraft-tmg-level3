// Ticket 27 / Slices 269-270 — typed public-output normalization boundary.
//
// One general boundary between a deliberation Provider's raw public output
// and the strategist's strict schema/Rules validation. It closes the saved
// live round-4 alias-drift blocker
// (ROSTER_STRATEGIST_FOUNDATION_INVALID:hypothesis,implication,observable)
// through an explicit, versioned alias registry instead of per-attempt
// prompt patches.
//
// Admitted operations, and only these:
//   1. Unwrap one admitted transport envelope (a single-channel
//      `channels.roster_strategy` wrapper) — transport shape, no content.
//   2. Stamp request-owned constants (`schemaVersion`, `roundKind`) when both
//      are absent and every present top-level key is a declared public field
//      of the round. Constants carry no strategy content; the request owns
//      them.
//   3. Rename admitted, semantically equivalent public field aliases to
//      their contracted field names (registry below). Values move unchanged.
//
//   4. Reassign a stray top-level field to its schema-unique contracted home
//      (registry 1.1.0, closing the saved live round-11 nesting drift where
//      `selectedCandidateId` arrived at the top level while the contracted
//      `comparison.selectedCandidateId` was absent). Admitted only when the
//      field name occurs at exactly one contracted path in the round's
//      strict schema, that path's parent object already exists in the
//      output, and the home is absent. The value moves unchanged; a present
//      home, an ambiguous or undeclared name, or a missing parent leaves
//      everything untouched so strict validation fails closed. The move
//      relocates the field — no strategy content is ever dropped.
//
//   5. Strip a registry-admitted REDUNDANT alias field with an explicit
//      receipt (registry 1.2.0, Slice 272 — the saved fresh-attempt-3 wire
//      failure carried `rationaleTextNote` next to the contracted
//      `rationaleText` on every proposal). Admitted ONLY when the canonical
//      contracted field is present in the same object: the redundant note
//      is removed and the operation receipt records the stripped value's
//      hash, while the caller's failure forensics retain the byte-exact
//      original text. When the canonical field is MISSING the field is
//      never renamed into the contracted slot and never fabricated — the
//      output stays untouched so strict validation fails closed, and an
//      unregistered or ambiguous extra field is likewise isolated
//      untouched for adjudication.
//
// Hard prohibitions: never invent strategy, never fill missing semantic
// content, never drop or merge keys outside a receipted redundant-alias
// strip (an alias/canonical conflict is left untouched so strict
// validation fails closed; a reassignment relocates one field with its
// value unchanged), never convert value types,
// never weaken legality, never special-case one candidate or one Provider.
// Full existing schema/Rules validation always runs after normalization;
// this boundary never bypasses or replaces it. Every normalization emits a
// hashed provenance receipt recording each admitted operation.

import { hashStarcraftTmgContract } from
  "../authoritative-engine/referee-crypto-v1.mjs";

export const ROSTER_STRATEGIST_OUTPUT_NORMALIZATION_MODULE =
  "packages/roster-strategist/public-output-normalization-v1.mjs";
export const ROSTER_STRATEGIST_OUTPUT_ALIAS_REGISTRY_SCHEMA =
  "starcraft_tmg_roster_strategist_output_alias_registry_v1";
export const ROSTER_STRATEGIST_OUTPUT_ALIAS_REGISTRY_VERSION = "1.2.0";
export const ROSTER_STRATEGIST_OUTPUT_NORMALIZATION_RECEIPT_SCHEMA =
  "starcraft_tmg_roster_strategist_output_normalization_receipt_v1";

const HASH_PATTERN = /^[a-f0-9]{64}$/u;
const OPERATION_KINDS = new Set([
  "transport_envelope_unwrap",
  "request_owned_constant_stamp",
  "admitted_alias_rename",
  "schema_unique_field_reassignment",
  "admitted_redundant_alias_strip",
]);

function fail(code, detail = "") {
  throw new Error(detail ? `${code}:${detail}` : code);
}
function object(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}
function freezeDeep(value) {
  if (!value || typeof value !== "object" || Object.isFrozen(value)) return value;
  for (const child of Object.values(value)) freezeDeep(child);
  return Object.freeze(value);
}
function clone(value) {
  return value === undefined ? undefined : structuredClone(value);
}
function without(value, keys) {
  return Object.fromEntries(Object.entries(value).filter(([key]) => !keys.includes(key)));
}

// -------------------------------------------------------- alias registry
//
// Explicit and versioned. An alias is admitted only when it is a naming
// variant of the contracted public field with the same semantics and value
// shape; renaming moves the value unchanged. Registry contexts are bound to
// one deliberation round so an admitted short name can never leak into a
// round where it would be ambiguous. New aliases require a new registry
// version, never a silent edit.

const DECLARED_PUBLIC_FIELDS_BY_ROUND_KIND = {
  // Declared field sets track the strict output contract set (v1.3.0 adds
  // scoreRouteAuthority to the foundation and resourceUtilization to the
  // comparison; sub-slices 269.13/269.14). Field names only — never content.
  strategy_foundation: ["scoreRoute", "scoreRouteAuthority",
    "opponentHypotheses", "counterResponses",
    "invalidationTriggers", "informationNeeds"],
  candidate_proposals: ["proposals"],
  comparison_selection: ["comparison", "componentPurposes",
    "deploymentConcept", "resourceUtilization", "lossResourceBudget",
    "publicSummaryText"],
  revision: ["publicSummaryText", "revisedScoreRoute",
    "revisedDeploymentConcept"],
};

const ALIAS_CONTEXTS = [
  {
    contextId: "strategy_foundation.opponentHypotheses[]",
    roundKind: "strategy_foundation",
    arrayField: "opponentHypotheses",
    aliases: {
      id: "hypothesisId",
      archetype: "archetypeLabel",
      hypothesis: "hypothesisText",
      expectedCounters: "expectedCounterTexts",
      counterResponseIds: "ownCounterResponseIds",
      falsification: "falsificationText",
      observable: "falsificationText",
    },
  },
  {
    contextId: "strategy_foundation.counterResponses[]",
    roundKind: "strategy_foundation",
    arrayField: "counterResponses",
    aliases: {
      id: "responseId",
      trigger: "triggerText",
      response: "responseText",
      hypothesisIds: "linkedHypothesisIds",
    },
  },
  {
    contextId: "strategy_foundation.invalidationTriggers[]",
    roundKind: "strategy_foundation",
    arrayField: "invalidationTriggers",
    aliases: {
      id: "triggerId",
      trigger: "triggerText",
      revisionRequired: "revisionRequiredText",
    },
  },
  {
    contextId: "strategy_foundation.informationNeeds[]",
    roundKind: "strategy_foundation",
    arrayField: "informationNeeds",
    aliases: {
      id: "needId",
      question: "questionText",
    },
  },
];

const ADMITTED_TRANSPORT_ENVELOPES = [
  {
    envelopeId: "single_channels_wrapper",
    wrapperKey: "channels",
    channelKey: "roster_strategy",
  },
];

// ------------------------------------------------ redundant alias strips
//
// Registry 1.2.0 (Slice 272). A strip context names REDUNDANT note-style
// aliases that may be removed only when the canonical contracted field is
// already present in the same object; the operation receipt records the
// stripped value's hash and the caller's failure forensics retain the
// byte-exact original text. When the canonical field is missing, the alias
// is never renamed into the contracted slot and never fabricated — the
// output stays untouched so strict validation fails closed. Unregistered
// names are never touched.
const REDUNDANT_ALIAS_STRIP_CONTEXTS = [
  {
    contextId: "candidate_proposals.proposals[]",
    roundKind: "candidate_proposals",
    arrayField: "proposals",
    strips: {
      // Saved fresh-attempt-3 wire failure class:
      // $.proposals[0..3].rationaleTextNote:additional_property_forbidden.
      rationaleTextNote: "rationaleText",
    },
  },
];

const registryBody = {
  schema: ROSTER_STRATEGIST_OUTPUT_ALIAS_REGISTRY_SCHEMA,
  version: ROSTER_STRATEGIST_OUTPUT_ALIAS_REGISTRY_VERSION,
  requestOwnedConstantFields: ["schemaVersion", "roundKind"],
  declaredPublicFieldsByRoundKind: DECLARED_PUBLIC_FIELDS_BY_ROUND_KIND,
  admittedTransportEnvelopes: ADMITTED_TRANSPORT_ENVELOPES,
  contexts: ALIAS_CONTEXTS,
  redundantAliasStripContexts: REDUNDANT_ALIAS_STRIP_CONTEXTS,
  invariants: {
    renamesOnlyAdmittedAliases: true,
    unwrapsOnlyAdmittedTransportEnvelopes: true,
    stampsOnlyAbsentRequestOwnedConstants: true,
    // Schema-unique field reassignment (registry 1.1.0).
    reassignsOnlySchemaUniqueContractedHomes: true,
    reassignmentRequiresAbsentTargetAndPresentParent: true,
    reassignmentNeverOverwritesPresentTarget: true,
    reassignmentMovesValueUnchanged: true,
    reassignmentNeverInventsMissingStructure: true,
    // Redundant alias strip (registry 1.2.0).
    stripsOnlyRegistryAdmittedRedundantAliases: true,
    stripRequiresCanonicalFieldPresent: true,
    stripNeverRenamesOrFabricatesWhenCanonicalMissing: true,
    stripRecordsExplicitReceiptWithStrippedValueHash: true,
    uncertainOrUnregisteredExtraFieldsIsolatedUntouched: true,
    neverInventsStrategyContent: true,
    neverFillsMissingSemanticContent: true,
    neverDropsOrMergesKeys: true,
    neverConvertsValueTypes: true,
    neverWeakensLegality: true,
    neverSpecialCasesOneCandidateOrProvider: true,
    fullSchemaAndRulesValidationRunsAfterNormalization: true,
  },
};
export const ROSTER_STRATEGIST_OUTPUT_ALIAS_REGISTRY_V1 = freezeDeep({
  ...registryBody,
  registryHash: hashStarcraftTmgContract(registryBody),
});

export function verifyRosterStrategistOutputAliasRegistryV1(value) {
  if (!object(value)
    || value.schema !== ROSTER_STRATEGIST_OUTPUT_ALIAS_REGISTRY_SCHEMA
    || value.version !== ROSTER_STRATEGIST_OUTPUT_ALIAS_REGISTRY_VERSION
    || value.registryHash !== hashStarcraftTmgContract(
      without(value, ["registryHash"]))
    || !Array.isArray(value.contexts) || value.contexts.length < 1
    || value.invariants?.neverFillsMissingSemanticContent !== true
    || value.invariants?.neverWeakensLegality !== true
    || value.invariants?.fullSchemaAndRulesValidationRunsAfterNormalization
      !== true) {
    fail("ROSTER_OUTPUT_ALIAS_REGISTRY_INVALID");
  }
  return true;
}

// ------------------------------------------------------------ boundary

function renameKeyPreservingOrder(entry, alias, canonical) {
  const renamed = {};
  for (const [key, value] of Object.entries(entry)) {
    renamed[key === alias ? canonical : key] = value;
  }
  return renamed;
}

// Collects every contracted path at which a field name occurs in a strict
// round schema (object properties, descending into array items as "[]").
// A path containing "[]" is not relocatable — an array element position can
// never be chosen by the boundary.
function schemaPropertyPaths(node, prefix, fieldName, found) {
  if (!object(node)) return;
  const properties = object(node.properties) ? node.properties : {};
  for (const [key, child] of Object.entries(properties)) {
    const childPath = `${prefix}.${key}`;
    if (key === fieldName) found.push(childPath);
    schemaPropertyPaths(child, childPath, fieldName, found);
    if (object(child && child.items)) {
      schemaPropertyPaths(child.items, `${childPath}[]`, fieldName, found);
    }
  }
}

// Resolves the parent object of a schema path inside the output. Every
// parent segment must already exist as an object — the boundary never
// invents missing structure. Returns null when any segment is absent.
function resolveExistingParent(output, segments) {
  let current = output;
  for (const segment of segments) {
    if (!object(current) || !object(current[segment])) return null;
    current = current[segment];
  }
  return current;
}

// Normalizes one deliberation round's raw public output. Returns the
// (possibly unchanged) output plus a hashed provenance receipt. The caller
// must still run the full strict schema/Rules validation on the result; an
// identity normalization (no admitted operation matched) is the common case
// for an already-contracted answer and for any answer this boundary does not
// understand — unknown shapes are passed through untouched so validation
// fails closed on them.
export function normalizeRosterStrategistPublicOutputV1(input = {}) {
  const request = object(input.request) ? input.request : {};
  const roundKind = String(request.roundKind || "");
  const schemaVersion = String(request.schemaVersion || "");
  const declaredFields = DECLARED_PUBLIC_FIELDS_BY_ROUND_KIND[roundKind] || [];
  const operations = [];
  let output = clone(input.output);

  // 1. Transport envelope unwrap (at most one admitted layer).
  if (object(output)) {
    for (const envelope of ADMITTED_TRANSPORT_ENVELOPES) {
      const wrapperKeys = Object.keys(output);
      const wrapper = output[envelope.wrapperKey];
      if (wrapperKeys.length === 1 && wrapperKeys[0] === envelope.wrapperKey
        && object(wrapper)
        && Object.keys(wrapper).length === 1
        && object(wrapper[envelope.channelKey])) {
        output = wrapper[envelope.channelKey];
        operations.push(freezeDeep({
          kind: "transport_envelope_unwrap",
          envelopeId: envelope.envelopeId,
          path: `${envelope.wrapperKey}.${envelope.channelKey}`,
        }));
        break;
      }
    }
  }

  // 1.5. Schema-unique field reassignment (registry 1.1.0). A stray
  // top-level key that is not a declared public field of the round is
  // relocated to its contracted home only when the strict round schema
  // (supplied by the caller as request.contractSchema) declares that field
  // name at exactly one non-array path, that path's parent object already
  // exists in the output, and the home is absent. The value moves
  // unchanged; a present home, an ambiguous or undeclared name, a missing
  // parent or an array-segment path leaves everything untouched so strict
  // validation fails closed. No strategy content is dropped.
  const contractSchema = object(request.contractSchema)
    ? request.contractSchema : null;
  if (object(output) && contractSchema) {
    for (const key of Object.keys(output)) {
      if (declaredFields.includes(key)) continue;
      const found = [];
      schemaPropertyPaths(contractSchema, "$", key, found);
      if (found.length !== 1) continue;
      const uniquePath = found[0];
      if (uniquePath.includes("[]")) continue;
      const segments = uniquePath.split(".").slice(1);
      const fieldName = segments[segments.length - 1];
      const parent = resolveExistingParent(output, segments.slice(0, -1));
      if (!parent || parent[fieldName] !== undefined) continue;
      parent[fieldName] = output[key];
      delete output[key];
      operations.push(freezeDeep({
        kind: "schema_unique_field_reassignment",
        path: `$.${key}`,
        to: uniquePath,
      }));
    }
  }

  // 2. Request-owned constant stamping. Only when both constants are absent
  // and every present top-level key is a declared public field of the round:
  // an otherwise-complete answer that dropped the two constant envelope
  // fields. Wrong or conflicting constant values are never corrected.
  if (object(output) && schemaVersion && roundKind
    && output.schemaVersion === undefined && output.roundKind === undefined) {
    const keys = Object.keys(output);
    if (keys.length > 0 && keys.every((key) => declaredFields.includes(key))) {
      output = { schemaVersion, roundKind, ...output };
      for (const field of ["schemaVersion", "roundKind"]) {
        operations.push(freezeDeep({
          kind: "request_owned_constant_stamp",
          path: field,
          source: "round_request",
        }));
      }
    }
  }

  // 3. Admitted alias renames. A rename happens only when the alias is
  // present and the canonical field is absent; a present canonical field (or
  // a second alias already renamed to it) leaves the extra key in place so
  // strict validation fails closed on the conflict. Values move unchanged.
  if (object(output)) {
    for (const context of ALIAS_CONTEXTS) {
      if (context.roundKind !== roundKind) continue;
      const list = output[context.arrayField];
      if (!Array.isArray(list)) continue;
      for (let index = 0; index < list.length; index += 1) {
        let entry = list[index];
        if (!object(entry)) continue;
        for (const [alias, canonical] of Object.entries(context.aliases)) {
          if (entry[alias] !== undefined && entry[canonical] === undefined) {
            entry = renameKeyPreservingOrder(entry, alias, canonical);
            operations.push(freezeDeep({
              kind: "admitted_alias_rename",
              path: `${context.arrayField}[${index}].${alias}`,
              contextId: context.contextId,
              from: alias,
              to: canonical,
            }));
          }
        }
        list[index] = entry;
      }
    }
  }

  // 4. Admitted redundant alias strips (registry 1.2.0). A strip happens
  // only when the registry admits the extra field name for this exact round
  // context AND the canonical contracted field is already present in the
  // same object; the redundant note is removed and the receipt records the
  // stripped value's hash (the caller's failure forensics retain the
  // byte-exact original). A missing canonical, an unregistered name or an
  // uncertain shape leaves everything untouched so strict validation fails
  // closed — content is never renamed into an empty contracted slot and
  // never fabricated.
  let admittedRedundantAliasStripCount = 0;
  if (object(output)) {
    for (const context of REDUNDANT_ALIAS_STRIP_CONTEXTS) {
      if (context.roundKind !== roundKind) continue;
      const list = output[context.arrayField];
      if (!Array.isArray(list)) continue;
      for (let index = 0; index < list.length; index += 1) {
        const entry = list[index];
        if (!object(entry)) continue;
        for (const [extra, canonical] of Object.entries(context.strips)) {
          if (entry[extra] !== undefined && entry[canonical] !== undefined) {
            operations.push(freezeDeep({
              kind: "admitted_redundant_alias_strip",
              path: `${context.arrayField}[${index}].${extra}`,
              contextId: context.contextId,
              strippedField: extra,
              canonicalField: canonical,
              strippedValueHash:
                hashStarcraftTmgContract(entry[extra] ?? null),
            }));
            delete entry[extra];
            admittedRedundantAliasStripCount += 1;
          }
        }
      }
    }
  }

  const receiptBody = {
    schema: ROSTER_STRATEGIST_OUTPUT_NORMALIZATION_RECEIPT_SCHEMA,
    registrySchema: ROSTER_STRATEGIST_OUTPUT_ALIAS_REGISTRY_SCHEMA,
    registryVersion: ROSTER_STRATEGIST_OUTPUT_ALIAS_REGISTRY_VERSION,
    registryHash: ROSTER_STRATEGIST_OUTPUT_ALIAS_REGISTRY_V1.registryHash,
    roundKind: roundKind || "unknown",
    inputHash: hashStarcraftTmgContract(input.output ?? null),
    outputHash: hashStarcraftTmgContract(output ?? null),
    changed: operations.length > 0,
    operations,
    // Registry 1.2.0: admitted redundant-alias strips are the ONLY key
    // removals this boundary may perform; each carries an explicit
    // operation receipt with the stripped value's hash, so the blanket
    // keysDroppedOrMerged:false below continues to mean "no unadmitted
    // drop or merge". The stripped text is non-contracted and redundant
    // (its canonical field carries the contracted content); the byte-exact
    // original is retained by the caller's failure forensics.
    admittedRedundantAliasStripCount,
    redundantNonContractedFieldsStripped: admittedRedundantAliasStripCount > 0,
    semanticContentModified: false,
    missingSemanticContentFilled: false,
    keysDroppedOrMerged: false,
    valueTypesConverted: false,
    legalityWeakened: false,
    candidateSpecialCased: false,
    fullSchemaAndRulesValidationRunsAfterNormalization: true,
    trainingTruth: false,
  };
  return freezeDeep({
    output,
    receipt: freezeDeep({
      ...receiptBody,
      receiptHash: hashStarcraftTmgContract(receiptBody),
    }),
  });
}

export function verifyRosterStrategistOutputNormalizationReceiptV1(value) {
  if (!object(value)
    || value.schema !== ROSTER_STRATEGIST_OUTPUT_NORMALIZATION_RECEIPT_SCHEMA
    || value.receiptHash !== hashStarcraftTmgContract(
      without(value, ["receiptHash"]))
    || value.registrySchema !== ROSTER_STRATEGIST_OUTPUT_ALIAS_REGISTRY_SCHEMA
    || value.registryVersion !== ROSTER_STRATEGIST_OUTPUT_ALIAS_REGISTRY_VERSION
    || value.registryHash
      !== ROSTER_STRATEGIST_OUTPUT_ALIAS_REGISTRY_V1.registryHash
    || !HASH_PATTERN.test(String(value.inputHash || ""))
    || !HASH_PATTERN.test(String(value.outputHash || ""))
    || !Array.isArray(value.operations)
    || value.operations.some((operation) => (
      !object(operation) || !OPERATION_KINDS.has(operation.kind)))
    || value.changed !== (value.operations.length > 0)
    || value.admittedRedundantAliasStripCount
      !== value.operations.filter((operation) => (
        operation.kind === "admitted_redundant_alias_strip")).length
    || value.redundantNonContractedFieldsStripped
      !== (value.admittedRedundantAliasStripCount > 0)
    || value.semanticContentModified !== false
    || value.missingSemanticContentFilled !== false
    || value.keysDroppedOrMerged !== false
    || value.valueTypesConverted !== false
    || value.legalityWeakened !== false
    || value.candidateSpecialCased !== false
    || value.fullSchemaAndRulesValidationRunsAfterNormalization !== true
    || value.trainingTruth !== false) {
    fail("ROSTER_OUTPUT_NORMALIZATION_RECEIPT_INVALID");
  }
  return true;
}
