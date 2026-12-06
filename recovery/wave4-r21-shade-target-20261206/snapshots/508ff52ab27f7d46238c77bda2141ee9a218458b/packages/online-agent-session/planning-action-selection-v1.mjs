const record = (value) => value !== null && typeof value === "object" && !Array.isArray(value);

export function planningSelectionInstructions(submitTool) {
  if (submitTool?.function.parameters.properties.actionSelection) {
    return {
      compare: "Read current-movement-choices for this decision. Compare ending your movement phase with placing a specific unit now. A previously resolved first-actor decision gives no additional action here.",
      select: "Use the same ref from current-movement-choices for the action you evaluate and the action you submit. Write the chosen ref in actionSelection.ref. The Action stage consumes exactly that choice.",
      formation: "For a selected measured placement, leave formationSearchRequested false to use its existing row. For a domain requiring a new formation, set formationSearchRequested true and provide a tacticalPurpose plus weighted formationObjectives with visible targetIds.",
    };
  }
  return {
    compare: "A ready finite Pass has no priority over a parameterized choice: request a placement to evaluate it.",
    select: "The Planner selects exactly one current-action-index id in planning.recommendedCandidateId (recommendedCandidateId in submit_planning). candidateComparisons lists alternatives and is not the selection. The Action stage consumes that selection.",
    formation: "For a formation action, set formationSearchRequested and provide a tacticalPurpose plus weighted formationObjectives with visible targetIds; the Host runs the spatial solver once.",
  };
}

export function createPlanningSelectionIndex(actions, measuredRows = []) {
  const index = new Map();
  for (const { id, kind } of actions) {
    if (kind === "finite" || kind === "parameterized") {
      index.set(id, { candidateId: id, kind: kind === "finite" ? "finite" : "domain" });
    }
  }
  const seen = new Set(index.keys());
  for (const row of measuredRows) {
    if (row.status !== "exact" || !row.evidenceRef || index.get(row.candidateId)?.kind !== "domain") continue;
    if (seen.has(row.evidenceRef)) throw new Error("Ambiguous planning selection reference");
    seen.add(row.evidenceRef);
    index.set(row.evidenceRef, { candidateId: row.candidateId, kind: "measured", measuredDeploymentRef: row.evidenceRef });
  }
  return index;
}

export function currentMovementChoices(actions, rows) {
  const choices = rows.filter(row => row.status === "exact" && row.evidenceRef).map(row => ({
    ref:row.evidenceRef, action:"deploy", unit:row.unit, entry:row.actualEntry,
    supply:row.cost, objective:row.target, gapMilliInches:row.unitGap,
  }));
  for (const {id,kind,action} of actions) {
    choices.push({ref:id, action:action.actionType, unit:action.pieceId ?? null,
      ...(action.actionType === "pass" ? {effect:"End your remaining ordinary actions this movement phase."}
        : kind === "parameterized" ? {requiresParameters:true} : {})});
  }
  return {choices, instruction:"Choose by game effect. Each measured placement can be taken now. Parameterized options allow a different placement or action."};
}

export function planningSelectionSchema(index, { immediate = false } = {}) {
  if (!immediate) {
    return {type:"object", properties:{ref:{type:"string",enum:[...index.keys()],
      description:"Copy the ref of your preferred current movement choice."}},
      required:["ref"], additionalProperties:false};
  }
  const branches = [];
  function add(kind, sourceKind, extra = {}) {
    const refs = [...index].filter(([, row]) => row.kind === sourceKind).map(([ref]) => ref);
    if (!refs.length) return;
    const properties = { kind: { type: "string", enum: [kind] }, ref: { type: "string", enum: refs }, ...extra };
    branches.push({ type: "object", properties, required: Object.keys(properties), additionalProperties: false });
  }
  add("measured", "measured");
  add("finite", "finite");
  add("exact_parameters", "domain", { parametersJson: { type: "string", description: "Canonical JSON object for a new parameterization; the rules engine must instantiate it." } });
  add("search", "domain", { purpose: { type: "string", description: "Describe the additional measurement needed. This choice requests a search." } });

  return { anyOf: branches, description: "Choose a measured placement by its receipt ref, a finite action by its ID, or a domain to supply new parameters. Use only the fields of the selected kind." };
}

export function resolvePlanningSelection(selection, index, { immediate = false } = {}) {
  if (!record(selection)) throw new Error("Expected a typed planning selection");
  const { kind, ref } = selection;
  const row = index.get(ref);
  // Saved proposals can also include their original kind. Validate it when supplied.
  if (!immediate && row && Object.keys(selection).length === 1 && Object.hasOwn(selection,"ref")) return row;
  const direct = immediate && (kind === "exact_parameters" || kind === "search");
  if (!row || (direct ? "domain" : kind) !== row.kind || (immediate && kind === "domain")) {
    throw new Error("Reference does not belong to the selected action kind");
  }
  const extra = kind === "exact_parameters" ? "parametersJson" : kind === "search" ? "purpose" : null;
  const keys = extra ? ["kind", "ref", extra] : ["kind", "ref"];
  if (Object.keys(selection).length !== keys.length || !keys.every(key => Object.hasOwn(selection, key))) {
    throw new Error("Unexpected fields in planning selection");
  }
  if (kind === "exact_parameters") {
    if (typeof selection.parametersJson !== "string") throw new Error("Expected parameter JSON");
    const parameters = JSON.parse(selection.parametersJson);
    if (!record(parameters)) throw new Error("Parameters must be an object");
    return { ...row, kind, parameters };
  }
  if (kind === "search") {
    if (typeof selection.purpose !== "string" || !selection.purpose.trim()) throw new Error("Expected search purpose");
    return { ...row, kind, purpose: selection.purpose.trim() };
  }
  return row;
}
