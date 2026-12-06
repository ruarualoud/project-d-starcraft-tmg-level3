import { instantiateOfficialSelectedRosterSpatialActionV1 } from '../../packages/product-composition/official-selected-roster-spatial-action-runtime-v1.mjs';
import {wave4SourceDomain} from './wave4-pvp-ability-witness-v1.mjs';
import assert from 'node:assert/strict';
import path from 'node:path';
import { compileWave4PvpDataCandidate } from '../compile-wave4-pvp-data-candidate.mjs';
import { createWave4PvpScopedTableV1, WAVE4_ALARAK_SCOPE } from './wave4-pvp-scoped-table-v1.mjs';
import { bindWave4TurretRoom } from './wave4-turret-room-v1.mjs';
import { loadWave3HumanMatchSetupsV1, wave3HumanMapConfiguration } from '../../packages/product-composition/wave3-human-match-v1.mjs';
import { prepareOfficialStandardEngineeringOpeningV1, OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY } from '../../packages/product-composition/official-standard-room-factory-v1.mjs';
import { declareWave3EngineeringCoherencyV1 } from './wave3-room-boundary-fixture-v1.mjs';
import { createOfficialSpecialTerrainAgreementV1 } from '../../packages/rule-atoms/official-special-terrain-rules-kernel-v1.mjs';
import { createOfficialTerrainElevationAgreementV1 } from '../../packages/rule-atoms/official-elevation-effective-size-rules-kernel-v1.mjs';
import { refreshOfficialReleaseRosterDerivedStateV2 } from '../../packages/product-composition/official-release-roster-state-v2.mjs';
import { hashStarcraftTmgContract as hash } from '../../packages/authoritative-engine/transition-v1.mjs';
import { atomicWrite } from '../lib/development-context.mjs';
import { attachWave4HostedSeats } from './wave4-hosted-agent-seats-v1.mjs';

export const WAVE4_AGENT_RELEASE = 'wave4-u98-c88-r50-pvp-data-engineering-v5';
export const WAVE4_AGENT_PRESET = 'alarak_prepositioned_round1_v1';
const sides = ['player1', 'player2'];
const need = (condition, code) => { if (!condition) throw Object.assign(new Error(code), {code}); };

// Offline composition of the same engineering Room used by the two-human host.
// An explicit mismatch never reaches a legacy factory or Provider.
export async function loadWave4AgentMatchInputsV1(root) {
  return compileWave4PvpDataCandidate(root, {includeBattlefieldAssets:true,
    includeReviewedBurrow:true, includePlayerRulings:true, includeAlarak:true});
}

export function wave4AgentAcceptanceRecipesV1() {
  return Object.fromEntries(sides.map((side, i) => [side, {
    factionRecordKey:'tactical_cards:tal_darim',
    tacticalCardRecordKeys:['forge','templar_archives','gateway'].map(id => 'tactical_cards:'+id),
    units:['alarak','zealot'].map(id => ({unitInstanceId:id+i,recordKey:'army_units:'+id,
      compositionKind:'small',upgradeNames:[]})),
  }]));
}

export async function wave4AgentSelectionV1(root, inputs) {
  const setup = (await loadWave3HumanMatchSetupsV1(root)).find(row => row.scale === 'Standard');
  return {releaseId:inputs.context.manifest.releaseId,manifestHash:inputs.context.manifest.manifestHash,
    datasetHash:inputs.dataset.datasetHash,abilityScope:WAVE4_ALARAK_SCOPE,
    setupId:setup.id,mapConfigurationHash:hash(wave3HumanMapConfiguration(setup)),
    preset:WAVE4_AGENT_PRESET};
}

