import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import {createWave4PvpCocoonSkirmishRosters,createWave4PvpCocoonStandardRosters,createWave4PvpRoachlingSkirmishRosters,
  createWave4PvpFireWallTokenSkirmishRosters,createWave4PvpFireWallTokenStandardRosters,createWave4PvpFullBudgetStandardRosters,
  createWave4PvpRosterCandidates} from './compile-wave4-pvp-data-candidate.mjs';
import {openWave3EngineeringStoreV1} from './support/wave3-room-boundary-fixture-v1.mjs';
import {readWave4FullStandardBudgetBySide,wave4PvpEntryWitness,wave4PvpPylonEntryWitness,hasWave4DirectedAbilityScope,WAVE4_CERTIFIED_ABILITY_SCOPE,WAVE4_TERRAIN_ABILITY_SCOPE,
  WAVE4_FORMATION_TERRAIN_ABILITY_SCOPE,WAVE4_COMPOUND_TERRAIN_ABILITY_SCOPE,WAVE4_FIREBAT_ABILITY_SCOPE,WAVE4_SIEGE_TEMPLATE_ABILITY_SCOPE,
  WAVE4_REAVER_ABILITY_SCOPE,WAVE4_ROACHLING_ABILITY_SCOPE,WAVE4_PHASE_PASS_ABILITY_SCOPE,WAVE4_PHASE_PRISM_ABILITY_SCOPE,hasWave4SlayerElevatedScope,WAVE4_PVP_COCOON_DEFINITION_IDS,hasWave4CocoonScope,hasWave4CreepScope,hasWave4TacticsScope,WAVE4_PVP_SCANNER_SWEEP_ID,WAVE4_PVP_ADDED_TACTICS,readWave4PvpBoundTactics,hasWave4TimingScope,hasWave4ReserveAuraScope,hasWave4PylonAbilityScope,hasWave4ReaverScope,hasWave4RosterAbilityScope,WAVE4_PVP_REAVER_DEFINITIONS,
  WAVE4_PVP_STUKOV_DEFINITIONS,WAVE4_PVP_TURRET_DEFINITIONS,WAVE4_PVP_TAL_DARIM_DEFINITIONS,WAVE4_PVP_PYLON_DEFINITIONS,
  WAVE4_TOKEN_LEADING_COHERENCY_ABILITY_SCOPE,WAVE4_TOKEN_ROUND_END_FIRE_WALL_ABILITY_SCOPE,hasWave4TokenRoundEndScope,
  hasWave4FireWallScope,hasWave4StukovCombatScope,hasWave4InfestedTurretScope,hasWave4SiegeDetonationScope,hasWave4SiegeTemplateScope}
  from './support/wave4-pvp-scoped-table-v1.mjs';
import {wave4AbilityIntent,wave4ReaverMatchIntent,wave4RoachlingPlacementIntent,
  wave4SourceDomain as sourceDomain} from './support/wave4-pvp-ability-witness-v1.mjs';
import {fillWave4NativeFormUiV1} from './support/wave4-native-form-ui-v1.mjs';
import {timingParameters} from './support/wave4-timing-room-v1.mjs';
import {verifyWave4SiegeSettlements} from './support/wave4-siege-settlement-witness-v1.mjs';
import {verifyWave4FirebatSettlements} from './support/wave4-firebat-settlement-witness-v1.mjs';
import {allowsOfficialTemplateAdaptiveBatchOrderV13} from '../packages/rule-atoms/official-template-batch-order-policy-v13.mjs';
import {OFFICIAL_EXPLICIT_PHASE_PASS_HANDOFF_V1,hasOfficialPhaseActivationAvailableV1}
  from '../packages/rule-atoms/official-phase-activation-availability-v1.mjs';
import {usesWave3FaqClarifications} from '../packages/rule-atoms/official-wave3-faq-clarifications-v1.mjs';
import {OFFICIAL_BEFORE_CASUALTY_BATCH_POLICY_V1,hasOfficialFireWallBeforeCasualtyPolicyV1}
  from '../packages/rule-atoms/official-before-casualty-batch-v1.mjs';
import {allowsOfficialSpawnRoundSpecialAbilityV1,OFFICIAL_PROXY_PYLON_DEFINITION_ID} from '../packages/rule-atoms/official-spawn-round-ability-lock-v1.mjs';
import {inspectOfficialMultiModelCasualtySelectionV1} from '../packages/rule-atoms/official-multi-model-casualty-resolution-kernel-v1.mjs';
import {createOfficialSelectedRosterSpatialActionRuntimeV1,instantiateOfficialSelectedRosterSpatialActionV1}
  from '../packages/product-composition/official-selected-roster-spatial-action-runtime-v1.mjs';
import {createOfficialSummonedActionRuntimeV1} from '../packages/product-composition/official-summoned-action-runtime-v1.mjs';
import {createOfficialUnitLifecycleFamilyAdapterV1,
  prepareOfficialTokenLeadingUnitPlacementV1} from '../packages/product-composition/official-unit-lifecycle-family-adapter-v1.mjs';
import {createOfficialCreepCardComponentAdapterV2,
  prepareOfficialTokenLeadingOriginPlacementV1} from '../packages/product-composition/official-battlefield-asset-family-adapter-v1.mjs';
import {inspectOfficialSelectedRosterRangedTargetGeometryV1} from '../packages/product-composition/official-selected-roster-ranged-action-runtime-v1.mjs';
import {readOfficialFactionUnitConversionV1} from '../packages/rule-atoms/official-faction-unit-conversion-v1.mjs';
import {OFFICIAL_FIREBAT_STIMPACK_ID,OFFICIAL_INCINERATOR_GAUNTLETS_ID} from '../packages/source-data/official-firebat-source-v1.mjs';
import {OFFICIAL_COCOON_MORPH_DEFINITION_ID} from '../packages/source-data/official-respawn-morph-data-bundle-v1.mjs';
import {OFFICIAL_ROACHLING_INFESTATION_DEFINITION_ID} from '../packages/source-data/official-summon-data-bundle-v1.mjs';
import {prepareOfficialFireWallPlacementV1} from '../packages/product-composition/official-firebat-fire-wall-v1.mjs';
import {createOfficialBattlefieldTokenPhysicalFootprintV1,createOfficialModelBaseFootprintV1,
  evaluateOfficialPhysicalFootprintRelationV1} from '../packages/rule-atoms/official-model-base-geometry-rules-kernel-v1.mjs';
import {atomicWrite} from './lib/development-context.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const directory=path.resolve(process.argv[2]);
assert.ok(directory.startsWith(path.join(root,'build/wave4-web')+path.sep));
const service=JSON.parse(await fs.readFile(path.join(directory,'service.json'),'utf8'));
const origin=service.origin;
assert.match(origin,/^http:\/\/127\.0\.0\.1:[1-9][0-9]{0,4}$/u);
assert.equal(service.liveEnabled,false);
const armyKey='@project-d/starcraft-tmg/product/v1/army-lists';
const results=[];
const continueRound=process.argv.includes('--continue-round');
const manualOnly=process.argv.includes('--manual-only');
const continueMatch=process.argv.includes('--continue-match');
const replayTerminal=process.argv.includes('--replay-terminal');
const combatCheckpoint=process.argv.includes('--combat-checkpoint');
const resumeOpening=process.argv.includes('--resume-opening');
const reuseSiegeLineup=process.argv.includes('--reuse-siege-lineup');
const fromOpening=process.argv.includes('--from-opening');
const originalRooms=process.argv.includes('--original-rooms');
const fullBudgetStandard=process.argv.includes('--full-budget-standard');
const onlyScale=process.argv.find(arg=>arg.startsWith('--scale='))?.slice(8);
const restoredAlarak=process.argv.includes('--restored-alarak');
if(restoredAlarak)assert.ok(onlyScale==='Standard'&&process.argv.length===5,'A restored v31 room uses --scale=Standard --restored-alarak');
const openingRoom=process.argv.find(arg=>arg.startsWith('--room='))?.slice(7);
assert.ok([continueRound,manualOnly,continueMatch,combatCheckpoint,resumeOpening].filter(Boolean).length<=1);
assert.ok(!onlyScale||!continueRound&&!manualOnly&&service.setups.some(row=>row.scale===onlyScale));
assert.ok(!originalRooms||continueMatch||continueRound||combatCheckpoint);
assert.ok(!fromOpening||continueMatch||combatCheckpoint);
assert.ok(!replayTerminal||continueMatch&&fromOpening);
assert.ok(!reuseSiegeLineup||onlyScale==='Standard'&&!continueRound&&!manualOnly&&!continueMatch&&!combatCheckpoint&&!resumeOpening);
assert.ok(!resumeOpening||openingRoom);
assert.ok(!openingRoom||(resumeOpening||fromOpening&&(continueMatch||combatCheckpoint))
  &&onlyScale&&/^product-wave4-pvp-[a-f0-9-]{36}$/u.test(openingRoom));
const browser=combatCheckpoint?null:await chromium.launch({
  headless:true,...(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{}),
});
const abilityScope=originalRooms?undefined:service.newRoomAbilityScope;
const directedAbilities=hasWave4DirectedAbilityScope(abilityScope);
const siege=hasWave4SiegeTemplateScope(abilityScope);
const detonation=hasWave4SiegeDetonationScope(abilityScope);
const turretScope=hasWave4InfestedTurretScope(abilityScope);
const stukovScope=hasWave4StukovCombatScope(abilityScope);
const fireWallScope=hasWave4FireWallScope(abilityScope);
const reaverScope=abilityScope===WAVE4_REAVER_ABILITY_SCOPE;
const talDarimScope=hasWave4RosterAbilityScope(abilityScope);
const pylonScope=hasWave4PylonAbilityScope(abilityScope);
const reserveAuraScope=hasWave4ReserveAuraScope(abilityScope);
const timingScope=hasWave4TimingScope(abilityScope);
const tacticsScope=hasWave4TacticsScope(abilityScope);
const creepScope=hasWave4CreepScope(abilityScope);
const slayerElevatedScope=hasWave4SlayerElevatedScope(abilityScope);
const phasePassScope=abilityScope===WAVE4_PHASE_PASS_ABILITY_SCOPE;
const tokenRoundEndScope=hasWave4TokenRoundEndScope(abilityScope);
const tokenFireWallScope=abilityScope===WAVE4_TOKEN_ROUND_END_FIRE_WALL_ABILITY_SCOPE;
const roachlingCandidate=tokenRoundEndScope||abilityScope===WAVE4_ROACHLING_ABILITY_SCOPE;
const cocoonCandidate=tokenRoundEndScope||!slayerElevatedScope&&hasWave4CocoonScope(abilityScope);
const includesRoachling=scale=>roachlingCandidate&&(!tokenFireWallScope||scale==='Standard');
const includesCocoon=scale=>cocoonCandidate&&(!tokenFireWallScope||scale==='Standard');
const tacticsLabel=tokenFireWallScope?'-token-round-end-fire-wall'
  :abilityScope===WAVE4_TOKEN_LEADING_COHERENCY_ABILITY_SCOPE?'-token-leading-coherency':tokenRoundEndScope?'-token-round-end'
  :abilityScope===WAVE4_PHASE_PRISM_ABILITY_SCOPE?'-phase-prism':phasePassScope?'-explicit-phase-pass':slayerElevatedScope?'-slayer-elevated':roachlingCandidate?'-roachling':cocoonCandidate?'-cocoon':creepScope?'-creep-displacement':'-tactics';
const timingDefinitionIds=new Set(timingScope?JSON.parse(await fs.readFile(path.join(root,
  'content/source-releases/wave4-20261127/abilities/ability-diff.json'),'utf8')).timingReactionDefinitionIds:[]);
assert.ok(!reuseSiegeLineup||abilityScope===WAVE4_SIEGE_TEMPLATE_ABILITY_SCOPE);
assert.ok(!fullBudgetStandard||reserveAuraScope&&onlyScale==='Standard');
const flamer=siege||abilityScope===WAVE4_FIREBAT_ABILITY_SCOPE;
const evidenceBase='pvp-engineering-web'+(tacticsScope?(fullBudgetStandard?tacticsLabel+'-full-budget':tacticsLabel):timingScope?(fullBudgetStandard?'-timing-full-budget':'-timing'):fullBudgetStandard?'-tal-darim-full-budget':reserveAuraScope?'-tal-darim-reserve-aura':pylonScope?'-tal-darim-pylon':talDarimScope?'-tal-darim':reaverScope?'-reaver':fireWallScope?'-fire-wall':stukovScope?'-stukov-combat':turretScope?'-infested-turret':detonation?'-siege-detonation':siege?'-siege-template':flamer?'-firebat':abilityScope===WAVE4_COMPOUND_TERRAIN_ABILITY_SCOPE?'-compound-terrain'
  :abilityScope===WAVE4_FORMATION_TERRAIN_ABILITY_SCOPE?'-formation-terrain'
  :abilityScope===WAVE4_TERRAIN_ABILITY_SCOPE?'-terrain'
  :abilityScope===WAVE4_CERTIFIED_ABILITY_SCOPE?'-certified'
  :directedAbilities?'-directed':abilityScope?'-abilities':'');
const evidenceDirectory=path.join(root,'docs/development/wave4/evidence');
const openingEvidence=onlyScale?path.join(directory,evidenceBase+'-'+onlyScale.toLowerCase()+'.public.json')
  :path.join(evidenceDirectory,evidenceBase+'.public.json');
const roundEvidence=path.join(evidenceDirectory,evidenceBase+'-round.public.json');
const baseCandidates=fullBudgetStandard?createWave4PvpFullBudgetStandardRosters():createWave4PvpRosterCandidates({firebatFlamerUpgrade:flamer,siegeTemplateDemo:siege,
  stukovCombatDemo:stukovScope,fireWallDemo:fireWallScope,reaverDemo:reaverScope,talDarimStandard:talDarimScope});
const candidates=tokenFireWallScope?[...createWave4PvpFireWallTokenSkirmishRosters(),...createWave4PvpFireWallTokenStandardRosters()]
  :cocoonCandidate?[...(roachlingCandidate?createWave4PvpRoachlingSkirmishRosters():createWave4PvpCocoonSkirmishRosters()),
  ...createWave4PvpCocoonStandardRosters()]:baseCandidates;
const domainButton=(page,domain)=>page.getByTestId('native-domain-'+domain.domainId);

