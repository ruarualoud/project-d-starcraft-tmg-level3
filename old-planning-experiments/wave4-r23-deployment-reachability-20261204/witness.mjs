import fs from 'node:fs';
import {checkEndpointCover} from './endpoint-cover.mjs';
import path from 'node:path';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
const D=import.meta.dirname,old=path.resolve(D,'../wave4-r23-raptor-intervention-20261204'),rt="/Users/rualoud/Downloads/codex_project/project-d/build/wave4-L-ledger-audit-kY47nl/post-reboot-r15/single-resend/runtime";
const un=p=>JSON.parse(gunzipSync(fs.readFileSync(p))),save=(n,x)=>fs.writeFileSync(path.join(D,n),JSON.stringify(x,null,2),{mode:0o600});
const load=p=>import(path.join(rt,p));const spatial=await load('packages/product-composition/official-selected-roster-spatial-action-runtime-v1.mjs'),melee=await load('packages/product-composition/official-selected-roster-melee-action-runtime-v1.mjs'),ability=await load('packages/product-composition/official-selected-roster-ability-runtime-v1.mjs');
const {applyOfficialPhaseInitiativeV1:initiative}=await load('packages/rule-atoms/official-phase-initiative-executor-v1.mjs');
const {hashStarcraftTmgContract:hash}=await load('packages/authoritative-engine/referee-crypto-v1.mjs');
const {evaluateOfficialChargeRoundLeadingPathCoverV1:cover}=await load('packages/rule-atoms/official-charge-round-path-infeasibility-proof-v1.mjs');
const state=un(D+'/state/Gate-envelope-state.gz'),ends=un(old+'/state/endpoints.gz'),side=process.argv[2],index=side==='A'?0:1,opt=ends[index];
const domains=spatial.enumerateOfficialSelectedRosterSpatialActionsV1(state,{sideKey:'player2'}).parameterDomains,domain=domains.find(d=>d.actionType==='deploy'&&d.pieceId===opt.unit);
const aparams=opt.params;
if(side==='B'){Object.assign(aparams.placements[0],{xMilliInches:20050,yMilliInches:31450});}
const z=spatial.instantiateOfficialSelectedRosterSpatialActionV1(state,domain,aparams);console.log(side,'native deploy accepted');const dep=spatial.applyOfficialSelectedRosterSpatialActionV1(state,z.action,{postRevision:24});
const finished=structuredClone(dep.state);ability.finishOfficialSelectedRosterActivationV1(finished,finished.pieces.find(p=>p.id===opt.unit),'movement');
const phase={...finished,phase:'assault',activeSideKey:finished.firstPlayerSideKey,pendingAction:null,currentActivation:null};
const actual=process.argv.includes('--actual-window');
const live=actual?un(D+'/state/Gate-'+side+'-assault.gz'):initiative(phase,{actionType:'choose_first_actor',phase:'assault',sideKey:phase.firstPlayerSideKey,chosenFirstActorSideKey:'player1'}).state;
const rap=live.pieces.find(p=>p.id==='player1-exact-repair-3'),tar=live.pieces.find(p=>p.id==='player2-exact-repair-5'),tm=tar.models[0];assert.equal(tar.currentModels,1);
const out={side,actualAssaultWindow:actual,chargeDeclarationRevision:actual?29:25,chargeResolutionRevision:actual?30:26,assaultStateHash:hash(live),unit:opt.unit,params:aparams,stateHash:hash(state),unitCount:rap.currentModels,target:tar.id,targetModel:tm.id,attacker:rap.id,roll:3,phase:'assault',assumption:'P1 acts first, all others hold their movement, D6 fixed to 3',deploymentDomainId:domain.domainId,deploymentHash:hash(z.action),complete:false};
const d=melee.enumerateOfficialSelectedRosterMeleeActionsV1(live,{sideKey:'player1'}).parameterDomains.find(d=>d.actionType==='charge'&&d.pieceId===rap.id);
const max=1000*(3+d.constraints.speedInches+d.constraints.chargeDistanceModifier);assert.equal(max,8000);out.distanceBudgetMilliInches=max;
const rolled=async m=>{const dec=melee.instantiateOfficialSelectedRosterMeleeActionV1(live,d,{leadingModelId:m.id,targets:[{unitId:tar.id,modelId:tm.id}]}).action;
 const ps=melee.applyOfficialSelectedRosterMeleeActionV1(live,dec,{postRevision:actual?29:25,chanceReveals:Array(dec.chance.count).fill(3)}).state;assert.equal(ps.pendingAction.maxDistanceMilliInches,max);return ps;};
if(side==='A'){const options=JSON.parse(fs.readFileSync(D+'/open-candidates.json'));let pending,resolve,last;for(const o of options){
 if(last!==o.leader){pending=await rolled(rap.models.find(m=>m.id===o.leader));resolve=melee.enumerateOfficialSelectedRosterMeleeActionsV1(pending,{sideKey:'player1'}).parameterDomains.find(d=>d.actionType==='resolve_charge');last=o.leader;}
 try{const success=melee.instantiateOfficialSelectedRosterMeleeActionV1(pending,resolve,o.params);const result=melee.applyOfficialSelectedRosterMeleeActionV1(pending,success.action,{postRevision:actual?30:26});const after=result.state.pieces.find(p=>p.id===rap.id);for(const p of [{modelId:o.leader,...o.params.path[0]},...o.params.placements]){const m=after.models.find(m=>m.id===p.modelId);assert.equal(Math.round(m.xInches*1000),p.xMilliInches);assert.equal(Math.round(m.yInches*1000),p.yMilliInches);}
 out.complete=true;out.status='reachable';out.leader=last;out.witnessHash=hash(success.action);out.finalStateHash=hash(result.state);out.chargeParams=o.params;break;
 }catch(e){console.log('rejected sample',o.X,o.Y,e.message.slice(0,150));}}
}else{const certificates=[];const blocker=live.pieces.find(p=>p.id===opt.unit).models.find(m=>m.id===aparams.placements[0].modelId);
const center=m=>({x:Math.round(m.xInches*1000),y:Math.round(m.yInches*1000)});
for(const m of rap.models.filter(m=>m.isOnField&&!m.isDestroyed)){
 const dx=(m.xInches-tm.xInches)*1000,dy=(m.yInches-tm.yInches)*1000;
 const required=Math.hypot(dx,dy)-(m.baseWidthInches+tm.baseWidthInches)*500-1000;
 const occupancy=checkEndpointCover({start:center(m),target:center(tm),blocker:center(blocker),budget:max,engagementRadius:1000+Math.round((m.baseWidthInches+tm.baseWidthInches)*500),overlapRadius:Math.round((m.baseWidthInches+blocker.baseWidthInches)*500)});
 if(required>max+4){certificates.push({leader:m.id,reason:'distance_shortfall',minimumMoveMilliInches:Math.floor(required-2),occupancy});continue;}
 const ps=await rolled(m);const cert=cover(ps,ps.pendingAction);console.log('native cover',m.id,cert.allIntegerEndpointsExcluded,cert.reason,cert.examinedCells);
 certificates.push({leader:m.id,reason:cert.allIntegerEndpointsExcluded?'complete_endpoint_cover':'unknown',certificate:cert,occupancy});
 }
 assert.equal(certificates.length,12);out.coverage=certificates;out.complete=certificates.every(c=>c.reason!=='unknown' && c.occupancy.excluded);out.status=out.complete?'unreachable':'unknown';out.witnessHash=hash(certificates);}
save(side+(actual?'-window-witness.json':'-witness.json'),out);console.log(side,out.complete,out.status);
