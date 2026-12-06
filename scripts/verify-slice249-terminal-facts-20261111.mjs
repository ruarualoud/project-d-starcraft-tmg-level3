import fs from 'node:fs/promises';import path from 'node:path';import zlib from 'node:zlib';import assert from 'node:assert/strict';
import * as spatial from '../packages/product-composition/official-selected-roster-spatial-action-runtime-v1.mjs';
import * as passing from '../packages/rule-atoms/official-activation-pass-executor-v1.mjs';
import {projectStarcraftTmgThreatActionWindowV1} from '../packages/online-agent-session/tactical-relationship-graph-v1.mjs';
import {projectOfficialMatchHorizonV1,projectOfficialActionHorizonV1} from '../packages/rule-atoms/official-match-horizon-projection-v1.mjs';
const out=path.resolve(process.argv[2]),mode=process.argv[3];const report={mode,status:'running',checks:[],realModelCalls:0,sourceWrites:0};
try{
 let state=JSON.parse(zlib.gunzipSync(await fs.readFile(out+'/source-r208.json.gz'))).state;
 const selected=passing.enumerateOfficialActivationPassActionsV1(state,{sideKey:'player2'}).find(x=>x.isEnabled!==false);assert(selected);
 const {isEnabled,disabledReason,score,details,...pass}=selected;state=passing.applyOfficialActivationPassV1(state,pass).state;
 assert.equal(state.activeSideKey,'player1');assert.equal(state.phase,'movement');
 const id='player1-branch-1a15f2f25a04';const supply=spatial.projectOfficialSelectedRosterDeploymentSupplyV1(state,'player1',id);
 const menu=spatial.enumerateOfficialSelectedRosterSpatialActionsV1(state,{sideKey:'player1',includeDisabled:true});
 report.supply=supply;report.deploy=menu.parameterDomains.filter(d=>d.actionType==='deploy').map(d=>({pieceId:d.pieceId,supply:d.constraints.supply}));
 report.time=projectStarcraftTmgThreatActionWindowV1(state,state.pieces.find(p=>p.id===id));
 assert.equal(supply.poolRequirementSatisfied,true,'unlimited native Supply must allow eligible reserves');
 assert.equal(supply.mode,'unlimited');assert.equal(supply.available,null);assert(report.deploy.some(d=>d.pieceId===id));
 assert.equal(report.time.matchHorizon.nextRoundAvailable,false);assert.equal(report.time.matchHorizon.remainingFutureRounds,0);
 const r4=structuredClone(state);r4.round=4;assert.equal(projectOfficialMatchHorizonV1(r4).nextRoundAvailable,true);
 assert.equal(projectOfficialActionHorizonV1(state,true),'current_round');assert.equal(projectOfficialActionHorizonV1(state,false),'beyond_match_end');assert.equal(projectOfficialActionHorizonV1(r4,false),'next_round');
 const unknown=structuredClone(state);delete unknown.officialGameplayDataBundle.missionScoringProfile;assert.equal(projectOfficialActionHorizonV1(unknown,false),'unknown_match_horizon');
 const terminal=structuredClone(state);terminal.terminal=true;assert.equal(projectOfficialActionHorizonV1(terminal,true),'match_finished');
 const finite=structuredClone(state);finite.officialRoundSupplyState.mode='finite';finite.officialRoundSupplyState.supplyPoolBySide.player1=0;assert.equal(spatial.projectOfficialSelectedRosterDeploymentSupplyV1(finite,'player1',id).poolRequirementSatisfied,false);
 report.checks.push('R4 future, R5 current vs exhausted, terminal, unknown horizon and finite cap remain distinct');
 report.checks.push('saved R5 -> Native pass -> ordinary deployment menu and common supply -> terminal action horizon');
 await fs.writeFile(out+'/deployment-state.json.gz',zlib.gzipSync(JSON.stringify({state})));
 report.status='passed';
}catch(e){report.status='failed';report.error=e.stack;process.exitCode=1;}finally{await fs.writeFile(out+'/'+mode+'.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));}
