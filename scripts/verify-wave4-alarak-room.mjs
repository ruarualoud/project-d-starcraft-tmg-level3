import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { compileWave4PvpDataCandidate } from './compile-wave4-pvp-data-candidate.mjs';
import { createWave4PvpScopedTableV1, WAVE4_ALARAK_SCOPE } from './support/wave4-pvp-scoped-table-v1.mjs';
import { bindWave4TurretRoom } from './support/wave4-turret-room-v1.mjs';
import { loadWave3HumanMatchSetupsV1, wave3HumanMapConfiguration } from '../packages/product-composition/wave3-human-match-v1.mjs';
import { prepareOfficialStandardEngineeringOpeningV1, OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY } from '../packages/product-composition/official-standard-room-factory-v1.mjs';
import { declareWave3EngineeringCoherencyV1 } from './support/wave3-room-boundary-fixture-v1.mjs';
import { refreshOfficialReleaseRosterDerivedStateV2 } from '../packages/product-composition/official-release-roster-state-v2.mjs';
import { createOfficialSpecialTerrainAgreementV1 } from '../packages/rule-atoms/official-special-terrain-rules-kernel-v1.mjs';
import { createOfficialTerrainElevationAgreementV1 } from '../packages/rule-atoms/official-elevation-effective-size-rules-kernel-v1.mjs';
import { timingParameters } from './support/wave4-timing-room-v1.mjs';
import { describeNativeActionFormV1, compileNativeActionFormValuesV1 } from '../packages/client-domain/native-action-form-v1.mjs';
import { atomicWrite } from './lib/development-context.mjs';

import { alarakPaymentChoices, payAlarakDamage, highlordLostSupply, alarakSacrificeReduction } from '../packages/product-composition/official-alarak-payment-v1.mjs';
import { projectOfficialMeleeFamilyModifiersV1 } from '../packages/product-composition/official-melee-family-projection-v1.mjs';
import { HIGHLORD, EMPOWER, WAVE, SACRIFICE, WRATH } from '../packages/source-data/official-alarak-source-v1.mjs';
import { projectOfficialCharacteristicStatusFamilyModifiersV1 } from '../packages/product-composition/official-characteristic-status-family-adapter-v1.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const inputs = await compileWave4PvpDataCandidate(root, {includeBattlefieldAssets:true,includeReviewedBurrow:true,includePlayerRulings:true,includeAlarak:true});
const recipes=Object.fromEntries(['player1','player2'].map((side,i)=>[side,{factionRecordKey:'tactical_cards:tal_darim',
  tacticalCardRecordKeys:['tactical_cards:forge','tactical_cards:templar_archives','tactical_cards:gateway'],
  units:['alarak','zealot'].map(key=>({unitInstanceId:key+i,recordKey:'army_units:'+key,compositionKind:'small',upgradeNames:[]}))}]));
const setup = (await loadWave3HumanMatchSetupsV1(root)).find(row => row.scale === 'Standard');
const roomId = 'wave4-alarak-v31';
function tableFor(recipes) {
  const candidates = Object.entries(recipes).map(([sideKey, recipe]) => ({ ...recipe, sideKey, scaleId: 'Standard',
    mineralBudget: 2000, units: recipe.units.map(({ upgradeNames, ...row }) =>
      ({ ...row, upgrades: upgradeNames.map(upgradeName => ({ upgradeName })) })) }));
  const opening = prepareOfficialStandardEngineeringOpeningV1({ releaseContext: inputs.context, dataset: inputs.dataset,
    snapshot: inputs.snapshot, roomId, recipes, mapConfiguration: wave3HumanMapConfiguration(setup),
    deploymentRecordKey: setup.deploymentRecordKey, missionRecordKey: 'faction_cards:mission_hold_position',
    armySpendPolicy: OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY });
  return createWave4PvpScopedTableV1({ inputs, opening, candidates, abilityScope: WAVE4_ALARAK_SCOPE });
}
const scene = tableFor(recipes);
assert.deepEqual(inputs.artifacts.armyBuilder.catalogueSelection.excludedRecordKeys,['army_units:archon']);
const routes=scene.sourceDefinitionIds.filter(id=>id.startsWith('unit:alarak/'));
assert.equal(new Set(routes).size,8);
const state=structuredClone(scene.state);
Object.assign(state,{phase:'assault',stage:'activation_phases',activeSideKey:'player1',firstPlayerSideKey:'player1',
  phaseFirstActorByRound:{'1:assault':{round:1,phase:'assault',chosenFirstActorSideKey:'player1'}}});
