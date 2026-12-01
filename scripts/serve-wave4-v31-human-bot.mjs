import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { hashStarcraftTmgContract } from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import { createStarcraftTmgLevel3HttpAdapter } from '../packages/http-adapter/handler-v1.mjs';
import { createStarcraftTmgHostedBotSeatRuntimeV1 } from '../packages/online-agent-session/hosted-bot-seat-runtime-v1.mjs';
import { createStarcraftTmgPrivatePayloadCodec } from '../packages/room-store/room-store-v1.mjs';
import { createRosterWorkspaceServerV1 } from './serve-ticket-27-slice-271-roster-workspace-v1.mjs';
import { PRODUCT_PREFIX, webSeatSession } from './support/starcraft-product-room-host-v1.mjs';
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { loadWave4V31FrozenReleaseV1 } from './support/wave4-v31-frozen-release-v1.mjs';
import { createWave4ReleaseUnitMediaV1 } from './support/wave4-release-unit-media-v1.mjs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createWave4PvpScopedTableV1, WAVE4_ALARAK_SCOPE } from './support/wave4-pvp-scoped-table-v1.mjs';
import { bindWave4TurretRoom } from './support/wave4-turret-room-v1.mjs';
import { loadWave3HumanMatchSetupsV1, wave3HumanMapConfiguration } from '../packages/product-composition/wave3-human-match-v1.mjs';
import { prepareOfficialStandardEngineeringOpeningV1, OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY } from '../packages/product-composition/official-standard-room-factory-v1.mjs';
import { declareWave3EngineeringCoherencyV1 } from './support/wave3-room-boundary-fixture-v1.mjs';
import { refreshOfficialReleaseRosterDerivedStateV2 } from '../packages/product-composition/official-release-roster-state-v2.mjs';
import { createOfficialSpecialTerrainAgreementV1 } from '../packages/rule-atoms/official-special-terrain-rules-kernel-v1.mjs';
import { createOfficialTerrainElevationAgreementV1 } from '../packages/rule-atoms/official-elevation-effective-size-rules-kernel-v1.mjs';
import { timingParameters } from './support/wave4-timing-room-v1.mjs';

import { EMPOWER, WAVE, WRATH } from '../packages/source-data/official-alarak-source-v1.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const { values: options } = parseArgs({ options: {
  'web-root': { type: 'string' }, 'rebuild-web': { type: 'boolean' }, port: { type: 'string', default: '0' },
  'artifact-root': { type: 'string' },
  help: { type: 'boolean', short: 'h' },
} });
if (options.help) {
  console.log('Usage: node scripts/serve-wave4-v31-human-bot.mjs [--artifact-root <dir>] [--port <0–65535>] [--web-root <existing-export>] [--rebuild-web]');
  process.exit(0);
}
if (!/^\d+$/u.test(options.port) || Number(options.port) > 65535) throw Error('INVALID_PORT');
if (options['web-root'] && options['rebuild-web']) throw Error('WEB_ROOT_AND_REBUILD_ARE_MUTUALLY_EXCLUSIVE');

const localDirectory = path.join(root, 'build/wave4-web/human-bot-v31');
const pinnedDirectoryFile = path.join(localDirectory, 'artifact-root.txt');
const requestedDirectory = options['artifact-root'] || process.env.STARCRAFT_TMG_TEST_ARTIFACT_ROOT
  || (await fs.readFile(pinnedDirectoryFile, 'utf8').catch(error => {
    if (error.code === 'ENOENT') return '';
    throw error;
  })).trim();
const directory = requestedDirectory ? path.resolve(requestedDirectory) : localDirectory;
if (directory.startsWith('/Volumes/')) {
  const volume = directory.split('/').slice(0, 3).join('/');
  const mountParent = await fs.stat(path.dirname(volume));
  const mounted = await fs.stat(volume).catch(() => null);
  if (!mounted || mounted.dev === mountParent.dev) throw Error('WAVE4_ARTIFACT_VOLUME_NOT_MOUNTED:' + volume);
}
await fs.mkdir(directory, { recursive: true });
const webRoot = options['web-root'] ? path.resolve(options['web-root']) : path.join(directory, 'web');
const app = path.join(root, 'apps/starcraft-tmg-expo');

