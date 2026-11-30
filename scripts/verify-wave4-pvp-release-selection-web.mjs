import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import fs from 'node:fs/promises';
import path from 'node:path';
import {createInterface} from 'node:readline';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import {createWave4PvpCocoonSkirmishRosters,createWave4PvpCocoonStandardRosters,createWave4PvpRoachlingSkirmishRosters,
  createWave4PvpFireWallTokenSkirmishRosters,createWave4PvpFullBudgetStandardRosters,
  createWave4PvpFireWallTokenStandardRosters,createWave4PvpRosterCandidates} from './compile-wave4-pvp-data-candidate.mjs';
import {OFFICIAL_REAVER_SUMMON_IDS} from '../packages/source-data/official-reaver-summon-source-v1.mjs';
import {OFFICIAL_ROACHLING_INFESTATION_DEFINITION_ID} from '../packages/source-data/official-summon-data-bundle-v1.mjs';
import {OFFICIAL_SLAYER_ELEVATED_DIRECTIONS_POLICY} from '../packages/product-composition/official-slayer-bloodshard-v1.mjs';
import {hasOfficialHighGroundFinalPlacementPolicyV13} from '../packages/rule-atoms/official-high-ground-final-placement-policy-v13.mjs';
import {OFFICIAL_EXPLICIT_PHASE_PASS_HANDOFF_V1} from '../packages/rule-atoms/official-phase-activation-availability-v1.mjs';
import {OFFICIAL_ARTANIS_PHASE_PRISM_DEFINITION_ID} from '../packages/product-composition/official-unit-lifecycle-family-adapter-v1.mjs';
import {readWave4FullStandardBudgetBySide,WAVE4_COMPOUND_TERRAIN_ABILITY_SCOPE,WAVE4_FIREBAT_ABILITY_SCOPE,WAVE4_SIEGE_TEMPLATE_ABILITY_SCOPE,
  WAVE4_FIRE_WALL_ABILITY_SCOPE,WAVE4_REAVER_ABILITY_SCOPE,WAVE4_PVP_REAVER_DEFINITIONS,
  WAVE4_ROSTER_ABILITY_SCOPE,WAVE4_PYLON_ABILITY_SCOPE,WAVE4_RESERVE_AURA_ABILITY_SCOPE,WAVE4_TIMING_ABILITY_SCOPE,WAVE4_TACTICS_ABILITY_SCOPE,WAVE4_PVP_ADDED_TACTICS,readWave4PvpBoundTactics,WAVE4_PVP_TAL_DARIM_DEFINITIONS,WAVE4_PVP_PYLON_DEFINITIONS,
  WAVE4_CREEP_ABILITY_SCOPE,WAVE4_PVP_CREEP_PLACEMENT_IDS,WAVE4_PVP_STUKOV_CREEP_IDS,
  WAVE4_COCOON_ABILITY_SCOPE,WAVE4_ROACHLING_ABILITY_SCOPE,WAVE4_SLAYER_ELEVATED_ABILITY_SCOPE,WAVE4_PHASE_PASS_ABILITY_SCOPE,WAVE4_PHASE_PRISM_ABILITY_SCOPE,WAVE4_PVP_COCOON_DEFINITION_IDS,
  WAVE4_TOKEN_ROUND_END_ABILITY_SCOPE,WAVE4_TOKEN_LEADING_COHERENCY_ABILITY_SCOPE,WAVE4_TOKEN_ROUND_END_DEFINITIONS,
  WAVE4_TOKEN_ROUND_END_FIRE_WALL_ABILITY_SCOPE,
  WAVE4_PVP_TURRET_DEFINITIONS}
  from './support/wave4-pvp-scoped-table-v1.mjs';