// Isolate payment and weapon continuation at legal, on-field positions.
delete state.officialCompetitiveMapRoomFreeze;
state.board.terrain = state.board.terrain.filter(row => row.footprint?.minXMilliInches > 35000);
state.board.accessPoints = [];
state.board.specialTerrainAgreement = createOfficialSpecialTerrainAgreementV1({ terrainEntries:
  state.board.specialTerrainAgreement.terrainEntries.filter(row => state.board.terrain.some(terrain => terrain.id === row.terrainId)) });
state.board.terrainElevationAgreement = createOfficialTerrainElevationAgreementV1({ supportRelations: [] });
const positions={alarak0:[12,16],zealot0:[9,13],alarak1:[19,16],zealot1:[22,13]};
for(const piece of state.pieces.filter(piece=>positions[piece.id])){
  Object.assign(piece,{isOnField:true,isInReserves:false,deploymentStatus:'deployed',activatedPhases:{...piece.activatedPhases,movement:true},leadingModelId:piece.models[0].id});
  if (piece.id === 'alarak1') piece.damageMarker = 1;
  const [x,y]=positions[piece.id];
  piece.models.forEach((model,i)=>Object.assign(model,{isOnField:true,elevation:'ground_level',
    xInches:x+(i===1?1:i===2?0.5:0)*(model.baseWidthInches+0.05),yInches:y+(i===2?0.866:0)*(model.baseDepthInches+0.05)}));
}
declareWave3EngineeringCoherencyV1(state,{planIdPrefix:roomId});
// Isolate the three printed supply thresholds and a lethal payment without a second match.
function verifyPaymentBoundaries() {
  const armies = structuredClone(recipes);
  armies.player1.tacticalCardRecordKeys = ['tactical_cards:gateway', 'tactical_cards:gateway'];
  for (const n of [1, 2]) armies.player1.units.push({ ...armies.player1.units[1], unitInstanceId: 'loss-' + n });
  const view = structuredClone(tableFor(armies).state);
  const actor = view.pieces.find(piece => piece.id === 'alarak0');
  const thresholds = [];
  for (const lostSupply of [0, 2, 4, 6]) {
    if (lostSupply) {
      const casualty = view.pieces.find(piece => piece.id === ['zealot0', 'loss-1', 'loss-2'][lostSupply / 2 - 1]);
      Object.assign(casualty, { currentSupply: 0, currentModels: 0, isDestroyed: true, isInReserves: false });
      casualty.models.forEach(model => Object.assign(model, { isDestroyed: true, isOnField: false }));
    }
    assert.equal(highlordLostSupply(view, actor), lostSupply);
    const melee = projectOfficialMeleeFamilyModifiersV1(view.officialMeleeFamilySourceBundle, view, { pieceId: actor.id });
    assert.equal(melee.devastatingCharge.impactDicePerEligibleModel, 6);
    assert.equal(melee.additionalImpactDicePerEligibleModel, lostSupply >= 2 ? 3 : 0);
    const modifiers = projectOfficialCharacteristicStatusFamilyModifiersV1(view.officialCharacteristicStatusFamilySourceBundle,
      view, { pieceId: actor.id, context: { attackKind: 'close_combat', weaponName: 'Bane Blades' } });
    const instant = modifiers.closeCombatInstantSourceDefinitionId === HIGHLORD;
    assert.equal(instant, lostSupply >= 4);
    const reduction = alarakSacrificeReduction(view, actor, 4);
    assert.equal(reduction, lostSupply >= 6 ? 3 : 2);
    assert.equal(alarakSacrificeReduction(view, actor, 1), 1);
    thresholds.push({ lostSupply, impactDice: 6 + melee.additionalImpactDicePerEligibleModel, instant, reduction });
  }
  const wounded = structuredClone(state);
  const source = wounded.pieces.find(piece => piece.id === 'alarak0');
  const donor = wounded.pieces.find(piece => piece.id === 'zealot0');
  donor.damageMarker = 5;
  const choices = alarakPaymentChoices(wounded, source);
  assert.ok(choices.length > 1 && choices.every(choice => choice.donorId === donor.id));
  const selected = choices.at(-1);
  const paid = payAlarakDamage(wounded, source, selected.id, WAVE);
  assert.equal(paid.casualtyModelIds.length, 1);
  assert.ok(donor.models.find(model => model.id === paid.casualtyModelIds[0]).isDestroyed);
  assert.equal(donor.currentModels, 2);
  for (let i = 0; !donor.isDestroyed && i < 5; i++) {
    payAlarakDamage(wounded, source, alarakPaymentChoices(wounded, source)[0].id, WRATH);
  }
  assert.equal(donor.isDestroyed, true);
  assert.equal(donor.currentSupply, 0);
  assert.deepEqual(alarakPaymentChoices(wounded, source), []);
  return { thresholds, lethalPayment: { selectedModel: paid.casualtyModelIds[0], modelsAfter: 2,
    destroyedDonorEligible: false }, fullMatch: false };
}
const boundaries = verifyPaymentBoundaries();
await atomicWrite(path.join(root, 'docs/development/wave4/evidence/alarak-boundaries.public.json'),
  JSON.stringify(boundaries, null, 2) + '\n');