async function prepareWeb() {
  const index = path.join(webRoot, 'index.html');
  if (options['web-root']) {
    await fs.access(index);
    return;
  }
  const stamp = path.join(directory, 'web-export-complete');
  if (!options['rebuild-web'] && await Promise.all([fs.access(index), fs.readFile(stamp, 'utf8')])
    .then(([, value]) => value === 'complete\n', () => false)) return;
  const expo = 'expo/bin/cli';
  await fs.access(path.join(app, 'node_modules', expo)).catch(() => {
    throw Error('Expo dependencies are required. Run pnpm -C apps/starcraft-tmg-expo install --frozen-lockfile first.');
  });
  await fs.mkdir(directory, { recursive: true });
  // Metro watches this small generated file in the worktree. The Web export
  // and room run data can live entirely on the external artifact drive.
  await fs.mkdir(localDirectory, { recursive: true });
  const css = path.join(localDirectory, 'static.css');
  const env = { ...process.env, CI: '1', EXPO_OFFLINE: '1', EXPO_NO_DOTENV: '1', NODE_ENV: 'production',
    PROJECT_D_LOCAL_WEB_EXPORT: '1', EXPO_PUBLIC_STARCRAFT_TMG_LOCAL_WEB_EXPORT: '1',
    EXPO_PUBLIC_STARCRAFT_TMG_MEDIA_RELEASE_CHANNEL: 'development_internal', PROJECT_D_STATIC_WEB_CSS_INPUT: css,
    BROWSERSLIST: 'last 1 version', BROWSERSLIST_ENV: 'native' };
  function run(relativeScript, args) {
    return new Promise((resolve, reject) => {
      const child = spawn(process.execPath, [path.join(app, 'node_modules', relativeScript), ...args],
        { cwd: app, env, stdio: 'inherit' });
      child.once('error', reject);
      child.once('exit', (code, signal) => {
        if (code === 0) resolve();
        else reject(Error('WEB_EXPORT_FAILED:' + relativeScript + ':' + (signal || code)));
      });
    });
  }
  // A failure during rebuilding must invalidate any previous successful export.
  await fs.writeFile(stamp, '');
  await run('tailwindcss/lib/cli.js', ['-i', 'global.css', '-o', css, '--minify']);
  await run(expo, ['export', '--platform', 'web', '--output-dir', webRoot, '--max-workers', '1']);
  await fs.access(index);
  await fs.writeFile(stamp, 'complete\n');
}

const inputs = await loadWave4V31FrozenReleaseV1(root);
const handleReleaseUnitMedia = await createWave4ReleaseUnitMediaV1({ root, inputs,
  gameMediaDirectory: path.join(directory, 'unit-media') });
await prepareWeb();
const recipes=Object.fromEntries(['player1','player2'].map((side,i)=>[side,{factionRecordKey:'tactical_cards:tal_darim',
  tacticalCardRecordKeys:['tactical_cards:forge','tactical_cards:templar_archives','tactical_cards:gateway'],
  units:['alarak','zealot'].map(key=>({unitInstanceId:key+i,recordKey:'army_units:'+key,compositionKind:'small',upgradeNames:[]}))}]));
const setup = (await loadWave3HumanMatchSetupsV1(root)).find(row => row.scale === 'Standard');
const roomId = 'product-wave4-pvp-' + randomUUID();
const runDirectory = path.join(directory, 'runs', roomId);
await fs.mkdir(runDirectory, { recursive: true, mode: 0o700 });
const journalFile = path.join(runDirectory, 'bot.public.jsonl');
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
assert.deepEqual(inputs.context.resources.armyBuilder.catalogueSelection.excludedRecordKeys,['army_units:archon']);
const routes=scene.sourceDefinitionIds.filter(id=>id.startsWith('unit:alarak/'));
assert.equal(new Set(routes).size,8);
const state=structuredClone(scene.state);
Object.assign(state,{phase:'assault',stage:'activation_phases',activeSideKey:'player1',firstPlayerSideKey:'player1',
  phaseFirstActorByRound:{'1:assault':{round:1,phase:'assault',markerHolderSideKey:'player1',chosenFirstActorSideKey:'player1'}}});
// Isolate payment and weapon continuation at legal, on-field positions.
delete state.officialCompetitiveMapRoomFreeze;
state.board.terrain = state.board.terrain.filter(row => row.footprint?.minXMilliInches > 35000);
state.board.accessPoints = [];
state.board.specialTerrainAgreement = createOfficialSpecialTerrainAgreementV1({ terrainEntries:
  state.board.specialTerrainAgreement.terrainEntries.filter(row => state.board.terrain.some(terrain => terrain.id === row.terrainId)) });
