import {checkpoint,journal} from './history.mjs';import fs from 'node:fs';import path from 'node:path';import {gunzipSync} from 'node:zlib';
export const rt="/Users/rualoud/Downloads/codex_project/project-d/build/wave4-L-ledger-audit-kY47nl/post-reboot-r15/single-resend/runtime",D=import.meta.dirname,p1='player1-exact-repair-3',A='player2-exact-repair-1',B='sentry';
const {enumerateOfficialSelectedRosterSpatialActionsV1:enumerate,instantiateOfficialSelectedRosterSpatialActionV1:instantiate}=await import(rt+'/packages/product-composition/official-selected-roster-spatial-action-runtime-v1.mjs');
export const records=journal().map(x=>x.payload?.receipt).filter(Boolean),cp20=checkpoint(20),r21=records.find(r=>r.postStateRevision===21),params=r21.proposal.parameters;
export const domain=enumerate(cp20.state,{sideKey:'player1'}).parameterDomains.find(d=>d.pieceId===p1 && d.actionType==='deploy');
export function deployParams(dx,dy){let p=structuredClone(params);p.entryAlongEdgeMilliInches+=dx;for(const m of [...p.path,...p.placements]){m.xMilliInches+=dx;m.yMilliInches+=dy;}return p;}
export function validate(dx,dy){return instantiate(cp20.state,domain,deployParams(dx,dy));}
if(process.argv[1]===import.meta.filename)console.log('domain',domain?.constraints?.entrySegments,domain?.constraints?.maxDistanceMilliInches,Object.keys(validate(0,0)));
