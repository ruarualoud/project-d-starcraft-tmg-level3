import fs from 'node:fs/promises';import path from 'node:path';import {gunzipSync} from 'node:zlib';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import {assertSameStrategy} from '../wave4-r23-three-model-20261204/same-strategy.mjs';
import {hashStarcraftTmgContract as hash} from '../wave4-offline-resume-20261204/planner-checkpoint/packages/authoritative-engine/referee-crypto-v1.mjs';
import {normalizeAuthorityState} from '../wave4-L-ledger-audit-kY47nl/post-reboot-r15/single-resend/runtime/packages/authoritative-engine/transition-v1.mjs';
const d=import.meta.dirname, old=path.resolve(d,'../wave4-r23-three-model-20261204'),formal=path.resolve(d,'../wave4-offline-resume-20261204/planner-checkpoint');
const json=async p=>JSON.parse(await fs.readFile(p)),zip=async p=>JSON.parse(gunzipSync(await fs.readFile(p)));
const setups=await Promise.all(['Gate','Far'].map(t=>zip(path.join(d,'state',t+'-complete-input.gz'))));
assertSameStrategy(...setups);
const native=await Promise.all(['Gate','Far'].map(t=>zip(path.join(d,'state',t+'-state.gz'))));
const position=p=>p.models.map(m=>[m.id,m.isOnField,m.isDestroyed,Math.round(m.xInches*1000),Math.round(m.yInches*1000)]);
const delta=await json(path.join(d,'selected-offsets.json'));
for(const piece of native[0].pieces){
 const theirs=native[1].pieces.find(x=>x.id===piece.id);const positions=position(piece),other=position(theirs);
 if(piece.id!=='player1-exact-repair-3')assert.deepEqual(positions,other);
 else {assert.equal(positions.length,12);for(let i=0;i<positions.length;i++){
  assert.deepEqual(positions[i].slice(0,3),other[i].slice(0,3));
  assert.equal(other[i][3]-positions[i][3],delta.Far[0]-delta.Gate[0]);assert.equal(other[i][4]-positions[i][4],delta.Far[1]-delta.Gate[1]);
 }}
}
const oldAuthority=await json(path.join(old,'qualified.public.json'));const known=new Set([oldAuthority.originalStateHash,oldAuthority.farStateHash,'80764403bf4a685fa95abef78ade70a2dd9aa545b1f6c7a4cd7e76d60d32a7b8']);
const oldNear=await zip(path.resolve(d,'../wave4-r23-raptor-intervention-20261204/state/Near-complete-input.gz'));known.add(oldNear.input.spatialObservation.stateHash);
const cells={},boards={};let params;
for(const [i,tag] of ['Gate','Far'].entries()){
 const set=setups[i];const status=await json(path.join(d,tag+'-luna','preflight','checked.json'));const {probe}=await json(path.join(d,tag,'proof.public.json'));
 const {evidenceRef,...body}=probe;assert.equal(hash(body),evidenceRef);
 assert.equal(hash(normalizeAuthorityState(native[i],23)),status.board);assert(!known.has(status.board));known.add(status.board);
 const baseline=await json(path.resolve(d,'../wave4-r23-luna-deployment-tradeoff-v1',tag+'-luna/preflight/checked.json'));
 for(const key of ['board','history','profileHash','sourcePlanHash','placementParametersHash','placements','observation','opening'])assert.deepEqual(status[key],baseline[key],key);
 assert.notEqual(status.seatPayloadHash,baseline.seatPayloadHash);
 boards[tag]=status.board;cells[tag+'-luna']=status.seatPayloadHash;
 assert.equal(probe.authority.stateHash,status.board);assert.equal(probe.roll,3);assert.equal(probe.distanceBudgetMilliInches,8000);
 for(const o of probe.outcomes){
   const cert=await json(path.join(d,tag,o.ref+'-assault-proof.json'));assert.equal(hash(cert),o.certificateHash);assert.equal(cert.authority,status.board);assert.equal(cert.actionHash,o.actionHash);
   assert.equal(o.status,(tag==='Gate'&&o.ref==='A')?'reachable':'unreachable');
   if(o.status==='reachable'){assert.equal(cert.parameters.placements.length+1,12);assert.match(cert.chargeResolutionHash,/^[a-f0-9]{64}$/);assert.notEqual(cert.chargeResolutionHash,cert.actionHash);}
   else assert.equal(new Set(cert.certificates.map(l=>l.leader)).size,12);
 }
 const p=set.rows.map(row=>set.receipts.find(q=>q.queryReceiptHash===row.receiptHash).result.canonicalParameters);
 if(params)assert.deepEqual(params,p);else params=p;
}
const prior=await zip(path.resolve(d,'../wave4-r23-deployment-reachability-20261204/state/Gate-complete-input.gz'));
const oldSentry=prior.receipts.find(q=>q.queryReceiptHash===prior.rows.find(r=>r.unitId==='sentry').receiptHash).result.canonicalParameters;
assert.notDeepEqual(oldSentry.placements,params[1].placements);
const product={};for(const name of Object.keys(oldAuthority.product).concat(['packages/online-agent-session/referee-deployment-facts-v4.mjs','packages/online-agent-session/deployment-pair-submission-v2.mjs'])){
 product[name]=createHash('sha256').update(await fs.readFile(path.join(formal,name))).digest('hex');
}
const criteria=await json(path.join(d,'criteria.json'));assert.equal(criteria.authorizedCalls,2);
const result={ok:true,cells,boards,product,criteriaHash:hash(criteria),deltaRaptorMilliInches:[delta.Far[0]-delta.Gate[0],delta.Far[1]-delta.Gate[1]],sameOtherModelPositions:true,sameOwnExactParameters:true,oldSentryFollowerChanged:true,samePlanMemoryAndInputHistory:true,maxCalls:2};
await fs.writeFile(path.join(d,'qualified.public.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'});console.log('Both new boards qualified');
