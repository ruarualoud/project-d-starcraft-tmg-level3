import {isDeepStrictEqual} from 'node:util';
import {FRIENDLY_UNIT_ENCODER,createFriendlyUnitValidator} from '../../packages/ppo/friendly-unit-projection-v5.mjs';
import {PAYMENT_ENCODER,createDamagePaymentValidator} from '../../packages/ppo/friendly-damage-payment-v6.mjs';
import {explicitDefenderCasualtySamples, readDefenderCasualtySelection} from '../../packages/ppo/defender-casualty-v1.mjs';
import {WRATH} from '../../packages/source-data/official-alarak-source-v1.mjs';
import {verifyProspectiveScope} from './starcraft-ppo-pilot-scope.mjs';
import {verifyRosterPair} from '../../packages/roster-strategist/roster-family-search-v1.mjs';
import {OFFICIAL_SELECTED_ROSTER_SPATIAL_ACTION_RUNTIME_VERSION} from '../../packages/product-composition/official-selected-roster-spatial-action-runtime-v1.mjs';
import {verifyOfficialCompetitiveMapSemanticRoomFreezeV1} from '../../packages/product-composition/official-competitive-map-semantic-room-freeze-v1.mjs';
import {buildPlayerKnowledge,COMBAT_PLAYER_ENCODER} from '../../packages/ppo/player-knowledge-v2.mjs';
import {precisionField, precisionSelections, readPrecisionPool} from '../../packages/ppo/ranged-precision-v1.mjs';
import {deployTokenDisplacements} from './starcraft-ppo-deploy-token-displacements.mjs';
import {packVisibleTokenFormation, proveBlockedBurrowOrigin} from './starcraft-ppo-token-formation-repair.mjs';
import assert from 'node:assert/strict';
import {atomicWrite} from '../lib/development-context.mjs';
import {sampleOrdinaryMovement} from './starcraft-ppo-movement-candidates-v6.mjs';
import {MOVEMENT_CANDIDATES,usesCardAwareCandidates,usesSpatialCandidates,singleFollowerAlternatives,spatialParameters,fallbackFormationParameters} from './starcraft-ppo-spatial-candidates-v4.mjs';
import fs from 'node:fs/promises';
import path from 'node:path';
import {compileWave4PvpDataCandidate,createWave4PvpFullBudgetStandardRosters} from '../compile-wave4-pvp-data-candidate.mjs';
import {createWave4PvpScopedTableV1,readWave4FullStandardBudgetBySide,WAVE4_ALARAK_SCOPE} from './wave4-pvp-scoped-table-v1.mjs';
import {bindWave4TurretRoom} from './wave4-turret-room-v1.mjs';
import {loadWave3HumanMatchSetupsV1,wave3HumanMapConfiguration} from '../../packages/product-composition/wave3-human-match-v1.mjs';
import {prepareOfficialStandardEngineeringOpeningV1,OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY} from '../../packages/product-composition/official-standard-room-factory-v1.mjs';
import {declareWave3EngineeringCoherencyV1} from './wave3-room-boundary-fixture-v1.mjs';
import {refreshOfficialReleaseRosterDerivedStateV2} from '../../packages/product-composition/official-release-roster-state-v2.mjs';
import {createOfficialSpecialTerrainAgreementV1} from '../../packages/rule-atoms/official-special-terrain-rules-kernel-v1.mjs';
import {createOfficialTerrainElevationAgreementV1} from '../../packages/rule-atoms/official-elevation-effective-size-rules-kernel-v1.mjs';
import {createOfficialSupplyLossLedgerV1} from '../../packages/rule-atoms/official-supply-loss-ledger-v1.mjs';
import {bindOfficialReleaseRulesRuntimeV2} from '../../packages/source-data/official-release-context-v2.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {describeNativeActionFormV1,compileNativeActionFormValuesV1} from '../../packages/client-domain/native-action-form-v1.mjs';

