import assert from "node:assert/strict";
import {hashStarcraftTmgContract as hash} from "../packages/authoritative-engine/referee-crypto-v1.mjs";
import {validateLifecycleAssessment as assess} from "../packages/online-agent-session/live-flash-decision-port-v1.mjs";

import {createStarcraftTmgSpatialPreexecutionSearchV1 as createSearch} from "../packages/online-agent-session/spatial-preexecution-search-v1.mjs";

const authority = {stateHash: hash("opening"), legalSpaceHash: hash("menu"), stateRevision: 2};
const input = {
  spatialActionSpace: {authority, finiteActions: [
    {candidateId: "pass", action: {actionType: "pass", phase: "movement"}},
  ], parameterDomains: [{domainId: "deploy", actionType: "deploy", phase: "movement"}]},
  roomProjection: {state: {phase: "movement", round: 1, officialRoundPhaseActivationDataBundle: {
    phaseSequence: [
      {phase: "movement", phaseActionTypes: ["move", "deploy"]},
      {phase: "assault", phaseActionTypes: ["charge", "ranged_attack"]},
    ],
  }}},
};
const life = {currentPhase: "movement", forfeitedCurrentActionTypes: [], plannedFollowUpActions: [],
  successorEvidenceRef: "", opportunityCostSummary: "Deploy now."};
const follow = (phase, actionType, extra = {}) => ({phase, actionType, evidence: "If a legal window opens.", ...extra});
const check = (rows, ref = "", frame = input, selected = "deploy") => assess({...life,
  ...(selected === "pass" ? {acknowledgesForfeitedCurrentActions: true, forfeitedCurrentActionTypes: ["deploy"]} : {}),
  plannedFollowUpActions: rows, successorEvidenceRef: ref}, frame, selected);

for (const actionType of ["reassess next activation", "reassess_next_deployment", "重新评估", "invented_action"]) {
  assert.throws(() => check([follow("movement", actionType)]), {code: "DECISION_FOLLOW_UP_ACTION_TYPE_UNKNOWN"});
}
assert.throws(() => check([follow("movement", "charge")]), {code: "DECISION_FUTURE_ACTION_PHASE_INVALID"});
assert.deepEqual(check([follow("assault", "charge")]).plannedFollowUpActions, [follow("assault", "charge")]);
assert.throws(() => check([follow("movement", "deploy")], "", input, "pass"), {code: "DECISION_MOVEMENT_WINDOW_CLOSED"});
assert.equal(check([], "", input, "pass").selectedActionType, "pass");
assert.equal(check([], authority.legalSpaceHash).successorEvidenceRef, null);
assert.throws(() => check([follow("assault", "charge", {basis: "checked_immediate_action_type"})]), {code: "DECISION_FOLLOW_UP_NOT_IN_CHECKED_MENU"});

const preview = createSearch({previewSuccessor: async request => {
  assert.equal(request.candidateId, "pass");
  return {ok: true, rulesAuthority: true, preStateHash: authority.stateHash, nextPhase: "assault",
    nextStateHash: hash("next"), nextStateRevision: 3, controlledSeatActsNext: true,
    controlledSeatNextFiniteActionTypes: ["resupply"], controlledSeatNextParameterizedActionTypes: ["charge"]};
}});
const search = await preview({...input, authority, legalSpace: {legalSpaceHash: authority.legalSpaceHash}});
const successor = search.hypotheses.find(row => row.candidateId === "pass").successor;
const withSearch = result => ({...input, preexecutionSearch: {result}});
assert.equal(check([follow("assault", "resupply", {basis: "checked_immediate_action_type"})],
  successor.successorHash, withSearch(search), "pass").successorEvidenceRef, successor.successorHash);
assert.throws(() => check([follow("assault", "resupply")], successor.successorHash, withSearch(search)),
  {code: "DECISION_FOLLOW_UP_ACTION_TYPE_UNKNOWN"});
const frame = withSearch(search);
const {legalSpaceHash, ...withoutMenuHash} = authority;
const legacy = {...frame, legalSpace: {legalSpaceHash},
  spatialActionSpace: {...frame.spatialActionSpace, authority: withoutMenuHash}};
assert.equal(check([], successor.successorHash, legacy, "pass").successorEvidenceRef, successor.successorHash);
assert.equal(check([], successor.successorHash, {...frame, legalSpace: {legalSpaceHash: hash("different menu")}}, "pass").successorEvidenceRef, null);
for (const invalid of [
  {...search, stateRevision: 1}, {...search, stateHash: hash("yesterday")}, {...search, legalSpaceHash: hash("different menu")},
  {...search, hypotheses: [{candidateId: "pass", successor: {...successor, nextPhase: "cleanup"}}]},
  {...search, hypotheses: [{candidateId: "deploy", successor}]},
]) {
  assert.equal(check([], successor.successorHash, withSearch(invalid), "pass").successorEvidenceRef, null);
}
console.log("Verified board action types, conditional forecasts, Pass, and candidate-bound successor evidence.");