import {atomicWrite} from './lib/development-context.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const directory=path.resolve(process.argv[2]),webRoot=path.resolve(process.argv[3]);
const localPath=path.join(root,'build/wave4-web')+path.sep;
assert.ok(directory.startsWith(localPath)&&webRoot.startsWith(localPath));
const prefix='/starcraft-tmg-level3/product/v1';
const armyKey='@project-d/starcraft-tmg/product/v1/army-lists';
const read=async ref=>JSON.parse(await fs.readFile(ref,'utf8'));
const siege=process.argv.includes('--siege-template');
const reaver=process.argv.includes('--reaver');
const phasePrismStandard=process.argv.includes('--phase-prism-standard');
const tokenCoherencyStandard=process.argv.includes('--token-leading-coherency-standard');
const tokenRoundEndStandard=tokenCoherencyStandard||process.argv.includes('--token-round-end-standard');
const tokenFireWallSkirmish=process.argv.includes('--token-round-end-fire-wall-skirmish');
const tokenFireWallStandard=process.argv.includes('--token-round-end-fire-wall-standard');
const tokenFireWall=tokenFireWallSkirmish||tokenFireWallStandard;
const explicitStandard=phasePrismStandard||process.argv.includes('--explicit-phase-pass-standard');
const explicitSkirmish=process.argv.includes('--explicit-phase-pass-skirmish');
const explicitPass=explicitStandard||explicitSkirmish;
const slayerElevatedStandard=explicitStandard||process.argv.includes('--slayer-elevated-standard');
const slayerElevatedSkirmish=explicitSkirmish||process.argv.includes('--slayer-elevated-skirmish');
const slayerElevated=slayerElevatedStandard||slayerElevatedSkirmish;
const creep=slayerElevatedStandard||process.argv.includes('--creep-displacement');
const roachlingStandard=tokenRoundEndStandard||process.argv.includes('--roachling-standard');
const roachlingSkirmish=process.argv.includes('--roachling-skirmish');
const roachling=roachlingStandard||roachlingSkirmish;
const cocoonStandard=roachlingStandard||process.argv.includes('--cocoon-standard');
const cocoonSkirmish=roachlingSkirmish||process.argv.includes('--cocoon-fire-wall');
const cocoon=cocoonStandard||cocoonSkirmish;
const tactics=creep||process.argv.includes('--tactics');
const fullBudgetStandard=tactics||process.argv.includes('--full-budget-standard');
const timing=tactics||process.argv.includes('--timing');
const reserveAura=timing||fullBudgetStandard||process.argv.includes('--reserve-aura');
const pylon=reserveAura||process.argv.includes('--tal-darim-pylon');
const talDarim=pylon||process.argv.includes('--tal-darim');
assert.ok([siege,reaver,talDarim,cocoonStandard,cocoonSkirmish,slayerElevatedSkirmish,tokenFireWallSkirmish,tokenFireWallStandard].filter(Boolean).length<=1);
const standard=siege||reaver||talDarim||cocoonStandard||tokenFireWallStandard;
const scale=standard?'Standard':'Skirmish';
const mineralBudget=standard?2000:500;
const selectedScope=tokenFireWall?WAVE4_TOKEN_ROUND_END_FIRE_WALL_ABILITY_SCOPE
  :tokenCoherencyStandard?WAVE4_TOKEN_LEADING_COHERENCY_ABILITY_SCOPE:tokenRoundEndStandard?WAVE4_TOKEN_ROUND_END_ABILITY_SCOPE
  :phasePrismStandard?WAVE4_PHASE_PRISM_ABILITY_SCOPE:explicitPass?WAVE4_PHASE_PASS_ABILITY_SCOPE:slayerElevated?WAVE4_SLAYER_ELEVATED_ABILITY_SCOPE:roachling?WAVE4_ROACHLING_ABILITY_SCOPE:cocoon?WAVE4_COCOON_ABILITY_SCOPE:creep?WAVE4_CREEP_ABILITY_SCOPE:tactics?WAVE4_TACTICS_ABILITY_SCOPE:timing?WAVE4_TIMING_ABILITY_SCOPE:reserveAura?WAVE4_RESERVE_AURA_ABILITY_SCOPE:pylon?WAVE4_PYLON_ABILITY_SCOPE:talDarim?WAVE4_ROSTER_ABILITY_SCOPE:reaver?WAVE4_REAVER_ABILITY_SCOPE:siege?WAVE4_SIEGE_TEMPLATE_ABILITY_SCOPE:WAVE4_FIREBAT_ABILITY_SCOPE;
const reopenPinnedBuilder=creep||cocoon||slayerElevatedSkirmish||tokenFireWall;
const restartedDefaultScope=reopenPinnedBuilder?WAVE4_TACTICS_ABILITY_SCOPE:tactics?WAVE4_TIMING_ABILITY_SCOPE:timing?WAVE4_RESERVE_AURA_ABILITY_SCOPE:reserveAura?WAVE4_PYLON_ABILITY_SCOPE:pylon?WAVE4_ROSTER_ABILITY_SCOPE:talDarim?WAVE4_REAVER_ABILITY_SCOPE:reaver?WAVE4_FIRE_WALL_ABILITY_SCOPE:WAVE4_COMPOUND_TERRAIN_ABILITY_SCOPE;
const restartedFlag=reopenPinnedBuilder?'--tactics-abilities':tactics?'--timing-abilities':timing?'--reserve-aura-abilities':reserveAura?'--pylon-abilities':pylon?'--roster-abilities':talDarim?'--reaver-abilities':reaver?'--fire-wall-abilities':'--compound-terrain-abilities';
const candidates=tokenFireWallSkirmish?createWave4PvpFireWallTokenSkirmishRosters()
  :tokenFireWallStandard?createWave4PvpFireWallTokenStandardRosters()
  :cocoonStandard?createWave4PvpCocoonStandardRosters():roachlingSkirmish?createWave4PvpRoachlingSkirmishRosters()
  :cocoonSkirmish?createWave4PvpCocoonSkirmishRosters()
  :fullBudgetStandard?createWave4PvpFullBudgetStandardRosters():createWave4PvpRosterCandidates({firebatFlamerUpgrade:true,siegeTemplateDemo:standard,
  reaverDemo:reaver,stukovCombatDemo:reaver||talDarim,fireWallDemo:reaver||talDarim||slayerElevatedSkirmish,talDarimStandard:talDarim})
  .filter(row=>row.scaleId===scale);
let child;

