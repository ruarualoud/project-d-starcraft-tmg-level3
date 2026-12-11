import assert from 'node:assert/strict';
import { WAVE4_NATIVE_INFESTED_RECORDS } from '../packages/source-data/wave4-player-source-rulings-v1.mjs';
import {createHash, randomBytes} from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {compileWave4PvpDataCandidate} from './compile-wave4-pvp-data-candidate.mjs';
import {createRosterWorkspaceServerV1} from './serve-ticket-27-slice-271-roster-workspace-v1.mjs';
import {isProductRosterValidationError,manualArmyRecipeV1,PRODUCT_PREFIX,webSeatSession} from './support/starcraft-product-room-host-v1.mjs';
import {createHumanRosterLobby} from './support/human-roster-lobby-v1.mjs';
import {bindWave4TurretRoom} from './support/wave4-turret-room-v1.mjs';
import {createWave4PvpScopedTableV1,WAVE4_VERIFIED_ABILITY_SCOPE,WAVE4_DIRECTED_ABILITY_SCOPE,WAVE4_CERTIFIED_ABILITY_SCOPE,WAVE4_TERRAIN_ABILITY_SCOPE,
  WAVE4_FORMATION_TERRAIN_ABILITY_SCOPE,WAVE4_COMPOUND_TERRAIN_ABILITY_SCOPE,WAVE4_FIREBAT_ABILITY_SCOPE,WAVE4_SIEGE_TEMPLATE_ABILITY_SCOPE,
  WAVE4_SIEGE_DETONATION_ABILITY_SCOPE,WAVE4_INFESTED_TURRET_ABILITY_SCOPE,WAVE4_STUKOV_COMBAT_ABILITY_SCOPE,WAVE4_FIRE_WALL_ABILITY_SCOPE,
  WAVE4_REAVER_ABILITY_SCOPE,WAVE4_ROSTER_ABILITY_SCOPE,WAVE4_PYLON_ABILITY_SCOPE,WAVE4_RESERVE_AURA_ABILITY_SCOPE,WAVE4_TIMING_ABILITY_SCOPE,WAVE4_TACTICS_ABILITY_SCOPE,
  WAVE4_CREEP_ABILITY_SCOPE,WAVE4_COCOON_ABILITY_SCOPE,WAVE4_ROACHLING_ABILITY_SCOPE,WAVE4_SLAYER_ELEVATED_ABILITY_SCOPE,WAVE4_PHASE_PASS_ABILITY_SCOPE,WAVE4_PHASE_PRISM_ABILITY_SCOPE,WAVE4_TOKEN_ROUND_END_ABILITY_SCOPE,
  WAVE4_TOKEN_LEADING_COHERENCY_ABILITY_SCOPE,WAVE4_TOKEN_ROUND_END_FIRE_WALL_ABILITY_SCOPE,WAVE4_COMBINED_ABILITY_SCOPE,WAVE4_PLAYER_RULINGS_SCOPE,WAVE4_ALARAK_SCOPE,
  hasWave4TokenRoundEndScope,hasWave4CreepScope,hasWave4RosterAbilityScope}
  from './support/wave4-pvp-scoped-table-v1.mjs';
import {loadWave3HumanMatchSetupsV1,wave3HumanMapConfiguration} from '../packages/product-composition/wave3-human-match-v1.mjs';
import {buildOfficialRoomArmyAuditV1,prepareOfficialStandardEngineeringOpeningV1,OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY}
  from '../packages/product-composition/official-standard-room-factory-v1.mjs';