async function verifyManualBuilder(page,setup){
  await page.goto(origin+'/army?matchSetupId='+encodeURIComponent(setup.id));
  await page.getByTestId('army-new-Zerg').click();
  await page.getByText("Stukov's Forces",{exact:true}).click();
  await page.getByText(/^(Roster|编队) \(0\)$/u).click();
  await page.getByText(/^\+ (Add Unit|添加单位)$/u).click();
  const search=page.getByPlaceholder(/^(Search units\.\.\.|搜索单位\.\.\.)$/u);
  await search.fill('Raven');
  await page.getByText(/^(No matching units|无匹配单位)$/u).waitFor();
  await search.fill('Goliath');
  await page.getByText('Goliath',{exact:true}).waitFor();
  await page.getByText(/^(Small|小队) /u).click();
  await page.getByText(/^(Roster|编队) \(1\)$/u).waitFor();
  await page.getByText(/^(Save|保存)$/u).click();
  await page.getByTestId('army-new-Zerg').waitFor();
  const army=await page.evaluate(key=>JSON.parse(localStorage.getItem(key))[0],armyKey);
  assert.equal(army.factionCardId,'stukov_s_forces');
  assert.equal(army.mineralsLimit,setup.minerals);
  assert.equal(army.officialDatasetHash,setup.officialDatasetHash);
  assert.ok(army.missionId&&army.deploymentId);
  assert.deepEqual(army.roster.map(row=>[row.unitId,row.size]),[['goliath','small']]);
  return {scale:setup.scale,mineralBudget:setup.minerals,factionCardId:army.factionCardId,unitId:'goliath',
    manualBuilderSaved:true,illegalRavenUnavailable:true,fullMatchAdmission:false};
}

async function importRoster(page,setup,side){
  const candidate=candidates.find(row=>row.sideKey===side&&row.scaleId===setup.scale);
  const wait=page.waitForResponse(row=>row.request().method()==='GET'
    &&/(?:\/roster-planning\/v1\/match-setup|\/product\/v1\/lineups\/[a-f0-9-]{36}\/setup)$/u.test(new URL(row.url()).pathname));
  await page.getByTestId('lineup-edit').click();
  const response=await wait;
  assert.equal(response.ok(),true,await response.text());
  const {catalogue,setup:builderSetup}=await response.json();
  assert.equal(builderSetup.id,setup.id);
  assert.equal(builderSetup.releaseSelection?.abilityScope,abilityScope??null);
  assert.equal(catalogue.source.releaseSourceHash,service.sourceHash);
  assert.ok(!catalogue.units.some(row=>['alarak','archon','infested_goliath','infested_siege_tank'].includes(row.id)));
  const faction=catalogue.cards.find(row=>'tactical_cards:'+row.id===candidate.factionRecordKey);
  if(faction.id==='stukov_s_forces'){
    const eligible=catalogue.eligibleUnitIdsByFactionCard[faction.id];
    assert.ok(eligible.includes('goliath')&&!eligible.includes('raven'));
  }
  const name='Wave4 '+setup.minerals+' '+side;
  const lines=['=== '+name+' ===','Faction: '+faction.faction,'Minerals: '+setup.minerals,'[FC] '+faction.name];
  for(const key of candidate.tacticalCardRecordKeys){
    const card=catalogue.cards.find(row=>'tactical_cards:'+row.id===key);
    lines.push('[TC] '+card.name+' ('+card.cost+'gas)');
  }
  candidate.units.forEach((entry,index)=>{
    const unit=catalogue.units.find(row=>'army_units:'+row.id===entry.recordKey);
    const profile=entry.compositionKind==='large'?unit.largeProfile:unit.smallProfile;
    lines.push((index+1)+'. '+unit.name+' ['+unit.unitType+'/'+entry.compositionKind+'] '+profile.cost+'M'
      +(entry.upgrades.length?' +upg: '+entry.upgrades.map(row=>row.upgradeName).join(', '):''));
  });
  const importButton=page.getByText(/^(Import Army|导入军表)$/iu);
  await importButton.click();
  await page.locator('textarea').fill([...lines,'=== END ==='].join('\n'));
  await importButton.last().click();
  await page.waitForFunction(({key,name})=>JSON.parse(localStorage.getItem(key)||'[]').some(army=>army.name===name),{key:armyKey,name});
  const army=await page.evaluate(({key,name})=>JSON.parse(localStorage.getItem(key)).find(row=>row.name===name),{key:armyKey,name});
  assert.equal(army.officialDatasetHash,catalogue.source.officialDatasetHash);
  assert.equal(army.mineralsLimit,setup.minerals);
  assert.deepEqual(army.roster.map(row=>[row.unitId,row.size,row.activeUpgrades.map(index=>row.availableUpgrades[index].name).sort()]),
    candidate.units.map(row=>[row.recordKey.split(':')[1],row.compositionKind,row.upgrades.map(upgrade=>upgrade.upgradeName).sort()]));
  await page.getByTestId('army-return-to-lineup').click();
  await page.getByTestId('lineup-army-'+army.id).click();
}

async function enter(page,side){
  const [entering,exchange]=await Promise.all([
    page.waitForResponse(row=>row.url().endsWith('/enter')&&row.request().method()==='POST',{timeout:240000}),
    page.waitForResponse(row=>row.url().endsWith('/recovery-exchange')&&row.request().method()==='POST',{timeout:240000}),
    page.getByTestId('lineup-enter').click(),
  ]);
  const {joinUrl}=await entering.json();
  const roomId=new URL(joinUrl).pathname.split('/').at(-1);
  const {result}=await exchange.json();
  assert.equal(result.credential.seatKey,side);
  await page.getByTestId('battlefield-map-contract-v1').waitFor();
  return {...result.credential,roomId};
}
async function roomApi(page,credential,roomId,op,body){
  const url=origin+'/starcraft-tmg-level3/api/v1/rooms/'+roomId+(op?'/'+op:'');
  let response;
  try{
    response=await page.request.fetch(url,{method:body===undefined?'GET':'POST',timeout:op==='replay'?600000:180000,
      maxRetries:body===undefined||['legal-space','apply'].includes(op)?3:0,
      headers:{authorization:'Bearer '+credential.seatToken,connection:'close'},...(body===undefined?{}:{data:body})});
  }catch(error){
    const diagnostic=String(error.message).split('\n')[0].match(/ECONNRESET|ECONNREFUSED|ETIMEDOUT|Timeout/u)?.[0];
    throw Error('WAVE4_WEB_REQUEST_FAILED:'+(op||'projection')+':'+(diagnostic||'transport'));
  }
  const result=await response.json();
  assert.equal(response.ok()&&result.result?.ok!==false,true,
    [result.reason||result.result?.reason||op,result.result?.message||result.message].filter(Boolean).join(': '));
  return result.result||result;
}
async function reenter(page,seat,roomId){
  const {recovery}=await roomApi(page,seat,roomId,'recovery-tickets',{});
  await page.goto('about:blank');
  const exchange=page.waitForResponse(row=>row.url().endsWith('/recovery-exchange')&&row.request().method()==='POST');
  await page.goto(origin+'/room/'+roomId+'#recovery='+encodeURIComponent(recovery.recoveryToken));
  const {result}=await (await exchange).json();
  assert.equal(result.credential.seatKey,seat.seatKey);
  await page.getByTestId('battlefield-map-contract-v1').waitFor({timeout:240000});
  return {...result.credential,roomId};
}
function current(roomId){
  const store=openWave3EngineeringStoreV1({directory:path.join(directory,'rooms',roomId),filename:'room.sqlite',readOnly:true});
  return store.loadRoom(roomId).finally(()=>store.close());
}
async function signedTransitions(roomId){
  const store=openWave3EngineeringStoreV1({directory:path.join(directory,'rooms',roomId),filename:'room.sqlite',readOnly:true});
  try{
    const replay=await store.loadReplayBundle(roomId);
    return replay.privateJournal.filter(row=>row.payload.type==='accepted_transition').map(row=>row.payload.payload.receipt);
  }finally{await store.close();}
}
async function applyThroughMenu(page,roomId,domain,{deploy,nativeParameters,nativeFormReadyText}={}){
  const before=await current(roomId);
  await page.getByRole('button',{name:/^(行动|Actions)$/u}).click();
  const loaded=page.waitForResponse(row=>row.url().endsWith('/legal-space')&&row.request().method()==='POST');
  await page.getByRole('button',{name:'Load LegalSpace',exact:true}).click();
  assert.equal((await loaded).ok(),true);
  const card=domainButton(page,domain);
  let nativeForm;
  if(deploy){
    const {edge,parameters}=deploy;
    await card.getByRole('button',{name:'编辑参数',exact:true}).click();
    await page.getByRole('button',{name:parameters.leadingModelId,exact:true}).click();
    const labels={top:'上边',bottom:'下边',left:'左边',right:'右边'};
    const choice=edge.kind==='unit_base_perimeter'
      ?page.getByRole('button',{name:/底盘周界/u}).filter({
        hasText:'（'+edge.center.xMilliInches/1000+', '+edge.center.yMilliInches/1000+'）',
      })
      :page.getByRole('button',{name:labels[edge.side]+' · '+edge.startInches+'–'+edge.endInches+' in',exact:true});
    await choice.click();
    await page.getByLabel('进场位置，英寸',{exact:true}).fill(String(parameters.entryAlongEdgeMilliInches/1000));
    const point=async(entry,label)=>{
      await page.getByLabel('战场 X 坐标，英寸',{exact:true}).fill(String(entry.xMilliInches/1000));
      await page.getByLabel('战场 Y 坐标，英寸',{exact:true}).fill(String(entry.yMilliInches/1000));
      await page.getByRole('button',{name:label,exact:true}).click();
    };
    for(const step of parameters.path)await point(step,'添加路径点');
    if(parameters.placements.length){
      await page.getByRole('button',{name:'放置模式',exact:true}).click();
      for(const placement of parameters.placements)await point(placement,'放置下一模型');
    }
  }else if(nativeParameters){
    await card.getByRole('button',{name:'设置行动',exact:true}).click();
    const form=page.getByTestId('native-action-form');
    if(nativeFormReadyText)await form.getByText(nativeFormReadyText,{exact:true}).first().waitFor();
    else await form.waitFor();
    const fields=await fillWave4NativeFormUiV1(form,domain,nativeParameters,before.envelope.state);
    const dimensions=await form.evaluate(el=>({clientWidth:el.clientWidth,scrollWidth:el.scrollWidth}));
    assert.ok(dimensions.scrollWidth<=dimensions.clientWidth+1);
    nativeForm={viewportWidth:page.viewportSize().width,...dimensions,...fields};
  }
  const preview=page.waitForResponse(row=>row.url().endsWith('/preview')&&row.request().method()==='POST');
  await (deploy?page.getByRole('button',{name:'提交权威 Preview',exact:true})
    :nativeParameters?page.getByTestId('native-action-form').getByRole('button',{name:'预览此行动',exact:true})
    :card.getByRole('button',{name:'生成 Preview',exact:true})).click();
  const response=await preview;
  if(nativeParameters)assert.deepEqual(response.request().postDataJSON().proposal.parameters,nativeParameters);
  if(deploy?.edge.kind==='unit_base_perimeter'){
    const proposed=response.request().postDataJSON().proposal.parameters;
    assert.equal(proposed.entrySegmentId,deploy.parameters.entrySegmentId);
    assert.equal(proposed.entryAlongEdgeMilliInches,deploy.parameters.entryAlongEdgeMilliInches);
  }
  const sealed=(await response.json()).result;
  assert.equal(sealed.ok,true,sealed.reason||sealed.message);
  assert.equal(sealed.preview.core.confirmationPolicy.requiresExplicitHuman,true);
  assert.equal((await current(roomId)).envelope.stateHash,before.envelope.stateHash);
  const applied=page.waitForResponse(row=>row.url().endsWith('/apply')&&row.request().method()==='POST');
  await page.getByRole('button',{name:'确认并应用',exact:true}).click();
  assert.equal((await (await applied).json()).result.ok,true);
  const after=await current(roomId);
  assert.equal(after.stateRevision,before.stateRevision+1);
  return {after,nativeForm};
}
async function applyFinite(page,credential,id,row,revision){
  return applyProposal(page,credential,id,{kind:'finite',actionKey:row.actionKey},revision);
}
async function applyProposal(page,credential,id,proposal,revision,sessionLeases){
  const api=(op,body)=>roomApi(page,credential,id,op,body);
  const before=(await current(id)).envelope.stateHash;
  const {preview}=await api('preview',{proposal});
  assert.equal(preview.core.confirmationPolicy.requiresExplicitHuman,true);
  assert.equal((await current(id)).envelope.stateHash,before);
  const {confirmation}=await api('confirm',{previewId:preview.previewId,previewToken:preview.previewToken,previewContentHash:preview.previewSeal.contentHash});
  let controlLease=sessionLeases?.get(credential.seatKey);
  if(!controlLease){
    ({controlLease}=await api('control-lease',{sessionId:'wave4-engineering-pvp-'+credential.seatKey}));
    sessionLeases?.set(credential.seatKey,controlLease);
  }
  await api('apply',{previewId:preview.previewId,confirmationId:confirmation.confirmationId,leaseId:controlLease.leaseId,
    leaseFence:controlLease.leaseFence,expectedStateRevision:revision,idempotencyKey:'wave4-engineering-'+revision});
}
async function applyShuttleLanding(page,id,domain,parameters){
  const {after,nativeForm}=await applyThroughMenu(page,id,domain,{nativeParameters:parameters,nativeFormReadyText:'预备队模型 1'});
  const signed=(await signedTransitions(id)).find(row=>row.postStateRevision===after.stateRevision);
  assert.ok(signed?.confirmationProofHash&&signed.refereeSignature);
  assert.equal(signed.postStateHash,after.envelope.stateHash);
  const expected = { placementPlan: { ...parameters.placementPlan,
    placements: parameters.placementPlan.placements.map(placement => ({...placement,outcome:'placed'})) } };
  assert.deepEqual(signed.proposal.parameters,expected);
  const landing=signed.events.find(row=>row.type==='reserve_deployed_via_special_entry'&&row.effectKind==='reserve_beacon_landing');
  assert.equal(landing?.pieceId,domain.pieceId);
  assert.equal(landing.sourceAssetId,sourceDomain(domain).constraints.markerId);
  assert.ok(landing.markerReferenceDistanceMilliInches<=1);
  assert.ok(after.envelope.state.pieces.find(row=>row.id===domain.pieceId)?.isOnField);
  const evidence={schema:'starcraft_tmg_wave4_shuttle_landing_web_v1',roomId:id,scale:'Standard',
    abilityScope,revision:after.stateRevision,stateHash:after.envelope.stateHash,preStateHash:signed.preStateHash,
    definitionId:domain.definitionId,sideKey:landing.sideKey,landing,nativeForm,
    previewReadOnly:true,explicitConfirmation:true,exactParametersSigned:true,harnessLoopUsed:true,
    targetGames:['starcraft-tmg'],promptPackRoutes:['harness_optimizer_prompt'],
    harnessToolsCalled:['read_board_state','list_legal_actions','preview_action','apply_action_after_user_confirmation'],
    uiTraceEvidence:['NativeActionForm','preview','confirm','apply'],userVisibleChecks:['reserve model options','preview','explicit confirmation'],
    agentDecisionEvidence:[],memoryTraceEvidence:[],trainingTraceCandidates:[],
    rollbackOrDemotionRules:['A missing form, incorrect model list, or divergent signed geometry fails this gate.'],
    sourceHeldDefinitions:39,fullMatchAdmission:false,modelCalls:0,trainingTruth:false};
  await atomicWrite(path.join(directory,'pvp-engineering-web-reaver-shuttle-landing.public.json'),JSON.stringify(evidence,null,2)+'\n');
}
function pylonEntryIntent(state,domains){
  for(const domain of domains.filter(row=>row.actionType==='deploy')){
    const witness=wave4PvpPylonEntryWitness(domain,(raw,parameters)=>
      instantiateOfficialSelectedRosterSpatialActionV1(state,raw,parameters));
    if(witness)return {domain,parameters:witness.parameters,pylonEntry:witness};
  }
  return null;
}
async function applyPylonEntry(page,roomId,domain,witness){
  const {after}=await applyThroughMenu(page,roomId,domain,{deploy:witness});
  const signed=(await signedTransitions(roomId)).find(row=>row.postStateRevision===after.stateRevision);
  assert.ok(signed?.confirmationProofHash&&signed.refereeSignature);
  assert.equal(signed.postStateHash,after.envelope.stateHash);
  const deployed=signed.events.find(row=>row.entrySource?.definitionId===WAVE4_PVP_PYLON_DEFINITIONS.conduit);
  assert.equal(deployed?.entrySource.sourcePieceId,witness.edge.sourcePieceId);
  assert.equal(deployed.pieceId,domain.pieceId);
  assert.equal(deployed.entrySource.endsActivation,true);
  const ended=signed.events.find(row=>row.type==='unit_activation_finished'&&row.reason==='pylon_warp_conduit');
  assert.equal(ended?.pieceId,domain.pieceId);
  const state=after.envelope.state;
  const unit=state.pieces.find(row=>row.id===domain.pieceId);
  assert.equal(unit.isOnField,true);
  assert.equal(unit.activatedPhases.movement,true);
  assert.notEqual(state.selectedRosterActivationWindow?.pieceId,unit.id);
  const opponent=domain.sideKey==='player1'?'player2':'player1';
  const opponentCanReceive=state.officialPhasePassHandoff===OFFICIAL_EXPLICIT_PHASE_PASS_HANDOFF_V1
    ?state.players[opponent].passedPhases?.movement!==true
    :hasOfficialPhaseActivationAvailableV1(state,opponent,'movement');
  const window=state.pendingOfficialReactionWindow;
  const handoffSide=window?.resumeActiveSideKey??state.pendingOfficialPhotonOvercharge?.resumeSide??state.activeSideKey;
  if(window){
    const opened=signed.events.find(event=>event.type==='reaction_window_opened'&&event.triggerHash===window.triggerHash);
    assert.equal(opened?.prioritySideKey,state.activeSideKey);
    assert.equal(state.activeSideKey,window.prioritySideKeys[window.priorityIndex]);
  }
  assert.equal(handoffSide,opponentCanReceive?opponent:domain.sideKey);
  await atomicWrite(path.join(directory,evidenceBase+'-entry.public.json'),JSON.stringify({
    schema:'starcraft_tmg_wave4_warp_conduit_web_v1',roomId,abilityScope,round:state.round,revision:after.stateRevision,
    stateHash:after.envelope.stateHash,preStateHash:signed.preStateHash,entrySource:deployed.entrySource,pieceId:unit.id,
    sideKey:domain.sideKey,viewportWidth:page.viewportSize().width,previewReadOnly:true,explicitConfirmation:true,
    handedOffTo:handoffSide,sourceHeldDefinitions:39,modelCalls:0,fullMatchAdmission:false,trainingTruth:false,
  },null,2)+'\n');
}
function specialUnitSetIntent(state,domains,definitionId=WAVE4_PVP_TURRET_DEFINITIONS.set){
  const domain=domains.find(row=>row.definitionId===definitionId);
  if(!domain)return null;
  const raw=sourceDomain(domain),schema=raw.parameterSchema;
  const defaults=timingParameters({parameterSchema:{...schema,required:schema.required.filter(key=>key!=='coordinate')}});
  const adapter=createOfficialUnitLifecycleFamilyAdapterV1(state.officialUnitLifecycleFamilySourceBundle);
  const pylon=definitionId===OFFICIAL_PROXY_PYLON_DEFINITION_ID;
  const fractions=pylon?[0.15,0.25,0.35,0.45,0.55,0.65,0.75,0.85]:[0.15,0.3,0.5,0.7,0.85];
  const points=fractions.flatMap(x=>fractions.map(y=>({xMilliInches:Math.round(state.board.widthInches*x*1000),
    yMilliInches:Math.round(state.board.heightInches*y*1000)})));
  if(pylon){
    const enemies=state.pieces.filter(piece=>onTable(piece)&&piece.sideKey!==domain.sideKey).flatMap(liveModels);
    const gap=point=>Math.min(...enemies.map(model=>Math.hypot(point.xMilliInches-model.xInches*1000,
      point.yMilliInches-model.yInches*1000)));
    if(enemies.length)points.sort((a,b)=>Math.abs(gap(a)-13500)-Math.abs(gap(b)-13500));
  }else if(stukovScope&&definitionId===WAVE4_PVP_TURRET_DEFINITIONS.set){
    const raven=state.pieces.find(piece=>onTable(piece)&&piece.sideKey!==domain.sideKey&&piece.officialUnitRecordKey==='army_units:raven');
    const model=raven&&liveModels(raven)[0];
    if(model){
      const gap=point=>Math.hypot(point.xMilliInches-model.xInches*1000,point.yMilliInches-model.yInches*1000);
      points.sort((a,b)=>gap(a)-gap(b));
    }
  }
  for(const coordinate of points){
    const parameters={...defaults,coordinate};
    try{
      adapter.preview(state,{domain:raw,parameters});
      return {domain,parameters};
    }catch(error){
      const positionFailure=/^MODEL_BASE_GEOMETRY_(PLACEMENT_OUTSIDE_BATTLEFIELD|PLACEMENT_OVERLAP|ENEMY_SEPARATION_REQUIRED|COHERENCY_LINK_INVALID|WHOLLY_WITHIN_REQUIRED)(:|$)/u.test(error.message)
        ||/^SPECIAL_TERRAIN_/u.test(error.message)
        ||/^(UNIT_LIFECYCLE_(GROUND_LEVEL_REQUIRED|ENEMY_SEPARATION_REQUIRED|FULL_BASE_OUTSIDE_BATTLEFIELD|ALL_MODELS_MUST_BE_PLACED_IN_COHERENCY))/u.test(error.message);
      if(!positionFailure)throw error;
    }
  }
  return null;
}
function cocoonMorphIntent(state, domain) {
  const raw=sourceDomain(domain);
  const source=state.pieces.find(piece=>piece.id===domain.pieceId);
  const ravager=state.officialModelBaseGeometryDataBundle.profiles.find(profile=>profile.recordKey==='army_units:ravager');
  const adapter=createOfficialUnitLifecycleFamilyAdapterV1(state.officialUnitLifecycleFamilySourceBundle);
  const paymentCardInstanceIds=raw.parameterSchema.paymentCardInstanceIds.enum[0];
  for(const sourceModelId of raw.parameterSchema.sourceModelId.enum){
    const model=source.models.find(row=>row.id===sourceModelId);
    const contactDistance=(model.baseWidthInches*1000+ravager.baseWidthMilliInches)/2;
    for(let angle=0;angle<360;angle+=15){
      const radians=angle*Math.PI/180;
      const coordinate={
        xMilliInches:Math.round(model.xInches*1000+Math.cos(radians)*contactDistance),
        yMilliInches:Math.round(model.yInches*1000+Math.sin(radians)*contactDistance),
      };
      const parameters={activeUnitId:source.id,paymentCardInstanceIds,sourceModelId,coordinate};
      try{
        adapter.preview(state,{domain:raw,parameters});
        return parameters;
      }catch(error){
        if(!/^(MODEL_BASE_GEOMETRY_(PLACEMENT|ENEMY_SEPARATION)|SPECIAL_TERRAIN_|UNIT_LIFECYCLE_(PARENT_BASE_CONTACT|ENEMY_SEPARATION|FULL_BASE|GROUND_LEVEL))/u.test(error.message))throw error;
      }
    }
  }
  return null;
}

