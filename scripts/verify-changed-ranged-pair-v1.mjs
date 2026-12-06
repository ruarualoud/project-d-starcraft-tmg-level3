import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {gunzipSync} from 'node:zlib';
import {queryChangedRangedPair, pendingChangedRangedPair, changedPairKind} from '../packages/online-agent-session/changed-ranged-pair-query-v1.mjs';
import {createStarcraftTmgSceneQueryServiceV1} from '../packages/online-agent-session/scene-query-service-v1.mjs';

const fixtures = process.argv[2];
assert.ok(fixtures, 'Supply the paired Planner fixture directory');
const unpack = async file => JSON.parse(gunzipSync(await readFile(path.join(fixtures,file))));
for (const arm of ['A','B']) {
  const [state,input] = await Promise.all([unpack(arm+'.state.private.gz'),unpack(arm+'.input.private.gz')]);
  const authority = input.spatialActionSpace.authority;
  const args = {enemyUnitId:'player1-exact-repair-2',ownUnitId:'slayer'};
  const review = {facts:[{kind:'opponent_unit_appeared', material:true, subject:args.enemyUnitId,
    nearestOwnVisibleUnits:[{unitId:args.ownUnitId}],factId:'fact'}]};
  const pair = pendingChangedRangedPair(input,review);
  assert.equal(pair.status,'not_checked');
  const aggregate = {stateRevision:authority.stateRevision,envelope:{state,stateHash:authority.stateHash,
    matchBindingHash:authority.matchBindingHash,matchBinding:input.roomProjection.matchBinding}};
  const count = {broad:0};
  const broad = () => {count.broad++;throw Error('Unexpected whole-menu or damage query');};
  const scene = createStarcraftTmgSceneQueryServiceV1({roomStore:{loadRoom:async()=>aggregate},
    seatKey:authority.seatKey,enableChangedRangedPair:true,
    rulesRuntime:{instantiate:broad,enumerate:broad,releaseBinding:authority.releaseBinding}});
  const q = (binding,parameters,other = {}) => scene.query({
    ...input,...other, changedRangedPair:binding,request:{queryKind:changedPairKind,requestId:'pair',arguments:parameters}});
  assert.equal((await q(null,args)).status,'unknown');
  assert.equal((await q({...pair,stateHash:'old'},args)).status,'unknown');
  assert.equal((await q(pair,{...args,enemyUnitId:'hidden'})).status,'unknown');
  assert.equal((await q(pair,args,{sceneScope:{kind:'hypothetical_branch'}})).status,'unknown');
  const receipt = await q(pair,args);
  assert.equal(receipt.status,'exact',JSON.stringify({reason:receipt.reason,details:receipt.repairContext}));
  assert.equal(receipt.result.scope,'ordinary_direct_shot');
  assert.equal(receipt.result.otherTargets,'not_checked');
  assert.deepEqual(receipt.result.directions.map(d=>d.relation),Array(2).fill(arm==='A'?'geometry_allows':'cannot_target'));
  assert.deepEqual((await q(pair,args)).queryReceiptHash,receipt.queryReceiptHash);
  assert.equal((await q(null,args)).status,'unknown');
  if (arm==='A') {
    const timeout = await queryChangedRangedPair(state,authority,args,1);
    assert.equal(timeout.status,'unknown');assert.equal(timeout.reason,'deadline');
  }
  assert.equal(count.broad,0);
  console.log(JSON.stringify({arm,checks:receipt.result.directions.map(d=>d.relation),ms:receipt.result.elapsedMs}));
}
