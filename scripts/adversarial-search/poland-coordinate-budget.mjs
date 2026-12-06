import assert from 'node:assert/strict';
import fs from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {fileURLToPath} from 'node:url';
import {directory} from './poland-budget-root.mjs';

export function coordinateFolder(parent,mode='coordinate'){
  assert(['coordinate','relocation'].includes(mode));
  assert(/^[0-9a-f]{64}$/.test(parent));
  return new URL('equipped-match/'+mode+'-search/'+parent+'/',directory);
}
function readAttempts(parent,query,mode='coordinate'){
  const file=new URL('attempts.sqlite',coordinateFolder(parent,mode));
  if(!fs.existsSync(file))return null;
  const db=new DatabaseSync(fileURLToPath(file),{readOnly:true,timeout:1500});
  try{
    if(!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='attempt'").get())return null;
    return query(db);
  }finally{db.close();}
}
export function deploymentCoordinateParents(root){
  return root.actions.filter(a=>a.kind==='deploy').flatMap(a=>
    a.outcomes.map(o=>({action:a.action,parent:o.child})));
}
export function incompleteRelocationDrafts(db){
  return db.prepare(`SELECT count(*) AS n FROM attempt AS a
    WHERE detail LIKE 'RELOCATION_PLACEMENT_DENOMINATOR_INVALID:%' AND NOT EXISTS (
      SELECT 1 FROM json_each(a.proposal,'$.parameters.placements') AS m
      WHERE json_extract(m.value,'$.modelId')=json_extract(a.proposal,'$.parameters.leadingModelId'))`).get().n;
}
export function coordinateBudgetStatus(parent,mode='coordinate'){
  return readAttempts(parent,db=>{
    const counts=db.prepare('SELECT count(*) AS attempted, count(task) AS accepted, count(DISTINCT task) AS [distinct] FROM attempt').get();
    return mode==='relocation'?{...counts,incompleteFormation:incompleteRelocationDrafts(db)}:counts;
  },mode)??{attempted:0,accepted:0,distinct:0,...(mode==='relocation'?{incompleteFormation:0}:{})};
}
export function coordinateTrials(parent,mode='coordinate'){
  return readAttempts(parent,db=>db.prepare('SELECT task,proposal FROM attempt WHERE task IS NOT NULL ORDER BY ordinal').all(),mode)??[];
}
export function coordinateRefusals(parent,space,mode='coordinate'){
  const samples=readAttempts(parent,db=>db.prepare(
    'SELECT binding,state,menu,domain,proposal,reason,detail FROM attempt WHERE reason IS NOT NULL ORDER BY ordinal DESC LIMIT 12'
  ).all(),mode)??[];
  return samples.map(sample=>{
    assert.equal(sample.binding,space.matchBindingHash);assert.equal(sample.state,space.stateHash);
    assert.equal(sample.menu,space.legalSpaceHash);
    const proposal=JSON.parse(sample.proposal);assert.equal(proposal.domainId,sample.domain);
    assert(mode==='coordinate'?proposal.parameters.coordinate:proposal.parameters.path?.length);
    return {domain:sample.domain,parameters:proposal.parameters,code:sample.reason,reason:sample.detail??sample.reason};
  });
}
export function coordinateSource(request){
  const r=request.receipt;
  const params=r.proposal.parameters,mode=params?.coordinate?'coordinate':params?.path?.length&&r.action.actionType==='resolve_relocation_ability'?'relocation':null;
  if(!mode)return null;
  const sample=readAttempts(r.previousJournalHash,db=>db.prepare(
    'SELECT binding,state,menu,domain,proposal FROM attempt WHERE receipt=? AND task=? ORDER BY ordinal LIMIT 1'
  ).get(r.journalHash,request.task),mode);
  if(!sample)return null;
  assert.equal(sample.binding,r.matchBindingHash);assert.equal(sample.state,r.preStateHash);
  assert.equal(sample.menu,r.legalSpaceHash);assert.equal(sample.domain,r.proposal.domainId);
  assert.deepEqual(JSON.parse(sample.proposal),r.proposal);
  return {kind:mode==='relocation'?'search_relocation':'search_coordinate',ref:'original-graph-requests/'+request.task+'.json'};
}
export function coordinateDomains(space){
  return space.parameterDomains.flatMap(d=>{
    const s=d.parameterSchema,fields=s?.required??[];
    if(s?.coordinate?.type!=='world_point_milli_inches'||fields.length!==3||
      !['activeUnitId','paymentCardInstanceIds','coordinate'].every(k=>fields.includes(k))||s.activeUnitId?.const!==d.pieceId)return [];
    const pay=s.paymentCardInstanceIds,choices=pay?.enum??(Array.isArray(pay?.const)?[pay.const]:s.paymentCardInstanceIdsByChoice?.default);
    return Array.isArray(choices)&&choices.length&&choices.every(a=>Array.isArray(a)&&a.every(c=>typeof c==='string'))?[{domain:d,choices}]:[];
  }).sort((a,b)=>a.domain.domainId.localeCompare(b.domain.domainId));
}
function radicalInverse(n,base){
  let x=0,unit=1/base;
  while(n>0){x+=n%base*unit;n=Math.floor(n/base);unit/=base;}
  return x;
}
// These points allocate search work. The native preview decides geometry, range and payment.
export function coordinateCandidate(state,domains,ordinal){
  const {domain:d,choices}=domains[ordinal%domains.length],i=Math.floor(ordinal/domains.length);
  const piece=state.pieces.find(p=>p.id===d.pieceId),board=state.board;
  assert(Number.isFinite(piece?.xInches)&&Number.isFinite(piece?.yInches));
  const goals=(board.missionMarkers??[]).filter(o=>!o.isRemoved&&Number.isFinite(o.xInches)&&Number.isFinite(o.yInches));
  const near=goals.reduce((best,o)=>!best||Math.hypot(o.xInches-piece.xInches,o.yInches-piece.yInches)<
    Math.hypot(best.xInches-piece.xInches,best.yInches-piece.yInches)?o:best,null);
  const bearing=Math.atan2((near?.yInches??board.heightInches/2)-piece.yInches,(near?.xInches??board.widthInches/2)-piece.xInches);
  const theta=bearing+(i===0?0:2*Math.PI*radicalInverse(i,2));
  const range=d.constraints?.friendlyAnchorRangeMilliInches??d.constraints?.rangeMilliInches??(d.constraints?.geometry?.rangeInches??6)*1000;
  const distance=range*(0.28+0.65*radicalInverse(i+1,3));
  const global=i%5===4;
  const x=global?board.widthInches*1000*radicalInverse(i+1,2):piece.xInches*1000+Math.cos(theta)*distance;
  const y=global?board.heightInches*1000*radicalInverse(i+1,3):piece.yInches*1000+Math.sin(theta)*distance;
  const coordinate={xMilliInches:Math.round(Math.max(0,Math.min(board.widthInches*1000,x))),yMilliInches:Math.round(Math.max(0,Math.min(board.heightInches*1000,y)))};
  const payment=i<4||i%2===0?0:Math.floor(i/2)%choices.length;
  return {domain:d,proposal:{kind:'parameterized',domainId:d.domainId,parameters:{activeUnitId:d.pieceId,paymentCardInstanceIds:choices[payment],coordinate}}};
}

export function relocationDomains(space,piece){
  return space.parameterDomains.filter(d=>{
    const schema=d.parameterSchema;
    return d.pieceId===piece&&d.actionType==='resolve_relocation_ability'&&d.effectKind==='extra_move'&&
      schema?.required?.length===3&&['leadingModelId','placements','path'].every(k=>schema.required.includes(k))&&
      Array.isArray(schema.leadingModelId?.enum)&&schema.leadingModelId.enum.length>0&&
      Array.isArray(schema.placements?.exactModelIds)&&schema.placements.exactModelIds.length>0&&schema.path?.maxDistanceMilliInches>0;
  }).sort((a,b)=>a.sourceInstanceId.localeCompare(b.sourceInstanceId)||a.domainId.localeCompare(b.domainId));
}

export function deploymentModelPoses(parameters){
  const poses=new Map(parameters.placements.map(m=>[m.modelId,m]));
  const leader=parameters.leadingModelId;
  if(!poses.has(leader))poses.set(leader,{...parameters.path.at(-1),modelId:leader});
  return poses;
}

// Reuse the model poses from this exact deployment. Search two destinations under
// one card, then a different path to the first destination. Native preview checks every proposal.
export function relocationCandidate(prior,domains,ordinal){
  assert.equal(prior.action.actionType,'deploy');
  assert(Number.isSafeInteger(ordinal)&&ordinal>=0);
  const group=Math.floor(ordinal/3),domain=domains[group%domains.length],round=Math.floor(group/domains.length);
  const src=prior.proposal.parameters,schema=domain.parameterSchema;
  const poses=deploymentModelPoses(src);
  assert.deepEqual([...poses.keys()].sort(),schema.placements.exactModelIds.slice().sort());
  const leader=schema.leadingModelId.enum[round%schema.leadingModelId.enum.length];
  const lead=poses.get(leader),limit=schema.path.maxDistanceMilliInches;
  const origin={xMilliInches:lead.xMilliInches,yMilliInches:lead.yMilliInches,elevation:lead.elevation,supportTerrainIds:lead.supportTerrainIds};
  const cycle=Math.floor(round/schema.leadingModelId.enum.length),variation=ordinal%3;
  const index=cycle*2+(variation===1?2:1),angle=2*Math.PI*radicalInverse(index,3);
  const radius=cycle%3===1?limit:limit*Math.sqrt(radicalInverse(index,2))*(cycle===0?.8:1);
  const dx=Math.round(radius*Math.cos(angle)),dy=Math.round(radius*Math.sin(angle));
  const shift=(pose,x,y)=>({...pose,xMilliInches:pose.xMilliInches+x,yMilliInches:pose.yMilliInches+y});
  const followers=schema.placements.exactModelIds.filter(id=>id!==leader);
  const adjustMember=variation===2&&cycle%3===2&&followers.length>0;
  const path=[origin];
  if(variation===2&&!adjustMember&&schema.path.maxPoints>=3){
    const bend=Math.min(.25,Math.sqrt(Math.max(0,(limit/radius)**2-1))/2);
    path.push(shift(origin,Math.round(dx/2-dy*bend),Math.round(dy/2+dx*bend)));
  }
  path.push(shift(origin,dx,dy));
  // The relocation contract includes the leader in placements as well as in the path.
  const varied=adjustMember?followers[Math.floor(cycle/3)%followers.length]:null;
  const extra=adjustMember?Math.min(500,Math.max(0,limit-radius)*.5):0;
  const placements=schema.placements.exactModelIds.slice().sort((a,b)=>a.localeCompare(b)).map(id=>
    id===varied?shift(poses.get(id),dx-Math.round(extra*Math.sin(angle)),dy+Math.round(extra*Math.cos(angle))):shift(poses.get(id),dx,dy));
  return {domain,proposal:{kind:'parameterized',domainId:domain.domainId,parameters:{leadingModelId:leader,path,placements,elevationTransitions:[]}}};
}