function inspectOpeningCocoonMorph(state, receipt, viewportWidth) {
  assert.equal(receipt.applyingSeatKey,'player2');
  assert.ok(receipt.refereeSignature&&receipt.confirmationProofHash);
  const event=receipt.events.find(row=>row.type==='model_morphed');
  assert.equal(event?.sourceDefinitionId,OFFICIAL_COCOON_MORPH_DEFINITION_ID);
  assert.equal(event.enemyKillCredit,0);
  const source=state.pieces.find(piece=>piece.id===event.pieceId);
  const ravager=state.pieces.find(piece=>piece.id===event.createdPieceId);
  assert.equal(source.officialUnitRecordKey,'army_units:roach');
  assert.equal(source.currentModels,2);
  assert.deepEqual(source.morphedModelIds,[event.sourceModelId]);
  assert.equal(ravager.officialUnitRecordKey,'army_units:ravager');
  assert.ok(ravager.isOnField&&!ravager.isInReserves&&ravager.isMorphed);
  assert.equal(ravager.officialMorphActivationLock.round,state.round);
  assert.deepEqual(ravager.activatedPhases,{movement:true,assault:true,combat:true});
  assert.equal(state.unitLifecycleUseHistory.filter(row=>row.definitionId===OFFICIAL_COCOON_MORPH_DEFINITION_ID).length,1);
  return {definitionId:event.sourceDefinitionId,revision:receipt.postStateRevision,sourceModelId:event.sourceModelId,
    createdPieceId:ravager.id,survivingRoachModels:source.currentModels,activationLockedRound:state.round,
    sourceRemovalEnemyKillCredit:event.enemyKillCredit,viewportWidth};
}

async function placeOpeningCocoonMorph(pages,seats,id){
  const state=(await current(id)).envelope.state;
  const side='player2',page=pages[side];
  assert.equal(state.activeSideKey,side);
  const {legalSpace}=await roomApi(page,seats[side],id,'legal-space',{});
  const domain=legalSpace.parameterDomains.find(row=>row.definitionId===OFFICIAL_COCOON_MORPH_DEFINITION_ID);
  assert.ok(domain,'WAVE4_COCOON_OPENING_DOMAIN_REQUIRED');
  const nativeParameters=cocoonMorphIntent(state,domain);
  assert.ok(nativeParameters,'WAVE4_COCOON_LEGAL_CONTACT_REQUIRED');
  seats[side]=await reenter(page,seats[side],id);
  const {after,nativeForm}=await applyThroughMenu(page,id,domain,{nativeParameters});
  const signed=(await signedTransitions(id)).at(-1);
  assert.equal(signed.postStateHash,after.envelope.stateHash);
  return {...inspectOpeningCocoonMorph(after.envelope.state,signed,page.viewportSize().width),nativeForm};
}

function inspectOpeningRoachling(state,receipt,viewportWidth){
  assert.equal(receipt.applyingSeatKey,'player2');
  assert.ok(receipt.refereeSignature&&receipt.confirmationProofHash);
  const summons=receipt.events.filter(event=>event.type==='summoned_unit_deployed'
    &&event.sourceDefinitionId===OFFICIAL_ROACHLING_INFESTATION_DEFINITION_ID);
  assert.equal(summons.length,1);
  const [summon]=summons;
  const parent=state.pieces.find(piece=>piece.id===summon.parentPieceId);
  const child=state.pieces.find(piece=>piece.id===summon.pieceId);
  assert.equal(parent.officialUnitRecordKey,'army_units:corpser__roach_');
  assert.equal(child.officialUnitRecordKey,'army_units:roachling');
  assert.ok(child.isSummoned&&child.isOnField&&!child.isInReserves&&child.inCoherency);
  assert.equal(child.currentModels,3);
  assert.equal(child.currentSupply,0);
  assert.equal(child.summonParentPieceId,parent.id);
  assert.deepEqual(child.summonActivationLock,{round:state.round,phase:'movement'});
  assert.equal(state.selectedRosterActivationWindow?.pieceId,parent.id);
  const payments=receipt.events.filter(event=>event.type==='ability_resource_paid');
  assert.equal(payments.length,1);
  assert.equal(payments[0].resourceType,'BM');
  assert.equal(payments[0].resourceCost,2);
  assert.deepEqual(payments[0].exhaustedCardInstanceIds,receipt.proposal.parameters.paymentCardInstanceIds);
  assert.equal(state.unitLifecycleUseHistory.filter(row=>row.definitionId===summon.sourceDefinitionId).length,1);
  return {definitionId:summon.sourceDefinitionId,revision:receipt.postStateRevision,viewportWidth,
    parentPieceId:parent.id,createdPieceId:child.id,modelIds:child.models.map(model=>model.id),
    childSupply:child.currentSupply,paidBiomass:payments[0].resourceCost,summonResolutionHash:summon.summonResolutionHash};
}

async function placeOpeningRoachling(pages,seats,id){
  const before=await current(id);
  const state=before.envelope.state;
  const side='player2',page=pages[side];
  assert.equal(state.activeSideKey,side);
  const {legalSpace}=await roomApi(page,seats[side],id,'legal-space',{});
  const domain=legalSpace.parameterDomains.find(row=>row.definitionId===OFFICIAL_ROACHLING_INFESTATION_DEFINITION_ID);
  assert.ok(domain,'WAVE4_CORPSER_SUMMON_DOMAIN_REQUIRED');
  const nativeParameters=wave4RoachlingPlacementIntent(state,domain);
  assert.ok(nativeParameters,'WAVE4_ROACHLING_LEGAL_FORMATION_REQUIRED');
  seats[side]=await reenter(page,seats[side],id);
  const {after,nativeForm}=await applyThroughMenu(page,id,domain,{nativeParameters});
  const signed=(await signedTransitions(id)).at(-1);
  assert.equal(signed.preStateHash,before.envelope.stateHash);
  assert.equal(signed.postStateHash,after.envelope.stateHash);
  const proof=inspectOpeningRoachling(after.envelope.state,signed,page.viewportSize().width);
  const successor=(await roomApi(page,seats[side],id,'legal-space',{})).legalSpace;
  assert.ok(!successor.parameterDomains.some(row=>row.pieceId===proof.createdPieceId
    ||row.definitionId===proof.definitionId));
  return {...proof,nativeForm};
}

