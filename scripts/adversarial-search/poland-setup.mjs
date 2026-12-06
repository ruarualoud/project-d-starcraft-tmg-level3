import fs from 'node:fs';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {compileWave4PvpDataCandidate} from '../compile-wave4-pvp-data-candidate.mjs';
import {polandRosterOpening} from './poland-equipped-release.mjs';
import {createWave4PvpScopedTableV1,WAVE4_ALARAK_SCOPE} from '../support/wave4-pvp-scoped-table-v1.mjs';
import {bindWave4TurretRoom} from '../support/wave4-turret-room-v1.mjs';
import {out as outputDirectory,scenario} from './poland-scenario.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url));
const out=fileURLToPath(outputDirectory);
fs.mkdirSync(out,{recursive:true});
const source=JSON.parse(fs.readFileSync(root+'content/adversarial-search/poland-r1.json','utf8'));
const inputs=await compileWave4PvpDataCandidate(root,{includeBattlefieldAssets:true,includeReviewedBurrow:true,includePlayerRulings:true,includeAlarak:true});
const candidates=Object.entries(source.sides).map(([sideKey,s])=>({sideKey,scaleId:'Standard',mineralBudget:2000,factionRecordKey:'tactical_cards:'+s.faction,tacticalCardRecordKeys:s.cards.map(k=>'tactical_cards:'+k),units:s.units.map(([key,compositionKind,cost,...names],i)=>({unitInstanceId:key+'-'+(i+1),recordKey:'army_units:'+key,compositionKind,upgrades:names.map(upgradeName=>({upgradeName}))}))}));
const recipes=Object.fromEntries(candidates.map(({sideKey,units,factionRecordKey,tacticalCardRecordKeys})=>[sideKey,{factionRecordKey,tacticalCardRecordKeys,units:units.map(({upgrades,...rest})=>({...rest,upgradeNames:upgrades.map(u=>u.upgradeName)}))}]));
const opening=polandRosterOpening(inputs.context,recipes);
if(scenario==='acropolis'){
  assert.ok(source.sides.player2.deployments.includes('Acropolis'));
  assert.ok(source.sides.player2.missions.includes('Hold Position'));
  assert.equal(opening.selectedDeployment.profile.name.toUpperCase(),'ACROPOLIS');
}
const audit=Object.fromEntries(candidates.map(c=>{
 const a=opening.armyCompositionUpgradeAuditsBySide[c.sideKey],budget=a.armyResourceBudgetResult;
 assert.equal(budget.mineralSpent,2000);assert.equal(budget.vespeneSpent??budget.gasSpent,200);
 const rows=a.units.map(u=>{const i=c.units.findIndex(row=>row.unitInstanceId===u.unitInstanceId);assert.ok(i>=0);const count=u.unitCompositionResult.startingModelCount,cost=u.mineralCost+u.unitCompositionResult.mineralCost;assert.equal(cost,source.sides[c.sideKey].units[i][2],u.unitInstanceId);return {id:u.unitInstanceId,name:u.unitName,count,cost,upgrades:c.units[i].upgrades.map(x=>x.upgradeName)};});
 return [c.sideKey,{player:source.sides[c.sideKey].name,faction:c.factionRecordKey.split(':')[1],cards:source.sides[c.sideKey].cards,minerals:budget.mineralSpent,gas:200,rows}];
}));
const scene=createWave4PvpScopedTableV1({inputs,opening,candidates,abilityScope:WAVE4_ALARAK_SCOPE});
const bound=await bindWave4TurretRoom({inputs,...scene,humanConfirmed:true,humanParameterConstraints:true,directory:out+'binding'});
fs.writeFileSync(out+'input.json',JSON.stringify({context:inputs.context,manifest:bound.context.manifest,scene,recipes,audit,source}));
console.log(JSON.stringify(audit));