export const CANDIDATE_VERSION='v31_discrete_native_forms_v3';
// Authority hashes stay untouched in every Room. This comparison is only for
// moving the same policy to a new Room identity at the exact same initial state.
export function verifyPpoScenarioTransfer(source,actual,sourceFreeze,actualFreeze) {
  assert.equal(hash(source.board),sourceFreeze.initialBoardHash,'source scenario board is not checkpoint-bound');
  assert.equal(hash(actual.board),actualFreeze.initialBoardHash,'actual scenario board is not Room-bound');
  const {initialBoardHash:s,...sf}=sourceFreeze,{initialBoardHash:a,...af}=actualFreeze;
  assert.equal(hash(sf),hash(af),'non-board frozen contract changed');
  function normalized(state) {
    const copy=structuredClone(state),paths=[];
    const omit=(object,keys,prefix)=>{assert.ok(object);for(const key of keys){
      assert.match(object[key],/^[a-f0-9]{64}$/);delete object[key];paths.push(prefix+'/'+key);}};
    const map=copy.officialCompetitiveMapRoomFreeze;
    if(map) {
      verifyOfficialCompetitiveMapSemanticRoomFreezeV1(map);
      assert.equal(map.roomFreezeHash,copy.board.battlefieldMapManifest.mapRoomFreezeHash);
      assert.equal(map.compilationHash,copy.board.battlefieldMapManifest.mapCompilationHash);
      assert.equal(map.overlayReceipt.authoringApprovalReference,'new_room_setup_request:'+map.roomId);
      const prefix='officialCompetitiveMapRoomFreeze';
      delete map.roomId;delete map.overlayReceipt.authoringApprovalReference;
      paths.push(prefix+'/roomId',prefix+'/overlayReceipt/authoringApprovalReference');
      omit(map,['compilationHash','semanticRulesGeometryHash','semanticTerrainCertificateHash','roomFreezeHash'],prefix);
      omit(map.overlayReceipt,['semanticRulesGeometryHash','overlayHash'],prefix+'/overlayReceipt');
      omit(map.semanticTerrainCertificate,['semanticRulesGeometryHash','certificateHash'],prefix+'/semanticTerrainCertificate');
    }
    omit(copy.board.battlefieldMapManifest,['mapCompilationHash','mapRoomFreezeHash','manifestHash'],'board/battlefieldMapManifest');
    omit(copy.board.competitiveMapRoomFreezeSummary,['roomFreezeHash','compilationHash'],'board/competitiveMapRoomFreezeSummary');
    omit(copy.officialBalancedTerrainSetupCertificate,['semanticRulesGeometryHash','overlayHash','semanticTerrainCertificateHash','certificateHash'],
      'officialBalancedTerrainSetupCertificate');
    copy.pieces.forEach((piece,i)=>{
      if(Object.hasOwn(piece.coherencyStatus??{},'declaredSnapshotResultHash'))
        omit(piece.coherencyStatus,['declaredSnapshotResultHash'],'pieces/'+i+'/coherencyStatus');
    });
    return {hash:hash(copy),paths};
  }
  const first=normalized(source),second=normalized(actual);
  assert.deepEqual(first.paths,second.paths);assert.equal(first.hash,second.hash,'initial game facts differ across Rooms');
  return {schema:'ppo_exact_initial_scenario_transfer_v1',sourceStateHash:hash(source),actualStateHash:hash(actual),
    sourceInitialBoardHash:s,actualInitialBoardHash:a,normalizedInitialStateHash:first.hash,
    derivedIdentityHashPaths:first.paths,originalAuthorityBindingsUnchanged:true,trainingTruth:false};
}
export async function loadPpoV31Inputs(root) {
  const inputs=await compileWave4PvpDataCandidate(root,{includeBattlefieldAssets:true,includeReviewedBurrow:true,includePlayerRulings:true,includeAlarak:true});
  assert.equal(inputs.context.manifest.releaseId,'wave4-u98-c88-r50-pvp-data-engineering-v5');
  assert.equal(inputs.dataset.datasetHash,'66a15120a2f995707e3b5271753c754b581050ec14665a2eb4245f2651e1ae25');
  const setup=(await loadWave3HumanMatchSetupsV1(root)).find(row=>row.scale==='Standard');
  return {inputs,setup};
}
export const STANDARD_SCENARIO='ppo_v31_standard_exact_2000_opening_v2';
export const CLOSED_STANDARD_SCENARIO='ppo_v31_standard_exact_2000_closed_opening_v2';
export const isStandardPpoScenario=kind=>kind===STANDARD_SCENARIO||kind===CLOSED_STANDARD_SCENARIO;
const LEGACY_SCENARIO='ppo_v31_alarak_zealot_round5_v1';
export async function openPpoV31Room({loaded,directory,roomId,matchId,mirror=false,readOnly=false,compressRoomSnapshots=false,rosterPair=null,scopeApproval=null,sceneKind=LEGACY_SCENARIO,candidateVersion=isStandardPpoScenario(sceneKind)?MOVEMENT_CANDIDATES:CANDIDATE_VERSION}) {
  const {inputs,setup}=loaded;
  if(!readOnly)await fs.mkdir(directory,{recursive:true});
  const standard=isStandardPpoScenario(sceneKind);
  assert.ok(candidateVersion===CANDIDATE_VERSION||usesSpatialCandidates(candidateVersion));
  assert.ok(standard||sceneKind===LEGACY_SCENARIO);
  const pairFile=path.join(directory,'roster-pair.json');
  const storedPair=await fs.readFile(pairFile,'utf8').then(JSON.parse,error=>{
    if(error.code==='ENOENT')return null;
    throw error;
  });
  if(rosterPair && storedPair)assert.deepEqual(rosterPair,storedPair,'frozen roster pair changed');
  const pair=storedPair??rosterPair;
  if(pair){
    assert.ok(standard,'custom rosters require a Standard opening');
    verifyRosterPair(pair,{manifestHash:inputs.context.manifest.manifestHash,datasetHash:inputs.dataset.datasetHash},sceneKind);
    if(!storedPair){
      assert.ok(!readOnly);
      const previous=await fs.stat(path.join(directory,'room.sqlite')).catch(error=>{
        if(error.code!=='ENOENT')throw error;
        return null;
      });
      assert.ok(!previous,'existing Room has no custom roster binding');
      await fs.writeFile(pairFile,JSON.stringify(pair)+'\n',{flag:'wx'});
    }
  }
  const fullRosters=pair?.rosters??(standard?createWave4PvpFullBudgetStandardRosters():null);
  const recipes=pair?Object.fromEntries(fullRosters.map(candidate=>[candidate.sideKey,
    {...candidate,nativeCandidateInput:candidate}])):standard?Object.fromEntries(fullRosters.map(({sideKey,factionRecordKey,tacticalCardRecordKeys,units})=>[sideKey,{factionRecordKey,tacticalCardRecordKeys,units:units.map(({upgrades,...unit})=>({...unit,upgradeNames:upgrades.map(u=>u.upgradeName)}))}])):Object.fromEntries(['player1','player2'].map((side,i)=>[side,{
    factionRecordKey:'tactical_cards:tal_darim',tacticalCardRecordKeys:['tactical_cards:forge','tactical_cards:templar_archives','tactical_cards:gateway'],
    units:['alarak','zealot'].map(key=>({unitInstanceId:key+i,recordKey:'army_units:'+key,compositionKind:'small',upgradeNames:[]}))}]));
  const opening=prepareOfficialStandardEngineeringOpeningV1({releaseContext:inputs.context,dataset:inputs.dataset,snapshot:inputs.snapshot,
    roomId,recipes,rosterVisibility:sceneKind===CLOSED_STANDARD_SCENARIO?'closed':'open',mapConfiguration:wave3HumanMapConfiguration(setup),deploymentRecordKey:setup.deploymentRecordKey,
    missionRecordKey:'faction_cards:mission_hold_position',armySpendPolicy:standard?'exact_budget':OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY});
  const candidates=fullRosters??Object.entries(recipes).map(([sideKey,r])=>({...r,sideKey,scaleId:'Standard',mineralBudget:2000,
    units:r.units.map(({upgradeNames,...u})=>({...u,upgrades:[]}))}));
  const scene=createWave4PvpScopedTableV1({inputs,opening,candidates,abilityScope:WAVE4_ALARAK_SCOPE});
  let state=structuredClone(scene.state);
  const visibility=sceneKind===CLOSED_STANDARD_SCENARIO?'closed':'open';
  assert.equal(state.rosterVisibilityResolution.rosterVisibility,visibility,'scenario roster visibility mismatch');
  if(!standard){
    Object.assign(state,{round:5,phase:'start_of_round',stage:'mission_start_of_round',activeSideKey:'player1',firstPlayerSideKey:'player1',
      phaseFirstActorByRound:{},
      firstPassSideByPhase:{},scores:{player1:0,player2:0},terminal:false,gameOver:false,log:[]});
    state.supplyLossLedger=createOfficialSupplyLossLedgerV1({round:5,rulesRuntimeHash:state.officialMissionRuntimeDescriptor.runtimeHash});
    delete state.officialCompetitiveMapRoomFreeze;
    state.board.terrain=state.board.terrain.filter(row=>row.footprint?.minXMilliInches>35000);
    state.board.accessPoints=[];
    state.board.specialTerrainAgreement=createOfficialSpecialTerrainAgreementV1({terrainEntries:
      state.board.specialTerrainAgreement.terrainEntries.filter(row=>state.board.terrain.some(t=>t.id===row.terrainId))});
    state.board.terrainElevationAgreement=createOfficialTerrainElevationAgreementV1({supportRelations:[]});
    // Fixed small prepositioned scenario, not arbitrary deployment or full armies.
    const positions={alarak0:[12,16],zealot0:[9,13],alarak1:[19,16],zealot1:[22,13]};
    for(const piece of state.pieces) {
      const position=positions[piece.id]; assert.ok(position);
      const x=mirror?31-position[0]:position[0],y=position[1];
      Object.assign(piece,{isOnField:true,isInReserves:false,deploymentStatus:'deployed',activatedPhases:{},leadingModelId:piece.models[0].id});
      piece.models.forEach((m,i)=>Object.assign(m,{isOnField:true,elevation:'ground_level',
        xInches:x+(mirror?-1:1)*(i===1?1:i===2?0.5:0)*(m.baseWidthInches+0.05),
        yInches:y+(i===2?Math.sqrt(3)/2:0)*(m.baseDepthInches+0.05)}));
    }
    declareWave3EngineeringCoherencyV1(state,{planIdPrefix:'ppo-v31-initial-'});
    state=refreshOfficialReleaseRosterDerivedStateV2({context:inputs.context,state});
  }
  const restored=await fs.access(path.join(directory,'room.sqlite')).then(()=>true,error=>{
    if(error.code==='ENOENT')return false;throw error;
  });
  let spatialBinding={};
  if(pair && usesSpatialCandidates(candidateVersion)) {
    const checkpoint=restored?await fs.readFile(path.join(directory,'behavior-checkpoint.json'),'utf8').then(JSON.parse,error=>{
      if(error.code==='ENOENT')return null;
      throw error;
    }):null;
    // Earlier unversioned policies keep their original identity on replay.
    if(!restored || (checkpoint && Object.hasOwn(checkpoint.freeze,'spatialRuntimeVersion'))) {
      const spatialRuntimeVersion=OFFICIAL_SELECTED_ROSTER_SPATIAL_ACTION_RUNTIME_VERSION;
      if(checkpoint)assert.equal(checkpoint.freeze.spatialRuntimeVersion,spatialRuntimeVersion,'frozen Room spatial runtime changed');
      spatialBinding={spatialRuntimeVersion};
    }
  }
  const scopeFile=path.join(directory,'full-match-scope-approval.json');
  const savedScope=await fs.readFile(scopeFile,'utf8').then(JSON.parse,e=>{if(e.code==='ENOENT')return null;throw e;});
  if(scopeApproval && savedScope)assert.deepEqual(scopeApproval,savedScope);
  if(scopeApproval && !savedScope)assert.ok(!restored && !readOnly,'existing Room cannot acquire a prospective scope');
  const admission=savedScope??scopeApproval;
  const evidence=admission?await verifyProspectiveScope(admission):null;
  if(evidence)assert.ok(standard && pair && pair.pairHash===admission.rosterPairHash && candidateVersion===MOVEMENT_CANDIDATES);
  const scenario=standard?{kind:sceneKind,...(pair?{rosterPairHash:pair.pairHash}:{}),budget:readWave4FullStandardBudgetBySide(state),
    startRound:state.round,startPhase:state.phase,priorRoundsNotSimulated:false,fullMatchAdmission:Boolean(evidence),
    ...(evidence?{scopeApprovalHash:evidence.approvalHash}:{}),
    initialPositionsDeclared:false,candidateVersion,continuousMovementExcluded:!usesSpatialCandidates(candidateVersion),trainingTruth:false}: {kind:LEGACY_SCENARIO,startRound:5,startPhase:'start_of_round',
    priorRoundsNotSimulated:true,fullMatchAdmission:false,initialPositionsDeclared:true,
    candidateVersion,continuousMovementExcluded:true,mirror,trainingTruth:false};
  const initialFreeze=runtime=>({releaseId:inputs.context.manifest.releaseId,candidateManifestHash:inputs.context.manifest.manifestHash,
    datasetHash:inputs.dataset.datasetHash,abilityScope:WAVE4_ALARAK_SCOPE,runtimeHash:runtime.descriptor.runtimeHash,
    geometryHash:hash(state.officialModelBaseGeometryDataBundle),candidateVersion,...spatialBinding,
    scenario:scenario.kind,...(pair?{rosterPairHash:pair.pairHash}:{}),initialBoardHash:hash(state.board)});
  const verifyBindings=evidence?async ({authority,runtime})=>{
    verifyPpoScenarioTransfer(evidence.authority.state,authority.state,evidence.freeze,initialFreeze(runtime));
    if(!savedScope)await atomicWrite(scopeFile,JSON.stringify(admission,null,2)+'\n');
  }:undefined;
  const bound=await bindWave4TurretRoom({inputs,...scene,state,directory,verifyBindings,persistArtifacts:!readOnly&&!restored,scenario,roundControl:true,humanConfirmed:true});
  if(restored && usesSpatialCandidates(candidateVersion)) {
    for(const [name,expected] of Object.entries({authority:bound.authority,runtime:bound.runtime.descriptor,scope:bound.scope})) {
      const saved=JSON.parse(await fs.readFile(path.join(directory,name+'.json'),'utf8'));
      assert.equal(hash(saved),hash(expected),'frozen Room artifact changed: '+name);
    }
  }
  const native=bound.open({readOnly,compressRoomSnapshots});
  let credentials;
  if(readOnly)await native.restoreDependencies(roomId,bound.authority);
  else credentials=await native.create(roomId,bound.authority,{matchId});
  const initial=typeof native.store.loadInitialEnvelope==='function'
    ?await native.store.loadInitialEnvelope(roomId):(await native.store.loadReplayBundle(roomId)).initialEnvelope;
  const rulePort=bindOfficialReleaseRulesRuntimeV2({context:bound.context,runtime:bound.runtime});
  const freeze={...initialFreeze(bound.runtime),...(evidence?{scopeApprovalHash:evidence.approvalHash}:{})};
  return {native,credentials,roomId,initial,bound,freeze,rulePort,directory};
}