state.board.terrainElevationAgreement = createOfficialTerrainElevationAgreementV1({ supportRelations: [] });
const positions={alarak0:[12,16],zealot0:[9,13],alarak1:[19,16],zealot1:[22,13]};
for(const piece of state.pieces.filter(piece=>positions[piece.id])){
  Object.assign(piece,{isOnField:true,isInReserves:false,deploymentStatus:'deployed',activatedPhases:{movement:true,assault:false,combat:false},leadingModelId:piece.models[0].id});
  if (piece.id === 'alarak1') piece.damageMarker = 1;
  const [x,y]=positions[piece.id];
  piece.models.forEach((model,i)=>Object.assign(model,{isOnField:true,elevation:'ground_level',
    xInches:x+(i===1?1:i===2?0.5:0)*(model.baseWidthInches+0.05),yInches:y+(i===2?0.866:0)*(model.baseDepthInches+0.05)}));
}
declareWave3EngineeringCoherencyV1(state,{planIdPrefix:roomId});
const bound=await bindWave4TurretRoom({inputs,...scene,state:refreshOfficialReleaseRosterDerivedStateV2({context:inputs.context,state}),
  directory,humanConfirmed:true,humanParameterConstraints:true,writeArtifacts:false});
const room=bound.open({filename:':memory:'});
const { receiptHash: _receiptHash, ...factory } = bound.authority;
const configured={...factory,serverSeatPlan:factory.serverSeatPlan.map(row=>row.seatKey==='player1'
  ? {...row,roleMode:'supervisor'}:row)};
const seats=await room.create(roomId,{...configured,receiptHash:hashStarcraftTmgContract(configured)},
  {matchId: 'sc-match-' + randomUUID()});
const initial=await room.store.loadRoom(roomId);
const scope={gameId:'starcraft-tmg',roomId,seatKey:'player1',matchBindingHash:initial.envelope.matchBindingHash};
let proposedDefinition;
const chosen=new Set();
const bot=createStarcraftTmgHostedBotSeatRuntimeV1({roomPort:room.room,matchMode:'user_vs_agent',
  decisionPort:{async decide(request) {
    assert.equal(request.scope.seatKey,'player1');
    assert.equal(request.roomProjection.matchBinding.bindingHash,scope.matchBindingHash);
    assert.equal(request.credentialMaterialIncluded,false);
    const {finiteActions:finite,parameterDomains:domains}=request.legalSpace;
    const phase=request.roomProjection.state.phase;
    const byType=type=>domains.find(row=>row.actionType===type);
    const ability=id=>domains.find(row=>row.definitionId===id&&row.pieceId==='alarak0'&&!chosen.has(id));
    let row,parameters;
    if(byType('pass_reaction_family_window')){
      row=byType('pass_reaction_family_window');
    }else if(phase==='assault'&&chosen.has(WRATH)&&byType('run')){
      row=byType('run');
      const piece=request.roomProjection.state.pieces.find(piece=>piece.id===row.pieceId);
      const leader=piece.models[0].id;
      parameters={leadingModelId:leader,placements:[],path:[{xMilliInches:12000,yMilliInches:18000,elevation:'ground_level',supportTerrainIds:[]}]};
    }else if(phase==='assault'){
      row=domains.find(row=>/automatic_hits/u.test(row.actionType))??ability(EMPOWER)??ability(WAVE)??ability(WRATH);
      if(row?.definitionId===WAVE) parameters={...timingParameters(row),targetUnitId:'alarak1'};
    }
    row??=byType('finish_activation')
      ??finite.find(row=>row.action.actionType==='choose_first_actor'
        &&(row.action.chosenFirstActorSideKey??row.action.sourceAction?.chosenFirstActorSideKey)==='player1')
      ??finite.find(row=>row.action.actionType==='pass')
      ??(finite.length===1?finite[0]:null);
    if(!row) return {ok:false,reason:'离线测试策略没有覆盖当前规则选项'};
    proposedDefinition = row.definitionId;
    const actionType=row.actionType??row.action.actionType;
    return {ok:true,proposal:row.domainId
      ?{kind:'parameterized',domainId:row.domainId,parameters:parameters??timingParameters(row)}
      :{kind:'finite',actionKey:row.actionKey},
      selectedReason:'按本次阿拉纳克人机测试顺序执行'+(row.abilityName??actionType),
      scoreOrPositionValue:'先交战并验证对手反应，再交回席位。',
      risk:'固定测试策略可能错过其他合法机会。',
      providerTrace:{providerCalls:0,paidProviderUsed:false,agentVersion:'offline-wave4-v31-human-smoke-v1'}};
  }}});
const attached=await bot.attach({scope,seatToken:seats.player1.seatToken,autoDrive:false,
  automationConsent:{approved:true,approvedBy:'human',scope:'current_match_bot_seat',approvedAt:new Date().toISOString()}});
