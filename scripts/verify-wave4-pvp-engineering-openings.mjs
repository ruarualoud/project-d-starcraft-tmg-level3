import assert from 'node:assert/strict';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {compileWave4PvpDataCandidate,createWave4PvpRosterCandidates} from './compile-wave4-pvp-data-candidate.mjs';
import {loadWave3HumanMatchSetupsV1,wave3HumanMapConfiguration} from '../packages/product-composition/wave3-human-match-v1.mjs';
import {prepareOfficialStandardEngineeringOpeningV1,prepareOfficialStandardReleaseOpeningV2,OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY}
  from '../packages/product-composition/official-standard-room-factory-v1.mjs';
import {prepareOfficialSkirmish500EngineeringOpeningV1,prepareOfficialSkirmish500ReleaseOpeningV2}
  from '../packages/product-composition/official-skirmish-500-room-factory-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {atomicWrite} from './lib/development-context.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const [{context,dataset,snapshot},setups]=await Promise.all([compileWave4PvpDataCandidate(root),loadWave3HumanMatchSetupsV1(root)]);
const candidates=createWave4PvpRosterCandidates();
const partition=context.resources.armyBuilder.catalogueSelection;
const results=[];
for(const scale of ['Skirmish','Standard']){
  const setup=setups.find(row=>row.scale===scale);
  const standard=scale==='Standard';
  const prepare=standard?prepareOfficialStandardEngineeringOpeningV1:prepareOfficialSkirmish500EngineeringOpeningV1;
  const formal=standard?prepareOfficialStandardReleaseOpeningV2:prepareOfficialSkirmish500ReleaseOpeningV2;
  const recipes=Object.fromEntries(candidates.filter(row=>row.scaleId===scale).map(candidate=>[candidate.sideKey,{
    factionRecordKey:candidate.factionRecordKey,tacticalCardRecordKeys:candidate.tacticalCardRecordKeys,
    units:candidate.units.map(({upgrades,...unit})=>({...unit,upgradeNames:upgrades.map(row=>row.upgradeName)})),
  }]));
  const input={releaseContext:context,dataset,snapshot,recipes,roomId:'wave4-engineering-'+scale.toLowerCase(),
    mapConfiguration:wave3HumanMapConfiguration(setup),deploymentRecordKey:setup.deploymentRecordKey,
    ...(standard?{armySpendPolicy:OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY}:{})};
  assert.throws(()=>formal(input),/ROOM_ESTIMATED_GEOMETRY_FORBIDDEN/);
  assert.throws(()=>prepare({...input,releaseContext:{...context,allowEngineeringEstimatedGeometry:false}}),
    /ROOM_ENGINEERING_CANDIDATE_REQUIRED/);
  const state=prepare(input);
  assert.equal(state.engagementScale,scale);
  assert.equal(state.officialDeploymentGeometryBinding.deploymentRecordKey,input.deploymentRecordKey);
  const profile=state.armyBuildingEngagementScale.scale.battlefield;
  assert.deepEqual([state.board.widthInches,state.board.heightInches],[profile.lengthMilliInches/1000,profile.widthMilliInches/1000]);
  assert.equal(state.officialAttackProfileCatalogue.sourceBinding.releaseId,context.manifest.releaseId);
  assert.ok(state.officialAttackProfileCatalogue.unitRecordKeys.every(key=>partition.selectedRecordKeys.includes(key)));
  assert.ok(partition.excludedRecordKeys.every(key=>!state.officialAttackProfileCatalogue.unitRecordKeys.includes(key)));
  const sides=Object.fromEntries(Object.entries(state.armyCompositionUpgradeAuditsBySide).map(([side,audit])=>{
    const budget=audit.armyResourceBudgetResult;
    if(!standard)assert.equal(budget.mineralSpent,500);
    const pieces=state.pieces.filter(piece=>piece.sideKey===side);
    assert.deepEqual(pieces.map(piece=>piece.officialUnitRecordKey).sort(),recipes[side].units.map(unit=>unit.recordKey).sort());
    return [side,{mineralSpent:budget.mineralSpent,mineralUnspent:budget.mineralUnspent,unitRecordKeys:pieces.map(piece=>piece.officialUnitRecordKey)}];
  }));
  results.push({scale,mineralBudget:setup.minerals,missionRecordKey:state.mission.recordKey,
    deploymentRecordKey:input.deploymentRecordKey,mapSeedId:setup.seedId,board:{widthInches:state.board.widthInches,heightInches:state.board.heightInches},
    phase:state.phase,sides,stateHash:hash(state),attackProfileUnitRecordCount:state.officialAttackProfileCatalogue.unitRecordKeys.length,
    exactFactoryOpeningVerified:true,formalFactoryRejectedEngineeringGeometry:true});
  console.log(JSON.stringify(results.at(-1)));
}
await atomicWrite(path.join(root,'docs/development/wave4/evidence/pvp-engineering-openings.public.json'),JSON.stringify({
  schema:'starcraft_tmg_wave4_pvp_engineering_openings_v1',status:'passed_scoped_openings',
  manifestHash:context.manifest.manifestHash,releaseId:context.manifest.releaseId,sourceHeldDefinitions:39,
  selectedRecordCount:partition.selectedRecordKeys.length,results,signedRoomCreationVerified:false,fullMatchAdmission:false,modelCalls:0,
},null,2)+'\n');