import {prepareOfficialSkirmish500EngineeringOpeningV1} from '../packages/product-composition/official-skirmish-500-room-factory-v1.mjs';
import {projectOfficialProductCatalogueV1} from '../packages/source-data/official-product-catalogue-projection-v1.mjs';
import {createStarcraftTmgLevel3HttpAdapter} from '../packages/http-adapter/handler-v1.mjs';
import {createStarcraftTmgPrivatePayloadCodec} from '../packages/room-store/room-store-v1.mjs';
import {atomicWrite} from './lib/development-context.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const engineeringRoot=path.join(root,'build/wave4-web')+path.sep;
const directory=path.resolve(process.argv[2]),webRoot=path.resolve(process.argv[3]);
assert.ok(directory.startsWith(engineeringRoot)&&webRoot.startsWith(engineeringRoot));
const newRoomAbilityScope=process.argv.includes('--v29-abilities')?WAVE4_COMBINED_ABILITY_SCOPE
  :process.argv.includes('--v30-abilities')?WAVE4_PLAYER_RULINGS_SCOPE
  :process.argv.includes('--wave4-human-abilities')?WAVE4_ALARAK_SCOPE
  :process.argv.includes('--token-round-end-fire-wall-abilities')?WAVE4_TOKEN_ROUND_END_FIRE_WALL_ABILITY_SCOPE
  :process.argv.includes('--token-leading-coherency-abilities')?WAVE4_TOKEN_LEADING_COHERENCY_ABILITY_SCOPE
  :process.argv.includes('--token-round-end-abilities')?WAVE4_TOKEN_ROUND_END_ABILITY_SCOPE
  :process.argv.includes('--phase-prism-abilities')?WAVE4_PHASE_PRISM_ABILITY_SCOPE
  :process.argv.includes('--explicit-phase-pass-abilities')?WAVE4_PHASE_PASS_ABILITY_SCOPE
  :process.argv.includes('--slayer-elevated-abilities')?WAVE4_SLAYER_ELEVATED_ABILITY_SCOPE
  :process.argv.includes('--roachling-abilities')?WAVE4_ROACHLING_ABILITY_SCOPE
  :process.argv.includes('--cocoon-abilities')?WAVE4_COCOON_ABILITY_SCOPE
  :process.argv.includes('--creep-displacement-abilities')?WAVE4_CREEP_ABILITY_SCOPE
  :process.argv.includes('--tactics-abilities')?WAVE4_TACTICS_ABILITY_SCOPE
  :process.argv.includes('--timing-abilities')?WAVE4_TIMING_ABILITY_SCOPE
  :process.argv.includes('--reserve-aura-abilities')?WAVE4_RESERVE_AURA_ABILITY_SCOPE
  :process.argv.includes('--pylon-abilities')?WAVE4_PYLON_ABILITY_SCOPE
  :process.argv.includes('--roster-abilities')?WAVE4_ROSTER_ABILITY_SCOPE
  :process.argv.includes('--reaver-abilities')?WAVE4_REAVER_ABILITY_SCOPE
  :process.argv.includes('--fire-wall-abilities')?WAVE4_FIRE_WALL_ABILITY_SCOPE
  :process.argv.includes('--stukov-combat-abilities')?WAVE4_STUKOV_COMBAT_ABILITY_SCOPE
  :process.argv.includes('--infested-turret-abilities')?WAVE4_INFESTED_TURRET_ABILITY_SCOPE
  :process.argv.includes('--siege-detonation-abilities')?WAVE4_SIEGE_DETONATION_ABILITY_SCOPE
  :process.argv.includes('--siege-template-abilities')?WAVE4_SIEGE_TEMPLATE_ABILITY_SCOPE
  :process.argv.includes('--firebat-abilities')?WAVE4_FIREBAT_ABILITY_SCOPE
  :process.argv.includes('--compound-terrain-abilities')?WAVE4_COMPOUND_TERRAIN_ABILITY_SCOPE
  :process.argv.includes('--formation-terrain-abilities')?WAVE4_FORMATION_TERRAIN_ABILITY_SCOPE
  :process.argv.includes('--terrain-abilities')?WAVE4_TERRAIN_ABILITY_SCOPE
  :process.argv.includes('--certified-abilities')?WAVE4_CERTIFIED_ABILITY_SCOPE
  :process.argv.includes('--directed-abilities')?WAVE4_DIRECTED_ABILITY_SCOPE
  :process.argv.includes('--verified-abilities')?WAVE4_VERIFIED_ABILITY_SCOPE:WAVE4_ALARAK_SCOPE;
const [legacyInputs,creepInputs,tokenInputs,rulingInputs,alarakInputs,wave3]=await Promise.all([compileWave4PvpDataCandidate(root),
  compileWave4PvpDataCandidate(root,{includeBattlefieldAssets:true}),
  compileWave4PvpDataCandidate(root,{includeBattlefieldAssets:true,includeReviewedBurrow:true}),
  compileWave4PvpDataCandidate(root,{includeBattlefieldAssets:true,includeReviewedBurrow:true,includePlayerRulings:true}),
  compileWave4PvpDataCandidate(root,{includeBattlefieldAssets:true,includeReviewedBurrow:true,includePlayerRulings:true,includeAlarak:true}),loadWave3HumanMatchSetupsV1(root)]);