async function start(flag){
  assert.equal(child,undefined);
  child=spawn(process.execPath,['scripts/serve-wave4-pvp-engineering-v1.mjs',directory,webRoot,flag,'--ephemeral-port'],
    {cwd:root,stdio:['ignore','pipe','inherit']});
  const lines=createInterface({input:child.stdout});
  try{
    const service=await new Promise((resolve,reject)=>{
      const timeout=setTimeout(()=>reject(new Error('WAVE4_RELEASE_SELECTION_SERVER_TIMEOUT:'+flag)),300000);
      child.once('exit',code=>{clearTimeout(timeout);reject(new Error('WAVE4_RELEASE_SELECTION_SERVER_EXIT:'+code));});
      child.once('error',error=>{clearTimeout(timeout);reject(error);});
      lines.on('line',line=>{
        if(!line.includes('"status":"ready"'))return;
        clearTimeout(timeout);
        resolve(JSON.parse(line));
      });
    });
    assert.equal(service.liveEnabled,false);
    return service;
  }finally{lines.close();}
}
async function stop(){
  if(!child)return;
  if(child.exitCode===null&&child.signalCode===null){
    const ended=once(child,'exit');
    child.kill('SIGTERM');
    await ended;
  }
  child=undefined;
}
async function product(page,service,subpath,data){
  const url=service.origin+prefix+subpath;
  const response=data===undefined?await page.request.get(url,{timeout:180000}):await page.request.post(url,{data,timeout:180000});
  const body=await response.json();
  assert.ok(response.ok()&&body.ok,subpath+':'+response.status()+':'+(body.reason??body.error??'REQUEST_FAILED'));
  return body;
}
function rosterText(candidate,catalogue,name){
  const faction=catalogue.cards.find(card=>'tactical_cards:'+card.id===candidate.factionRecordKey);
  const lines=[`=== ${name} ===`,'Faction: '+faction.faction,'Minerals: '+candidate.mineralBudget,'[FC] '+faction.name];
  for(const key of candidate.tacticalCardRecordKeys){
    const card=catalogue.cards.find(row=>'tactical_cards:'+row.id===key);
    lines.push('[TC] '+card.name+' ('+card.cost+'gas)');
  }
  for(const [index,entry] of candidate.units.entries()){
    const unit=catalogue.units.find(row=>'army_units:'+row.id===entry.recordKey);
    const profile=entry.compositionKind==='large'?unit.largeProfile:unit.smallProfile;
    lines.push((index+1)+'. '+unit.name+' ['+unit.unitType+'/'+entry.compositionKind+'] '+profile.cost+'M'
      +(entry.upgrades.length?' +upg: '+entry.upgrades.map(row=>row.upgradeName).join(', '):''));
  }
  return [...lines,'=== END ==='].join('\n');
}
const importButton=page=>page.getByText(/^(Import Army|导入军表)$/u).last();
async function importRoster(page,text,name){
  await page.locator('textarea').fill(text);
  await importButton(page).click();
  await page.waitForFunction(({key,name})=>JSON.parse(localStorage.getItem(key)||'[]').some(row=>row.name===name),{key:armyKey,name});
  return page.evaluate(({key,name})=>JSON.parse(localStorage.getItem(key)).find(row=>row.name===name),{key:armyKey,name});
}

