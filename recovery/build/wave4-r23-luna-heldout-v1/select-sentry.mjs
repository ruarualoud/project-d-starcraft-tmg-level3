import fs from 'node:fs/promises';import path from 'node:path';import {gunzipSync} from 'node:zlib';
import{checkEndpointCover as cover}from'../wave4-r23-deployment-reachability-20261204/endpoint-cover.mjs';
const rt=path.resolve(import.meta.dirname,'../wave4-L-ledger-audit-kY47nl/post-reboot-r15/single-resend/runtime');
const api=await import(path.join(rt,'packages/product-composition/official-selected-roster-spatial-action-runtime-v1.mjs'));const d=import.meta.dirname;
const state=JSON.parse(gunzipSync(await fs.readFile(path.join(d,'state/Gate-state.gz'))));
const domain=api.enumerateOfficialSelectedRosterSpatialActionsV1(state,{sideKey:'player2'}).parameterDomains.find(q=>q.actionType==='deploy'&&q.pieceId==='sentry');
const historic=JSON.parse(await fs.readFile(path.resolve(d,'../wave4-r23-deployment-reachability-20261204/B-window-witness.json')));
for(const [x,y] of [[20100,31600],[20100,31500],[20075,31465],[20050,31451]]){
 const allowed=historic.coverage.every(({occupancy:g})=>cover({start:{x:g.start.x-200,y:g.start.y+350},target:g.target,blocker:{x,y},budget:8000,engagementRadius:g.expandedEngagement-3,overlapRadius:g.shrunkOverlap+2}).excluded);
 if(!allowed)continue;
 const params=structuredClone(historic.params);Object.assign(params.placements[0],{xMilliInches:x,yMilliInches:y});
 try{if(!api.instantiateOfficialSelectedRosterSpatialActionV1(state,domain,params).action)continue;}catch(e){console.log('native deployment rejected',x,y,e.message);continue;}
 const witness={ref:'B',unit:'sentry',params,attacker:historic.attacker};await fs.writeFile(path.join(d,'selected-sentry.json'),JSON.stringify(witness));await fs.writeFile(path.join(d,'Gate/B-witness.json'),JSON.stringify(witness));
 console.log('legal second setup',x,y);break;
}
