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
 console.log('deploy legal',opt.unit);if(!cd){console.log('no charge',opt.unit,decl.candidates.filter(d=>d.pieceId===p1).map(d=>d.disabledReason));continue;}
 const r=routes[0],model=r.leader,tar=r.target,tm=r.targetModel;console.log(arm,opt.unit,'max',cd.constraints.speedInches,cd.constraints.chargeDistanceModifier,'target',cd.constraints.eligibleTargetModelIdsByUnitId[tar]);
 const charge=melee.instantiateOfficialSelectedRosterMeleeActionV1(state,cd,{leadingModelId:model,targets:[{unitId:tar,modelId:tm}]}).action;
 const pending=melee.applyOfficialSelectedRosterMeleeActionV1(state,charge,{postRevision:25,chanceReveals:Array(charge.chance.count).fill(r.roll)}).state;
 const rd=melee.enumerateOfficialSelectedRosterMeleeActionsV1(pending,{sideKey:'player1'}).parameterDomains.find(d=>d.actionType==='resolve_charge');assert(rd);
 const group=rap.models.filter(m=>m.id!==model);const h=rd.constraints.coherencyRangeMilliInches,errors={};console.log('resolution',rd.constraints.maxDistanceMilliInches,'coherency',h);
 const other=state.pieces.filter(p=>p.id!==p1).flatMap(p=>(p.models||[]).filter(m=>m.xInches!=null&&m.yInches!=null&&m.isOnField===true&&!m.isDestroyed).map(m=>({u:p.id,side:p.sideKey,x:m.xInches*1000,y:m.yInches*1000,r:m.baseWidthInches*500})));
 const hit=new Set();const sampleRoutes=routes.filter(v=>v.leader===model&&v.target===tar&&v.roll===r.roll).filter(v=>{const k=v.X+','+v.Y;if(hit.has(k))return false;hit.add(k);return true;});
 for(const v of sampleRoutes.slice(0,3)){let counter=0;for(let deg=0;deg<180;deg+=10){const spots=[];
  for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){if(!i&&!j)continue;const x=1263*(i+j/2),y=1263*j*Math.sqrt(3)/2,dr=Math.hypot(x,y);if(dr>h+630)continue;
    const rad=deg*Math.PI/180,X=Math.round(v.X+x*Math.cos(rad)-y*Math.sin(rad)),Y=Math.round(v.Y+x*Math.sin(rad)+y*Math.cos(rad));
    if(Y>35370||Y<630||other.some(m=>Math.hypot(X-m.x,Y-m.y)<m.r+630+(m.side==='player2'&&m.u!==tar?1000:0)))continue;spots.push({xMilliInches:X,yMilliInches:Y,elevation:'ground',supportTerrainIds:[],rotationDegrees:0,dr});}
  if(spots.length<group.length)continue;spots.sort((a,b)=>a.dr-b.dr);const params={outcome:'success',path:[{xMilliInches:v.X,yMilliInches:v.Y,elevation:'ground',supportTerrainIds:[],rotationDegrees:0}],placements:group.map((m,i)=>{const {dr,...p}=spots[i];return {modelId:m.id,...p}})};
  try{const ok=melee.instantiateOfficialSelectedRosterMeleeActionV1(pending,rd,params);acc.push({row:opt.unit,route:v,params,ok:true});console.log('complete witness',opt.unit,model,v.X,v.Y);fs.writeFileSync(D+'/'+arm+'-route.private.json',JSON.stringify(acc.at(-1)));break;}catch(e){let code=e.message.split(':')[0];errors[code]=(errors[code]??0)+1;counter++;if(counter===1)console.log('native reject',opt.unit,v.X,v.Y,e.message.slice(0,180));if(/UNDECLARED_ENEMY_ENGAGEMENT|DISTANCE|PATH.*(COLLISION|CLEARANCE)|TERRAIN|CLOSEST_POSITION/.test(code))break;}
 }if(acc.some(x=>x.row===opt.unit))break;}
 console.log('errors',opt.unit,errors);
 acc.push({row:opt.unit,eligible:true,errors,legalDeployment:true,routeCount:sampleRoutes.length});
}fs.writeFileSync(D+'/'+arm+'-geometry.json',JSON.stringify(acc,null,2));
