const record = (value) => value !== null && typeof value === "object" && !Array.isArray(value);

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

export function planningSelectionSchema(index, { immediate = false } = {}) {
  const branches = [];
  function add(kind, sourceKind, extra = {}) {
    const refs = [...index].filter(([, row]) => row.kind === sourceKind).map(([ref]) => ref);
    if (!refs.length) return;
    const properties = { kind: { type: "string", enum: [kind] }, ref: { type: "string", enum: refs }, ...extra };
    branches.push({ type: "object", properties, required: Object.keys(properties), additionalProperties: false });
  }
  add("measured", "measured");
  add("finite", "finite");
  if (immediate) {
    add("exact_parameters", "domain", { parametersJson: { type: "string", description: "Canonical JSON object for a new parameterization; the rules engine must instantiate it." } });
    add("search", "domain", { purpose: { type: "string", description: "Describe the additional measurement needed. This choice requests a search." } });
  } else {
    add("domain", "domain");
  }
  return { anyOf: branches, description: "Choose a measured placement by its receipt ref, a finite action by its ID, or a domain to supply new parameters. Use only the fields of the selected kind." };
}

export function resolvePlanningSelection(selection, index, { immediate = false } = {}) {
  if (!record(selection)) throw new Error("Expected a typed planning selection");
  const { kind, ref } = selection;
  const row = index.get(ref);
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