function values(field) {
  if(Object.hasOwn(field,'const'))return [structuredClone(field.const)];
  if(Array.isArray(field.enum))return structuredClone(field.enum);
  if(field.type==='boolean')return [false,true];
  if(field.type==='integer'&&Number.isSafeInteger(field.minimum)&&Number.isSafeInteger(field.maximum)&&field.maximum-field.minimum<=8)
    return Array.from({length:field.maximum-field.minimum+1},(_,i)=>field.minimum+i);
  if(field.type==='array'&&field.items?.enum&&field.items.enum.length<=6) {
    const result=[];const items=field.items.enum;
    for(let bits=0;bits<2**items.length;bits++) {const row=items.filter((_,i)=>bits&(1<<i));
      if(row.length>=(field.minItems??0)&&row.length<=(field.maxItems??items.length))result.push(row);}
    return result;
  }
  if(field.type==='object'&&field.properties) {
    let rows=[{}];
    for(const key of field.required||Object.keys(field.properties)) {
      const options=values(field.properties[key]||{});if(!options||rows.length*options.length>512)return null;
      rows=rows.flatMap(row=>options.map(value=>({...row,[key]:value})));
    }
    return rows;
  }
  return null;
}
export function discreteParameters(domain) {
  const form=describeNativeActionFormV1(domain,{wave4Pvp:true});
  let rows=[{}];
  for(const key of form.required) {
    const options=values(form.fields[key]||{}); if(!options)return {rows:[],reason:'continuous_or_unimplemented_field:'+key};
    if(rows.length*options.length>512)return {rows:[],reason:'discrete_cartesian_budget'};
    rows=rows.flatMap(r=>options.map(v=>({...r,[key]:v})));
  }
  const compiled=[];
  for(const row of rows)try{
    const result=compileNativeActionFormValuesV1(form,row);
    if(result.complete)compiled.push(result.parameters);
  }catch{/* Conditional branches remain explicitly excluded below. */}
  return {rows:compiled,reason:compiled.length?'bounded_native_form_enumeration':'conditional_form_not_enumerated'};
}