function roachlingCocoonMatchIntent(state,domains,enemy){
  if(state.activeSideKey!=='player2'||state.phase!=='movement'
    ||state.unitLifecycleUseHistory?.some(row=>row.definitionId===OFFICIAL_COCOON_MORPH_DEFINITION_ID))return null;
  const morph=domains.find(row=>row.definitionId===OFFICIAL_COCOON_MORPH_DEFINITION_ID);
  if(morph){
    const parameters=cocoonMorphIntent(state,morph);
    if(parameters)return {domain:morph,parameters};
  }
  const reserve=new Set(state.pieces.filter(piece=>piece.isInReserves&&piece.sideKey==='player2'
    &&piece.officialUnitRecordKey==='army_units:roach').map(piece=>piece.id));
  for(const domain of domains.filter(row=>row.actionType==='deploy'&&reserve.has(row.pieceId))){
    const witness=wave4PvpEntryWitness(domain,(raw,parameters)=>
      previewMatchSpatial(state,raw,parameters),enemy?liveModels(enemy)[0]:null,{required:false});
    if(witness)return {domain,parameters:witness.parameters};
  }
  return null;
}

function turretMatchIntent(state,domains){
  const set=specialUnitSetIntent(state,domains);
  if(set)return set;
  const {infestation,overwatch}=WAVE4_PVP_TURRET_DEFINITIONS;
  const reaction=domains.find(row=>row.definitionId===infestation||row.definitionId===overwatch
    ||pylonScope&&row.definitionId===WAVE4_PVP_PYLON_DEFINITIONS.overwatch);
  if(reaction)return {domain:reaction,parameters:timingParameters(sourceDomain(reaction))};
  const firefly=domains.find(row=>row.actionType==='ranged_attack'&&(row.weaponName==='Firefly Missiles'||pylonScope&&row.weaponName==='Overcharged Pylon')
    &&sourceDomain(row).parameterSchema.targetUnitId?.enum?.length);
  return firefly?{domain:firefly,parameters:{targetUnitId:sourceDomain(firefly).parameterSchema.targetUnitId.enum[0]}}:null;
}
function scannerSweepIntent(state,domains,enemy){
  const domain=domains.find(row=>row.definitionId===WAVE4_PVP_SCANNER_SWEEP_ID);
  if(!domain||state.officialBattlefieldAssetBindings?.some(row=>row.sourceDefinitionId===WAVE4_PVP_SCANNER_SWEEP_ID))return null;
  const raw=sourceDomain(domain);
  const target=enemy&&liveModels(enemy)[0];
  const parameters={activeUnitId:domain.pieceId,paymentCardInstanceIds:raw.parameterSchema.paymentCardInstanceIdsByChoice.default[0],
    coordinate:{xMilliInches:Math.round((target?.xInches??state.board.widthInches/2)*1000),
      yMilliInches:Math.round((target?.yInches??state.board.heightInches/2)*1000)}};
  createOfficialCreepCardComponentAdapterV2(state.officialBattlefieldAssetFamilySourceBundle).preview(state,{domain:raw,parameters});
  return {domain,parameters,scannerSweep:true};
}

async function applyScannerSweep(page,id,domain,parameters){
  const {after,nativeForm}=await applyThroughMenu(page,id,domain,{nativeParameters:parameters});
  const receipt=(await signedTransitions(id)).find(row=>row.postStateRevision===after.stateRevision);
  assert.ok(receipt?.confirmationProofHash&&receipt.refereeSignature);
  assert.equal(receipt.postStateHash,after.envelope.stateHash);
  const created=receipt.events.find(event=>event.type==='battlefield_asset_created'&&event.assetKind==='detection_aura');
  assert.ok(created);
  const state=after.envelope.state;
  const binding=state.officialBattlefieldAssetBindings.find(row=>row.assetId===created.assetId);
  assert.equal(binding.sourceDefinitionId,WAVE4_PVP_SCANNER_SWEEP_ID);
  assert.equal(binding.bindingHash,created.bindingHash);
  assert.equal(binding.sideKey,domain.sideKey);
  const spent=state.cardResources[domain.sideKey].find(card=>card.cardInstanceId===binding.sourceInstanceId);
  assert.equal(spent.officialCardRecordKey,'tactical_cards:infested_command_center');
  assert.equal(spent.readiness,'exhausted');
  await atomicWrite(path.join(directory,evidenceBase+'-scanner.public.json'),JSON.stringify({
    schema:'starcraft_tmg_wave4_scanner_sweep_web_v1',roomId:id,abilityScope,revision:after.stateRevision,
    round:state.round,stateHash:after.envelope.stateHash,preStateHash:receipt.preStateHash,definitionId:WAVE4_PVP_SCANNER_SWEEP_ID,
    assetId:created.assetId,coordinate:created.coordinate,sideKey:binding.sideKey,consumerBindingHash:binding.bindingHash,
    sourceCardExhausted:true,previewReadOnly:true,explicitConfirmation:true,form:nativeForm,
    sourceHeldDefinitions:39,fullMatchAdmission:false,trainingTruth:false,modelCalls:0,
  },null,2)+'\n');
}

function stukovMatchIntent(domains){
  const domain=domains.find(row=>['infestation_activation_exchange','infestation_spread','infestation_damage_cleanup','after_ranged_armour_debuff']
    .includes(row.effectKind));
  return domain?{domain,parameters:timingParameters(sourceDomain(domain))}:null;
}
function fireWallPlacementIntent(state,domains){
  const domain=domains.find(row=>row.definitionId===OFFICIAL_INCINERATOR_GAUNTLETS_ID);
  if(!domain)return null;
  const actor=state.pieces.find(piece=>piece.id===domain.pieceId);
  const route=state.officialCharacteristicStatusFamilySourceBundle.routes.find(row=>row.definitionId===domain.definitionId);
  const schema=sourceDomain(domain).parameterSchema;
  const paymentCardInstanceIds=(schema.paymentCardInstanceIds||schema.properties.paymentCardInstanceIds).enum.find(ids=>ids.length===1);
  assert.ok(paymentCardInstanceIds);
  const models=liveModels(actor);
  const lead=models.find(model=>model.id===actor.leadingModelId)||models[0];
  assert.ok(lead,'WAVE4_FIRE_WALL_CASTER_NEEDS_LIVE_MODEL');
  const direction=Math.atan2(state.board.heightInches/2-lead.yInches,state.board.widthInches/2-lead.xInches);
  for(const offset of [0,0.5,-0.5,1,-1,1.5,-1.5,Math.PI]){
    const angle=direction+offset;
    for(const distance of [4,3,5,2.5]){
      const position={xMilliInches:Math.round((lead.xInches+Math.cos(angle)*distance)*1000),
        yMilliInches:Math.round((lead.yInches+Math.sin(angle)*distance)*1000),
        rotationDegrees:Math.round(90+angle*180/Math.PI)};
      try{
        const {token}=prepareOfficialFireWallPlacementV1(state,route,actor,position);
        return {domain,parameters:{activeUnitId:actor.id,paymentCardInstanceIds,positions:[position]},token};
      }catch(error){
        if(!/^(FIRE_WALL_POSITION_OCCUPIED|FIRE_WALL_OUT_OF_RANGE|BATTLEFIELD_TOKEN_COORDINATE_|MODEL_BASE_GEOMETRY_)/u.test(error.message))throw error;
      }
    }
  }
  return null;
}
async function placeOpeningFireWall(pages,seats,id){
  const head=await current(id);
  const state=head.envelope.state,side=state.activeSideKey;
  const {legalSpace}=await roomApi(pages[side],seats[side],id,'legal-space',{});
  const intent=fireWallPlacementIntent(state,legalSpace.parameterDomains);
  assert.ok(intent,'WAVE4_FIRE_WALL_OPENING_PLACEMENT_REQUIRED');
  const cardId=intent.parameters.paymentCardInstanceIds[0];
  const readiness=world=>world.cardResources[side].find(card=>card.cardInstanceId===cardId)?.readiness;
  assert.equal(readiness(state),'ready');
  await applyProposal(pages[side],seats[side],id,
    {kind:'parameterized',domainId:intent.domain.domainId,parameters:intent.parameters},head.stateRevision);
  const after=await current(id),token=after.envelope.state.board.tokens.find(row=>row.tokenId===intent.token.tokenId);
  assert.deepEqual(token,intent.token);
  assert.equal(readiness(after.envelope.state),'exhausted');
  assert.deepEqual([token.baseWidthMm,token.baseDepthMm],[100,40]);
  const receipt=(await signedTransitions(id)).find(row=>row.postStateRevision===after.stateRevision);
  assert.ok(receipt?.refereeSignature&&receipt.confirmationProofHash);
  assert.ok(receipt.events.some(row=>row.type==='battlefield_asset_created'&&row.assetKind==='fire_wall'&&row.assetId===token.tokenId));
  return {actionType:intent.domain.actionType,revision:after.stateRevision,sideKey:side,tokenId:token.tokenId,
    coordinate:token.coordinate,footprintMillimetres:[token.baseWidthMm,token.baseDepthMm],
    paidCardCount:intent.parameters.paymentCardInstanceIds.length};
}
function inspectOpeningTurret(head,receipt,actions){
  const state=head.envelope.state;
  assert.equal(receipt?.postStateRevision,head.stateRevision);
  assert.equal(receipt.postStateHash,head.envelope.stateHash);
  assert.ok(receipt.confirmationProofHash&&receipt.refereeSignature);
  const lock=receipt.events.find(row=>row.type==='spawn_round_ability_lock_bound'
    &&row.sourceDefinitionId===WAVE4_PVP_TURRET_DEFINITIONS.set);
  const turret=state.pieces.find(row=>row.id===lock?.pieceId);
  assert.ok(turret?.isOnField&&turret.officialUnitRecordKey==='army_units:infested_missile_turret');
  assert.equal(turret.sideKey,'player2');
  assert.equal(receipt.action.sideKey,turret.sideKey);
  assert.equal(turret.officialSpawnRoundAbilityLock.policy.definitionId,WAVE4_PVP_TURRET_DEFINITIONS.set);
  assert.equal(turret.officialSpawnRoundAbilityLock.spawnRound,1);
  assert.equal(allowsOfficialSpawnRoundSpecialAbilityV1(state,turret,'Ocular Overwatch'),false);
  assert.equal(allowsOfficialSpawnRoundSpecialAbilityV1(state,turret,'Detection'),false);
  assert.equal(allowsOfficialSpawnRoundSpecialAbilityV1(state,turret,'Structure'),true);
  const base=state.officialModelBaseGeometryDataBundle.profiles.find(row=>row.recordKey===turret.officialUnitRecordKey);
  assert.equal(base.baseShape,'round');
  assert.equal(base.baseWidthMillimetres,80);
  assert.equal(base.engineeringImageEstimate.officialPhysicalAuthority,false);
  assert.equal(Math.round(turret.models[0].baseWidthInches*1000),base.baseWidthMilliInches);
  const coordinate=receipt.proposal.parameters.coordinate;
  assert.equal(Math.round(turret.models[0].xInches*1000),coordinate.xMilliInches);
  assert.equal(Math.round(turret.models[0].yInches*1000),coordinate.yMilliInches);
  return {actions,revision:head.stateRevision,sideKey:receipt.action.sideKey,unitId:turret.id,coordinate,
    spawnRound:1,detectionAndOcularLocked:true,structureAllowed:true,geometryEngineeringMillimetres:base.baseWidthMillimetres};
}
async function deployOpeningTurret(pages,seats,id){
  const sessions=new Map();
  const actions=[];
  for(let step=0;step<6;step++){
    const head=await current(id),state=head.envelope.state,side=state.activeSideKey;
    assert.equal(state.phase,'movement');
    const {legalSpace}=await roomApi(pages[side],seats[side],id,'legal-space',{});
    const set=specialUnitSetIntent(state,legalSpace.parameterDomains);
    const finish=legalSpace.parameterDomains.find(row=>row.actionType==='finish_activation');
    const pass=legalSpace.finiteActions.find(row=>row.action.actionType==='pass');
    const domain=set?.domain||finish;
    assert.ok(domain||pass,'WAVE4_TURRET_OPENING_NEEDS_LEGAL_SUCCESSOR');
    await applyProposal(pages[side],seats[side],id,domain?
      {kind:'parameterized',domainId:domain.domainId,parameters:set?.parameters||{}}:{kind:'finite',actionKey:pass.actionKey},
      head.stateRevision,sessions);
    actions.push(domain?.actionType||pass.action.actionType);
    if(!set)continue;
    const after=await current(id);
    const receipt=(await signedTransitions(id)).find(row=>row.postStateRevision===after.stateRevision);
    return inspectOpeningTurret(after,receipt,actions);
  }
  throw Error('WAVE4_HOSTILE_INCUBATION_OPENING_REQUIRED');
}
async function advanceRound(pages,prior){
  const id=prior.roomId;
  const stored=JSON.parse(await fs.readFile(path.join(directory,'rooms',id,id+'.seats.private.json'),'utf8'));
  const seats={};
  for(const side of Object.keys(pages))seats[side]=await reenter(pages[side],stored[side],id);
  const sessionLeases=new Map();
  const checkpoint=(await signedTransitions(id)).find(row=>row.postStateRevision===prior.signedActions);
  assert.equal(checkpoint?.postStateHash,prior.stateHash,'Expected the verified opening state');
  for(let step=0;step<36;step++){
    const head=await current(id),s=head.envelope.state;
    if(s.round===2&&s.phase==='movement'){
      for(const side of Object.keys(pages)){
        seats[side]=await reenter(pages[side],seats[side],id);
        const {projection}=await roomApi(pages[side],seats[side],id,'',undefined);
        assert.equal(projection.room.stateHash,head.envelope.stateHash);
        const replay=await roomApi(pages[side],seats[side],id,'replay',undefined);
        assert.equal(replay.matchesCurrent,true);
      }
      const signed=(await signedTransitions(id)).filter(row=>row.postStateRevision>prior.signedActions);
      assert.equal(signed.at(-1)?.postStateHash,head.envelope.stateHash);
      assert.ok(signed.every(row=>row.confirmationProofHash&&row.refereeSignature));
      const actions=signed.map(row=>({phase:row.action.phase,side:row.applyingSeatKey,actionType:row.action.actionType}));
      return {scale:prior.scale,roomId:id,openingStateHash:prior.stateHash,stateHash:head.envelope.stateHash,
        startRound:1,endingRound:s.round,signedActions:signed.length,actions,
        recoveredBothSeats:true,fullMatchAdmission:false};
    }
    assert.equal(s.round,1,'Expected the first engineering round');
    const side=s.activeSideKey||s.firstPlayerSideKey;
    const {legalSpace}=await roomApi(pages[side],seats[side],id,'legal-space',{});
    const finish=legalSpace.parameterDomains.find(row=>row.actionType==='finish_activation');
    const finite=legalSpace.finiteActions.find(row=>row.action.actionType==='pass')
      ||legalSpace.finiteActions.find(row=>row.action.actionType==='choose_first_actor'
        &&(row.action.chosenFirstActorSideKey??row.action.sourceAction?.chosenFirstActorSideKey)==='player1')
      ||(legalSpace.finiteActions.length===1?legalSpace.finiteActions[0]:null);
    const type=finish?.actionType||finite?.action.actionType;
    assert.ok(type,'WAVE4_WEB_ROUND_SUCCESSOR_UNAVAILABLE:'+s.phase+':'+side);
    const proposal=finish?{kind:'parameterized',domainId:finish.domainId,parameters:{}}:{kind:'finite',actionKey:finite.actionKey};
    await applyProposal(pages[side],seats[side],id,proposal,head.stateRevision,sessionLeases);
    console.log(JSON.stringify({scale:prior.scale,revision:head.stateRevision+1,phase:s.phase,side,actionType:type}));
  }
  throw Error('WAVE4_WEB_ROUND_NOT_COMPLETED:'+prior.scale);
}

