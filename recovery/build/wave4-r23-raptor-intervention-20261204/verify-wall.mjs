import fs from 'node:fs';import path from 'node:path';import {gunzipSync} from 'node:zlib';import assert from 'node:assert/strict';import {codec,room} from './history.mjs';
const D=import.meta.dirname,rt="/Users/rualoud/Downloads/codex_project/project-d/build/wave4-L-ledger-audit-kY47nl/post-reboot-r15/single-resend/runtime";const imp=p=>import(path.join(rt,'packages/product-composition',p));
const spatial=await imp('official-selected-roster-spatial-action-runtime-v1.mjs'),melee=await imp('official-selected-roster-melee-action-runtime-v1.mjs');
const unpack=p=>JSON.parse(gunzipSync(fs.readFileSync(p)));const arm=process.argv[2],data=unpack(path.join(D,'state',arm+'-state.gz')),ends=unpack(path.join(D,'state/endpoints.gz'));const routes=JSON.parse(fs.readFileSync(D+'/native-route-candidates.json'));const p1='player1-exact-repair-3';const dx=arm==='Near'?-1750:-1250,dy=arm==='Near'?0:500;
let acc=[];for(const opt of ends){
 const d=spatial.enumerateOfficialSelectedRosterSpatialActionsV1(data,{sideKey:'player2'}).parameterDomains.find(d=>d.actionType==='deploy'&&d.pieceId===opt.unit);
 const z=spatial.instantiateOfficialSelectedRosterSpatialActionV1(data,d,opt.params);
 const step=spatial.applyOfficialSelectedRosterSpatialActionV1(data,z.action,{postRevision:24});
 const init=await import(rt+'/packages/rule-atoms/official-phase-initiative-executor-v1.mjs');const finished=structuredClone(step.state);const win=finished.selectedRosterActivationWindow;if(win){assert.equal(win.pieceId,opt.unit);(await imp('official-selected-roster-ability-runtime-v1.mjs')).finishOfficialSelectedRosterActivationV1(finished,finished.pieces.find(p=>p.id===opt.unit),'movement');}const targetPhase={...finished,phase:'assault',activeSideKey:step.state.firstPlayerSideKey,pendingAction:null,currentActivation:null};const state=init.applyOfficialPhaseInitiativeV1(targetPhase,{actionType:'choose_first_actor',phase:'assault',sideKey:targetPhase.firstPlayerSideKey,chosenFirstActorSideKey:'player1'}).state;
 const decl=melee.enumerateOfficialSelectedRosterMeleeActionsV1(state,{sideKey:'player1',includeDisabled:true});
 const rap=state.pieces.find(p=>p.id===p1),cd=decl.parameterDomains.find(d=>d.actionType==='charge'&&d.pieceId===p1);
 if(!cd){console.log('no charge',opt.unit,decl.candidates.filter(d=>d.pieceId===p1).map(d=>d.disabledReason));continue;}
 const pair=JSON.parse(fs.readFileSync(D+'/wall-nominated-pair.json')),r=pair[0],model=r.leader,tar=r.target,tm=r.targetModel;console.log(arm,opt.unit,'max',cd.constraints.speedInches,cd.constraints.chargeDistanceModifier,'target',cd.constraints.eligibleTargetModelIdsByUnitId[tar]);
 const charge=melee.instantiateOfficialSelectedRosterMeleeActionV1(state,cd,{leadingModelId:model,targets:[{unitId:tar,modelId:tm}]}).action;
 const pending=melee.applyOfficialSelectedRosterMeleeActionV1(state,charge,{postRevision:25,chanceReveals:Array(charge.chance.count).fill(r.roll)}).state;
 const rd=melee.enumerateOfficialSelectedRosterMeleeActionsV1(pending,{sideKey:'player1'}).parameterDomains.find(d=>d.actionType==='resolve_charge');assert(rd);
 for(const [layout,witness] of pair.entries()){let verdict;try{
 const proposal=melee.instantiateOfficialSelectedRosterMeleeActionV1(pending,rd,witness.params);
 const applied=melee.applyOfficialSelectedRosterMeleeActionV1(pending,proposal.action,{postRevision:26});
 const after=applied.state.pieces.find(p=>p.id===p1).models;
 for(const pos of witness.params.placements){const m=after.find(m=>m.id===pos.modelId);assert.equal(Math.round(m.xInches*1000),pos.xMilliInches);assert.equal(Math.round(m.yInches*1000),pos.yMilliInches);}
 const m=after.find(m=>m.id===r.leader);assert.equal(Math.round(m.xInches*1000),r.X);assert.equal(Math.round(m.yInches*1000),r.Y);
 verdict={accepted:true,models:after.length,exactActionHash:proposal.actionHash??proposal.action.actionHash??null};
 }catch(e){verdict={accepted:false,reason:e.message};}
 acc.push({arm,layout,unit:opt.unit,deploymentAccepted:true,chargeDeclared:true,roll:r.roll,distanceBudget:rd.constraints.maxDistanceMilliInches,verdict});
 fs.writeFileSync(D+'/'+arm+'-wall-verdict.json',JSON.stringify(acc,null,2));console.log(arm,opt.unit,layout,verdict);}
}
