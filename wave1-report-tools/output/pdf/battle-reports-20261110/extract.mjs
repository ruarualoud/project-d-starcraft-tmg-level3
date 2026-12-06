import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
const root=process.cwd();
const output=path.join(root,'output/pdf/battle-reports-20261110');
const base=path.join(root,'build/ticket-23-slice-248-standard-2000-aa-live-v1');
const unit=p=>({id:p.id,name:p.name,side:p.sideKey,models:p.currentModels,maxModels:p.maxModels,supply:p.currentSupply,reserve:p.isInReserves,onField:p.isOnField,destroyed:p.isDestroyed,upgrades:p.selectedUpgradeNames});
for(const [number,name] of [[1,'repair-20261109-r1-daelaam'],[2,'repair-20261109-r1-known-enemy-a1']]){
 const directory=path.join(base,name),report=JSON.parse(fs.readFileSync(path.join(directory,'report.json'))),snapshot=JSON.parse(fs.readFileSync(path.join(directory,'decision-pregame-snapshot.json')));
 const rawActions=fs.readFileSync(path.join(directory,'actions.ndjson'),'utf8').trim().split('\n').map(JSON.parse);
 const actions=new Map(rawActions.map(a=>[a.postStateRevision,a]));
 const steps=[];
 for(const file of fs.readdirSync(path.join(directory,'training/steps')).filter(x=>x.endsWith('.json.gz')).sort()){
  const s=JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(directory,'training/steps',file))));
  const v=s.actorInput.viewerState,a=actions.get(s.revision.after);
  steps.push({revision:s.revision,round:v.round,phase:v.phase,stage:v.stage,side:s.toPlay,action:s.action,units:v.pieces.map(unit),scores:v.scores,events:s.outcome.events,chance:s.outcome.chanceReveal,supply:v.supplyPoolBySide||v.reserveLifecycleState||null,mission:v.selectedMission,deployment:v.selectedDeployment,reason:a?.publicDecisionSummary,planRevision:a?.planRevision,modelDecision:a?.modelDecision,boardScreenshot:a?.boardScreenshot,screenshot:a?.screenshot,actionType:a?.actionType,unitId:a?.pieceId});
 }
 const a=report.acceptance;
 const data={number,name,directory,roomId:report.roomId,completedAt:report.completedAt,finalScores:a.finalScores,winner:a.winner,actions:a.authoritativeActionCount,modelDecisions:a.decisionMaterialCoverage.modelDecisionActionCount,hostActions:a.decisionMaterialCoverage.deterministicHostActionCount,formations:a.naturalFormationCanaryCount,planRevisionCount:a.decisionMaterialCoverage.planRevisionCount,allReplaysVerified:a.allAgentReplaysVerified,map:a.map.mapDisplayName,mapSeed:a.map.mapSeedId,terrainCount:a.terrainPieceCount,minerals:a.mineralSpentBySide,gas:a.vespeneSpentBySide,plan:snapshot.plan,recipe:snapshot.recipe,opponentRecipe:snapshot.referenceArmyRecipes.player2,initialUnits:steps[0].units,steps};
 fs.writeFileSync(path.join(output,`report-${number}-evidence.json`),JSON.stringify(data));
 console.log(JSON.stringify({number,final:a.finalScores,initialUnits:data.initialUnits,rounds:[1,2,3,4,5].map(round=>{let ss=steps.filter(s=>s.round===round);return {round,first:ss[0].revision.before,last:ss.at(-1).revision.after,score:ss.at(-1).scores,counts:ss.reduce((o,s)=>(o[s.actionType]=(o[s.actionType]||0)+1,o),{}),scoreEvents:ss.flatMap(s=>s.events.filter(e=>/scor|mission_end/.test(e.type||'')).map(e=>({r:s.revision.after,...e})))};})}));
}