// Only Host owns the full state. Policy sees each native verified action's
// semantic fields, never its embedded source bundle, proof or future dice.
export function actionSummary(action,parameters={}) {
  return {actionType:action.actionType,pieceId:action.pieceId??null,targetId:action.targetId??parameters.targetUnitId??parameters.targetId??null,
    weaponName:action.weaponName??null,definitionId:action.definitionId??null,chosenFirstActorSideKey:action.chosenFirstActorSideKey??null,
    parameters};
}
export async function currentPpoCandidates(host,{roomProjection,legalSpace}) {
  const store=host.native.store;
  const head=typeof store.loadOwnedRoom==='function'
    ?await store.loadOwnedRoom(host.roomId):await store.loadRoom(host.roomId);
  assert.equal(head.envelope.stateHash,roomProjection.room.stateHash);
  assert.equal(legalSpace.stateHash,head.envelope.stateHash);
  if(host.cachedPpoMenus?.stateHash!==head.envelope.stateHash)
    host.cachedPpoMenus={stateHash:head.envelope.stateHash,bySeat:new Map()};
  const cached=host.cachedPpoMenus.bySeat.get(legalSpace.sideKey);
  if(cached?.legalSpaceHash===legalSpace.legalSpaceHash)return cached.result;
  const result=enumeratePpoCandidates(host.rulePort,head.envelope,legalSpace,host.freeze.candidateVersion);
  if(isStandardPpoScenario(host.freeze.scenario)) {
    const omitted=result.coverage.filter(row=>row.accepted===0 || row.unsampledChoices?.length);
    if(omitted.length) {
      const missing=omitted.map(row=>{
        const domain=legalSpace.parameterDomains.find(d=>d.domainId===row.domainId);
        return {...row,pieceId:domain.pieceId??null,effectKind:domain.effectKind??null,
          definitionId:domain.definitionId??null,required:domain.parameterSchema?.required??[]};
      });
      const file='candidate-gap-r'+head.envelope.stateRevision+'.public.json';
      await atomicWrite(path.join(host.directory,file),JSON.stringify({revision:head.envelope.stateRevision,
        seat:legalSpace.sideKey,stateHash:head.envelope.stateHash,phase:head.envelope.state.phase,
        missing,trainingTruth:false},null,2)+'\n');
      throw Error('PPO_STANDARD_ACTION_DOMAIN_UNREPRESENTED:'+file+':'+missing.map(d=>d.actionType).join(','));
    }
  }
  host.cachedPpoMenus.bySeat.set(legalSpace.sideKey,{legalSpaceHash:legalSpace.legalSpaceHash,result});
  return result;
}
export function enumeratePpoCandidates(rulePort,envelope,legalSpace,version=CANDIDATE_VERSION) {
  const before=hash(envelope.state),rows=[],coverage=[];
  const visibleChoiceOrder = new Map();
  for(const f of legalSpace.finiteActions)rows.push({key:f.actionKey,proposal:{kind:'finite',actionKey:f.actionKey},semantic:actionSummary(f.action)});
  const query=usesSpatialCandidates(version) && legalSpace.parameterDomains.length && rulePort.bindParameterQuery
    ?rulePort.bindParameterQuery(envelope.state,legalSpace.sideKey)
    :(domain,parameters)=>rulePort.instantiate(envelope.state,domain,parameters,{matchBinding:envelope.matchBinding});
  for(const domain of legalSpace.parameterDomains) {
    // Relocation declarations can be finite while their next placement window
    // requires continuous geometry. That family is outside this discrete MVP.
    const spatial=usesSpatialCandidates(version)?spatialParameters(domain,envelope.state,query,version):null;
    if(!spatial && domain.actionType==='resolve_relocation_ability') {
      coverage.push({domainId:domain.domainId,actionType:domain.actionType,generated:0,accepted:0,
        scope:'excluded_continuous_relocation_followup',rejects:{},complete:false});continue;
    }
    const nativeDomain=domain.constraints?.delegateDomain??domain;
    const precisionPool=version===MOVEMENT_CANDIDATES && readPrecisionPool(nativeDomain,legalSpace.sideKey);
    const precision=precisionPool && precisionSelections(precisionPool);
    const casualties=version===MOVEMENT_CANDIDATES && explicitDefenderCasualtySamples(nativeDomain,legalSpace.sideKey);
    // The native template declaration binds each target model to its current unit.
    // Keep the frozen form's ordering and supported fields while skipping impossible pairs.
    const template=version===MOVEMENT_CANDIDATES && nativeDomain.actionType==='blast_template_attack'
      && nativeDomain.parameterKind==='official_blast_template_declaration_v1'
      && isDeepStrictEqual(nativeDomain.parameterSchema.required,['primaryTargetUnitId','primaryTargetModelId']);
    const enumeration=precision ? {rows:precision.selections.map(selected=>({[precisionField]:selected})),
      reason:precision.complete?'complete_rolled_precision_subsets':'bounded_rolled_precision_subsets'}
      : casualties?{rows:casualties,reason:'bounded_native_defender_casualty_sequences'}
      : spatial?{rows:spatial,reason:'bounded_native_spatial_samples'}:discreteParameters(domain);
    if(template && enumeration.rows.length){
      const valid=new Map();
      for(const target of nativeDomain.constraints.targets){
        if(target.spotterModelId!==undefined)continue;
        if(!valid.has(target.unitId))valid.set(target.unitId,new Set());
        valid.get(target.unitId).add(target.modelId);
      }
      enumeration.rows=enumeration.rows.filter(target=>valid.get(target.primaryTargetUnitId)?.has(target.primaryTargetModelId));
    }
    const enhanced=usesCardAwareCandidates(version);
    const entry=domain.actionType==='deploy'||(domain.constraints?.delegateDomain??domain).effectKind==='entry_edge_place';
    let limit=enhanced && entry?3:2;
    if(nativeDomain.parameterKind==='official_selected_roster_charge_declaration_v1')
      limit=Object.keys(nativeDomain.constraints.eligibleTargetModelIdsByUnitId).length+2;
    if(nativeDomain.parameterKind==='official_selected_roster_ranged_target_v1')
      limit=nativeDomain.parameterSchema.targetUnitId.enum.length+2;
    if(version===MOVEMENT_CANDIDATES && nativeDomain.definitionId===WRATH && nativeDomain.effectKind==='grant_run')
      limit=nativeDomain.parameterSchema.friendlyDamagePayment.enum.length;
    const choices=new Set();
    let accepted=0,generated=0,firstEntry,lastRejection;
    const rejects={};
    function offer(parameters, nativeResult) {
      generated++;lastRejection=null;
      try {
        const value=nativeResult??query(domain,parameters);
        const proposal={kind:'parameterized',domainId:domain.domainId,parameters:spatial?parameters:value.canonicalParameters};
        const semantic=actionSummary(value.action,proposal.parameters);
        if(enhanced && domain.definitionId?.startsWith('unit:') && domain.pieceId)semantic.definitionId=domain.definitionId;
        if(enhanced && domain.sourceKind==='card_feature') {
          assert.ok(domain.definitionId && domain.sourceInstanceId,'public card source missing');
          semantic.definitionId=domain.definitionId;
          semantic.sourceCardId=domain.sourceInstanceId;
        }
        const key=hash(proposal);
        if(version===MOVEMENT_CANDIDATES && (casualties || Object.hasOwn(proposal.parameters, 'casualtySelectionHash'))) {
          const selected = readDefenderCasualtySelection(nativeDomain, proposal.parameters, legalSpace.sideKey);
          if (selected) visibleChoiceOrder.set(key, hash([nativeDomain.actionType, nativeDomain.pieceId, selected.casualtyModelIds]));
        }
        if (precision) visibleChoiceOrder.set(key, hash([nativeDomain.actionType, nativeDomain.pieceId, proposal.parameters[precisionField]]));
        rows.push({key,proposal,semantic});accepted++;
        if(parameters.choice)choices.add(parameters.choice);
        return true;
      } catch(error) {const code=error.message.split(':')[0];lastRejection=code;rejects[code]=(rejects[code]||0)+1;return false;}
    }
    const ordinaryMovement=version===MOVEMENT_CANDIDATES && ['move','run'].includes(domain.actionType)
      && nativeDomain.actionType===domain.actionType && nativeDomain.constraints?.modelProfiles?.length;
    const movementFamilies=ordinaryMovement ? sampleOrdinaryMovement(nativeDomain,envelope.state,offer,()=>lastRejection) : null;
    if(!movementFamilies?.length)for(const parameters of enumeration.rows) {
      const valid=offer(parameters);
      if(valid && entry)firstEntry??=parameters;
      // Native only accepts a failure proof when it excludes a successful resolution.
      if(valid && nativeDomain.actionType==='resolve_charge' && parameters.outcome==='failure')break;
      if(spatial && !precision && accepted>=limit)break;
    }
    const missingTokenPlacement=version===MOVEMENT_CANDIDATES
      && nativeDomain.parameterKind==='official_psionic_transfer_round_end_choice_v1'
      && nativeDomain.parameterSchema.choice.enum.includes('place') && !choices.has('place');
    if(spatial && (!accepted || missingTokenPlacement)) {
      // The fallback returns the same parameter objects that this domain just validated.
      const validated=new WeakMap();
      const alternatives=fallbackFormationParameters(nativeDomain,envelope.state,parameters=>{
        const result=query(domain,parameters);
        validated.set(parameters,result);
        return result;
      },version);
      let combinedEntry=false;
      for(const parameters of alternatives) {
        const valid=offer(parameters,validated.get(parameters));
        if(valid && entry)firstEntry??=parameters;
        if(!valid && version===MOVEMENT_CANDIDATES && domain.actionType==='deploy'
            && lastRejection==='PSIONIC_DISPLACEMENT_PLACEMENTS_REQUIRED'){
          for(const completed of deployTokenDisplacements(rulePort,envelope,domain,parameters)){
            if(offer(completed)){combinedEntry=true;firstEntry??=completed;}
          }
        }
        // Leave room for two edge placements with distinct legal token choices.
        if(accepted>=(combinedEntry?limit+1:limit) || (missingTokenPlacement && choices.has('place')))break;
      }
    }
    const exhaustedTokenPlacement=missingTokenPlacement && !choices.has('place');
    const blockedOrigin=exhaustedTokenPlacement && proveBlockedBurrowOrigin(nativeDomain,envelope.state);
    if(exhaustedTokenPlacement && !blockedOrigin) {
      for(const parameters of packVisibleTokenFormation(nativeDomain,envelope.state))if(offer(parameters))break;
    }
    if(enhanced && firstEntry) {
      for(const variant of singleFollowerAlternatives(firstEntry))if(offer(variant))break;
    }
    if (precision) assert.equal(accepted,enumeration.rows.length,'native rules rejected a rolled precision selection');
    if (casualties) assert.equal(accepted,casualties.length,'native rules rejected a defender casualty sequence');
    coverage.push({domainId:domain.domainId,actionType:domain.actionType,generated,accepted,
      scope:enumeration.reason,rejects,complete:Boolean(precision?.complete && accepted===enumeration.rows.length),...(movementFamilies?{movementFamilies}:{}),
      ...(nativeDomain.parameterKind==='official_psionic_transfer_round_end_choice_v1'
        ? {unsampledChoices:nativeDomain.parameterSchema.choice.enum.filter(choice=>!choices.has(choice) && choice!==blockedOrigin?.choice),
          ...(blockedOrigin?{provenUnavailableChoices:[blockedOrigin]}:{})}: {})});
  }
  assert.equal(hash(envelope.state),before,'candidate query mutated authoritative state');
  const unique=[...new Map(rows.map(row=>[row.key,row])).values()];
  // These domain IDs seal hidden board facts. Keep the seeded draw over own
  // casualty models and previously rolled dice stable when submission IDs change.
  unique.sort((a,b) => {
    const left = visibleChoiceOrder.get(a.key), right = visibleChoiceOrder.get(b.key);
    if (left && right) return left.localeCompare(right);
    if (left || right) return left ? -1 : 1;
    return a.key.localeCompare(b.key);
  });
  return {candidates:unique,coverage,parameterSamplesComplete:false,unsampledActionsAreNotIllegal:true};
}

