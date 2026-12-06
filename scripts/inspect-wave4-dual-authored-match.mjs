import assert from 'node:assert/strict';
import path from 'node:path';
import {mkdir} from 'node:fs/promises';
import {atomicWrite} from './lib/development-context.mjs';
import {loadWave4AgentMatchInputsV1} from './support/wave4-agent-match-host-v1.mjs';
import {loadStukovTaldarimSimulationSkills} from './support/wave4-stukov-taldarim-simulation-skills.mjs';
import {createWave4PvpRosterCandidates} from './compile-wave4-pvp-data-candidate.mjs';
import {createWave4PvpScopedTableV1,WAVE4_ALARAK_SCOPE} from './support/wave4-pvp-scoped-table-v1.mjs';
import {bindWave4TurretRoom} from './support/wave4-turret-room-v1.mjs';
import {createOfficialReleaseResolverV2,bindOfficialReleaseRulesRuntimeV2} from '../packages/source-data/official-release-context-v2.mjs';
import {createSqliteOfficialReleaseStoreV1} from '../packages/source-data/sqlite-official-release-store-v1.mjs';
import {candidateRoomRecipe,createRosterPlanningBoardLaboratoryV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {loadWave3HumanMatchSetupsV1,wave3HumanMapConfiguration} from '../packages/product-composition/wave3-human-match-v1.mjs';
import {prepareOfficialStandardEngineeringOpeningV1,OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY} from '../packages/product-composition/official-standard-room-factory-v1.mjs';
import {createOfficialArmyBuilderQueryPortV1} from '../packages/roster-strategist/army-builder-query-port-v1.mjs';
import {createRosterStrategistRuntimeV1} from '../packages/roster-strategist/roster-strategist-runtime-v1.mjs';
import {seal} from '../packages/skill-production/common.mjs';

const root=path.resolve(import.meta.dirname,'..'),directory=path.join(root,'build/wave4-hosted-agent/stukov-taldarim-dual-authored');
await mkdir(directory,{recursive:true});
const inputs=await loadWave4AgentMatchInputsV1(root),manifest=inputs.context.manifest;
const pack=await loadStukovTaldarimSimulationSkills(root,manifest);
const store=createSqliteOfficialReleaseStoreV1({filename:':memory:'});
const releaseGates={};
try {
  const resolver=createOfficialReleaseResolverV2({store,loadArtifact:inputs.read});
  resolver.register(manifest);
  for(const purpose of ['planning','battle']){
    try{await resolver.resolve({releaseId:manifest.releaseId,purpose});releaseGates[purpose]={ok:true};}
    catch(e){if(!e.code)throw e;releaseGates[purpose]={ok:false,code:e.code,detail:e.detail};}
  }
}finally{store.close();}
const setup=(await loadWave3HumanMatchSetupsV1(root)).find(s=>s.scale==='Standard');
// These public carriers initialize the planning laboratory only. Neither becomes a player's authored draft.
const candidates=createWave4PvpRosterCandidates({talDarimStandard:true}).slice(2).reverse()
  .map((c,i)=>({...c,sideKey:i===0?'player1':'player2'}));
const recipes=Object.fromEntries(candidates.map(c=>[c.sideKey,candidateRoomRecipe(c)]));
const opening=prepareOfficialStandardEngineeringOpeningV1({releaseContext:inputs.context,dataset:inputs.dataset,snapshot:inputs.snapshot,
  roomId:'wave4-stukov-taldarim-planning-reference',recipes,mapConfiguration:wave3HumanMapConfiguration(setup),
  deploymentRecordKey:setup.deploymentRecordKey,missionRecordKey:'faction_cards:mission_hold_position',
  armySpendPolicy:OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY});
const scene=createWave4PvpScopedTableV1({inputs,opening,candidates,abilityScope:WAVE4_ALARAK_SCOPE});
const bound=await bindWave4TurretRoom({inputs,...scene,directory:path.join(directory,'reference-laboratory'),humanConfirmed:true,humanParameterConstraints:true});
const builder=createOfficialArmyBuilderQueryPortV1({unitCompositionUpgradeDataBundle:inputs.artifacts.armyBuilder,releaseContext:bound.context});
const rules=bindOfficialReleaseRulesRuntimeV2({context:bound.context,runtime:bound.runtime});
const lab=createRosterPlanningBoardLaboratoryV1({sourceState:scene.state,rulesRuntime:rules,armyBuilderPort:builder});
const strategist=createRosterStrategistRuntimeV1({armyBuilderPort:builder,laboratory:lab,strategyPack:pack});
const seats=[];
for(const own of candidates){
  const foe=candidates.find(c=>c!==own);
  const route=strategist.selectSkillRoute({ownFactionRecordKey:own.factionRecordKey,opponentFactionRecordKey:foe.factionRecordKey});
  const layers=route.skillRefs.map(ref=>{
    const projection=route.projections[ref.role];
    const decisionSteps=projection.guidance.flatMap(x=>x.steps??[]);
    assert.ok(decisionSteps.length>0&&decisionSteps.every(x=>typeof x==='string'&&x.length));
    return {...ref,projectedDecisionSteps:decisionSteps.length};
  });
  const draft={sideKey:own.sideKey,scaleId:'Standard',mineralBudget:2000,factionRecordKey:own.factionRecordKey,tacticalCardRecordKeys:[],units:[]};
  assert.deepEqual(layers.map(x=>x.role),['general','faction','matchup']);
  seats.push({seatKey:own.sideKey,opponent:foe.factionRecordKey,requestedMode:'editable',emptyDraft:draft,route:route.receipt,layers});
}
const result=seal({schema:'wave4_dual_authored_match_preflight_v1',releaseId:manifest.releaseId,releaseGates,
  dataManifestHash:manifest.manifestHash,skillPackHash:pack.manifest.hash,skillReferenceRuntime:pack.manifest.sourceBinding.rules,
  referenceLabRuntime:rules.descriptor.runtimeHash,seats,providerRequests:0,armiesAuthored:0,roomStarted:false,actions:0,trainingTruth:false});
await atomicWrite(path.join(directory,'preflight.public.json'),JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({releaseGates,seats:seats.map(s=>s.layers.map(l=>l.projectedDecisionSteps)),skillReferenceRuntime:result.skillReferenceRuntime,referenceLabRuntime:result.referenceLabRuntime}));