const onTable=piece=>piece.isOnField&&!piece.isDestroyed;
const liveModels=piece=>piece.models.filter(model=>model.isOnField!==false&&!model.isDestroyed);
function clearOfBattlefieldTokens(state,piece,placements){
  const footprints=state.board.tokens.filter(row=>!row.isRemoved).map(row=>createOfficialBattlefieldTokenPhysicalFootprintV1(row));
  return placements.every(position=>{
    const model=piece.models.find(row=>row.id===position.modelId);
    const left=createOfficialModelBaseFootprintV1({piece,model,position,dataBundle:state.officialModelBaseGeometryDataBundle});
    return footprints.every(right=>!evaluateOfficialPhysicalFootprintRelationV1({left,right}).overlappingInteriors);
  });
}
function previewMatchSpatial(state,domain,parameters){
  const prepared=instantiateOfficialSelectedRosterSpatialActionV1(state,domain,parameters);
  const {pieceId,spatialPlan}=prepared.action;
  if(tokenFireWallScope&&state.board.tokens.some(row=>!row.isRemoved)
    &&!clearOfBattlefieldTokens(state,state.pieces.find(row=>row.id===pieceId),spatialPlan.finalModelPositions)){
    throw Error('TOKEN_MODEL_END_OVERLAP_PROHIBITED');
  }
  return prepared;
}
function firebatMatchIntent(state,domains) {
  const firebat=state.pieces.find(row=>onTable(row)&&row.sideKey===state.activeSideKey
    &&row.officialUnitRecordKey==='army_units:firebat'&&row.selectedUpgradeNames.includes('Need A Light?'));
  if(!firebat)return null;
  const ofType=type=>domains.find(row=>row.pieceId===firebat.id&&row.actionType===type);
  const events=(state.log||[]).flatMap(row=>row.events||[]);
  const declared=type=>events.some(event=>event.type===type&&event.pieceId===firebat.id);
  const usedAssaultTemplate=declared('firebat_flamer_declared');
  const usedCombatTemplate=declared('firebat_flamer_fight_declared');
  const hasStimpack=firebat.officialAbilityEffects?.some(effect=>effect.sourceDefinitionId===OFFICIAL_FIREBAT_STIMPACK_ID);
  if(!hasStimpack&&state.phase==='movement'&&(!usedAssaultTemplate||!usedCombatTemplate)){
    const domain=domains.find(row=>row.pieceId===firebat.id&&row.definitionId===OFFICIAL_FIREBAT_STIMPACK_ID);
    if(domain)return {domain,parameters:timingParameters(domain)};
  }
  if(!hasStimpack)return null;
  const ranged=state.phase==='assault';
  if(ranged?usedAssaultTemplate:usedCombatTemplate)return null;
  const domain=ofType(ranged?'firebat_flamer_attack':'firebat_flamer_fight');
  if(!domain)return null;
  const raw=sourceDomain(domain),schema=raw.parameterSchema;
  const targets=state.pieces.filter(row=>onTable(row)&&row.combatTag==='ground'
    &&(schema.primaryTargetUnitId??schema.properties.primaryTargetUnitId).enum.includes(row.id));
  for(const target of targets){
    if(ranged){
      const {geometry}=inspectOfficialSelectedRosterRangedTargetGeometryV1({
        state,pieceId:firebat.id,targetUnitId:target.id,profileKey:'army_units:firebat::assault::Perdition Flamethrower',
      });
      const pair=geometry.pairs.filter(row=>row.visible&&row.withinMaximumRange&&row.distanceInches<7)
        .sort((a,b)=>a.distanceInches-b.distanceInches)[0];
      if(pair&&geometry.eligibleAttackerModelIds.length>1)return {domain,parameters:{primaryTargetUnitId:target.id,
        shots:[{attackerModelId:pair.attackerModelId,targetModelId:pair.targetModelId}]}};
    }else{
      const contributors=raw.constraints.declineCloseRanksContributingModelIds;
      const fighters=raw.constraints.declineCloseRanksFightingModelIds;
      if(contributors.length<2||!fighters.length)continue;
      const pairs=liveModels(firebat).filter(model=>fighters.includes(model.id)).flatMap(model=>liveModels(target).map(aim=>({
        attackerModelId:model.id,targetModelId:aim.id,distance:Math.hypot(model.xInches-aim.xInches,model.yInches-aim.yInches),
      })));
      const pair=pairs.sort((a,b)=>a.distance-b.distance)[0];
      if(pair)return {domain,parameters:{primaryTargetUnitId:target.id,closeRanksMode:'decline',
        attackerModelId:pair.attackerModelId,targetModelId:pair.targetModelId,
        allocations:[{targetUnitId:target.id,dice:(contributors.length-1)*raw.constraints.declineCloseRanksEffectiveRateOfAttack}]}};
    }
  }
  return null;
}
function fullBudgetSiegeReserveIntent(state,domains,enemy){
  if(state.phase!=='movement')return null;
  const tank=state.pieces.find(piece=>piece.officialUnitRecordKey==='army_units:siege_tank'
    &&piece.isInReserves&&piece.sideKey===state.activeSideKey);
  const domain=domains.find(row=>row.actionType==='deploy'&&row.pieceId===tank?.id);
  if(!domain)return null;
  const witness=wave4PvpEntryWitness(domain,(raw,parameters)=>
    previewMatchSpatial(state,raw,parameters),enemy?liveModels(enemy)[0]:null,{required:false});
  return witness?{domain,parameters:witness.parameters}:null;
}
function tokenLeadingMatchIntent(state,domains,enemy){
  const roundEnd=domains.find(row=>row.actionType==='choose_psionic_transfer_round_end');
  if(roundEnd){
    const contract=sourceDomain(roundEnd);
    if(contract.parameterSchema.choice.enum.includes('place')){
      const {tokenId,effectHash}=contract.constraints;
      const token=state.board.tokens.find(row=>row.tokenId===tokenId);
      const piece=state.pieces.find(row=>row.id===roundEnd.pieceId);
      const models=liveModels(piece);
      for(const offset of [0,Math.PI/4,Math.PI/2,Math.PI]){
        const placements=models.map((model,index)=>{
          const angle=offset+2*Math.PI*index/models.length;
          return {modelId:model.id,xMilliInches:Math.round(token.coordinate.x*1000+2800*Math.cos(angle)),
            yMilliInches:Math.round(token.coordinate.y*1000+2800*Math.sin(angle))};
        });
        const placementPlan={leadingModelId:models[0].id,placements};
        try{
          prepareOfficialTokenLeadingUnitPlacementV1({state,pieceId:piece.id,tokenId,placementPlan,
            ...(contract.definitionId==='unit:adept/psionic-transfer-movement-phase@1'&&usesWave3FaqClarifications(state)
              ?{shadeEffectHash:effectHash}:{})});
          if(clearOfBattlefieldTokens(state,piece,placements))return {domain:roundEnd,parameters:{choice:'place',placementPlan}};
        }catch(error){
          if(!/^(MODEL_BASE_GEOMETRY_|UNIT_LIFECYCLE_|SPECIAL_TERRAIN_)/u.test(error.message))throw error;
        }
      }
    }
    return {domain:roundEnd,parameters:{choice:'skip'}};
  }
  const domain=domains.find(row=>['set_psionic_transfer_shade','set_deep_tunnel_burrow'].includes(row.actionType));
  if(!domain){
    const reserve=state.pieces.find(row=>row.officialUnitRecordKey==='army_units:ravager'
      &&row.sideKey===state.activeSideKey&&row.isInReserves);
    const entry=domains.find(row=>row.actionType==='deploy'&&row.pieceId===reserve?.id);
    if(!entry)return null;
    const witness=wave4PvpEntryWitness(entry,(raw,parameters)=>previewMatchSpatial(state,raw,parameters),
      enemy?liveModels(enemy)[0]:null,{required:false});
    return witness?{domain:entry,parameters:witness.parameters}:null;
  }
  const model=liveModels(state.pieces.find(row=>row.id===domain.pieceId))[0];
  const tokenKind=domain.actionType==='set_deep_tunnel_burrow'?'ravager_burrow':'shade';
  for(const [dx,dy] of [[0,6],[0,-6],[6,0],[-6,0],[0,3],[3,0]]){
    const coordinate={xMilliInches:Math.round((model.xInches+dx)*1000),yMilliInches:Math.round((model.yInches+dy)*1000)};
    try{
      prepareOfficialTokenLeadingOriginPlacementV1(state,domain.pieceId,coordinate,tokenKind,true);
      return {domain,parameters:{coordinate,paymentCardInstanceIds:sourceDomain(domain).parameterSchema.paymentCardInstanceIds.choices[0]}};
    }catch(error){
      if(!/^(BATTLEFIELD_ASSET_|MODEL_BASE_GEOMETRY_|SPECIAL_TERRAIN_)/u.test(error.message))throw error;
    }
  }
  return null;
}
function siegeMatchIntent(state,domains){
  const tank=state.pieces.find(piece=>piece.officialUnitRecordKey==='army_units:siege_tank'
    &&piece.sideKey===state.activeSideKey&&onTable(piece));
  if(!tank)return null;
  const fromTank=domains.filter(domain=>domain.pieceId===tank.id);
  const alreadyInSiege=tank.statuses?.some(status=>status.statusName==='siege_mode');
  const mode=fromTank.find(domain=>domain.definitionId==='unit:siege_tank/mode-transformation-movement-phase@1');
  if(mode&&!alreadyInSiege&&state.round>=2)return {domain:mode,parameters:timingParameters(sourceDomain(mode))};
  const declaration=fromTank.find(domain=>domain.actionType==='declare_ranged_attack');
  if(declaration){
    const choices=sourceDomain(declaration).constraints.choices;
    const selected=choices.find(row=>row.reactionAbilityName==='Smart Shells')
      ||choices.find(row=>row.reactionAbilityName==='Shaped Blast')||choices[0];
    return {domain:declaration,parameters:{reactionAbilityName:selected.reactionAbilityName}};
  }
  const blast=fromTank.find(domain=>domain.actionType==='blast_template_attack');
  if(!blast)return null;
  const targets=sourceDomain(blast).constraints.targets;
  const [target]=[...targets].sort((left,right)=>right.affectedBatches.length-left.affectedBatches.length);
  return {domain:blast,parameters:{primaryTargetUnitId:target.unitId,primaryTargetModelId:target.modelId,
    ...(target.spotterModelId?{spotterModelId:target.spotterModelId}:{}),
    batchOrderUnitIds:[...target.affectedBatches.filter(batch=>!batch.mainTarget).map(batch=>batch.unitId),target.unitId]}};
}
function forwardMove(state,domain,actor,enemy,{proximity=false}={}){
  if(!actor||!enemy)return null;
  const raw=sourceDomain(domain), delta=raw.constraints.maxDistanceMilliInches;
  if(!Number.isSafeInteger(delta)||delta<=0)return null;
  let summoned=domain;
  while(summoned&&summoned.parameterKind!=='official_summoned_move_v1')summoned=summoned.sourceDomain;
  let summonRuntime,summonDomain;
  if(summoned){
    summonRuntime=createOfficialSummonedActionRuntimeV1({summonDataBundle:state.officialSummonDataBundle,
      spatialRuntime:createOfficialSelectedRosterSpatialActionRuntimeV1(state),refreshState:world=>world});
    summonDomain=summonRuntime.enumerate(state).parameterDomains.find(row=>row.pieceId===actor.id);
    if(!summonDomain)return null;
  }
  const own=liveModels(actor), opposing=liveModels(enemy);
  for(const leading of own){
    const target=[...opposing].sort((a,b)=>Math.hypot(a.xInches-leading.xInches,a.yInches-leading.yInches)
      -Math.hypot(b.xInches-leading.xInches,b.yInches-leading.yInches))[0];
    const direction=Math.atan2(target.yInches-leading.yInches,target.xInches-leading.xInches);
    const offsets=directedAbilities?[0,-0.2,0.2,-0.5,0.5,-0.85,0.85,-1.3,1.3,-1.57,1.57,-2.25,2.25,Math.PI]
      :[0,-0.2,0.2,-0.5,0.5,-0.85,0.85];
    const gap=Math.hypot(target.xInches-leading.xInches,target.yInches-leading.yInches)
      -(target.baseWidthInches+leading.baseWidthInches)/2;
    const towardsProximity=Math.max(-1,Math.min(1,(gap-1.45)*1000/delta));
    const fractions=directedAbilities?[1,0.75,0.5,0.25,0.15]:[1,0.75,0.5,0.25];
    for(const offset of offsets){
      for(const fraction of proximity&&Math.abs(towardsProximity*delta)>=1?[towardsProximity,...fractions]:fractions){
        const x=Math.round(Math.cos(direction+offset)*delta*fraction), y=Math.round(Math.sin(direction+offset)*delta*fraction);
        const point=model=>({xMilliInches:Math.round(model.xInches*1000)+x,yMilliInches:Math.round(model.yInches*1000)+y,
          elevation:'ground',supportTerrainIds:[]});
        const parameters={leadingModelId:leading.id,path:[point(leading)],
          placements:own.filter(model=>model.id!==leading.id).map(model=>({modelId:model.id,...point(model),
            rotationDegrees:model.baseRotationDegrees||0}))};
        try{
          if(summonRuntime)summonRuntime.instantiate(state,summonDomain,parameters);
          else previewMatchSpatial(state,raw,parameters);
          return parameters;
        }
        catch(error){if(!/^(SELECTED_SPATIAL_|MODEL_BASE_GEOMETRY_|SPECIAL_TERRAIN_|FORCE_WALL_|TOKEN_MODEL_END_OVERLAP_PROHIBITED)/u.test(error.message))throw error;}
      }
    }
  }
  return null;
}