const releases=[legacyInputs,creepInputs,tokenInputs,rulingInputs,alarakInputs];
for(const input of releases){
  assert.equal(legacyInputs.dataset.datasetHash,input.dataset.datasetHash);
  if(!input.sourceAdmission)assert.deepEqual(legacyInputs.artifacts.armyBuilder.catalogueSelection,input.artifacts.armyBuilder.catalogueSelection);
}
const inputsForScope=scope=>scope===WAVE4_ALARAK_SCOPE?alarakInputs:scope===WAVE4_PLAYER_RULINGS_SCOPE?rulingInputs:hasWave4TokenRoundEndScope(scope)?tokenInputs:hasWave4CreepScope(scope)?creepInputs:legacyInputs;
const inputs=inputsForScope(newRoomAbilityScope);
const {context,dataset}=inputs;
const sourceHash=context.manifest.manifestHash,officialDatasetHash=dataset.datasetHash;
const firebatSource=inputs.firebatBaseSource;
const {ref:firebatPhotoRef,byteLength:firebatPhotoLength,byteHash:firebatPhotoHash}=firebatSource.productImage;
const firebatPhotoPath='/starcraft-tmg-level3/media/v1/firebat-product-'+firebatPhotoHash+'.png';
const firebatPhoto=await fs.readFile(path.join(root,firebatPhotoRef));
assert.equal(firebatPhoto.length,firebatPhotoLength);
assert.equal(createHash('sha256').update(firebatPhoto).digest('hex'),firebatPhotoHash);
function buildCatalogue(input) {
  const { context, dataset, snapshot } = input;
  const armyBuilder=context.resources.armyBuilder;
  const scope=new Set(armyBuilder.catalogueSelection.selectedRecordKeys);
  const sourceHash=context.manifest.manifestHash;
  const catalog=projectOfficialProductCatalogueV1({dataset,snapshot,sourceBinding:{releaseSourceHash:sourceHash}});
  catalog.units=catalog.units.filter(row=>scope.has('army_units:'+row.id));
  catalog.cards=catalog.cards.filter(row=>scope.has('tactical_cards:'+row.id));
  for(const [records,prefix] of [[catalog.units,'army_units'],[catalog.cards,'tactical_cards']]){
    for(const row of records){
      const recordKey=prefix+':'+row.id;
      if(input.historicalDataset.recordsByKey[recordKey]||row.frontUrl)continue;
      row.releaseMedia=recordKey===firebatSource.recordKey?{
        status:'reviewed_product_photo',path:firebatPhotoPath,byteHash:firebatPhotoHash,
      }:{status:'source_unavailable'};
    }
  }
  catalog.source.recordCounts={units:catalog.units.length,cards:catalog.cards.length,gameCards:catalog.gameCards.length};
  const {eligibilityMatrix}=armyBuilder.armyResourceBudgetDataBundle.factionArmyEligibilityDataBundle;
  catalog.eligibleUnitIdsByFactionCard=Object.fromEntries(catalog.cards.filter(row=>row.isFactionCard).map(card=>[
    card.id,eligibilityMatrix.filter(row=>row.factionRecordKey==='tactical_cards:'+card.id&&row.eligible
      &&row.candidateKind==='unit'&&scope.has(row.candidateRecordKey)).map(row=>row.candidateRecordKey.split(':')[1]),
  ]));
  if (input.sourceAdmission) {
    for (const unit of catalog.units.filter(row => Object.hasOwn(WAVE4_NATIVE_INFESTED_RECORDS, 'army_units:'+row.id))) {
      for (const upgrade of unit.upgrades) upgrade.activation = upgrade.activation.replace(/Command Points?/gi,'Biomass');
    }
  }
  if (input === alarakInputs) {
    const blades = catalog.units.find(unit=>unit.id==='alarak').upgrades.find(upgrade=>upgrade.name==='Bane Blades');
    blades.phase = 'Combat Phase';
  }
  return catalog;
}
const catalogues = new Map(releases.map(input => [input.context.manifest.releaseId, buildCatalogue(input)]));
const catalogueFor = setup => catalogues.get(setup.releaseSelection.releaseId);
const setups=['Skirmish','Standard'].map(scale=>{
  const base=wave3.find(row=>row.scale===scale);
  const missionRecordKey=scale==='Skirmish'?'faction_cards:mission_hold_position__skirmish_':'faction_cards:mission_hold_position';
  const mapBinding={missionRecordKey,deploymentRecordKey:base.deploymentRecordKey,seedId:base.seedId};
  return {id:'wave4-engineering-'+scale.toLowerCase(),scale,minerals:base.minerals,seedId:base.seedId,
    mission:'Wave4 工程 · Hold Position',deployment:base.deployment,
    deploymentRecordKey:base.deploymentRecordKey,missionRecordKey,mapBinding,
    version:'engineering-v1',sourceHash,officialDatasetHash,presets:[],
    releaseSelection:{releaseId:context.manifest.releaseId,abilityScope:newRoomAbilityScope??null}};
});
function setupFor(id,lineup){
  const setup=setups.find(row=>row.id===id);
  if(!setup||!lineup)return setup;
  const abilityScope=lineup.releaseSelection?.abilityScope??undefined;
  const manifest=inputsForScope(abilityScope).context.manifest;
  return {...setup,sourceHash:manifest.manifestHash,
    releaseSelection:{releaseId:manifest.releaseId,abilityScope:abilityScope??null}};
}
const read=async file=>JSON.parse(await fs.readFile(file,'utf8'));
const entryId=lineupId=>'product-wave4-pvp-'+lineupId;
const roomDirectory=id=>path.join(directory,'rooms',id);
const rooms=new Map();
const recentIdleRoomLimit=2;
function evictIdleRooms(){
  const idle=[...rooms].filter(([,entry])=>entry.active===0&&entry.native)
    .sort(([,a],[,b])=>a.lastUsed-b.lastUsed);
  for(const [id,entry] of idle.slice(0,Math.max(0,idle.length-recentIdleRoomLimit))){
    rooms.delete(id);
    entry.native.close();
  }
}
async function withRoom(roomId,use,newRecord){
  const pending=reopen(roomId,newRecord);
  const entry=rooms.get(roomId);
  entry.active++;
  try{return await use(await pending);}
  finally{entry.active--;entry.lastUsed=Date.now();evictIdleRooms();}
}
async function reopen(roomId,newRecord){
  if(rooms.has(roomId))return rooms.get(roomId).job;
  const entry={active:0,lastUsed:Date.now(),native:null,job:null};
  const job=(async()=>{
    const target=roomDirectory(roomId),file=path.join(target,'lineup-source.json');
    const first=newRecord||await read(file);
    const inputs=inputsForScope(first.abilityScope);
    const {context,dataset,snapshot}=inputs;
    const {setupId,recipes}=first,setup=setupFor(setupId);
    if(!setup||first.sourceHash!==context.manifest.manifestHash)throw Error('WAVE4_ENGINEERING_ROOM_RELEASE_CHANGED');
    const standard=setup.scale==='Standard';
    const prepare=standard?prepareOfficialStandardEngineeringOpeningV1:prepareOfficialSkirmish500EngineeringOpeningV1;
    const opening=prepare({releaseContext:context,dataset,snapshot,roomId,recipes,
      mapConfiguration:wave3HumanMapConfiguration(setup),missionRecordKey:setup.missionRecordKey,deploymentRecordKey:setup.deploymentRecordKey,
      ...(standard?{armySpendPolicy:OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY}:{})});
    const candidates=Object.entries(recipes).map(([sideKey,recipe])=>({...recipe,sideKey,scaleId:setup.scale,mineralBudget:setup.minerals,
      units:recipe.units.map(({upgradeNames,...unit})=>({...unit,upgrades:upgradeNames.map(upgradeName=>({upgradeName}))}))}));
    const scene=createWave4PvpScopedTableV1({inputs,opening,candidates,abilityScope:first.abilityScope,
      playerRepairs:first.playerRepairs===true,rosterImpactRoutes:first.rosterImpactRoutes===true,rosterSourceVersion:first.rosterSourceVersion});
    const bound=await bindWave4TurretRoom({inputs,directory:target,...scene,humanConfirmed:true,
      humanParameterConstraints:hasWave4RosterAbilityScope(first.abilityScope)||scene.runtimeOptions.includeReleaseBeaconLifecycle===true});
    const native=bound.open();
    try{
      const seats=await native.create(roomId,bound.authority);
      if(newRecord)await atomicWrite(file,JSON.stringify(newRecord,null,2)+'\n');
      const result={native,seats,http:createStarcraftTmgLevel3HttpAdapter({roomRuntime:native.room,assetRoot:root})};
      entry.native=native;
      return result;
    }catch(error){native.close();throw error;}
  })().catch(error=>{rooms.delete(roomId);throw error;});
  entry.job=job;
  rooms.set(roomId,entry);
  return job;
}
const lobby=createHumanRosterLobby({directory:path.join(directory,'lineups'),prefix:PRODUCT_PREFIX,setupFor,
  setupPayload:setup=>({setup,catalogue:catalogueFor(setup)}),
  async compile(_id,side,{army},setup){
    const {context}=inputsForScope(setup.releaseSelection.abilityScope);
    const armyBuilder=context.resources.armyBuilder;
    if(army?.officialDatasetHash!==officialDatasetHash)throw Error('PRODUCT_ROSTER_SELECTION_SOURCE_MISMATCH');
    const recipe=manualArmyRecipeV1(army,catalogueFor(setup),side,setup.minerals,{savedUpgradeNames:true});
    buildOfficialRoomArmyAuditV1(armyBuilder,side,recipe,{dataset,releaseContext:context,scaleId:setup.scale,mineralBudget:setup.minerals,
      ...(setup.scale==='Standard'?{armySpendPolicy:OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY}:{})});
    return recipe;
  },
  async start(lineup){
    const roomId=entryId(lineup.id);
    const abilityScope=lineup.releaseSelection?.abilityScope??undefined;
    await withRoom(roomId,()=>undefined,{setupId:lineup.setupId,sourceHash:lineup.sourceHash,recipes:{player1:lineup.player1.recipe,player2:lineup.player2.recipe},
      ...(abilityScope===WAVE4_ALARAK_SCOPE?{playerRepairs:true,rosterImpactRoutes:true,rosterSourceVersion:6}:{}),
      ...(abilityScope?{abilityScope}:{})});
    return {roomId};
  },
  async findRoom(lineupId){
    const roomId=entryId(lineupId);
    try {await fs.access(path.join(roomDirectory(roomId),'lineup-source.json'));return roomId;}
    catch(error){if(error.code!=='ENOENT')throw error;return null;}
  },
  async enter(roomId,side){
    return withRoom(roomId,async({native,seats})=>{
      const recovered=await native.room.issueSeatRecovery({roomId,seatToken:seats[side].seatToken});
      assert.equal(recovered.ok,true);
      return server.origin+'/room/'+roomId+'#recovery='+encodeURIComponent(recovered.recovery.recoveryToken);
    });
  },
});
await fs.mkdir(directory,{recursive:true,mode:0o700});
const browserSeatKeyFile=path.join(directory,'web-seat.private.key');
try {
  await fs.writeFile(browserSeatKeyFile, randomBytes(32), {flag:'wx',mode:0o600});
} catch (error) {
  if (error.code!=='EEXIST') throw error;
}
const browserSeatCodec=createStarcraftTmgPrivatePayloadCodec({key:await fs.readFile(browserSeatKeyFile)});
const json=(response,status=200)=>({status,headers:{'content-type':'application/json'},response});
const server=await createRosterWorkspaceServerV1({root,webRoot,dataDirectory:directory,lazyWorkspace:true,
  liveEnabled:false,port:process.argv.includes('--ephemeral-port')?0:5484,
  async productHandler(request){
    const {pathname,method}=request;
    if(pathname==='/starcraft-tmg-level3/media/v1/release-units'&&method==='GET'){
      const releaseId=request.query.get('releaseId'),datasetHash=request.query.get('datasetHash');
      if(!releases.some(candidate=>candidate.context.manifest.releaseId===releaseId
        &&candidate.dataset.datasetHash===datasetHash)){
        return json({ok:false,reason:'WAVE4_MEDIA_RELEASE_MISMATCH'},404);
      }
      return json({ok:true,releaseId,datasetHash,units:Object.fromEntries(catalogues.get(releaseId).units.filter(row=>row.releaseMedia).map(row=>['army_units:'+row.id,row.releaseMedia]))});
    }
    if(pathname===firebatPhotoPath&&method==='GET')return {
      status:200,headers:{'content-type':'image/png','content-length':firebatPhoto.length,
        'cache-control':'public, max-age=31536000, immutable'},rawBody:firebatPhoto,
    };
    if(pathname===PRODUCT_PREFIX+'/catalogue')return json({ok:true,presets:[],setups,modes:['human_vs_human'],supportsLegacySetup:false,map:{}});
    if(pathname===PRODUCT_PREFIX+'/rooms'&&method==='GET')return json({ok:true,rooms:[]});
    if(pathname.startsWith(PRODUCT_PREFIX+'/lineups')){
      try{return await lobby(request);}catch(error){
        if(isProductRosterValidationError(error)){
          return json({ok:false,reason:error.message},422);
        }
        throw error;
      }
    }
    if(pathname==='/starcraft-tmg-level3/roster-planning/v1/match-setup'&&method==='GET'){
      const setup=setupFor(request.headers['x-starcraft-match-setup']);
      return setup?json({ok:true,catalogue:catalogueFor(setup),setup}):json({ok:false,reason:'PRODUCT_SETUP_UNKNOWN'},422);
    }
    const found=pathname.match(/\/rooms\/(product-wave4-pvp-[0-9a-f-]{36})(?:\/|$)/u);
    if (found) {
      const roomId = found[1];
      const productRoom = PRODUCT_PREFIX + '/rooms/' + roomId;
      const suffix = pathname.startsWith(productRoom + '/') ? pathname.slice(productRoom.length) : '';
      const tabId = suffix.match(/^\/web-seat\/([a-f0-9-]{36})$/u)?.[1];
      const readsRevision = method === 'GET' && suffix === '/revision';
      const readsProvider = method === 'GET' && suffix === '/provider-key';
      const isAuthorityRoute = pathname.startsWith('/starcraft-tmg-level3/api/v1/');
      if (tabId || readsRevision || readsProvider || isAuthorityRoute) {
        try {
          return await withRoom(roomId,async({native,http})=>{
          if (tabId) return webSeatSession({request, roomRuntime: native.room,
            privatePayloadCodec: browserSeatCodec, roomId, tabId, origin: server.origin});
          if (readsProvider) {
            const seatToken = String(request.headers.authorization || '').replace(/^Bearer /u,'');
            const read = await native.room.readRoom({roomId,seatToken});
            const viewer = read.projection?.viewer;
            if (!read.ok || !['player1','player2'].includes(viewer?.seatKey) || !viewer.capabilities?.includes('apply'))
              return json({ok:false,reason:'AUTHENTICATION_REQUIRED'},401);
            return json({ok:true,provider:{ownerSeat:viewer.seatKey,configured:false,enabled:false,usedFor:[],liveEnabled:false}});
          }
          if (readsRevision) {
            const revision = await native.room.readPublicRoomRevision(roomId);
            return json(revision, revision.ok ? 200 : 409);
          }
          return http.handle(request);
          });
        } catch (error) {
          if (error.code === 'ENOENT') return json({ok:false,reason:'ROOM_UNKNOWN'},404);
          throw error;
        }
      }
    }
    if(pathname.startsWith('/starcraft-tmg-level3/'))return json({ok:false,reason:'WAVE4_ENGINEERING_SCOPE_ONLY'},404);
    return null;
  }});
const service={origin:server.origin,liveEnabled:false,setups:setups.map(row=>({id:row.id,scale:row.scale,minerals:row.minerals})),sourceHash,
  ...(newRoomAbilityScope?{newRoomAbilityScope}:{})};
await atomicWrite(path.join(directory,'service.json'),JSON.stringify(service,null,2)+'\n');
console.log(JSON.stringify({...service,status:'ready'}));
async function stop(){
  await server.close();
  for(const result of await Promise.allSettled([...rooms.values()].map(entry=>entry.job)))
    if(result.status==='fulfilled')result.value.native.close();
}
process.on('SIGTERM',()=>void stop());
process.on('SIGINT',()=>void stop());
