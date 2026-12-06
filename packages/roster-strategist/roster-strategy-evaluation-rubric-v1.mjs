// Calibration candidate, NOT promoted to the production role runner.
// Evaluation procedure, not a tactical value function or another approval role.
// The author/Skills own objectives and risk preferences; Native owns facts.
export const ROSTER_STRATEGY_EVALUATION_RUBRIC_VERSION = '1.2.0';

export function prepareRosterStrategyEvaluationRubricV1(request) {
  const role = request.promptNodes.find(node => node.kind === 'workflow_role_assignment')?.role;
  if (role !== 'roster_workflow_local_teach'
    || request.promptNodes.some(node => node.kind === 'comparison_design_stage_contract')) return request;
  // Design has its own pre-execution obligations. Do not ask it for a winner
  // or measured improvement before the experiment exists.
  if (request.responseFormat.outputContractRef.id.includes('comparison_design')) return request;
  const rubric = {
    kind: 'strategy_evaluation_rubric', version: ROSTER_STRATEGY_EVALUATION_RUBRIC_VERSION,
    role: 'local_teach', strategyWeights: null, acceptanceGranted: false,
    scope: 'Only the assigned Plan sections and their actual decision consequences; not a new global checklist.',
    sourceFieldSemantics: {
      compositionKind: 'Selected roster composition (small/large); NOT model footprint, armour, biological/mechanical type, vehicle class or weapon effectiveness.',
      recordKey: 'An exact record identity; its name is not a substitute for reading the rule attributes needed by a claim.',
      selectedMaximumModels: 'Model capacity of this selected composition, not supply or surviving on-table models.',
      onTable: 'Current scene presence, not roster membership or proof of future arrival.',
      currentSupply: 'Supply in the referenced state; not proof of current marker control without geometry and competing units.',
      missingAttribute: 'If a needed game type/keyword/profile is absent in the delivered source, it is unestablished HERE, not inferred from a name or composition. Retrieve the exact profile if available; otherwise ask the specific necessary fact. Do not say the source confirms either presence or absence.',
    },
    procedure: [
      {step: 'separate_source_from_verdict', instruction: 'For each substantive proposal, make its publicReason distinguish (a) the exact source fact actually delivered and (b) your conditional inference for the authored objective. A source citation must support the factual predicate itself, not merely mention the same unit. Where only an author hypothesis or an unspecified convention exists, label it accordingly and do not invent a factual premise to justify retain/challenge. Resolve an absent factual premise through the existing question classification, not by silently approving it or demanding a full-match experiment.'},
      {step: 'source_entailment', instruction: 'First separate a quoted/source fact from YOUR inference and an author preference. Preserve the source subject, comparator, threshold, quantifier, timing and conditions. Before alleging a contradiction, try a concrete counterexample to your own inference. A relative margin is not an absolute total; a possible enemy choice is not an observed event. A citation alone does not prove the sentence you attach to it. If uncertain, identify the exact unresolved fact instead of asserting the allegation.'},
      {step: 'quantity_and_type_semantics', instruction: 'Before arithmetic or a categorical claim, identify the source-defined subject, unit, time window, cumulative-versus-incremental convention and game type/keyword. Add only disjoint quantities with a defined shared basis; sequential milestone caps, overlapping windows and cumulative targets must not be silently summed. If the Plan does not define its convention, ask the AUTHOR to clarify that convention in the proposal: do not first assert a contradiction, invent a reserve pool, or send a preference/notation question to a Rules experiment in requiredData. Likewise natural-language labels (large, vehicle, durable) do not establish a formal armour/weapon interaction. Use exact game profiles for that claim; absence of a colloquial label is not proof that an attack role has no value.'},
      {step: 'decision_comparison', instruction: 'Name the actual choice and authored objective. Compare the existing option with a credible legal alternative for THAT objective, including resource/opportunity cost, timing, position, losses and enemy response only where causally relevant. Preserve the author\'s declared risk preference; do not invent Host weights or demand all metrics improve. Each option may use its own suitable legal tactic under the shared conditions. A mechanism/proxy improvement is not automatically a mission or whole-game improvement.'},
      {step: 'evidence_boundary', instruction: 'Distinguish measured difference, conditional hypothesis, preference and missing measurement. An execution/setup failure or bounded search miss is not zero benefit or global impossibility. A declared target is not a claim that future play already happened. Do not demand full-match simulations to validate a local intention. A necessary current rule/geometry/payment fact still requires real evidence.'},
      {step: 'actionable_verdict', instruction: 'Use the EXISTING proposals/publicReason fields: state the supported difference or exact defect, its decision consequence, cost/condition, and what would reverse the conclusion. Retain with reasons is valid; challenge must explain a material change rather than a longer description; investigate must name a discriminating missing observation and how its outcomes would change/retain the choice. If no plausible result changes a choice, do not commission that experiment. Unsupported does not mean disproven and no evidence does not mean a tie.'},
    ],
    calibrationAnchors: [
      {case: 'Same army, route, timing and response; only more confident prose.', judgment: 'No demonstrated strategic improvement. Do not reward length or the label newer.'},
      {case: 'An alternative increases one-attack damage but consumes a resource needed by the declared scoring plan.', judgment: 'A tradeoff, not an automatic winner. Explain which goal/condition justifies the cost; do not silently switch objectives.'},
      {case: 'A legal local witness succeeds under explicit no-opponent-interference conditions.', judgment: 'Evidence for that conditional feasibility only; not proof of reliable future control, earliest arrival or a superior whole roster.'},
    ],
    anchorStatus: 'Illustrative reasoning calibration, not StarCraft rules, measured game data, new Plan obligations or labelled answers for the current case.',
    output: 'Public evidence and concise decision reasons only. Keep the existing schema; do not add grading fields, hidden reasoning, invented receipts or automatic Plan edits.',
  };
  return {...request, promptNodes: [
    ...request.promptNodes.filter(node => node.kind !== rubric.kind), rubric,
  ]};
}