export async function createWave4AgentMatchHostV1({root, directory, roomId, matchId,
  selection, inputs, automationConsent, decisionPorts, decisionMode = 'offline', createDecisionPort,
  pregameRosterPlans}) {
  need(automationConsent?.approved === true && automationConsent.approvedBy === 'human'
    && automationConsent.scope === 'current_match_bot_seats', 'WAVE4_AGENT_AUTOMATION_CONSENT_REQUIRED');
  need(inputs && selection && Object.keys(selection).length === 7, 'WAVE4_AGENT_EXPLICIT_SELECTION_REQUIRED');
  const expected = await wave4AgentSelectionV1(root, inputs);
  need(expected.releaseId === WAVE4_AGENT_RELEASE && hash(selection) === hash(expected),
    'WAVE4_AGENT_FROZEN_SELECTION_MISMATCH');
  need(['offline', 'hosted'].includes(decisionMode), 'WAVE4_AGENT_UNKNOWN_DECISION_MODE');
  const hosted = decisionMode === 'hosted';
  const runRoot = hosted ? 'build/wave4-hosted-agent' : 'build/wave4-agent-f7';
  need(path.resolve(directory).startsWith(path.join(root, runRoot)+path.sep),
    'WAVE4_AGENT_ISOLATED_DIRECTORY_REQUIRED');
  if (hosted) {
    need(typeof createDecisionPort === 'function' && decisionPorts == null, 'WAVE4_HOSTED_DECISION_FACTORY_REQUIRED');
    need(typeof roomId === 'string' && /^[A-Za-z0-9_-]+$/.test(roomId) && typeof matchId === 'string' && matchId.length > 0,
      'WAVE4_HOSTED_ROOM_AND_MATCH_ID_REQUIRED');
  } else {
    need(createDecisionPort == null && sides.every(side => typeof decisionPorts?.[side]?.decide === 'function'),
      'WAVE4_AGENT_TWO_DECISION_PORTS_REQUIRED');
  }
  const recipes = wave4AgentAcceptanceRecipesV1();
  const setup = (await loadWave3HumanMatchSetupsV1(root)).find(row => row.id === selection.setupId);
  const opening = prepareOfficialStandardEngineeringOpeningV1({releaseContext:inputs.context,
    dataset:inputs.dataset,snapshot:inputs.snapshot,roomId,recipes,
    mapConfiguration:wave3HumanMapConfiguration(setup),deploymentRecordKey:setup.deploymentRecordKey,
    missionRecordKey:'faction_cards:mission_hold_position',armySpendPolicy:OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY});
  const candidates = Object.entries(recipes).map(([sideKey,recipe]) => ({...recipe,sideKey,
    scaleId:'Standard',mineralBudget:2000,units:recipe.units.map(({upgradeNames,...unit}) =>
      ({...unit,upgrades:upgradeNames.map(upgradeName => ({upgradeName}))}))}));
  const scene = createWave4PvpScopedTableV1({inputs,opening,candidates,abilityScope:selection.abilityScope});
  // Named, declared acceptance preset. This is not evidence of a deployment game.
  const state = structuredClone(scene.state);
  delete state.officialCompetitiveMapRoomFreeze;
  state.board.terrain = state.board.terrain.filter(row => row.footprint?.minXMilliInches > 35000);
  state.board.accessPoints = [];
  state.board.specialTerrainAgreement = createOfficialSpecialTerrainAgreementV1({terrainEntries:
    state.board.specialTerrainAgreement.terrainEntries.filter(row => state.board.terrain.some(t => t.id === row.terrainId))});
  state.board.terrainElevationAgreement = createOfficialTerrainElevationAgreementV1({supportRelations:[]});
  const positions = {alarak0:[12,16],zealot0:[9,13],alarak1:[19,16],zealot1:[22,13]};
  for (const piece of state.pieces) {
    const [x,y] = positions[piece.id];
    Object.assign(piece,{isOnField:true,isInReserves:false,deploymentStatus:'deployed',leadingModelId:piece.models[0].id});
    piece.models.forEach((model,i) => Object.assign(model,{isOnField:true,elevation:'ground_level',
      xInches:x+(i===1?1:i===2?0.5:0)*(model.baseWidthInches+0.05),
      yInches:y+(i===2?0.866:0)*(model.baseDepthInches+0.05)}));
  }
  declareWave3EngineeringCoherencyV1(state,{planIdPrefix:roomId});
  const bound = await bindWave4TurretRoom({inputs,...scene,
    state:refreshOfficialReleaseRosterDerivedStateV2({context:inputs.context,state}),
    directory,humanConfirmed:true,humanParameterConstraints:true,
    scenario:{...scene.scenario,preset:selection.preset,prepositionedFixture:true,modelCalls:0}});
  const native = bound.open();
  let credentials;
  try {
    credentials = await native.create(roomId,bound.authority,{matchId});
    if (hosted) {
      return await attachWave4HostedSeats({native, bound, roomId, matchId, directory, credentials,
        automationConsent, createDecisionPort, pregameRosterPlans});
    }
  } catch (error) {
    native.close();
    throw error;
  }
  const current = () => native.store.loadRoom(roomId);
  const traceFile = revision => path.join(directory,'decision-'+String(revision).padStart(4,'0')+'.public.json');
  async function step() {
    const head = await current(), s = head.envelope.state;
    if (s.gameOver || s.terminal) return {terminal:true};
    // Ask each real seat for its authority-owned menu; do not infer reaction ownership.
    const menus = await Promise.all(sides.map(async side => ({side,
      value:await native.room.legalSpace({roomId,seatToken:credentials[side].seatToken})})));
    const available = menus.filter(({value}) => value.ok &&
      (value.legalSpace.finiteActions.length || value.legalSpace.parameterDomains.length));
    const acting = available.find(row => row.side === s.activeSideKey)
      || available.find(row => row.side === s.firstPlayerSideKey) || available[0];
    need(acting,'WAVE4_AGENT_NO_LEGAL_SUCCESSOR');
    const {side,value:{legalSpace}} = acting;
    const read = await native.room.readRoom({roomId,seatToken:credentials[side].seatToken});
    need(read.ok,'WAVE4_AGENT_PLAYER_VIEW_UNAVAILABLE');
    const observation = read.projection;
    // Decision ports receive the seat projection and legal menu only. No seed,
    // future dice, authority envelope, opposing private journal or final result.
    const queryEvidence = [];
    const queries = {validateSpatial(domainId, parameters) {
      const domain = legalSpace.parameterDomains.find(row => row.domainId === domainId);
      need(domain && ['move','run'].includes(domain.actionType), 'WAVE4_AGENT_SPATIAL_QUERY_OUTSIDE_MENU');
      let result;
      try { instantiateOfficialSelectedRosterSpatialActionV1(s,wave4SourceDomain(domain),parameters); result={ok:true}; }
      catch(error) {
        if (!/^(SELECTED_SPATIAL_|MODEL_BASE_GEOMETRY_|SPECIAL_TERRAIN_|FORCE_WALL_|TOKEN_)/u.test(error.message)) throw error;
        result={ok:false,code:error.code||error.message};
      }
      queryEvidence.push({kind:'validate_spatial',domainId,parameters,result,stateHash:head.envelope.stateHash,
        readOnly:true,futureDiceIncluded:false});
      return result;
    }};
    const decision = await decisionPorts[side].decide(structuredClone({observation,legalSpace}),queries);
    const proposal = decision?.proposal;
    need(proposal && decision.selectedReason && decision.risk,'WAVE4_AGENT_DECISION_REQUIRED');
    const pre = {mode:'agent_vs_agent',promptPack:'selfplay_agent_prompt',modelDecision:false,
      decisionSource:'offline_deterministic_policy',roomId,side,selection,
      stateRevision:head.stateRevision,stateHash:head.envelope.stateHash,
      playerObservation:observation,legalSpace,observationHash:hash(observation),legalSpaceHash:legalSpace.legalSpaceHash,
      ...decision,decision,queryEvidence,originalOutcomeWasAvailableAtDecisionTime:false,trainingTruth:false};
    await atomicWrite(traceFile(head.stateRevision),JSON.stringify(pre)+'\n');
    const before = await current();
    assert.equal(before.envelope.stateHash,head.envelope.stateHash);
    const committed = await native.commit({roomId,credential:credentials[side],operationKey:'offline-'+head.stateRevision,
      ...(proposal.kind === 'finite' ? {kind:'finite',select:row => row.actionKey === proposal.actionKey}
        : {select:row => row.domainId === proposal.domainId,parameters:() => proposal.parameters})});
    const receipt = committed.result.receipt;
    need(receipt.confirmationProofHash && receipt.refereeSignature,'WAVE4_AGENT_SIGNED_CONFIRMATION_REQUIRED');
    const after = await current();
    const checks = [];
    for (const seat of sides) {
      const input = {roomId,seatToken:credentials[seat].seatToken};
      const view = await native.room.readRoom(input);
      need(view.ok && view.projection.room.stateHash === after.envelope.stateHash
        && after.envelope.stateHash === receipt.postStateHash,'WAVE4_AGENT_DUAL_SEAT_STATE_MISMATCH');
      checks.push({seat,stateHash:view.projection.room.stateHash,signatureReplayCheck:'deferred_to_terminal'});
    }
    await atomicWrite(traceFile(head.stateRevision),JSON.stringify({...pre,
      receiptHash:receipt.journalHash,postStateHash:receipt.postStateHash,postStateRevision:receipt.postStateRevision,
      action:receipt.action,events:receipt.events,confirmationProofHash:receipt.confirmationProofHash,
      refereeSignature:receipt.refereeSignature,previewHash:committed.preview.previewSeal.contentHash,
      previewReadOnly:true,idempotentReplayVerified:committed.idempotentReplayVerified,
      hostConfirmCalls:1,hostApplyCalls:2,acceptedTransitions:1,idempotentApplyCalls:1,modelConfirmCalls:0,modelApplyCalls:0,checks})+'\n');
    return {terminal:false,revision:after.stateRevision,side,actionType:receipt.action.actionType};
  }
  return {native,bound,credentials,current,step,recipes,selection,close:() => native.close()};
}