async function advanceMatch(pages,prior){
  const id=prior.roomId;
  const checkpoint=(await signedTransitions(id)).find(row=>row.postStateHash===prior.stateHash);
  assert.ok(checkpoint,'Expected the signed opening checkpoint');
  const initial=replayTerminal?await current(id):null;
  if(initial)assert.ok(initial.envelope.state.gameOver||initial.envelope.state.terminal,
    'WAVE4_WEB_TERMINAL_REPLAY_REQUIRES_FINISHED_ROOM:'+prior.scale);
  const stored=JSON.parse(await fs.readFile(path.join(directory,'rooms',id,id+'.seats.private.json'),'utf8'));
  const seats={};
  for(const side of Object.keys(pages))seats[side]=await reenter(pages[side],stored[side],id);
  const sessionLeases=new Map();
  const actionLimit=fullBudgetStandard?600:300;
  for(let step=0;step<actionLimit;step++){
    const head=await current(id),s=head.envelope.state;
    if(s.gameOver||s.terminal){
      const proof=await combatProgress(prior,head);
      for(const side of Object.keys(pages)){
        seats[side]=await reenter(pages[side],seats[side],id);
        const {projection}=await roomApi(pages[side],seats[side],id,'',undefined);
        assert.equal(projection.viewer.seatKey,side);
        assert.equal(projection.room.stateHash,head.envelope.stateHash);
        assert.equal((await roomApi(pages[side],seats[side],id,'replay',undefined)).matchesCurrent,true);
      }
      if(initial){
        assert.equal(head.stateRevision,initial.stateRevision);
        assert.equal(head.envelope.stateHash,initial.envelope.stateHash);
      }
      return {...proof,finalRound:s.round,winnerSideKey:s.winner??null,terminalReason:s.terminalReason,
        recoveredBothSeats:true,...(initial?{newSignedActions:0}:{})};
    }
    const side=s.pendingOfficialScarabDetonation?.stage==='attack'&&s.pendingAction?.stage==='defender_casualty_selection'
      ?s.pendingAction.defenderSideKey:s.activeSideKey||s.firstPlayerSideKey;
    const {legalSpace}=await roomApi(pages[side],seats[side],id,'legal-space',{});
    const domains=legalSpace.parameterDomains, choices=legalSpace.finiteActions;
    const finiteType=type=>choices.find(row=>row.action.actionType===type);
    const live=s.pieces.filter(onTable);
    const testsSlayer=directedAbilities&&prior.scale==='Skirmish'&&!tokenFireWallScope;
    const testZealot=testsSlayer
      ?live.find(row=>row.sideKey==='player1'&&row.officialUnitRecordKey==='army_units:zealot'):null;
    const seekCompleted=directedAbilities&&(s.log||[]).some(row=>row.events?.some(event=>event.seekBloodshedAuthorization));
    const seekTarget=side==='player2'&&!seekCompleted?testZealot:null;
    const enemy=seekTarget||live.find(row=>row.sideKey!==side);
    const friendly=live.filter(row=>row.sideKey===side);
    const canMove=piece=>domains.some(row=>row.pieceId===piece.id&&['move','run'].includes(row.actionType));
    const actor=(directedAbilities&&friendly.find(row=>row.summonParentPieceId&&canMove(row)))
      ||(directedAbilities&&side==='player1'&&!seekCompleted&&s.round>=4&&testZealot&&canMove(testZealot)?testZealot:null)
      ||(directedAbilities&&friendly.find(canMove))
      ||friendly[0];
    const special=(includesRoachling(prior.scale)&&prior.scale==='Standard'?roachlingCocoonMatchIntent(s,domains,enemy):null)
      ||(tokenFireWallScope?tokenLeadingMatchIntent(s,domains,enemy):null)
      ||(hasWave4ReaverScope(abilityScope)?wave4ReaverMatchIntent(s,domains,enemy):null)
      ||(talDarimScope?specialUnitSetIntent(s,domains,OFFICIAL_PROXY_PYLON_DEFINITION_ID):null)
      ||(pylonScope?pylonEntryIntent(s,domains):null)
      ||(fullBudgetStandard?fullBudgetSiegeReserveIntent(s,domains,enemy):null)
      ||(tacticsScope?scannerSweepIntent(s,domains,enemy):null)
      ||(fireWallScope?fireWallPlacementIntent(s,domains):null)||(turretScope?turretMatchIntent(s,domains):null)
      ||(stukovScope?stukovMatchIntent(domains):null)||(siege?siegeMatchIntent(s,domains):null)
      ||(directedAbilities?wave4AbilityIntent(s,domains,enemy,{preferBasicScarab:reaverScope}):null)
      ||(flamer?firebatMatchIntent(s,domains):null);
    let domain=special?.domain, parameters=special?.parameters, finite;
    if(!domain&&timingScope&&s.pendingOfficialReactionWindow){
      domain=domains.find(row=>row.actionType==='resolve_reaction_family_ability'
        &&timingDefinitionIds.has(row.definitionId??sourceDomain(row).definitionId));
    }
    if(!domain&&detonation&&s.officialBeforeCasualtyContinuations?.at(-1)?.stage==='reaction'){
      domain=domains.find(row=>row.effectKind==='before_casualty_detonation')
        ||domains.find(row=>row.actionType==='pass_reaction_family_window');
    }
    if(!domain&&tacticsScope&&s.pendingOfficialReactionWindow){
      domain=domains.find(row=>row.actionType==='resolve_reaction_family_ability'
        &&WAVE4_PVP_ADDED_TACTICS.reactionDefinitionIds.includes(row.definitionId??sourceDomain(row).definitionId))
        ||domains.find(row=>row.actionType==='pass_reaction_family_window');
    }
    if(!domain)domain=domains.find(row=>row.parameterKind?.includes('pool_choice')||row.parameterKind?.includes('casualty'));
    if(!domain){
      domain=domains.find(row=>row.actionType==='finish_activation');
      if(domain)parameters={};
    }
    if(directedAbilities&&!domain&&s.phase==='movement'
      &&(prior.scale==='Skirmish'||fireWallScope&&side==='player1')){
      const recordKey=tokenFireWallScope&&prior.scale==='Skirmish'?(side==='player1'?'army_units:marauder':'army_units:zealot')
        :prior.scale==='Standard'?'army_units:firebat':side==='player1'?'army_units:zealot':'army_units:marauder';
      const reserve=s.pieces.find(row=>row.sideKey===side&&row.officialUnitRecordKey===recordKey&&row.isInReserves);
      const entry=domains.find(row=>row.actionType==='deploy'&&row.pieceId===reserve?.id);
      if(entry){
        const witness=wave4PvpEntryWitness(entry,(raw,intent)=>previewMatchSpatial(s,raw,intent),
          side==='player2'&&testZealot?liveModels(testZealot)[0]:null,{required:false});
        if(witness){
          domain=entry;
          parameters=witness.parameters;
        }
      }
    }
    if(!domain&&s.phase==='assault'){
      const shots=domains.filter(row=>row.actionType==='ranged_attack'&&sourceDomain(row).parameterSchema.targetUnitId?.enum?.length);
      const shouldWait=testsSlayer&&side==='player1'&&!seekCompleted;
      const bloodshardShot=directedAbilities&&side==='player1'&&shots.find(row=>{
        const piece=live.find(unit=>unit.id===row.pieceId);
        return piece?.officialAbilityEffects?.some(effect=>effect.effectKind==='bloodshard_blink_target'
          && effect.roundApplied===s.round&&sourceDomain(row).parameterSchema.targetUnitId.enum.includes(effect.targetPieceId));
      });
      if(!shouldWait||bloodshardShot){
        domain=bloodshardShot||shots.find(row=>sourceDomain(row).parameterSchema.targetUnitId.enum.includes(seekTarget?.id))
          ||(!seekTarget||s.round>=4?shots[0]:null);
        if(domain){
          const targets=sourceDomain(domain).parameterSchema.targetUnitId.enum;
          const marked=live.find(row=>row.id===domain.pieceId)?.officialAbilityEffects?.find(effect=>
            effect.effectKind==='bloodshard_blink_target'&&effect.roundApplied===s.round&&targets.includes(effect.targetPieceId));
          parameters={targetUnitId:marked?.targetPieceId||(targets.includes(seekTarget?.id)?seekTarget.id:targets[0])};
        }
      }
    }
    if(!domain&&['assault','combat'].includes(s.phase)){
      domain=domains.find(row=>row.actionType==='fight'&&sourceDomain(row).constraints.declineCloseRanksAttackDice>0);
      if(domain){
        const raw=sourceDomain(domain),targetUnitId=raw.constraints.targetUnitIds[0];
        const choose=key=>{
          const ids=raw.parameterSchema.properties[key].enum;
          return ids.includes(targetUnitId)?targetUnitId:ids[0];
        };
        parameters={closeRanksMode:'decline',allocations:[{targetUnitId,dice:raw.constraints.declineCloseRanksAttackDice}],
          surgeTargetUnitId:choose('surgeTargetUnitId'),criticalTargetUnitId:choose('criticalTargetUnitId')};
      }
    }
    if(!domain&&['movement','assault'].includes(s.phase)&&enemy){
      const kind=s.phase==='movement'?'move':'run';
      const moves=domains.filter(row=>row.pieceId===actor?.id);
      const move=moves.find(row=>row.actionType===kind)
        ||(s.pendingOfficialSummonedAction&&moves.find(row=>row.actionType==='move'));
      if(move){
        const proximity=directedAbilities&&!!actor?.summonParentPieceId&&(s.log||[]).some(row=>row.events?.some(event=>
          event.type==='scarab_detonation_source_removed'&&event.definitionId.includes('/explosive-charge-')));
        parameters=forwardMove(s,move,actor,enemy,{proximity});
        if(parameters)domain=move;
      }
    }
    if(!domain)finite=finiteType('finish_ranged_attack_sequence')||finiteType('decline_summoned_move')||finiteType('pass')
      ||(tokenRoundEndScope?finiteType('begin_psionic_transfer_round_end'):null)
      ||(detonation?finiteType('roll_automatic_hits_armour_pool')||finiteType('resolve_automatic_hits_evade_pool'):null)
      ||(flamer?finiteType('resolve_blast_template_batch')||finiteType('roll_ranged_attack_hit_pool')||finiteType('roll_melee_attack_hit_pool'):null)
      ||(directedAbilities?finiteType('pass_reaction_family_window'):null)
      ||choices.find(row=>row.action.actionType==='choose_first_actor'
        &&(row.action.chosenFirstActorSideKey??row.action.sourceAction?.chosenFirstActorSideKey)==='player1')
      ||(choices.length===1?choices[0]:null);
    if(!domain&&!finite&&domains.length===1)domain=domains[0];
    const type=domain?.actionType||finite?.action.actionType;
    assert.ok(type,'WAVE4_WEB_MATCH_SUCCESSOR_UNAVAILABLE:'+JSON.stringify({
      revision:head.stateRevision,round:s.round,phase:s.phase,side,
      finite:choices.map(row=>row.action.actionType),parameterized:domains.map(row=>row.definitionId||row.actionType),
    }));
    if(domain&&!parameters){
      const raw=sourceDomain(domain);
      const selectionContract=raw.constraints?.selectionContract;
      if(selectionContract&&raw.parameterSchema.required?.includes('casualtyModelIds')){
        const casualtyModelIds=[];
        while(casualtyModelIds.length<selectionContract.casualtyCount){
          const guidance=inspectOfficialMultiModelCasualtySelectionV1({
            targetPieceId:raw.constraints.targetPieceId,selectionContract,casualtyModelIds,complete:false,
          });
          assert.ok(guidance.valid&&guidance.legalNextModelIds.length,'WAVE4_WEB_CASUALTY_MODEL_REQUIRED');
          casualtyModelIds.push(guidance.legalNextModelIds[0]);
        }
        parameters={casualtyModelIds};
      }else parameters=timingParameters(raw);
    }
    const proposal=domain?{kind:'parameterized',domainId:domain.domainId,parameters}:{kind:'finite',actionKey:finite.actionKey};
    if(hasWave4ReaverScope(abilityScope)&&domain?.definitionId===WAVE4_PVP_REAVER_DEFINITIONS.shuttle
      &&domain.actionType==='resolve_unit_lifecycle_consumer'){
      seats[side]=await reenter(pages[side],seats[side],id);
      await applyShuttleLanding(pages[side],id,domain,parameters);
      sessionLeases.delete(side);
    }else if(special?.scannerSweep){
      seats[side]=await reenter(pages[side],seats[side],id);
      await applyScannerSweep(pages[side],id,domain,parameters);
      sessionLeases.delete(side);
    }else if(special?.pylonEntry){
      seats[side]=await reenter(pages[side],seats[side],id);
      await applyPylonEntry(pages[side],id,domain,special.pylonEntry);
      sessionLeases.delete(side);
    }else {
      try{await applyProposal(pages[side],seats[side],id,proposal,head.stateRevision,sessionLeases);}
      catch(error){throw Error(`WAVE4_WEB_MATCH_PROPOSAL_FAILED:${prior.scale}:${head.stateRevision}:${type}`,{cause:error});}
    }
    console.log(JSON.stringify({scale:prior.scale,revision:head.stateRevision+1,round:s.round,phase:s.phase,side,actionType:type}));
  }
  throw Error('WAVE4_WEB_MATCH_NOT_COMPLETED:'+prior.scale);
}

