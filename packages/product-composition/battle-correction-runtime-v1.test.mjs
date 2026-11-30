import assert from "node:assert/strict";
import test from "node:test";
import { withBattleCorrectionRuntimeV1 } from "./battle-correction-runtime-v1.mjs";

const base = { descriptor: { runtimeHash: "base", catalogueHash: "catalogue", executableRuleAtomIds: [],
  executableRuleAtomCount: 0, executorManifest: [] },
  enumerate() { return { candidates: [{actionType: "ordinary"}], parameterDomains: [] }; } };
const runtime = withBattleCorrectionRuntimeV1(base);
const setup = () => ({ officialBattleCorrectionVersion: 1, activeSideKey: "player1", phase: "movement", round: 1,
  log: [], board: {widthInches: 54, heightInches: 36},
  pieces: [{id: "squad", xInches: 1, yInches: 2, isOnField: true, leadingModelId: "m1",
    models: [{id: "m1", isOnField: true, xInches: 1, yInches: 2}, {id: "m2", isOnField: true, xInches: 3, yInches: 2}]}] });
const proposal = { targetUnitId: "squad", coordinate: {xMilliInches: 23000, yMilliInches: 15000}, reason: "模型放错位置" };

test("movement correction preserves formation and requires the opposite seat before changing the board", () => {
  const state = setup();
  const [domain] = runtime.enumerate(state).parameterDomains;
  const action = runtime.instantiate(state, domain, proposal).action;
  const offered = runtime.apply(state, action);
  assert.equal(offered.state.pieces[0].xInches, 1);
  assert.equal(offered.state.activeSideKey, "player2");
  assert.deepEqual(runtime.enumerate(offered.state, {sideKey: "player1"}).parameterDomains, []);
  assert.deepEqual(runtime.enumerate(offered.state).candidates, []);
  assert.throws(() => runtime.apply(offered.state, action), /BATTLE_CORRECTION_ACTION_STALE/);
  const [review] = runtime.enumerate(offered.state).parameterDomains;
  const decline = runtime.instantiate(offered.state, review, {decision: "decline"}).action;
  const denied = runtime.apply(offered.state, decline);
  assert.equal(denied.events[0].type, "battle_correction_declined");
  assert.deepEqual(denied.state.pieces, state.pieces);
  const accept = runtime.instantiate(offered.state, review, {decision: "accept"}).action;
  const accepted = runtime.apply(offered.state, accept);
  assert.equal(accepted.state.activeSideKey, "player1");
  assert.deepEqual(accepted.state.pieces[0].models.map(m => [m.xInches, m.yInches]), [[23, 15], [25, 15]]);
  assert.equal(accepted.state.manualAdjudicationUsed, true);
  assert.equal(accepted.state.eligibleForTraining, false);
  assert.equal(accepted.events[0].correction.reason, proposal.reason);
  assert.equal(accepted.state.log.length, 2);
  assert.equal(state.pieces[0].xInches, 1);
});

test("a live combat checkpoint blocks proposals and movement stays within the table", () => {
  const state = setup();
  assert.deepEqual(runtime.enumerate({ ...state, pendingOfficialReactionWindow: {} }).parameterDomains, []);
  assert.deepEqual(runtime.enumerate({ ...state, officialBattleCorrectionVersion: undefined }).parameterDomains, []);
  const [domain] = runtime.enumerate(state).parameterDomains;
  assert.throws(() => runtime.instantiate(state, domain, { ...proposal,
    coordinate: {xMilliInches: 54000, yMilliInches: 1000} }), /BATTLE_CORRECTION_OUTSIDE_TABLE/);
});