export function verifyPpoRecordedMenu(candidates, step) {
  assert.deepEqual(candidates.map(candidate => candidate.key), step.candidateOrder);
  assert.equal(step.candidateProposals.length, candidates.length);
  for (const [index, candidate] of candidates.entries()) {
    assert.deepEqual(candidate.proposal, step.candidateProposals[index],
      'recorded candidate ' + index + ' differs at revision ' + step.stateRevision);
  }
}

export async function readLivePpoKnowledge({native,rulePort,roomId,credentials},projection,dataset,candidateVersion,encoderVersion) {
  const {envelope}=await native.store.loadOwnedRoom(roomId);
  let frame;
  if(encoderVersion===COMBAT_PLAYER_ENCODER) {
    const publicJournalSequence=projection.room.publicJournalSequence;
    const reply=await native.room.readCombatTimeline({roomId,seatToken:credentials[projection.viewer.seatKey].seatToken,
      expectedStateRevision:envelope.stateRevision,expectedPublicJournalSequence:publicJournalSequence});
    assert.ok(reply.ok,reply.reason);
    frame={timeline:reply.timeline,publicJournalSequence};
  }
  let validation;
  if([FRIENDLY_UNIT_ENCODER,PAYMENT_ENCODER].includes(encoderVersion)) {
    const reply=await native.room.legalSpace({roomId,seatToken:credentials[projection.viewer.seatKey].seatToken});
    assert.ok(reply.ok);validation={rulePort,legalSpace:reply.legalSpace};
  }
  return knowledgeAtEnvelope(envelope,projection,dataset,candidateVersion,encoderVersion,frame,validation);
}