async function combatProgress(prior,head){
  const cocoonScope=includesCocoon(prior.scale),roachlingScope=includesRoachling(prior.scale);
  const s=head.envelope.state;
  const receipts=await signedTransitions(prior.roomId);
  const checkpoint=receipts.find(row=>row.postStateHash===prior.stateHash);
  assert.ok(checkpoint,'Expected the signed opening checkpoint');
  const signed=receipts.filter(row=>row.postStateRevision>checkpoint.postStateRevision&&row.postStateRevision<=head.stateRevision);
  const attacks=signed.flatMap(receipt=>receipt.events.filter(event=>['ranged_attack','close_combat_attack'].includes(event.type))
    .map(event=>({revision:receipt.postStateRevision,attackerSideKey:s.pieces.find(piece=>piece.id===event.pieceId)?.sideKey,
      attackerPieceId:event.pieceId,weaponName:event.weaponName,targetPieceId:event.targetId,
      casualtyCount:event.casualtyModelIds?.length||0})));
  assert.equal(signed.at(-1)?.postStateHash,head.envelope.stateHash);
  assert.ok(signed.every(row=>row.confirmationProofHash&&row.refereeSignature));
  const abilities=directedAbilities?signed.flatMap(receipt=>receipt.events.filter(event=>
    event.type==='bloodshard_blink_target_marked'||event.seekBloodshedAuthorization||event.type==='scarab_detonation_source_removed'
    ||(cocoonScope&&event.type==='model_morphed'&&event.sourceDefinitionId===OFFICIAL_COCOON_MORPH_DEFINITION_ID)
    ||(timingScope&&event.type==='reaction_ability_resolved'&&timingDefinitionIds.has(event.definitionId))
    ||(tacticsScope&&event.type==='reaction_ability_resolved'&&WAVE4_PVP_ADDED_TACTICS.reactionDefinitionIds.includes(event.definitionId))
    ||(detonation&&event.type==='reaction_ability_resolved'
      && OFFICIAL_BEFORE_CASUALTY_BATCH_POLICY_V1.sourceDefinitionIds.includes(event.definitionId))
    ||(turretScope&&event.type==='reaction_ability_resolved'
      &&[WAVE4_PVP_TURRET_DEFINITIONS.overwatch,WAVE4_PVP_TURRET_DEFINITIONS.infestation].includes(event.definitionId))
    ||(event.type==='spawn_round_ability_lock_bound'
      &&(turretScope&&event.sourceDefinitionId===WAVE4_PVP_TURRET_DEFINITIONS.set
        ||talDarimScope&&event.sourceDefinitionId===OFFICIAL_PROXY_PYLON_DEFINITION_ID))
    ||(stukovScope&&['infestation_status_applied','infestation_activation_exchanged','infestation_damage_cleanup_completed'].includes(event.type))
    ||(pylonScope&&(event.type==='tal_darim_pylon_overwatch_completed'
      ||event.type==='reaction_ability_resolved'&&event.definitionId===WAVE4_PVP_PYLON_DEFINITIONS.overwatch))
    ||(stukovScope&&event.type==='reaction_ability_resolved'&&WAVE4_PVP_STUKOV_DEFINITIONS.reactions.includes(event.definitionId))
    ||(event.type==='summoned_unit_deployed'&&event.sourceDefinitionId?.startsWith('unit:reaver/'))
    ||(roachlingScope&&event.type==='summoned_unit_deployed'&&event.sourceDefinitionId===OFFICIAL_ROACHLING_INFESTATION_DEFINITION_ID)
    ||(hasWave4ReaverScope(abilityScope)&&(event.type==='named_round_once_game_override_granted'&&event.definitionId===WAVE4_PVP_REAVER_DEFINITIONS.microfactory
      ||event.type==='relocation_ability_resolved'&&event.definitionId===WAVE4_PVP_REAVER_DEFINITIONS.triangulation
      ||event.type==='reserve_deployed_via_special_entry'&&event.effectKind==='reserve_beacon_landing')))
    .map(event=>({revision:receipt.postStateRevision,type:event.seekBloodshedAuthorization?'seek_bloodshed_moved':event.type,
      definitionId:event.sourceDefinitionId||event.definitionId||event.seekBloodshedAuthorization?.sourceDefinitionId
        ||(hasWave4ReaverScope(abilityScope)&&event.effectKind==='reserve_beacon_landing'?WAVE4_PVP_REAVER_DEFINITIONS.shuttle:undefined),
      pieceId:event.pieceId||event.sourceInstanceId||(stukovScope?event.sourcePieceId:undefined),
      targetPieceId:event.targetPieceId||event.seekBloodshedAuthorization?.targetPieceId,
      ...(cocoonScope&&event.type==='model_morphed'?{createdPieceId:event.createdPieceId}:{}),
    }))) : [];
  const firebatActions=flamer?signed.flatMap(receipt=>receipt.events.flatMap(event=>{
    const type=event.type;
    const pieceId=type==='stimpack_resolved'?event.targetPieceId:event.pieceId;
    if(!s.pieces.some(piece=>piece.id===pieceId&&piece.officialUnitRecordKey==='army_units:firebat'))return [];
    if(!['stimpack_resolved','firebat_flamer_declared','firebat_flamer_fight_declared',
      'ranged_weapon_completed','firebat_melee_weapon_completed'].includes(type))return [];
    return [{revision:receipt.postStateRevision,type,pieceId,
      ...(event.numericModelIds?{numericModelCount:event.numericModelIds.length}:{}),
      ...(event.coverageReceiptHash?{coverageReceiptHash:event.coverageReceiptHash}:{})}];
  })):[];
  const fireWallActions=fireWallScope?signed.flatMap(receipt=>receipt.events.flatMap(event=>{
    if(event.type?.startsWith('fire_wall_')
      ||event.type==='battlefield_asset_created'&&event.assetKind==='fire_wall'
      ||event.type==='automatic_hits_damage'&&event.sourceDefinitionId===OFFICIAL_INCINERATOR_GAUNTLETS_ID){
      return [{revision:receipt.postStateRevision,type:event.type,tokenId:event.tokenId||event.assetId,
        pieceId:event.targetId||event.pieceId,damage:event.stages?.totalDamage,casualtyCount:event.casualtyModelIds?.length}];
    }
    return [];
  })):[];
  assert.ok(attacks.length||fireWallActions.some(event=>event.type==='automatic_hits_damage'),
    'A signed attack or Fire Wall HITS must resolve before reporting combat progress');
  const terminal=s.gameOver===true||s.terminal===true;
  const siegeSettlements=siege?verifyWave4SiegeSettlements(signed,{
    adaptiveBatchOrder:allowsOfficialTemplateAdaptiveBatchOrderV13(s),requireComplete:terminal,
  }):null;
  const siegeModeTransforms=siege?signed.flatMap(receipt=>receipt.events.filter(event=>
    event.type==='unit_mode_transformed'&&event.modeStatusName==='siege_mode').map(event=>{
    const payment=receipt.events.find(row=>row.type==='ability_resource_paid');
    const conversion=receipt.events.find(row=>row.type==='faction_unit_resource_conversion_applied'
      &&row.paidAbilityDefinitionId===event.sourceDefinitionId);
    assert.ok(payment);
    if(conversion){
      assert.equal(conversion.printedResourceType,'CP');
      assert.equal(payment.resourceType,'BM');
      assert.equal(conversion.resourceType,payment.resourceType);
      assert.equal(conversion.resourceCost,payment.resourceCost);
    }
    return {revision:receipt.postStateRevision,pieceId:event.pieceId,active:event.active,effectiveSize:event.effectiveSize,
      sideKey:receipt.applyingSeatKey,resourceType:payment.resourceType,resourceCost:payment.resourceCost};
  })):[];
  if(fullBudgetStandard&&terminal&&(!cocoonScope||tokenFireWallScope)){
    assert.ok(siegeSettlements?.completed.some(shot=>shot.batches.some(batch=>batch.mainTarget)
      &&siegeModeTransforms.findLast(mode=>mode.pieceId===shot.pieceId&&mode.revision<shot.attackRevision)?.active),
      'Full-budget Standard acceptance requires a settled Shock Cannon after a signed Siege Mode transformation');
  }
  if(cocoonScope&&terminal&&(!roachlingScope||prior.scale==='Standard')){
    assert.ok(abilities.some(event=>event.type==='model_morphed'&&event.createdPieceId),
      'Cocoon acceptance requires the signed Ravager morph');
    if(prior.scale==='Standard'&&!tokenFireWallScope)assert.ok(abilities.some(event=>event.type==='summoned_unit_deployed'
      &&event.definitionId?.startsWith('unit:reaver/')),
    'Standard Cocoon acceptance requires a signed Reaver summon');
  }
  if(roachlingScope&&terminal)assert.ok(abilities.some(event=>event.type==='summoned_unit_deployed'
    &&event.definitionId===OFFICIAL_ROACHLING_INFESTATION_DEFINITION_ID),
  'Roachling acceptance requires the signed Corpser summon');
  const firebatSettlements=flamer?verifyWave4FirebatSettlements(signed,{requireComplete:terminal,rangedOnly:true}):null;
  return {scale:prior.scale,roomId:prior.roomId,checkpointRevision:checkpoint.postStateRevision,openingStateHash:prior.stateHash,
    revision:head.stateRevision,stateHash:head.envelope.stateHash,round:s.round,phase:s.phase,scores:s.scores,
    terminal,signedActions:signed.length,actualAttacks:attacks,
    ...(directedAbilities?{abilities}:{}),...(flamer?{firebatActions,firebatSettlements}:{}),...(fireWallScope?{fireWallActions}:{}),
    ...(siege?{siegeModeTransforms,siegeSettlements}:{}),...(fullBudgetStandard?{budgetBySide:readWave4FullStandardBudgetBySide(s)}:{}),fullMatchAdmission:false};
}

async function signedBrowserOpening(roomId,scale){
  const setup=service.setups.find(row=>row.scale===scale);
  const lineup=JSON.parse(await fs.readFile(path.join(directory,'rooms',roomId,'lineup-source.json'),'utf8'));
  assert.equal(lineup.setupId,setup.id);
  assert.equal(lineup.abilityScope,abilityScope);
  assert.equal(lineup.sourceHash,service.sourceHash);
  const receipts=(await signedTransitions(roomId)).filter(row=>row.postStateRevision<=5);
  assert.equal(receipts.length,5);
  assert.equal(receipts.at(-1).postStateRevision,5);
  assert.ok(receipts.every(row=>row.confirmationProofHash&&row.refereeSignature));
  return {directoryRef:path.relative(root,directory),results:[{scale,roomId,stateHash:receipts.at(-1).postStateHash}]};
}

