import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {
  checkOfficialSelectedRosterDeployLeaderPathV1 as checkLeader,
  enumerateOfficialSelectedRosterSpatialActionsV1 as enumerate,
  instantiateOfficialSelectedRosterSpatialActionV1 as instantiate,
} from '../packages/product-composition/official-selected-roster-spatial-action-runtime-v1.mjs';

// Input is the signed closed-roster room just before its third action.
const {env, step, source, domain: oldDomain, oldIndex} =
  JSON.parse(await fs.readFile(process.argv[2], 'utf8'));
assert.equal(env.stateRevision, 2);
assert.equal(source.preStateHash, env.stateHash);
assert.equal(step.stateHash, env.stateHash);
assert.equal(source.journalHash, '050b9ae7ba1aed332391ff531cbf5c2ff77986289d9eaf97c834e93ef7d753dd');
const domains = enumerate(env.state, {sideKey: step.toPlay, includeDisabled: true}).parameterDomains;
const zoneFailure = /^SELECTED_SPATIAL_DEPLOY_ENEMY_ZONE_OF_INFLUENCE:/;
for (const [pieceId, index] of [[oldDomain.pieceId, oldIndex], [source.action.pieceId, step.actionIndex]]) {
  const domain = domains.find(row => row.pieceId === pieceId && row.actionType === 'deploy');
  const params = step.candidateProposals[index].parameters;
  assert.equal(domain.constraints.entrySegments.find(row => row.segmentId === params.entrySegmentId).side, 'top');
  assert.equal(checkLeader(env.state, domain, params), true);
  assert.throws(() => instantiate(env.state, domain, params), error =>
    zoneFailure.test(error.message) && params.placements.some(row => row.modelId === error.message.split(':')[1]));

  // Slide the entire formation 2.5 inches along this room's top entry segment.
  const clear = structuredClone(params);
  clear.entryAlongEdgeMilliInches -= 2500;
  for (const point of [...clear.path, ...clear.placements]) point.xMilliInches -= 2500;
  assert.ok(instantiate(env.state, domain, clear));
}

const proposal = step.candidateProposals[oldIndex].parameters;
const domain = domains.find(row => row.pieceId === oldDomain.pieceId && row.actionType === 'deploy');
const turn = {...proposal.path.at(-1), yMilliInches: 34500};
const path = [turn, {...turn, xMilliInches: turn.xMilliInches + 50}];
assert.throws(() => checkLeader(env.state, domain, {...proposal, path}), error =>
  error.message === 'SELECTED_SPATIAL_DEPLOY_ENEMY_ZONE_OF_INFLUENCE:' + proposal.leadingModelId);
console.log(JSON.stringify({room: env.roomId, revision: env.stateRevision, signedReceipt: source.journalHash,
  followerViolationsRejected: 2, legalFormationsAccepted: 2, leaderViolationRejected: true}));