if (process.argv.includes('--boundaries-only')) {
  console.log(JSON.stringify(boundaries));
  process.exit(0);
}
const directory=await fs.mkdtemp(path.join(root,'build/wave4-web/alarak-'));
const bound=await bindWave4TurretRoom({inputs,...scene,state:refreshOfficialReleaseRosterDerivedStateV2({context:inputs.context,state}),
  directory,roundControl:false});
const room=bound.open();
try {
  // Keep the signed armour roll reproducible and exercise positive incoming damage.
  const seats = await room.create(roomId, bound.authority, { matchId: 'sc-match-d7c49ec5-a1db-4638-8c69-513606ec1eb0' });
  async function current() {
    const head=await room.store.loadRoom(roomId);
    return {world:head.envelope.state,menu:bound.runtime.enumerate(head.envelope.state,{matchBinding:head.envelope.matchBinding}),head};
  }
  async function commit(item, parameters, key) {
    assert.ok(item,'missing '+key);
    if ([EMPOWER, WAVE, SACRIFICE, WRATH].includes(item.definitionId)) {
      const form = describeNativeActionFormV1(item);
      assert.equal(form.supported, true, JSON.stringify(form.missing));
      const proposal = compileNativeActionFormValuesV1(form, parameters ?? timingParameters(item));
      assert.equal(proposal.complete, true, JSON.stringify(proposal));
      assert.deepEqual(proposal.parameters, parameters ?? timingParameters(item));
    }
    return room.commit({roomId,credential:seats[item.sideKey],operationKey:key,...(item.domainId
      ?{select:d=>d.domainId===item.domainId,parameters:()=>parameters??timingParameters(item)}
      :{kind:'finite',select:d=>d.action.actionType===item.actionType})});
  }
  let {menu}=await current();
  const empower=menu.parameterDomains.find(d=>d.definitionId===EMPOWER);
  await commit(empower,null,'empower');
  const empowered=await current();
  assert.equal(empowered.world.pieces.find(p=>p.id==='zealot0').damageMarker,2);
  const buff=projectOfficialCharacteristicStatusFamilyModifiersV1(empowered.world.officialCharacteristicStatusFamilySourceBundle,empowered.world,
    {pieceId:'alarak0',context:{attackKind:'close_combat',weaponName:'Bane Blades'}});
  assert.equal(buff.rateOfAttackModifier,4);
  const wave=empowered.menu.parameterDomains.find(d=>d.definitionId===WAVE);
  await commit(wave,{...timingParameters(wave),targetUnitId:'alarak1'},'wave');
  let reacted=false;
  for(let i=0;i<15;i++){
    const {world,menu}=await current();
    if (!world.pendingOfficialAutomaticHits && !world.pendingOfficialReactionWindow) break;
    const reaction=menu.parameterDomains.find(d=>d.definitionId===SACRIFICE);
    const item=reaction||menu.parameterDomains.find(d=>d.actionType.includes('pass_reaction'))||menu.parameterDomains[0]||menu.candidates[0];
    await commit(item,null,'wave-'+i);
    if(reaction)reacted=true;
  }
  const after=await current();
  assert.equal(after.world.pendingOfficialAutomaticHits,undefined);
  assert.ok(reacted,'Sacrifice was not signed');
  assert.equal(after.world.pieces.find(p=>p.id==='zealot1').damageMarker,2);
  const events=after.world.log.flatMap(row=>row.events||[]);
  assert.ok(events.some(e=>e.type==='reaction_resource_paid' && e.resourceType==='PE' && e.resourceCost===1));
  const damagePool = events.find(event => event.type === 'automatic_hits_damage_reaction_resumed' && event.targetId === 'alarak1').damagePool;
  assert.equal(damagePool.priorDamageMarker, 1);
  assert.equal(damagePool.appliedReduction, Math.min(damagePool.incomingDamage, 2));
  assert.equal(after.world.pieces.find(piece => piece.id === 'alarak1').damageMarker,
    1 + damagePool.incomingDamage - damagePool.appliedReduction);
  const wrath = after.menu.parameterDomains.find(domain => domain.definitionId === WRATH);
  await commit(wrath, null, 'wrath');
  const granted = await current();
  const run = granted.menu.parameterDomains.find(domain => domain.actionType === 'run');
  assert.deepEqual(granted.menu.parameterDomains.map(domain => domain.actionType), ['run']);
  assert.equal(granted.world.pendingOfficialHighlordRun.distanceInches, 4);
  const leader = granted.world.pieces.find(piece => piece.id === 'alarak0').models[0].id;
  const point = { xMilliInches: 12000, yMilliInches: 18000, elevation: 'ground_level', supportTerrainIds: [] };
  await commit(run, { leadingModelId: leader, placements: [], path: [point] }, 'granted-run');
  const final = await current();
  assert.equal(final.world.pendingOfficialHighlordRun, undefined);
  assert.equal(final.world.pieces.find(piece => piece.id === 'alarak0').models[0].yInches, 18);
  assert.equal(final.world.pieces.find(piece => piece.id === 'alarak0').activatedPhases.assault, true);
  const payments = final.world.log.flatMap(row => row.events || []).filter(event => event.type === 'alarak_friendly_damage_paid');
  assert.deepEqual(payments.map(event => event.definitionId).sort(), [WAVE, EMPOWER, SACRIFICE, WRATH].sort());
  const proof={releaseId:inputs.context.manifest.releaseId,abilityScope:WAVE4_ALARAK_SCOPE,selectedRecords:118,baseDiameterMm:40,officialBase:false,
    signedActions:final.head.stateRevision,stateHash:final.head.envelope.stateHash,definitionIds:routes,empowerRoaBuff:buff.rateOfAttackModifier,
    sacrificePaidPE:1, sacrifice:{incoming:damagePool.incomingDamage,reduction:damagePool.appliedReduction,
      previousDamage:damagePool.priorDamageMarker,finalDamage:damagePool.totalDamageAfterReduction},
    payments:payments.map(({definitionId,targetId,damage,casualtyModelIds})=>({definitionId,targetId,damage,casualtyModelIds})),
    run:{grantedInches:4,travelledInches:2,normalAssaultActionSpent:true},fullMatch:false};
  await atomicWrite(path.join(root,'docs/development/wave4/evidence/alarak-room.public.json'),JSON.stringify(proof,null,2)+'\n');
  console.log(JSON.stringify(proof));
} finally {room.close();}
