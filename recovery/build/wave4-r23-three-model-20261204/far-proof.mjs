import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {gzipSync} from 'node:zlib';
import {run as openAssault} from '../wave4-r23-deployment-reachability-20261204/probe-8.mjs';
import {assertSameStrategy} from './same-strategy.mjs';
export async function run(c) {
 const prior=path.resolve(c.D,'../wave4-r23-raptor-intervention-20261204');
 const gate=path.resolve(c.D,'../wave4-r23-deployment-reachability-20261204');
 const old=await c.unpack(path.join(prior,'state/Far-complete-input.gz'));
 const baseline=await c.unpack(path.join(gate,'state/Gate-complete-input.gz'));
 const raw=await c.unpack(path.join(prior,'state/Far-state.gz'));
 const near=await c.unpack(path.join(gate,'state/Gate-state.gz'));
 const far=c.engine.createEnvelope({...c.env,state:raw});
 assert.equal(far.stateHash,old.input.spatialActionSpace.authority.stateHash);
 const rap='player1-exact-repair-3',target='player2-exact-repair-5';
 function positions(piece){return piece.models.map(({id,xInches,yInches,isOnField,isDestroyed})=>({id,xInches,yInches,isOnField,isDestroyed}));}
 for(const piece of near.pieces) {
   const other=raw.pieces.find(x=>x.id===piece.id);
   if(piece.id!==rap){assert.deepEqual(positions(piece),positions(other));continue;}
   for(const m of piece.models){const n=other.models.find(x=>x.id===m.id);assert.equal(Math.round((n.xInches-m.xInches)*1000),200);assert.equal(Math.round((n.yInches-m.yInches)*1000),500);}
 }
 assertSameStrategy(baseline,old);console.log('same plan and memory verified; deriving both native formations');
 const input=old.input;const roomStore={loadRoom:async()=>({...c.isolated,envelope:far})};
 const scene=c.createScene({seatKey:'player2',rulesRuntime:c.bound,roomStore});
 const {createStarcraftTmgSpatialActionQueryRuntimeV1:createQ}=await c.local('packages/online-agent-session/spatial-action-query-runtime-v1.mjs');
 const query=createQ({seatKey:'player2',rulesRuntime:c.bound,rulesQuery:scene.rulesQueryAdapter.query,assertCurrentAuthority:scene.rulesQueryAdapter.assertCurrentAuthority,rulesQueryBatch:scene.rulesQueryAdapter.queryBatch});
 const receipts=old.receipts.filter(r=>r.schemaVersion.endsWith('.strategy-skill-query') || r.queryKind==='space.solve_formation' && r.result?.pieceId==='player2-exact-repair-1' && r.status==='exact');
 assert.deepEqual(receipts.map(r=>r.queryKind??'strategy'),baseline.receipts.slice(0,3).map(r=>r.queryKind??'strategy'));
 const rows=[];
 for(const row of baseline.rows){
  const dom=input.spatialActionSpace.parameterDomains.find(d=>d.pieceId===row.unitId&&d.actionType==='deploy');
  const original=baseline.receipts.find(r=>r.queryReceiptHash===row.receiptHash);const parameters=original.result.canonicalParameters;
  const args={domainId:dom.domainId,parameters};const receipt=await query.query({...input,request:{requestId:'paired-far-'+row.ref,queryKind:'instantiate_parameterized_action',arguments:args}});
  assert.equal(receipt.status,'exact',receipt.reason);assert.deepEqual(receipt.result.canonicalParameters,parameters);assert(receipt.result.completeFormationPlacementChecked);
  const preview=c.engine.preview({envelope:far,seatAuthority:c.grant('player2'),proposal:{kind:'parameterized',...args}});assert(preview.ok,preview.reason);
  rows.push({ref:row.ref,status:'checked',unitId:row.unitId,candidateId:dom.domainId,receiptHash:receipt.queryReceiptHash,actionHash:receipt.result.actionHash,previewId:preview.preview.previewId});receipts.push(receipt);
  await fs.writeFile(path.join(c.D,row.ref+'-witness.json'),JSON.stringify({unit:row.unitId,params:parameters,attacker:rap}));
 }
 await fs.writeFile(path.join(c.D,'state/Far-complete-input.gz'),gzipSync(JSON.stringify({input,rows,receipts,historyHash:old.historyHash})),{mode:0o600});
 await openAssault({...c,arms:{Gate:{state:raw}}});
 const probe=(await c.load(path.join(gate,'qualified-current.public.json'))).probe;
 const {evidenceRef,...body}=probe;
 body.authority=Object.fromEntries(Object.keys(body.authority).map(k=>[k,input.spatialActionSpace.authority[k]]));
 const melee=await c.local('packages/product-composition/official-selected-roster-melee-action-runtime-v1.mjs');
 const outcomes=[];
 const certs=[];
 for(const row of rows){
  const s=await c.unpack(path.join(c.D,'state/Gate-'+row.ref+'-assault.gz'));
  assert.equal(body.attacker,rap);assert.equal(body.target,target);assert.equal(body.roll,3);
  const attacker=s.pieces.find(p=>p.id===rap);
  const victim=s.pieces.find(p=>p.id===target).models.find(m=>m.id===body.targetModel);
  assert(victim?.isOnField && !victim.isDestroyed);
  const dom=melee.enumerateOfficialSelectedRosterMeleeActionsV1(s,{sideKey:'player1'}).parameterDomains.find(d=>d.pieceId===rap&&d.actionType==='charge');
  assert(dom);assert.equal(dom.constraints.speedInches+dom.constraints.chargeDistanceModifier+3,8);
  const proof=[];
  for(const leader of attacker.models.filter(m=>m.isOnField&&!m.isDestroyed)){
   const declared=melee.instantiateOfficialSelectedRosterMeleeActionV1(s,dom,{leadingModelId:leader.id,targets:[{unitId:target,modelId:victim.id}]}).action;
   const rolled=melee.applyOfficialSelectedRosterMeleeActionV1(s,declared,{postRevision:29,chanceReveals:Array(declared.chance.count).fill(3)});
   assert.equal(rolled.state.pendingAction.maxDistanceMilliInches,8000);
   const dist=Math.hypot(leader.xInches-victim.xInches,leader.yInches-victim.yInches);
   const lower=Math.floor((dist-(leader.baseWidthInches+victim.baseWidthInches)/2-1)*1000)-2;
   assert(lower>8000);proof.push({leader:leader.id,conservativeLowerBoundMilliInches:lower,budgetMilliInches:8000});
  }
  assert.equal(proof.length,12);certs.push({deployment:row.unitId,proof,assaultStateHash:c.hash(s)});
  outcomes.push({ref:row.ref,unitId:row.unitId,actionHash:row.actionHash,status:'unreachable',certificateHash:c.hash(proof),possibleLeaders:12,excludedLeaders:12,completeTargetEndpointCover:true});
 }
 body.outcomes=outcomes;
 await fs.writeFile(path.join(c.D,'far-proof.public.json'),JSON.stringify({qualified:true,board:far.stateHash,deltaRaptorMilliInches:[200,500],otherModelPositionsUnchanged:true,samePlanAndInputJournal:true,certs,probe:{...body,evidenceRef:c.hash(body)}},null,2));
 console.log('far verified',far.stateHash,certs.map(c=>Math.min(...c.proof.map(v=>v.conservativeLowerBoundMilliInches))));
}
