#!/usr/bin/env node

import assert from "node:assert/strict";

import {
  projectStarcraftTmgPlanningActionIndexForStageV1,
  projectStarcraftTmgStageQueryReceiptsV1,
} from "../packages/online-agent-session/live-flash-decision-port-v1.mjs";

// The r36 Swarmling decision received this pre-Run objective distance in a
// tool continuation. It was then omitted from the next prompt's fresh receipt
// list, which must not erase the derived reach bound in current-action-index.
const receipt = {
  queryReceiptHash: "a".repeat(64),
  queryKind: "space.inspect_relationships",
  status: "advisory_estimate",
  result: {
    relationships: [{
      edgeKind: "objective_relationship",
      fromUnitId: "player2-swarmling",
      toObjectiveId: "mission-marker-4",
      minimumBaseEdgeDistanceMilliInches: 4983,
    }],
  },
};
const staged = projectStarcraftTmgStageQueryReceiptsV1({
  stage: "planning",
  queryReceipts: [receipt],
  continuedReceiptHashes: [receipt.queryReceiptHash],
});
assert.equal(staged.promptReceipts.length, 0,
  "the raw receipt was already delivered in the tool continuation");

const actionIndex = projectStarcraftTmgPlanningActionIndexForStageV1({
  actionSpace: {
    parameterDomains: [{
      domainId: "run:player2-swarmling",
      actionType: "run",
      pieceId: "player2-swarmling",
      constraints: { maxDistanceMilliInches: 5000 },
    }],
  },
  allQueryReceipts: [receipt],
  promptQueryReceipts: staged.promptReceipts,
});
assert.equal(actionIndex.postCandidateObjectiveReachBounds.length, 1,
  "the action index must retain already-delivered objective evidence");
const bound = actionIndex.postCandidateObjectiveReachBounds[0];
assert.equal(bound.objectiveId, "mission-marker-4");
assert.equal(bound.idealDirectTravelLowerBoundMilliInches, 0);
assert.equal(bound.couldReachThreeInchControlBandIgnoringPathAndFinalFormation,
  true);
assert.equal(bound.exactPostActionControlRequiresHostSolvedPathFormationElevationLosAndMissionEligibility,
  true);

process.stdout.write(JSON.stringify({
  ok: true,
  freshPromptReceiptCount: staged.promptReceipts.length,
  retainedReachBoundCount: actionIndex.postCandidateObjectiveReachBounds.length,
  providerCalls: 0,
  roomMutations: 0,
}) + "\n");
