import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';
import {checkEndpointCover} from '../wave4-r23-deployment-reachability-20261204/endpoint-cover.mjs';
const old=new URL('../wave4-r23-deployment-reachability-20261204/',import.meta.url);
const options=JSON.parse(await fs.readFile(new URL('open-candidates.json',old)));
const historical=JSON.parse(await fs.readFile(new URL('A-window-witness.json',old)));
export async function evaluate(c,tag,row,s,witness){
 const melee=await c.local('packages/product-composition/official-selected-roster-melee-action-runtime-v1.mjs');
 const {evaluateOfficialChargeRoundLeadingPathCoverV1:nativeCover}=await c.local('packages/rule-atoms/official-charge-round-path-infeasibility-proof-v1.mjs');
 const attacker=s.pieces.find(p=>p.id===historical.attacker),unit=s.pieces.find(p=>p.id===historical.target),target=unit.models.find(m=>m.id===historical.targetModel);
 assert.equal(unit.currentModels,1);assert(target?.isOnField&&!target.isDestroyed);assert.equal(s.phase,'assault');assert.equal(s.activeSideKey,'player1');
 const models=attacker.models.filter(m=>m.isOnField&&!m.isDestroyed);assert.equal(models.length,12);
 const dom=melee.enumerateOfficialSelectedRosterMeleeActionsV1(s,{sideKey:'player1'}).parameterDomains.find(d=>d.actionType==='charge'&&d.pieceId===attacker.id);
 assert(dom);assert.equal(dom.constraints.speedInches+dom.constraints.chargeDistanceModifier+3,8);
 const roll=id=>{
  const dec=melee.instantiateOfficialSelectedRosterMeleeActionV1(s,dom,{leadingModelId:id,targets:[{unitId:unit.id,modelId:target.id}]}).action;
  const pending=melee.applyOfficialSelectedRosterMeleeActionV1(s,dec,{postRevision:29,chanceReveals:Array(dec.chance.count).fill(3)}).state;
  assert.equal(pending.pendingAction.maxDistanceMilliInches,8000);return pending;
 };
 if(tag==='Gate' && row.ref==='A'){
  const failures=[];const fresh=JSON.parse(await fs.readFile(new URL('open-candidates.json',import.meta.url),'utf8').catch(e=>{if(e.code!=='ENOENT')throw e;return '[]';}));
  const examples=[{leader:historical.leader,params:historical.chargeParams},...fresh,...options];
  const cache=new Map();
  for(const test of examples){
   if(!cache.has(test.leader)){const pending=roll(test.leader);const resolve=melee.enumerateOfficialSelectedRosterMeleeActionsV1(pending,{sideKey:'player1'}).parameterDomains.find(d=>d.actionType==='resolve_charge');cache.set(test.leader,{pending,resolve});}
   const {pending,resolve}=cache.get(test.leader);
   try {
    const res=melee.instantiateOfficialSelectedRosterMeleeActionV1(pending,resolve,test.params);
    const after=melee.applyOfficialSelectedRosterMeleeActionV1(pending,res.action,{postRevision:30}).state;
    const physical=after.pieces.find(p=>p.id===attacker.id);
    const finalPositions=[{modelId:test.leader,...test.params.path.at(-1)},...test.params.placements];
    assert.equal(new Set(finalPositions.map(p=>p.modelId)).size,12);
    for(const q of finalPositions){const m=physical.models.find(x=>x.id===q.modelId);assert.equal(Math.round(m.xInches*1000),q.xMilliInches);assert.equal(Math.round(m.yInches*1000),q.yMilliInches);}
    return {status:'reachable',completeFormationApplied:true,modelsPlaced:12,proof:{leader:test.leader,parameters:test.params,chargeResolutionHash:c.hash(res.action),afterHash:c.hash(after)}};
   }catch(e){failures.push(e.message.slice(0,110));if(failures.length===1)console.log('trying alternate full charge',e.message.slice(0,125));}
  }
  throw Error('Full positive witness not yet verified: '+[...new Set(failures)].join(','));
 }
 const certificates=[];const blocker=s.pieces.find(x=>x.id===row.unitId).models.find(m=>m.id===witness.params.placements[0].modelId);
 const center=m=>({x:Math.round(m.xInches*1000),y:Math.round(m.yInches*1000)});
 for(const m of models){
  const start=center(m),goal=center(target),engagement=1000+Math.round((m.baseWidthInches+target.baseWidthInches)*500);
  const lower=Math.floor(Math.hypot(start.x-goal.x,start.y-goal.y)-engagement)-3;
  const budget=8000;const test={leader:m.id,lowerBoundMilliInches:lower,budgetMilliInches:budget};
  if(lower>budget){certificates.push({...test,basis:'distance'});continue;}
  const cover=checkEndpointCover({start,target:goal,blocker:center(blocker),budget,engagementRadius:engagement,overlapRadius:Math.round((m.baseWidthInches+blocker.baseWidthInches)*500)});
  assert(cover.excluded);const pending=roll(m.id);const native=nativeCover(pending,pending.pendingAction);assert(native.allIntegerEndpointsExcluded,JSON.stringify(native).slice(0,130));
  certificates.push({...test,basis:'blocked',cover,native});
 }
 assert.equal(certificates.length,12);
 if(tag==='Far')assert(certificates.every(t=>t.basis==='distance'));else assert(certificates.some(t=>t.basis==='blocked'));
 return {status:'unreachable',possibleLeaders:12,excludedLeaders:12,completeTargetEndpointCover:true,proof:{certificates}};
}
export async function qualify(c,tag){
 const setup=await c.unpack(path.join(c.D,'state',tag+'-complete-input.gz'));const proofDir=path.join(c.D,tag);const outcomes=[];
 for(const row of setup.rows){
  const witness=await c.load(path.join(proofDir,row.ref+'-witness.json'));const s=await c.unpack(path.join(proofDir,'state','Gate-'+row.ref+'-assault.gz'));
  const u=s.pieces.find(x=>x.id===row.unitId);
  for(const t of [{modelId:witness.params.leadingModelId,...witness.params.path.at(-1)},...witness.params.placements]){
   const m=u.models.find(z=>z.id===t.modelId);assert.equal(Math.round(m.xInches*1000),t.xMilliInches);assert.equal(Math.round(m.yInches*1000),t.yMilliInches);
  }
  const q=setup.receipts.find(r=>r.queryReceiptHash===row.receiptHash);assert.equal(q.result.actionHash,row.actionHash);assert.deepEqual(q.result.canonicalParameters,witness.params);
  const {proof,...result}=await evaluate(c,tag,row,s,witness);
  const certificate={authority:setup.input.spatialActionSpace.authority.stateHash,assaultStateHash:c.hash(s),actionHash:row.actionHash,...proof};
  await fs.writeFile(path.join(proofDir,row.ref+'-assault-proof.json'),JSON.stringify(certificate,null,2));
  outcomes.push({ref:row.ref,unitId:row.unitId,actionHash:row.actionHash,...result,certificateHash:c.hash(certificate)});console.log('qualified',tag,row.ref,result.status);
 }
 const base=(await c.load(path.resolve(c.D,'../wave4-r23-deployment-reachability-20261204/qualified-current.public.json'))).probe;
 const {evidenceRef,...body}=base;
 body.authority=Object.fromEntries(Object.keys(body.authority).map(k=>[k,setup.input.spatialActionSpace.authority[k]]));body.outcomes=outcomes;
 const enclosed={qualified:true,tag,probe:{...body,evidenceRef:c.hash(body)}};
 await fs.writeFile(path.join(proofDir,'proof.public.json'),JSON.stringify(enclosed,null,2));
}
