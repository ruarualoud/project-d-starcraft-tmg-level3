// Regression for the real r270: a defender who passed still owns casualty selection.
// Only an isolated room is mutated. Existing dice and the source state are preserved.
import assert from 'node:assert/strict';
import path from 'node:path';
import {readFile, writeFile} from 'node:fs/promises';
import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import {createStarcraftTmgRoomRuntime} from '../packages/room-runtime/in-memory-room-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createTicket20HumanAgentDemoFixtureV1} from './support/ticket20-human-agent-demo-fixture-v1.mjs';
import {createStarcraftTmgPlayerSpatialObservationV1} from '../packages/online-agent-session/player-spatial-observation-v1.mjs';

const [source, stateFile, configFile, output] = process.argv.slice(2);
const json = async p => JSON.parse(await readFile(p, 'utf8'));
const bytesHash = s => createHash('sha256').update(s).digest('hex');
const report = {status:'running', checks:[], modelCalls:0, originalRoomWrites:0,
  trainingTruth:false, originalDiceRerolled:false};
let db, fixture;
try {
  const owner = await json(path.join(source,'runner-private.json'));
  const config = await json(configFile), state = await json(stateFile);
  const snapshot = await json(path.join(source,'decision-pregame-snapshot.json'));
  db = new DatabaseSync(path.join(source,'room.sqlite'),{readOnly:true});
  const row = db.prepare('SELECT aggregate_cipher,state_revision FROM sc_rooms WHERE room_id=?').get(owner.roomId);
  const originalHash = bytesHash(row.aggregate_cipher);
  assert.equal(row.state_revision,270);
  assert.equal(state.players.player2.passedPhases.combat,true);
  assert.equal(state.pendingAction.stage,'defender_casualty_selection');
  const before = hash(state), rolls = structuredClone(state.pendingAction.chanceReveals);
  fixture = await createTicket20HumanAgentDemoFixtureV1({root:config.fixtureRoot,
    roomId:'r270-casualty-factory',roomProfile:'standard_2000_live',
    standard2000Recipes:{...owner.referenceArmyRecipes,player1:snapshot.recipe},
    mapConfiguration:owner.mapConfiguration,currentProductRuntimeVariant:owner.currentProductRuntimeVariant,
    attachBot:false,autoDrive:false,issueHumanRecovery:false,
    physicalCustodyBySide:{player1:'digital_only',player2:'digital_only',shared:'digital_only'}});
  const room = fixture.roomRuntime, roomId = 'r270-passed-defender-isolated';
  const created = await room.createRoom({roomId,surfaceMode:'human_vs_human',
    initialStateAuthority:{...fixture.initialStateAuthority,state,
      receiptHash:hash({sourceRevision:270,state})},
    serverSeatPlan:['player1','player2'].map(seatKey=>({label:seatKey,seatKey,roleMode:'player',principalType:'human'}))});
  assert(created.ok,created.reason);
  const seatToken = created.credentials.player2.seatToken;
  const binding = {roomId,seatToken};
  const observed = await room.readRoom(binding); assert(observed.ok,observed.reason);
  const legal = await room.legalSpace(binding); assert(legal.ok,legal.reason);
  report.before = {sourceRevision:270,round:state.round,phase:state.phase,
    passed:true,pending:state.pendingAction.stage,domains:legal.legalSpace.parameterDomains.length,
    runtimeHash:fixture.rulesRuntime.descriptor.runtimeHash};
  const domain = legal.legalSpace.parameterDomains.find(d=>d.parameterKind==='official_selected_roster_melee_casualty_selection_v1');
  assert(domain,'PASSED_DEFENDER_CASUALTY_DOMAIN_MISSING');
  assert.equal(legal.legalSpace.parameterDomains.length,1);
  const spatialObservation = createStarcraftTmgPlayerSpatialObservationV1({roomProjection:observed.projection,legalSpace:legal.legalSpace});
  const space = fixture.spatialRuntime.actionSpace({roomProjection:observed.projection,legalSpace:legal.legalSpace,spatialObservation});
  assert(space.parameterDomains.some(d=>d.parameterKind===domain.parameterKind));
  report.checks.push('Real Room LegalSpace and Planner spatial action space expose the pending defender selection.');
  const attacker = await room.legalSpace({roomId,seatToken:created.credentials.player1.seatToken});
  assert(attacker.ok,attacker.reason); assert.equal(attacker.legalSpace.parameterDomains.length,0);
  report.checks.push('Attacker cannot select defender casualties; passing does not open a normal attack.');
  const selection = domain.constraints.legalSelections[0]; assert(selection);
  const preview = await room.previewAction({...binding,proposal:{kind:'parameterized',domainId:domain.domainId,
    parameters:{casualtySelectionHash:selection.selectionHash}}});
  assert(preview.ok,JSON.stringify(preview));
  const confirmation = await room.confirmPreview({...binding,previewId:preview.preview.previewId,
    previewToken:preview.preview.previewToken,previewContentHash:preview.preview.previewSeal.contentHash});
  assert(confirmation.ok,confirmation.reason);
  const control = await room.claimControl({...binding,sessionId:'r270-isolated-proof'}); assert(control.ok,control.reason);
  const applied = await room.applyAction({...binding,previewId:preview.preview.previewId,
    confirmationId:confirmation.confirmation.confirmationId,leaseId:control.controlLease.leaseId,
    leaseFence:control.controlLease.leaseFence,expectedStateRevision:preview.preview.core.expectedStateRevision,
    idempotencyKey:'r270-casualty-once'});
  assert(applied.ok,JSON.stringify(applied));
  const after = await room.roomStore.loadRoom(roomId), next = after.envelope.state;
  assert.equal(after.stateRevision,1);
  assert.equal(next.pendingAction,undefined);
  assert.equal(next.players.player2.passedPhases.combat,true);
  assert.equal(next.activeSideKey,'player1');
  const casualties = applied.receipt.events.find(e=>e.type==='close_combat_attack'); assert(casualties);
  assert.deepEqual(casualties.casualtyModelIds,selection.casualtyModelIds);
  assert.deepEqual(state.pendingAction.chanceReveals,rolls);
  assert.equal(hash(state),before);
  report.checks.push('Preview → Confirm → Apply resolves only selected casualties, preserves rolls/pass, returns activation to player1.');
  const replay = await room.replayRoom(binding); assert(replay.ok,replay.reason); assert.equal(replay.matchesCurrent,true);
  const cold = createStarcraftTmgRoomRuntime({authorityEngine:fixture.authorityEngine,roomStore:room.roomStore});
  const coldRead = await cold.readRoom(binding); assert(coldRead.ok,coldRead.reason);
  const passed = await cold.legalSpace(binding); assert(passed.ok,passed.reason);
  assert.equal(passed.legalSpace.parameterDomains.length,0);
  const coldReplay = await cold.replayRoom(binding); assert(coldReplay.ok,coldReplay.reason); assert.equal(coldReplay.matchesCurrent,true);
  assert.equal(bytesHash(db.prepare('SELECT aggregate_cipher FROM sc_rooms WHERE room_id=?').get(owner.roomId).aggregate_cipher),originalHash);
  report.checks.push('New Room runtime reads the saved successor; signed replay matches; original room remains byte-identical.');
  report.after = {isolatedRevision:1,round:next.round,phase:next.phase,activeSideKey:next.activeSideKey,
    casualties:selection.casualtyModelIds,replayMatches:true,stateHash:after.envelope.stateHash};
  report.status = 'passed';
} catch(e) {
  report.status='failed'; report.error={code:e.code,message:e.message,stack:e.stack?.split('\n').slice(0,4)};
} finally {
  db?.close(); await fixture?.botRuntime?.close?.();
  await writeFile(output,JSON.stringify(report,null,2));
  console.log(JSON.stringify(report)); process.exitCode=report.status==='passed'?0:1;
}