assert.equal(attached.ok,true);
const access='enter-p2-'+randomBytes(12).toString('hex');
const codec=createStarcraftTmgPrivatePayloadCodec({key:randomBytes(32)});
const http=createStarcraftTmgLevel3HttpAdapter({roomRuntime:room.room,assetRoot:root});
const api='/starcraft-tmg-level3/api/v1/rooms/'+roomId;
const productRoom=PRODUCT_PREFIX+'/rooms/'+roomId;
const json=(response,status=200,headers)=>({status,response,headers});
const server=await createRosterWorkspaceServerV1({root,webRoot,
  dataDirectory:directory,lazyWorkspace:true,liveEnabled:false,port:Number(options.port),async productHandler(request){
    const {pathname,method,headers}=request;
    const releaseMedia = handleReleaseUnitMedia(request);
    if (releaseMedia) return releaseMedia;
    if(pathname==='/'+access&&method==='GET'){
      const result=await room.room.issueSeatRecovery({roomId,seatToken:seats.player2.seatToken});
      assert.equal(result.ok,true);
      return {status:302,binary:true,body:Buffer.alloc(0),headers:{
        location:server.origin+'/room/'+roomId+'#recovery='+encodeURIComponent(result.recovery.recoveryToken),
        'cache-control':'no-store'}};
    }
    if(pathname===productRoom+'/revision'){
      const {stateRevision,envelope}=await room.store.loadRoom(roomId);
      return json({ok:true,roomId,stateRevision,stateHash:envelope.stateHash});
    }
    if(pathname===productRoom+'/provider-key'&&method==='GET'){
      const read=await room.room.readRoom({roomId,seatToken:String(headers.authorization??'').replace(/^Bearer /u,'')});
      return read.projection?.viewer?.seatKey==='player2'
        ?json({ok:true,provider:{ownerSeat:'player2',enabled:false,configured:false,usedFor:[]}})
        :json({ok:false,reason:'AUTHENTICATION_REQUIRED'},401);
    }
    if(pathname.startsWith(productRoom+'/web-seat/')){
      const tabId=pathname.slice((productRoom+'/web-seat/').length);
      if(!/^[a-f0-9-]{36}$/u.test(tabId)) return json({ok:false},404);
      return webSeatSession({request,roomRuntime:room.room,privatePayloadCodec:codec,roomId,tabId,origin:server.origin});
    }
    if(pathname===api||pathname.startsWith(api+'/')) return http.handle(request);
    return null;
  }});
let stopping = false, inFlight, pausedRevision;
async function drive(){
  if(stopping) return;
  const before=await room.store.loadRoom(roomId);
  if (before.envelope.state.activeSideKey !== 'player1' || before.envelope.state.terminal
    || before.stateRevision === pausedRevision) return;
  proposedDefinition = undefined;
  const driven=await bot.drive({scope});
  const after=await room.store.loadRoom(roomId);
  if(after.stateRevision>before.stateRevision) {
    const last=after.envelope.state.log.at(-1);
    if (proposedDefinition) chosen.add(proposedDefinition);
    const receipt = { revision: after.stateRevision, action: last?.action?.actionType ?? null,
      side: before.envelope.state.activeSideKey, previousPhase: before.envelope.state.phase,
      nextSide: after.envelope.state.activeSideKey, stateHash: after.envelope.stateHash };
    await fs.appendFile(journalFile, JSON.stringify(receipt) + '\n', { mode: 0o600 });
    console.log('bot-committed', JSON.stringify(receipt));
  } else if (!driven.ok) {
    pausedRevision = after.stateRevision;
    console.log('bot-paused', JSON.stringify({ reason: driven.reason, revision: pausedRevision }));
  }
}
const timer=setInterval(()=>{
  if(inFlight||stopping) return;
  inFlight=drive().catch(error=>console.log('bot-drive-error',error.message)).finally(()=>inFlight=null);
},1500);
async function stop(){
  if(stopping)return;
  stopping=true;clearInterval(timer);
  await inFlight;await bot.close();
  server.server.closeAllConnections();await server.close();
  room.close();
}
for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>void stop());
const run = { roomId, release: bound.context.manifest.releaseId, scope: WAVE4_ALARAK_SCOPE,
  p1: 'offline_bot', p2: 'human', providerCalls: 0, durability: 'process_memory', artifactDirectory: runDirectory };
await fs.writeFile(path.join(runDirectory, 'run.public.json'), JSON.stringify(run, null, 2) + '\n');
console.log('ready', JSON.stringify({ ...run, entry: server.origin + '/' + access }));