export function knowledgeAtEnvelope(envelope,projection,dataset,candidateVersion,encoderVersion,combatFrame,validation) {
  assert.equal(envelope.stateHash,projection.room.stateHash);
  assert.equal(envelope.stateRevision,projection.room.stateRevision);
  const seat=projection.viewer.seatKey;
  if(encoderVersion===COMBAT_PLAYER_ENCODER) {
    assert.ok(Number.isSafeInteger(combatFrame?.publicJournalSequence) && combatFrame.publicJournalSequence>=0);
    assert.equal(combatFrame.timeline.roomId,envelope.roomId);
    assert.equal(combatFrame.timeline.stateRevision,envelope.stateRevision);
    assert.equal(combatFrame.timeline.stateHash,envelope.stateHash);
    if(projection.room.publicJournalSequence!==undefined)assert.equal(projection.room.publicJournalSequence,combatFrame.publicJournalSequence);
  }
  return {...buildPlayerKnowledge({state:envelope.state,viewerState:projection.state,seat,dataset,encoderVersion,
    spatialStateFacts:usesCardAwareCandidates(candidateVersion),combatTimeline:combatFrame?.timeline}),
    ...(encoderVersion===COMBAT_PLAYER_ENCODER?{publicJournalSequence:combatFrame.publicJournalSequence}:{}),
    ...([FRIENDLY_UNIT_ENCODER,PAYMENT_ENCODER].includes(encoderVersion)?{validateFriendlyUnitCandidate:createFriendlyUnitValidator({envelope,seat,...validation})}:{}),
    ...(encoderVersion===PAYMENT_ENCODER?{validateDamagePaymentCandidate:createDamagePaymentValidator({envelope,seat,...validation})}:{}),
    seat,revision:envelope.stateRevision,stateHash:envelope.stateHash,datasetHash:dataset.datasetHash};
}

export function verifyPpoSignedProposal(host,envelope,step,receipt,legalSpace) {
  assert.equal(envelope.stateHash,receipt.preStateHash);
  assert.equal(step.stateHash,receipt.preStateHash);
  assert.equal(step.toPlay,receipt.applyingSeatKey);
  assert.deepEqual(step.proposal,step.candidateProposals[step.actionIndex]);
  const proposal=step.proposal;
  if(hash(proposal)===hash(receipt.proposal))return receipt.proposal;
  assert.equal(proposal.kind,'parameterized');
  const legal=legalSpace??host.native.engine.legalSpace(envelope,{internalServerAuthority:true,sideKey:step.toPlay});
  assert.equal(legal.legalSpaceHash,step.legalSpaceHash);
  const domain=legal.parameterDomains.find(d=>d.domainId===proposal.domainId);
  assert.ok(domain,'sampled domain missing from signed pre-state');
  const resolved=host.rulePort.instantiate(envelope.state,domain,proposal.parameters,{matchBinding:envelope.matchBinding});
  const canonical={kind:'parameterized',domainId:proposal.domainId,parameters:resolved.canonicalParameters};
  assert.deepEqual(canonical,receipt.proposal,'selected model placements differ from signed action');
  return receipt.proposal;
}