const browser=await chromium.launch({headless:true,...(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{})});
let proof;
try{
  const initial=await start(tokenFireWall?'--token-round-end-fire-wall-abilities'
    :tokenCoherencyStandard?'--token-leading-coherency-abilities':tokenRoundEndStandard?'--token-round-end-abilities'
    :phasePrismStandard?'--phase-prism-abilities':explicitPass?'--explicit-phase-pass-abilities':slayerElevated?'--slayer-elevated-abilities':roachling?'--roachling-abilities':cocoon?'--cocoon-abilities':creep?'--creep-displacement-abilities':tactics?'--tactics-abilities':timing?'--timing-abilities':reserveAura?'--reserve-aura-abilities':pylon?'--pylon-abilities':talDarim?'--roster-abilities':reaver?'--reaver-abilities':siege?'--siege-template-abilities':'--firebat-abilities');
  assert.equal(initial.newRoomAbilityScope,selectedScope);
  const desktop=await browser.newContext({viewport:{width:1280,height:900},permissions:['clipboard-read','clipboard-write']});
  const phone=await browser.newContext({viewport:{width:390,height:844}});
  for(const context of [desktop,phone])await context.route('**/*',route=>{
    const url=new URL(route.request().url());
    return /^(127\.0\.0\.1)$/u.test(url.hostname)||['blob:','data:'].includes(url.protocol)?route.continue():route.abort();
  });
  const host=await desktop.newPage(),guest=await phone.newPage();
  for(const page of [host,guest])page.setDefaultTimeout(90000);
  await host.goto(initial.origin+'/match');
  const setupId='wave4-engineering-'+scale.toLowerCase();
  await host.getByTestId('product-setup-'+setupId).click();
  assert.equal(await host.getByTestId('product-setup-legacy-standard').count(),0);
  assert.equal(await host.getByTestId('product-mode-user_vs_agent').count(),0);
  const setupResponse=await host.request.get(initial.origin+'/starcraft-tmg-level3/roster-planning/v1/match-setup',
    {headers:{'x-starcraft-match-setup':setupId}});
  assert.ok(setupResponse.ok());
  const {setup,catalogue}=await setupResponse.json();
  const releaseId=setup.releaseSelection.releaseId;
  const stamp=`[Release] ${releaseId} ${setup.sourceHash} ${setup.id}`;
  assert.equal(setup.sourceHash,initial.sourceHash);
  assert.equal(setup.sourceHash,catalogue.source.releaseSourceHash);
  await host.getByTestId('product-create-lineup').click();
  const invite=host.getByTestId('lineup-invite-link');
  await invite.waitFor();
  await guest.goto(await invite.innerText());
  await guest.getByTestId('lineup-release-selection').waitFor();
  const lineupId=new URL(host.url()).searchParams.get('lineup');
  assert.match(lineupId,/^[a-f0-9-]{36}$/u);
  const lineup='/lineups/'+lineupId;
  const armies=[];
  async function importForLineup(page,index){
    await page.getByTestId('lineup-edit').click();
    await page.getByText(/^(Import Army|导入军表)$/u).click();
    const name='Wave4 selection '+index;
    const text=rosterText(candidates[index],catalogue,name);
    if(index===0){
      const otherSetup=standard?'wave4-engineering-skirmish':'wave4-engineering-standard';
      const minerals='Minerals: '+mineralBudget;
      await page.locator('textarea').fill(text.replace(minerals,minerals+'\n'+stamp.replace(setupId,otherSetup)));
      await importButton(page).click();
      await page.getByTestId('army-import-release-error').waitFor();
      assert.equal(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)||'[]').length,armyKey),0);
    }
    const imported=await importRoster(page,text,name);
    if(fullBudgetStandard||cocoon||slayerElevatedSkirmish||tokenFireWall){
      assert.deepEqual(imported.tacticalCardIds.map(id=>'tactical_cards:'+id),candidates[index].tacticalCardRecordKeys);
      assert.deepEqual(imported.roster.map(row=>['army_units:'+row.unitId,row.size,
        row.activeUpgrades.map(index=>row.availableUpgrades[index].name)]),
      candidates[index].units.map(unit=>[unit.recordKey,unit.compositionKind,unit.upgrades.map(upgrade=>upgrade.upgradeName)]));
    }
    return imported;
  }
  armies[0]=await importForLineup(host,0);
  if(!reopenPinnedBuilder)armies[1]=await importForLineup(guest,1);
  await host.getByText(armies[0].name,{exact:true}).last().click();
  const setupLabel=await host.getByTestId('army-pinned-setup').innerText();
  for(const value of [setup.minerals,setup.mapBinding.seedId])assert.ok(setupLabel.includes(String(value)));
  await host.getByText(/^(Share|分享)$/u).click();
  await host.waitForFunction(async expected=>(await navigator.clipboard.readText()).includes(expected),stamp);
  const exported=await host.evaluate(()=>navigator.clipboard.readText());
  assert.ok(exported.includes(stamp));
  assert.match(exported,/\[Mission\] Hold Position/u);
  await host.goto(initial.origin+'/army?matchSetupId='+setupId);
  await host.getByText(/^(Import Army|导入军表)$/u).click();
  const roundTripName='Wave4 round-trip';
  const roundTrip=await importRoster(host,exported.replace(armies[0].name,roundTripName),roundTripName);
  for(const field of ['officialDatasetHash','mineralsLimit','missionId','deploymentId','factionCardId','tacticalCardIds']){
    assert.deepEqual(roundTrip[field],armies[0][field]);
  }
  const units=army=>army.roster.map(row=>[row.unitId,row.size,row.activeUpgrades]);
  assert.deepEqual(units(roundTrip),units(armies[0]));
  const submitted=await product(host,initial,lineup+'/submit',{army:roundTrip});
  assert.equal(submitted.lineup.ready,false);
  await stop();

  let restarted=await start(restartedFlag);
  assert.equal(restarted.newRoomAbilityScope,restartedDefaultScope);
  if(reopenPinnedBuilder)assert.notEqual(restarted.sourceHash,initial.sourceHash);
  const resumed=await product(guest,restarted,lineup);
  assert.equal(resumed.lineup.releaseSelection.abilityScope,selectedScope);
  if(reopenPinnedBuilder){
    const outsiderContext=await browser.newContext();
    try{
      const denied=await outsiderContext.request.get(restarted.origin+prefix+lineup+'/setup');
      assert.equal(denied.status(),401);
    }finally{await outsiderContext.close();}
    await guest.goto(restarted.origin+'/prepare?lineup='+lineupId);
    await guest.getByTestId('lineup-release-selection').waitFor();
    const readPinnedSetup=guest.waitForResponse(row=>row.url().endsWith(prefix+lineup+'/setup'));
    armies[1]=await importForLineup(guest,1);
    const pinned=await (await readPinnedSetup).json();
    assert.equal(pinned.setup.releaseSelection.releaseId,releaseId);
    assert.equal(pinned.setup.sourceHash,initial.sourceHash);
    assert.equal(pinned.catalogue.source.releaseSourceHash,initial.sourceHash);
  }
  const ready=await product(guest,restarted,lineup+'/submit',{army:armies[1]});
  assert.equal(ready.lineup.ready,true);
  assert.equal(ready.lineup.releaseSelection.abilityScope,selectedScope);
  const roomId='product-wave4-pvp-'+lineupId;
  const roomDir=path.join(directory,'rooms',roomId);
  const selected=await read(path.join(roomDir,'lineup-source.json'));
  assert.equal(selected.abilityScope,selectedScope);
  assert.equal(selected.sourceHash,setup.sourceHash);
  const authority=await read(path.join(roomDir,'authority.json'));
  assert.equal(authority.state.mission.recordKey,setup.mapBinding.missionRecordKey);
  assert.equal(authority.state.officialMissionDeploymentDraftBinding.deploymentRecordKey,setup.mapBinding.deploymentRecordKey);
  assert.equal(authority.state.officialCompetitiveMapRoomFreeze.seedId,setup.mapBinding.seedId);
  if(siege){
    const tank=authority.state.pieces.find(piece=>piece.officialUnitRecordKey==='army_units:siege_tank');
    assert.deepEqual([...tank.selectedUpgradeNames].sort(),['Mode Transformation','Shaped Blast','Smart Shells']);
    assert.equal(authority.state.officialBlastTemplateGeometryAsset.geometry.diameterMm,127);
    assert.equal(authority.state.officialTemplateBatchOrderPolicy.version,'1.1.0');
  }
  const budgetBySide=fullBudgetStandard?readWave4FullStandardBudgetBySide(authority.state):null;
  if(fullBudgetStandard)assert.ok(authority.state.pieces.some(piece=>piece.sideKey==='player2'
    &&piece.officialUnitRecordKey==='army_units:siege_tank'));
  let timingBindings;
  if(timing){
    const inventory=await read(path.join(root,'content/source-releases/wave4-20261127/abilities/ability-diff.json'));
    const scope=await read(path.join(roomDir,'scope.json'));
    const routes=authority.state.officialReactionFamilySourceBundle.routes;
    timingBindings=inventory.timingReactionDefinitionIds.map(definitionId=>{
      assert.ok(scope.sourceDefinitionIds.includes(definitionId));
      const route=routes.find(row=>row.definitionId===definitionId);
      assert.ok(route&&definitionId.endsWith('@2'),definitionId);
      return {definitionId,triggerKind:route.triggerKind};
    });
    assert.equal(timingBindings.length,11);
    assert.equal(scope.runtimeOptions.includeArmourReactions,true);
    assert.equal(scope.runtimeOptions.includeReleaseOverseerChargeReaction,true);
    assert.equal(scope.runtimeOptions.includeBeforeRangedEvadeReaction,true);
  }
  let addedTacticsBindings;
  if(tactics){
    const ownedCards=new Set(Object.values(selected.recipes).flatMap(recipe=>recipe.tacticalCardRecordKeys));
    const all=Object.values(WAVE4_PVP_ADDED_TACTICS).flat();
    const expected=all.filter(id=>ownedCards.has('tactical_cards:'+id.slice('card:'.length,id.indexOf('/'))));
    const scope=await read(path.join(roomDir,'scope.json'));
    addedTacticsBindings=readWave4PvpBoundTactics(authority.state);
    assert.deepEqual(addedTacticsBindings,expected);
    assert.equal(addedTacticsBindings.length,5);
    assert.ok(addedTacticsBindings.every(id=>scope.sourceDefinitionIds.includes(id)));
    assert.equal(authority.state.officialDetectionHiddenLossPolicy.includeBattlefieldDetectionIndicators,true);
    assert.ok(authority.state.officialSourceGrantedBurrowPolicy);
  }
  let creepBindings;
  if(creep){
    const ownedCards=new Set(selected.recipes.player2.tacticalCardRecordKeys);
    const selectedIds=ids=>ids.filter(id=>ownedCards.has('tactical_cards:'+id.slice('card:'.length,id.indexOf('/')))).sort();
    const source=authority.state.officialBattlefieldDisplacementSourceBundle;
    const producerIds=source.sources.flatMap(row=>row.routes.map(route=>route.definitionId)).sort();
    const passiveIds=selectedIds(WAVE4_PVP_STUKOV_CREEP_IDS);
    assert.deepEqual(producerIds,selectedIds(WAVE4_PVP_CREEP_PLACEMENT_IDS));
    assert.equal(producerIds.length,3);
    assert.equal(passiveIds.length,1);
    const scope=await read(path.join(roomDir,'scope.json'));
    assert.ok([...producerIds,...passiveIds].every(id=>scope.sourceDefinitionIds.includes(id)));
    const inventory=await read(path.join(root,'content/source-releases/wave4-20261127/abilities/ability-diff.json'));
    const held=new Set(inventory.definitions.filter(row=>row.sourceHolds.length).map(row=>row.definitionId));
    assert.equal(held.size,39);
    assert.ok(scope.sourceDefinitionIds.every(id=>!held.has(id)));
    const geometry=authority.state.officialBattlefieldAssetComponentProfile;
    assert.equal(geometry.modelBaseGeometryBundleHash,authority.state.officialModelBaseGeometryDataBundle.bundleHash);
    const diameterMillimetres=geometry.componentEvidence.creep_tumor.baseDiameterMm;
    assert.equal(diameterMillimetres,28);
    creepBindings={producerIds,passiveIds,diameterMillimetres,geometryProfileHash:geometry.profileHash,
      displacementSourceHash:source.bundleHash};
  }
  const runtime=await read(path.join(roomDir,'runtime.json'));
  const actions=runtime.executorManifest.flatMap(row=>row.actionTypes);
  let skirmishBindings;
  if(slayerElevatedSkirmish){
    const {state}=authority;
    const scope=await read(path.join(roomDir,'scope.json'));
    const inventory=await read(path.join(root,'content/source-releases/wave4-20261127/abilities/ability-diff.json'));
    const held=inventory.definitions.filter(row=>row.sourceHolds.length);
    const definitionIds=new Set([...scope.sourceDefinitionIds,...scope.characteristicRuntimeDefinitionIds,...scope.roundDefinitionIds]);
    assert.equal(held.length,39);
    assert.ok(held.every(row=>!definitionIds.has(row.definitionId)));
    const mineralSpentBySide=Object.fromEntries(Object.entries(state.armyCompositionUpgradeAuditsBySide)
      .map(([side,audit])=>[side,audit.armyResourceBudgetResult.mineralSpent]));
    assert.deepEqual(mineralSpentBySide,{player1:500,player2:500});
    assert.equal(selected.recipes.player1.factionRecordKey,'tactical_cards:tal_darim');
    assert.ok(state.pieces.some(piece=>piece.sideKey==='player1'&&piece.officialUnitRecordKey==='army_units:slayer__stalker_'));
    const firebat=state.pieces.find(piece=>piece.sideKey==='player2'&&piece.officialUnitRecordKey==='army_units:firebat');
    assert.deepEqual([...firebat.selectedUpgradeNames].sort(),['Incinerator Gauntlets','Need A Light?']);
    assert.ok(scope.runtimeOptions.includeFireWallMovement);
    const required=['unit:slayer__stalker_/blink-movement-phase@1','unit:slayer__stalker_/seek-bloodshed-any-phase@1',
      'unit:firebat/incinerator-gauntlets-movement-phase@1','unit:firebat/need-a-light-combat-phase@1',
      'card:tal_darim/proxy-pylon-any@1'];
    assert.ok(required.every(id=>definitionIds.has(id)));
    assert.ok(!definitionIds.has('card:warp_prism/phase-any@1'));
    assert.ok(actions.includes('resolve_relocation_ability'));
    skirmishBindings={mineralSpentBySide,requiredDefinitionIds:required,unownedWarpPrismExcluded:true};
  }
  let cocoonBindings;
  if(cocoon){
    const {state}=authority;
    const scope=await read(path.join(roomDir,'scope.json'));
    const lifecycle=state.officialUnitLifecycleFamilySourceBundle;
    const respawnMorph=state.officialRespawnMorphDataBundle;
    const inventory=await read(path.join(root,'content/source-releases/wave4-20261127/abilities/ability-diff.json'));
    const held=new Set(inventory.definitions.filter(row=>row.sourceHolds.length).map(row=>row.definitionId));
    const mineralSpentBySide=Object.fromEntries(Object.entries(state.armyCompositionUpgradeAuditsBySide)
      .map(([side,audit])=>[side,audit.armyResourceBudgetResult.mineralSpent]));
    assert.deepEqual(mineralSpentBySide,{player1:mineralBudget,player2:mineralBudget});
    assert.equal(held.size,39);
    assert.ok(scope.sourceDefinitionIds.every(id=>!held.has(id)));
    const cocoonPurchased=!roachlingSkirmish;
    assert.equal(selected.recipes.player2.tacticalCardRecordKeys.includes('tactical_cards:cocoon'),cocoonPurchased);
    if(cocoonPurchased)assert.ok(state.pieces.some(piece=>piece.sideKey==='player2'&&piece.officialUnitRecordKey==='army_units:roach'));
    assert.equal(lifecycle.semanticVersion,roachling?'2.29.0':'2.28.0');
    const definitionIds=[...(cocoonPurchased?WAVE4_PVP_COCOON_DEFINITION_IDS:[]),WAVE4_PVP_TURRET_DEFINITIONS.set,
      ...(cocoonStandard?[WAVE4_PVP_REAVER_DEFINITIONS.microfactory,...OFFICIAL_REAVER_SUMMON_IDS]:[]),
      ...(roachling?[OFFICIAL_ROACHLING_INFESTATION_DEFINITION_ID]:[])];
    assert.deepEqual(lifecycle.definitionIds,[...definitionIds].sort());
    assert.ok(definitionIds.every(id=>scope.sourceDefinitionIds.includes(id)));
    assert.ok(scope.runtimeOptions.includeFireWallMovement);
    assert.equal(scope.runtimeOptions.includeFireWallMorphSet===true,cocoonPurchased);
    assert.equal(scope.runtimeOptions.includeFireWallRespawnSet===true,cocoonPurchased);
    if(cocoonPurchased)assert.equal(respawnMorph.currentMorphCarriers[0].createdUnitProfile.recordKey,'army_units:ravager');
    assert.deepEqual(actions.filter(type=>type==='resolve_unit_lifecycle_ability'),['resolve_unit_lifecycle_ability']);
    if(cocoonStandard){
      assert.ok(state.pieces.some(piece=>piece.sideKey==='player1'&&piece.officialUnitRecordKey==='army_units:reaver'));
      assert.ok(Object.values(WAVE4_PVP_REAVER_DEFINITIONS).flat().every(id=>scope.sourceDefinitionIds.includes(id)));
      assert.equal(state.officialEngineeringBeaconRoundEnd,state.officialBattlefieldAssetFamilySourceBundle.bundleHash);
      assert.ok(actions.includes('resolve_unit_lifecycle_consumer'));
    }
    cocoonBindings={definitionIds,lifecycleVersion:lifecycle.semanticVersion,mineralSpentBySide,
      ...(cocoonPurchased?{retainedCocoonOptionsAcrossDefaultChange:true}:{}),
      guestFirstBuilderOpenAfterDefaultChange:true,frozenBuilderRequiresSeat:true};
    if(roachling){
      const definition=state.officialSummonDataBundle.currentDeploymentDefinitions
        .find(row=>row.sourceDefinitionId===OFFICIAL_ROACHLING_INFESTATION_DEFINITION_ID);
      assert.equal(definition?.summonedUnitRecordKey,'army_units:roachling');
      assert.ok(state.pieces.some(piece=>piece.sideKey==='player2'&&piece.officialUnitRecordKey===definition.recordKey));
      assert.equal(scope.runtimeOptions.includeFireWallMultiModelSummon,true);
      const missionSupply=state.officialMissionSupplyProfile;
      assert.equal(missionSupply.recordKey,state.mission.recordKey);
      assert.equal(missionSupply.engagementScale,scale);
      cocoonBindings.roachling={definitionId:definition.sourceDefinitionId,corpserRecordKey:definition.recordKey,
        generatedRecordKey:definition.summonedUnitRecordKey,fireWallFormationSetBound:true,cocoonPurchased,
        missionSupplyRecordKey:missionSupply.recordKey,missionSupplyProfileHash:missionSupply.profileHash};
    }
  }
  assert.ok(actions.includes('firebat_flamer_attack')&&actions.includes('firebat_flamer_fight'));
  if(siege)assert.ok(actions.includes('blast_template_attack')&&actions.includes('resolve_blast_template_batch')
    &&actions.includes('choose_blast_template_casualties'));
  const reaverDefinitionIds=reaver?Object.values(WAVE4_PVP_REAVER_DEFINITIONS).flat():[];
  if(reaver){
    const piece=authority.state.pieces.find(row=>row.officialUnitRecordKey==='army_units:reaver');
    assert.deepEqual([...piece.selectedUpgradeNames].sort(),['Phasing Scarab','Shuttle','Solarite Scarab']);
    assert.equal(authority.state.officialUnitLifecycleFamilySourceBundle.semanticVersion,'2.27.0');
    assert.equal(authority.state.officialEngineeringBeaconRoundEnd,authority.state.officialBattlefieldAssetFamilySourceBundle.bundleHash);
    const scope=await read(path.join(roomDir,'scope.json'));
    assert.ok(reaverDefinitionIds.every(id=>scope.sourceDefinitionIds.includes(id)));
    assert.ok(actions.includes('resolve_unit_lifecycle_consumer'));
  }
  const talDarimDefinitionIds=talDarim?Object.values(WAVE4_PVP_TAL_DARIM_DEFINITIONS).flat():[];
  if(talDarim){
    assert.equal(selected.recipes.player1.factionRecordKey,'tactical_cards:tal_darim');
    assert.ok(authority.state.pieces.some(piece=>piece.officialUnitRecordKey==='army_units:slayer__stalker_'));
    assert.ok(authority.state.officialTalDarimThresholdPolicy&&authority.state.officialSlayerDirectedActionsPolicy);
    const scope=await read(path.join(roomDir,'scope.json'));
    assert.ok([...talDarimDefinitionIds,'card:tal_darim/proxy-pylon-any@1',
      'unit:slayer__stalker_/seek-bloodshed-any-phase@1','card:warp_prism/phase-any@1']
      .every(id=>scope.sourceDefinitionIds.includes(id)));
    assert.ok(!scope.sourceDefinitionIds.some(id=>/^unit:(reaver|[a-z_]*scarab)\//u.test(id)));
    assert.ok(actions.includes('resolve_unit_lifecycle_ability')&&actions.includes('resolve_relocation_ability'));
    if(reserveAura)assert.equal(authority.state.officialSpatialAuraScope,'battlefield_only_v1');
    if(pylon){
      const ids=WAVE4_PVP_PYLON_DEFINITIONS;
      assert.ok(Object.values(ids).every(id=>scope.sourceDefinitionIds.includes(id)));
      assert.deepEqual(scope.runtimeOptions.weaponDefinitionIds,[WAVE4_PVP_TURRET_DEFINITIONS.weapon,ids.weapon]);
      const reactions=authority.state.officialReactionFamilySourceBundle.routes.filter(row=>row.activationEndOwner==='current_source_v1');
      assert.deepEqual(reactions.map(row=>row.definitionId).sort(),[WAVE4_PVP_TURRET_DEFINITIONS.overwatch,ids.overwatch].sort());
      assert.ok(authority.state.officialBattlefieldAssetFamilySourceBundle.routes.some(row=>row.definitionId===ids.conduit));
      assert.deepEqual(authority.state.officialAttackProfileCatalogueV2.profiles.filter(row=>
        ['Firefly Missiles','Overcharged Pylon'].includes(row.weaponName)).map(row=>row.weaponName).sort(),
      ['Firefly Missiles','Overcharged Pylon']);
    }
  }
  if(slayerElevated){
    assert.equal(authority.state.officialSlayerDirectedActionsPolicy,OFFICIAL_SLAYER_ELEVATED_DIRECTIONS_POLICY);
    assert.ok(hasOfficialHighGroundFinalPlacementPolicyV13(authority.state));
  }
  if(explicitPass)assert.equal(authority.state.officialPhasePassHandoff,OFFICIAL_EXPLICIT_PHASE_PASS_HANDOFF_V1);
  if(phasePrismStandard){
    const scope=await read(path.join(roomDir,'scope.json'));
    assert.ok(authority.state.pieces.some(piece=>piece.sideKey==='player1'&&piece.officialUnitRecordKey==='army_units:artanis'));
    assert.ok(authority.state.officialUnitLifecycleFamilySourceBundle.routes.some(route=>
      route.definitionId===OFFICIAL_ARTANIS_PHASE_PRISM_DEFINITION_ID&&route.effectKind==='phase_prism_swap'));
    assert.ok(scope.sourceDefinitionIds.includes(OFFICIAL_ARTANIS_PHASE_PRISM_DEFINITION_ID));
    assert.equal(scope.runtimeOptions.includeFireWallPhasePrism,true);
  }
  let tokenRoundEndBindings;
  if(tokenRoundEndStandard||tokenFireWall){
    const scope=await read(path.join(roomDir,'scope.json'));
    const state=authority.state, policy=state.officialPsionicTransferRoundEndPolicy;
    const {adept,ravager,ravagerSquadron}=WAVE4_TOKEN_ROUND_END_DEFINITIONS;
    const definitionIds=state.officialPsionicTransferSourceBundle.routes.map(row=>row.definitionId);
    assert.deepEqual(definitionIds,tokenFireWallSkirmish?[adept]:tokenFireWallStandard?[ravager]:[adept,ravager]);
    assert.equal(runtime.engineeringRoundScope.tokenRoundEndPolicyHash,policy.policyHash);
    assert.ok(policy.sharedRoundEnd&&policy.outsideActivationReactions);
    assert.equal(state.officialPhasePassHandoff,OFFICIAL_EXPLICIT_PHASE_PASS_HANDOFF_V1);
    const geometry=state.officialBattlefieldAssetComponentProfile.componentEvidence;
    assert.equal(geometry.shade.baseDiameterMm,40);
    assert.equal(scope.characteristicRuntimeDefinitionIds.includes(ravagerSquadron),tokenCoherencyStandard||tokenFireWallStandard);
    if(!tokenFireWallSkirmish)assert.equal(geometry.ravager_burrow.baseDiameterMm,32);
    if(tokenFireWall){
      assert.equal(scope.runtimeOptions.includeFireWallTokenRoundEnd,true);
      for(const side of ['player1','player2'])assert.equal(authority.state.armyCompositionUpgradeAuditsBySide[side]
        .armyResourceBudgetResult.mineralSpent,mineralBudget);
    }
    tokenRoundEndBindings={definitionIds,policyHash:policy.policyHash,
      ...(!tokenFireWallStandard?{shadeMillimetres:40}:{}),
      ...(!tokenFireWallSkirmish?{ravagerBurrowMillimetres:32,confirmationHash:geometry.ravager_burrow.confirmationHash}:{}),
      ...(tokenFireWall?{roundEndFireWallBound:true,mineralSpentBySide:{player1:mineralBudget,player2:mineralBudget}}:{}),
      ...(tokenCoherencyStandard||tokenFireWallStandard?{ravagerCharacteristicDefinitionId:ravagerSquadron}:{})};
  }
  await stop();

  restarted=await start(restartedFlag);
  const hashes=[];
  for(const [index,page] of [host,guest].entries()){
    const {joinUrl}=await product(page,restarted,lineup+'/enter',{});
    const exchange=page.waitForResponse(row=>row.url().endsWith('/recovery-exchange')&&row.request().method()==='POST');
    await page.goto(joinUrl);
    const {result:{credential}}=await (await exchange).json();
    assert.equal(credential.seatKey,'player'+(index+1));
    await page.getByTestId('battlefield-map-contract-v1').waitFor();
    const roomResponse=await page.request.get(restarted.origin+'/starcraft-tmg-level3/api/v1/rooms/'+roomId,
      {headers:{authorization:'Bearer '+credential.seatToken}});
    assert.ok(roomResponse.ok());
    const {result:{projection}}=await roomResponse.json();
    assert.equal(projection.matchBinding.releaseBinding.releaseId,releaseId);
    assert.equal(projection.matchBinding.releaseBinding.normalizedDatasetHash,setup.officialDatasetHash);
    assert.equal(projection.state.mission.name,authority.state.mission.name);
    assert.equal(projection.state.board.competitiveMapRoomFreezeSummary.seedId,setup.mapBinding.seedId);
    hashes.push(projection.room.stateHash);
  }
  assert.equal(hashes[0],hashes[1]);
  assert.deepEqual(await read(path.join(roomDir,'runtime.json')),runtime);
  proof={schema:'starcraft_tmg_wave4_pvp_release_selection_web_v1',status:'passed_engineering_release_selection',
    directoryRef:path.relative(root,directory),releaseId,sourceHash:setup.sourceHash,mapBinding:setup.mapBinding,
    chosenAbilityScope:selectedScope,restartedDefaultScope,
    roomId,stateHash:hashes[0],sameScopeAfterServerRestart:true,roomColdRecoveryBothSeats:true,
    rosterExportImportRoundTrip:true,mismatchedSetupImportRejected:true,legacyTextImportVerified:true,
    ...(siege?{siegeTemplateRoomExecutorBound:true,geometryDiameterMillimetres:127}:{}),
    ...(reaver?{reaverDefinitionIds,shuttleRoundEndExecutorBound:true}:{}),
    ...(talDarim?{talDarimDefinitionIds,slayerMovementAndReactionBound:true,warpPrismPhaseBound:true,proxyPylonBound:true}:{}),
    ...(slayerElevated?{slayerDirectedActionsPolicy:authority.state.officialSlayerDirectedActionsPolicy,
      highGroundFinalPlacementPolicy:authority.state.officialHighGroundFinalPlacementPolicy.version}:{}),
    ...(explicitPass?{phasePassHandoff:authority.state.officialPhasePassHandoff}:{}),
    ...(phasePrismStandard?{phasePrismDefinitionId:OFFICIAL_ARTANIS_PHASE_PRISM_DEFINITION_ID,phasePrismFireWallBound:true}:{}),
    ...(tokenRoundEndBindings?{tokenRoundEndBindings}:{}),
    ...(reserveAura?{spatialAuraScope:authority.state.officialSpatialAuraScope}:{}),
    ...(budgetBySide?{budgetBySide}:{}),
    ...(timingBindings?{timingBindings}:{}),
    ...(addedTacticsBindings?{addedTacticsBindings}:{}),
    ...(reopenPinnedBuilder?{guestFirstBuilderOpenAfterDefaultChange:true,frozenBuilderRequiresSeat:true}:{}),
    ...(creepBindings?{creepBindings}:{}),
    ...(cocoonBindings?{cocoonBindings}:{}),
    ...(skirmishBindings?{skirmishBindings}:{}),
    ...(pylon?{pylonDefinitionIds:WAVE4_PVP_PYLON_DEFINITIONS,overwatchSharesActivationEndConsumer:true}:{}),
    sourceHeldDefinitions:39,fullMatchAdmission:false,modelCalls:0,trainingTruth:false};
}finally{await browser.close();await stop();}
const evidenceFile=tokenFireWall?'pvp-token-round-end-fire-wall-'+scale.toLowerCase()+'-release-selection-web.public.json'
  :tokenCoherencyStandard?'pvp-token-leading-coherency-full-budget-standard-release-selection-web.public.json'
  :tokenRoundEndStandard?'pvp-token-round-end-full-budget-standard-release-selection-web.public.json'
  :phasePrismStandard?'pvp-phase-prism-full-budget-standard-release-selection-web.public.json'
  :explicitPass?'pvp-explicit-phase-pass-'+scale.toLowerCase()+'-release-selection-web.public.json'
  :slayerElevatedSkirmish?'pvp-slayer-elevated-skirmish-release-selection-web.public.json'
  :slayerElevatedStandard?'pvp-slayer-elevated-full-budget-standard-release-selection-web.public.json'
  :roachlingStandard?'pvp-roachling-full-budget-standard-release-selection-web.public.json'
  :roachlingSkirmish?'pvp-roachling-skirmish-release-selection-web.public.json'
  :cocoonStandard?'pvp-cocoon-full-budget-standard-release-selection-web.public.json':cocoon?'pvp-cocoon-release-selection-web.public.json':creep?'pvp-creep-displacement-release-selection-web.public.json':tactics?'pvp-added-tactics-release-selection-web.public.json':timing?(fullBudgetStandard?'pvp-timing-full-budget-release-selection-web.public.json':'pvp-timing-release-selection-web.public.json'):fullBudgetStandard?'pvp-tal-darim-full-budget-release-selection-web.public.json':reserveAura?'pvp-tal-darim-reserve-aura-release-selection-web.public.json':pylon?'pvp-tal-darim-pylon-release-selection-web.public.json':talDarim?'pvp-tal-darim-release-selection-web.public.json':reaver?'pvp-reaver-release-selection-web.public.json':siege?'pvp-siege-template-web-room.public.json':'pvp-release-selection-web.public.json';
await atomicWrite(path.join(root,'docs/development/wave4/evidence',evidenceFile),JSON.stringify(proof,null,2)+'\n');
console.log(JSON.stringify(proof));