try{
  const openings=continueRound?JSON.parse(await fs.readFile(openingEvidence,'utf8')):null;
  const rounds=openingRoom&&!resumeOpening?await signedBrowserOpening(openingRoom,onlyScale)
    :continueMatch||combatCheckpoint?JSON.parse(await fs.readFile(fromOpening?openingEvidence:roundEvidence,'utf8')):null;
  if(openings)assert.equal(openings.directoryRef,path.relative(root,directory));
  if(rounds)assert.equal(rounds.directoryRef,path.relative(root,directory));
  for(const setup of service.setups){
    if(manualOnly&&setup.scale!=='Standard')continue;
    if(onlyScale&&setup.scale!==onlyScale)continue;
    const cocoonScope=includesCocoon(setup.scale),roachlingScope=includesRoachling(setup.scale);
    const tokenFireWallSkirmish=tokenFireWallScope&&setup.scale==='Skirmish';
    if(combatCheckpoint){
      const prior=rounds.results.find(row=>row.scale===setup.scale);
      const proof=await combatProgress(prior,await current(prior.roomId));
      results.push(proof);
      console.log(JSON.stringify(proof));
      continue;
    }
    const contexts=await Promise.all([browser.newContext({viewport:{width:1500,height:950}}),browser.newContext({viewport:{width:390,height:844}})]);
    for(const context of contexts)await context.route('**/*',route=>{
      const u=new URL(route.request().url());return u.origin===origin||['data:','blob:'].includes(u.protocol)?route.continue():route.abort();
    });
    const pages={player1:await contexts[0].newPage(),player2:await contexts[1].newPage()};
    const sides=Object.keys(pages),head=pages.player1,guest=pages.player2;
    try{
      for(const page of Object.values(pages))page.setDefaultTimeout(120000);
      if(restoredAlarak){
        const {verifyRestoredAlarakRoom}=await import('./support/verify-restored-alarak-room.mjs');
        const proof=await verifyRestoredAlarakRoom({directory,root,pages,current,signedTransitions,reenter,roomApi,
          applyThroughMenu,applyFinite,wave4PvpEntryWitness,instantiateOfficialSelectedRosterSpatialActionV1});
        await atomicWrite(path.join(directory,'restored-alarak.public.json'),JSON.stringify(proof,null,2)+'\n');
        break;
      }
      if(manualOnly){
        const {catalogue}=await (await guest.request.get(origin+'/starcraft-tmg-level3/roster-planning/v1/match-setup',{
          headers:{'x-starcraft-match-setup':setup.id},
        })).json();
        const proof=await verifyManualBuilder(guest,{...setup,officialDatasetHash:catalogue.source.officialDatasetHash});
        results.push(proof);
        console.log(JSON.stringify(proof));
        continue;
      }
      if(continueRound){
        const proof=await advanceRound(pages,openings.results.find(row=>row.scale===setup.scale));
        results.push(proof);
        console.log(JSON.stringify(proof));
        continue;
      }
      if(continueMatch){
        const proof=await advanceMatch(pages,rounds.results.find(row=>row.scale===setup.scale));
        results.push(proof);
        console.log(JSON.stringify(proof));
        continue;
      }
      const seats={};
      let openingPrefix=[];
      if(reuseSiegeLineup||resumeOpening){
        const receipt=reuseSiegeLineup
          ?JSON.parse(await fs.readFile(path.join(evidenceDirectory,'pvp-siege-template-web-room.public.json'),'utf8')):null;
        if(receipt){
          assert.equal(receipt.directoryRef,path.relative(root,directory));
          assert.equal(receipt.sourceHash,service.sourceHash);
          assert.equal(receipt.chosenAbilityScope,abilityScope);
          assert.equal(receipt.rosterExportImportRoundTrip,true);
        }
        const id=receipt?.roomId||openingRoom;
        const lineupSource=JSON.parse(await fs.readFile(path.join(directory,'rooms',id,'lineup-source.json'),'utf8'));
        assert.equal(lineupSource.setupId,setup.id);
        assert.equal(lineupSource.sourceHash,service.sourceHash);
        assert.equal(lineupSource.abilityScope,abilityScope);
        const currentRoom=await current(id);
        openingPrefix=await signedTransitions(id);
        assert.equal(openingPrefix.length,currentRoom.stateRevision);
        const openingActions=['resolve_mission_start_of_round','choose_first_actor','deploy','finish_activation','deploy'];
        if(resumeOpening&&(turretScope&&setup.scale==='Standard'||cocoonScope))openingActions.push('resolve_unit_lifecycle_ability');
        assert.ok(openingPrefix.length<=openingActions.length&&openingPrefix.every(row=>row.refereeSignature&&row.confirmationProofHash));
        if(receipt)assert.equal(openingPrefix[0]?.preStateHash??currentRoom.envelope.stateHash,receipt.stateHash);
        if(openingPrefix.length)assert.equal(openingPrefix.at(-1).postStateHash,currentRoom.envelope.stateHash);
        assert.deepEqual(openingPrefix.map(row=>row.action.actionType),openingActions.slice(0,openingPrefix.length));
        const credentials=JSON.parse(await fs.readFile(path.join(directory,'rooms',id,id+'.seats.private.json'),'utf8'));
        for(const side of sides)seats[side]=await reenter(pages[side],credentials[side],id);
      }else{
        await head.goto(origin+'/match');
        await head.getByTestId('product-setup-'+setup.id).click();
        await head.getByTestId('product-create-lineup').click();
        const invite=head.getByTestId('lineup-invite-link');
        await invite.waitFor();
        await guest.goto(await invite.innerText());
        for(const side of sides){
          const page=pages[side];
          await importRoster(page,setup,side);
          const submitted=page.waitForResponse(row=>row.url().endsWith('/submit')&&row.request().method()==='POST',{timeout:240000});
          await page.getByTestId('lineup-submit').click();
          const response=await submitted,body=await response.json();
          assert.equal(response.ok()&&body.ok,true,body.reason||body.error);
        }
        console.log(JSON.stringify({scale:setup.scale,stage:'both_browser_rosters_submitted'}));
        await head.getByTestId('lineup-refresh').click();
        for(const side of sides)seats[side]=await enter(pages[side],side);
      }
      console.log(JSON.stringify({scale:setup.scale,stage:'both_browser_seats_entered'}));
      const id=seats.player1.roomId;
      assert.ok(id&&id===seats.player2.roomId);
      const units=tokenFireWallScope?{player1:'army_units:firebat',player2:setup.scale==='Skirmish'?'army_units:adept':'army_units:corpser__roach_'}
        :cocoonScope?{player1:setup.scale==='Skirmish'?'army_units:firebat':'army_units:reaver',
        player2:roachlingScope?'army_units:corpser__roach_':'army_units:roach'}
        :setup.scale==='Skirmish'?{player1:'army_units:slayer__stalker_',player2:'army_units:firebat'}
        :stukovScope?{player1:talDarimScope?'army_units:slayer__stalker_':reaverScope?'army_units:zealot':'army_units:raven',player2:'army_units:stukov'}
        :{player1:siege?'army_units:siege_tank':'army_units:reaver',player2:'army_units:infested_marine'};
      const deployments=[];
      const actions=openingPrefix.map(row=>row.action.actionType);
      if(openingPrefix.length){
        const {envelope:{state}}=await current(id);
        for(const row of openingPrefix.filter(entry=>entry.action.actionType==='deploy')){
          const piece=state.pieces.find(piece=>piece.id===row.action.pieceId);
          assert.equal(piece.officialUnitRecordKey,units[piece.sideKey]);
          assert.equal(piece.isOnField,true);
          deployments.push({side:piece.sideKey,recordKey:piece.officialUnitRecordKey,
            modelCount:piece.currentModels,viewportWidth:pages[piece.sideKey].viewportSize().width});
        }
      }
      for(let step=0;step<11;step++){
        const {envelope}=await current(id),s=envelope.state;
        if(deployments.length===2)break;
        const side=s.activeSideKey||s.firstPlayerSideKey,other=side==='player1'?'player2':'player1';
        const page=pages[side];
        const {legalSpace}=await roomApi(page,seats[side],id,'legal-space',{});
        const target=s.pieces.find(row=>row.officialUnitRecordKey===units[side]&&row.sideKey===side
          &&(!tokenFireWallScope||side!=='player1'||row.selectedUpgradeNames.includes('Incinerator Gauntlets')));
        const domain=legalSpace.parameterDomains.find(row=>row.pieceId===target?.id&&row.actionType==='deploy');
        const finish=legalSpace.parameterDomains.find(row=>row.actionType==='finish_activation');
        const choice=domain||finish;
        if(choice){
          const witness=domain?wave4PvpEntryWitness(domain,(raw,intent)=>instantiateOfficialSelectedRosterSpatialActionV1(s,raw,intent)):null;
          seats[side]=await reenter(page,seats[side],id);
          await applyThroughMenu(page,id,choice,{deploy:witness});
          if(domain){
            const after=(await current(id)).envelope.state;
            assert.ok(after.pieces.find(row=>row.id===target.id).isOnField);
            deployments.push({side,recordKey:units[side],modelCount:target.models.length,viewportWidth:page.viewportSize().width});
          }
          actions.push(choice.actionType);
        }else{
          const finite=legalSpace.finiteActions.find(row=>row.action.actionType==='choose_first_actor'
            &&(row.action.chosenFirstActorSideKey??row.action.sourceAction?.chosenFirstActorSideKey)==='player1')||legalSpace.finiteActions[0];
          assert.ok(finite,'WAVE4_WEB_OPENING_SUCCESSOR_UNAVAILABLE:'+s.phase+':'+other);
          await applyFinite(page,seats[side],id,finite,envelope.stateRevision);
          actions.push(finite.action.actionType);
        }
      }
      assert.deepEqual(deployments.map(row=>row.side).sort(),sides);
      const turretReceipt=openingPrefix[5];
      const turretPlacement=turretScope&&!cocoonScope&&setup.scale==='Standard'?(turretReceipt
        ?inspectOpeningTurret(await current(id),turretReceipt,[turretReceipt.action.actionType])
        :await deployOpeningTurret(pages,seats,id)):null;
      if(turretPlacement&&!turretReceipt)actions.push(...turretPlacement.actions);
      const fireWallPlacement=fireWallScope&&setup.scale==='Skirmish'&&!cocoonScope&&!tokenFireWallSkirmish
        ?await placeOpeningFireWall(pages,seats,id):null;
      if(fireWallPlacement)actions.push(fireWallPlacement.actionType);
      const cocoonMorph=cocoonScope&&!roachlingScope?(openingPrefix[5]
        ?inspectOpeningCocoonMorph((await current(id)).envelope.state,openingPrefix[5],pages.player2.viewportSize().width)
        :await placeOpeningCocoonMorph(pages,seats,id)):null;
      const roachlingSummon=roachlingScope?(openingPrefix[5]
        ?inspectOpeningRoachling((await current(id)).envelope.state,openingPrefix[5],pages.player2.viewportSize().width)
        :await placeOpeningRoachling(pages,seats,id)):null;
      if((cocoonMorph||roachlingSummon)&&!openingPrefix[5])actions.push('resolve_unit_lifecycle_ability');
      const final=await current(id);
      const lineupSource=JSON.parse(await fs.readFile(path.join(directory,'rooms',id,'lineup-source.json'),'utf8'));
      assert.equal(lineupSource.abilityScope,service.newRoomAbilityScope);
      const creepDisplacementSource=creepScope?final.envelope.state.officialBattlefieldDisplacementSourceBundle:null;
      if(creepScope&&fullBudgetStandard&&!cocoonScope){
        assert.equal(creepDisplacementSource.version,'1.1.0');
        assert.equal(final.envelope.state.officialBattlefieldAssetComponentProfile.componentEvidence.creep_tumor.baseDiameterMm,28);
      }
      let stukovNativeDefinitionsBound,reaverNativeDefinitionsBound,talDarimNativeDefinitionsBound,timingDefinitionsBound;
      if(flamer){
        const runtime=JSON.parse(await fs.readFile(path.join(directory,'rooms',id,'runtime.json'),'utf8'));
        const actions=runtime.executorManifest.flatMap(executor=>executor.actionTypes);
        assert.ok(actions.includes('firebat_flamer_attack')&&actions.includes('firebat_flamer_fight'));
        if(siege)assert.ok(actions.includes('blast_template_attack')&&actions.includes('choose_blast_template_casualties'));
        if(detonation)assert.ok(actions.includes('roll_automatic_hits_armour_pool')&&actions.includes('resolve_automatic_hits_evade_pool'));
        if(turretScope&&!tokenFireWallScope){
          const state=final.envelope.state;
          const bindings=JSON.parse(await fs.readFile(path.join(directory,'rooms',id,'scope.json'),'utf8'));
          assert.ok(Object.values(WAVE4_PVP_TURRET_DEFINITIONS).every(id=>bindings.sourceDefinitionIds.includes(id)));
          assert.ok(actions.includes('resolve_unit_lifecycle_ability'));
          assert.ok(state.officialStructureSourceBundle.definitionIds.includes(WAVE4_PVP_TURRET_DEFINITIONS.structure));
          assert.ok(state.officialAttackProfileCatalogueV2.profiles.some(row=>row.weaponName==='Firefly Missiles'));
          if(timingScope){
            timingDefinitionsBound=[...timingDefinitionIds];
            const ids=new Set(state.officialReactionFamilySourceBundle.definitionIds);
            assert.ok(timingDefinitionsBound.every(id=>ids.has(id)&&bindings.sourceDefinitionIds.includes(id)));
          }
          if(fireWallScope){
            assert.ok(bindings.sourceDefinitionIds.includes(OFFICIAL_INCINERATOR_GAUNTLETS_ID));
            assert.ok(actions.includes('choose_fire_wall_source')&&hasOfficialFireWallBeforeCasualtyPolicyV1(state));
          }
          if(stukovScope){
            const definitions=Object.values(WAVE4_PVP_STUKOV_DEFINITIONS).flat();
            stukovNativeDefinitionsBound=definitions.filter(id=>bindings.sourceDefinitionIds.includes(id));
            if(setup.scale==='Standard'&&!cocoonScope){
              const expected=fullBudgetStandard?definitions.filter(id=>id!=='unit:infested_marine/wild-mutation-combat-phase@1'):definitions;
              assert.deepEqual(stukovNativeDefinitionsBound,expected);
            }
            assert.ok(state.officialRepeatedActivationIdentityPolicy);
          }
          if(talDarimScope&&!cocoonScope){
            talDarimNativeDefinitionsBound=Object.values(WAVE4_PVP_TAL_DARIM_DEFINITIONS).flat();
            assert.ok(talDarimNativeDefinitionsBound.every(id=>bindings.sourceDefinitionIds.includes(id)));
            assert.ok(state.officialTalDarimThresholdPolicy&&state.officialSlayerDirectedActionsPolicy);
          }
          if((reaverScope||cocoonScope)&&setup.scale==='Standard'){
            const reaver=state.pieces.find(piece=>piece.officialUnitRecordKey==='army_units:reaver');
            assert.equal(reaver.isInReserves,!cocoonScope);
            assert.deepEqual([...reaver.selectedUpgradeNames].sort(),['Phasing Scarab','Shuttle','Solarite Scarab']);
            reaverNativeDefinitionsBound=Object.values(WAVE4_PVP_REAVER_DEFINITIONS).flat();
            assert.ok(reaverNativeDefinitionsBound.every(definitionId=>bindings.sourceDefinitionIds.includes(definitionId)));
            assert.equal(state.officialEngineeringBeaconRoundEnd,state.officialBattlefieldAssetFamilySourceBundle.bundleHash);
            assert.equal(bindings.humanParameterConstraints,true);
            assert.ok(actions.includes('resolve_battlefield_asset_ability')&&actions.includes('resolve_unit_lifecycle_consumer'));
          }
        }
        if(setup.scale==='Skirmish'){
          const state=final.envelope.state;
          const firebatSide=cocoonScope||tokenFireWallSkirmish?'player1':'player2';
          const firebats=state.pieces.filter(row=>row.sideKey===firebatSide&&row.officialUnitRecordKey==='army_units:firebat');
          assert.equal(firebats.length,fireWallScope?1:2);
          assert.deepEqual(firebats.find(row=>row.isOnField).selectedUpgradeNames,
            fireWallScope?['Incinerator Gauntlets','Need A Light?']:['Need A Light?']);
          if(!fireWallScope)assert.deepEqual(firebats.find(row=>row.isInReserves).selectedUpgradeNames,[]);
          assert.equal(state.armyCompositionUpgradeAuditsBySide[firebatSide].armyResourceBudgetResult.mineralSpent,500);
        }
      }
      const imported=final.envelope.state.pieces.find(row=>row.sideKey==='player2'
        &&row.officialUnitRecordKey==='army_units:goliath');
      if(setup.scale==='Standard'&&!cocoonScope){
        const {policy:conversion}=readOfficialFactionUnitConversionV1(imported);
        assert.equal(conversion.effectiveResourceType,'BM');
        assert.equal(conversion.cannotGainBurrowed,true);
        assert.equal(conversion.addedCombatTag,'infested');
      }
      const omittedScreenshots=[];
      for(const side of sides){
        const {projection}=await roomApi(pages[side],seats[side],id,'',undefined);
        assert.equal(projection.viewer.seatKey,side);
        assert.equal(projection.room.stateHash,final.envelope.stateHash);
        const replay=await roomApi(pages[side],seats[side],id,'replay',undefined);
        assert.equal(replay.matchesCurrent,true);
        seats[side]=await reenter(pages[side],seats[side],id);
        try{
          await pages[side].screenshot({path:path.join(directory,'rooms',id,'web-opening-'+side+'.png')});
        }catch(error){
          if(error.code!=='ENOSPC')throw error;
          omittedScreenshots.push(side);
        }
      }
      results.push({scale:setup.scale,mineralBudget:setup.minerals,roomId:id,deployments,actions,signedActions:final.stateRevision,
        stateHash:final.envelope.stateHash,nativePreviewReadOnly:true,twoWebSeatsVerified:true,
        ...(reuseSiegeLineup?{preverifiedBuilderLineup:true}:resumeOpening?{resumedSignedOpening:true}:{localBuilderImports:2}),
        ...(flamer?{firebatFlamerRuntimeBound:true,firebatUpgradeVerified:setup.scale==='Skirmish'}:{}),
        ...(siege?{siegeTemplateRuntimeBound:true}:{}),
        ...(detonation?{detonationRuntimeBound:true}:{}),
        ...(turretScope&&!tokenFireWallScope?{turretNativeDefinitionsBound:Object.values(WAVE4_PVP_TURRET_DEFINITIONS),...(turretPlacement?{turretPlacement}:{})}:{}),
        ...(stukovScope?{stukovNativeDefinitionsBound}:{}),
        ...(reaverNativeDefinitionsBound?{reaverNativeDefinitionsBound}:{}),
        ...(talDarimNativeDefinitionsBound?{talDarimNativeDefinitionsBound}:{}),
        ...(timingDefinitionsBound?{timingDefinitionsBound}:{}),
        ...(tacticsScope?{addedTacticsBindings:readWave4PvpBoundTactics(final.envelope.state)}:{}),
        ...(creepScope?{creepDisplacementSourceHash:creepDisplacementSource?.bundleHash??null}:{}),
        ...(fireWallScope?{fireWallRuntimeBound:true,...(fireWallPlacement?{fireWallPlacement}:{})}:{}),
        ...(cocoonMorph?{cocoonMorph,cocoonDefinitionIds:WAVE4_PVP_COCOON_DEFINITION_IDS}:{}),
        ...(roachlingSummon?{roachlingSummon}:{}),
        ...(setup.scale==='Standard'&&!cocoonScope?{stukovImportedGoliathConversion:true}:{}),
        ...(fullBudgetStandard?{budgetBySide:readWave4FullStandardBudgetBySide(final.envelope.state)}:{}),
        ...(omittedScreenshots.length?{screenshotsOmittedForDiskSpace:omittedScreenshots}:{}),
        mapReentryVerified:true,fullMatchAdmission:false});
      console.log(JSON.stringify(results.at(-1)));
    }finally{await Promise.all(contexts.map(context=>context.close()));}
  }
}finally{await browser?.close();}
const suffix=replayTerminal?'-terminal-replay':continueMatch?'-match':combatCheckpoint?'-combat':continueRound?'-round':manualOnly?'-manual':'',
  report=onlyScale?path.join(directory,evidenceBase+suffix+'-'+onlyScale.toLowerCase()+'.public.json')
    :path.join(evidenceDirectory,evidenceBase+suffix+'.public.json');
if(!restoredAlarak)await atomicWrite(report,JSON.stringify({
  schema:'starcraft_tmg_wave4_pvp_engineering_web'+suffix.replaceAll('-','_')+'_v1',
  status:combatCheckpoint?'verified_signed_combat_checkpoint':'passed_scoped_web',sourceHash:service.sourceHash,
  directoryRef:path.relative(root,directory),...(abilityScope?{abilityScope}:{}),
  results,sourceHeldDefinitions:39,fullMatchAdmission:false,wave3PlayerRoomsTouched:false,modelCalls:0,
},null,2)+'\n');
