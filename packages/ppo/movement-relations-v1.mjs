import assert from 'node:assert/strict';
import {createOfficialPhysicalFootprintV1, evaluateOfficialPhysicalFootprintRelationV1}
  from '../rule-atoms/official-model-base-geometry-rules-kernel-v1.mjs';

export const MOVEMENT_CANDIDATES = 'v31_native_spatial_candidates_v6';
export const MOVEMENT_RECORD_VERSION = 'starcraft_seat_movement_relations_v1';

function center(position) {
  if(!position)return null;
  const axis=k=>Number.isFinite(position[k+'MilliInches'])?position[k+'MilliInches']
    :Number.isFinite(position[k+'Inches'])?Math.round(position[k+'Inches']*1000)
    :Number.isFinite(position[k])?Math.round(position[k]*1000):null;
  const x=axis('x'),y=axis('y');
  return x===null || y===null?null:{xMilliInches:x,yMilliInches:y};
}
function footprint(id,geometry,at) {
  const shape=geometry.baseShape,width=geometry.baseWidthInches,depth=geometry.baseDepthInches;
  if(!at || !['round','rectangle','oval'].includes(shape) || !(width>0 && depth>0))return null;
  return createOfficialPhysicalFootprintV1({objectId:id,shape,center:at,
    widthMilliInches:Math.round(width*1000),depthMilliInches:Math.round(depth*1000),
    rotationDegrees:geometry.baseRotationDegrees??0});
}
function minimumGap(left,right) {
  if(!left.length || !right.length || [...left,...right].some(f=>!f))return null;
  let minimum=Infinity;
  for(const a of left)for(const b of right)minimum=Math.min(minimum,
    evaluateOfficialPhysicalFootprintRelationV1({left:a,right:b}).minimumSeparationMilliInches);
  return minimum;
}
function spread(points) {
  let distance=0;
  for(const [i,a] of points.entries())for(const b of points.slice(i+1))
    distance=Math.max(distance,Math.hypot(a.xMilliInches-b.xMilliInches,a.yMilliInches-b.yMilliInches));
  return Math.round(distance);
}

// Only the acting seat's projected knowledge and the candidate's declared geometry enter here.
export function createMovementRelationProjector(knowledge) {
  const {observation,refs}=knowledge,units=new Map(),targets=[];
  for(const side of ['self','opponent'])for(const [i,unit] of observation.sides[side].units.entries()) {
    if(!unit.isOnField || unit.isDestroyed)continue;
    const label=side+'/unit/'+i,models=new Map();
    for(const [j,model] of (unit.models??[]).entries()) {
      if(model.isOnField===false || model.isDestroyed || !model.position)continue;
      const at=center(model.position);assert.ok(at,'visible model requires coordinates');
      const ref=label+'/model/'+j;
      models.set(ref,{model,at,base:footprint(ref,model,at)});
    }
    if(!models.size)continue;
    const bases=[...models.values()].map(m=>m.base);
    units.set(label,{models,bases});
    targets.push({ref:label,kind:'unit',side,controller:unit.controller,type:unit.type,bases});
  }
  for(const marker of observation.board.markers??[]) {
    if(marker.isRemoved)continue;
    const label='mission/marker/'+marker.number,diameter=marker.diameterInches;
    const base=footprint(label,{baseShape:'round',baseWidthInches:diameter,baseDepthInches:diameter},center(marker.position));
    targets.push({ref:label,kind:'mission_marker',controller:marker.controller,active:marker.isActivated,bases:[base]});
  }
  const markers=targets.filter(t=>t.kind==='mission_marker');
  function markerGaps(base) {
    return markers.map(t=>({ref:t.ref,gapMilliInches:minimumGap([base],t.bases)}));
  }
  const baseline=new Map();
  function before(label) {
    if(!baseline.has(label)) {
      const actor=units.get(label);assert.ok(actor);
      const distances=targets.filter(t=>t.ref!==label).map(({bases,...target})=>({...target,
        gapMilliInches:minimumGap(actor.bases,bases)}));
      const modelGoals=new Map([...actor.models].map(([ref,m])=>[ref,markerGaps(m.base)]));
      baseline.set(label,{modelGoals,spreadMilliInches:spread([...actor.models.values()].map(m=>m.at)),distances});
    }
    return baseline.get(label);
  }
  function candidate(pieceId,p,maximum) {
    const label=refs.get(pieceId),unit=units.get(label),leadingModel=refs.get(p.leadingModelId);
    assert.ok(unit && unit.models.has(leadingModel) && p.path.length);
    const visibleSupport=ids=>(ids??[]).map(id=>{assert.ok(refs.has(id));return refs.get(id);});
    const submitted=[{...p.path.at(-1),modelId:p.leadingModelId},...p.placements];
    assert.equal(new Set(submitted.map(m=>refs.get(m.modelId))).size,unit.models.size);
    const poses=submitted.map(row=>{
      const ref=refs.get(row.modelId),original=unit.models.get(ref);
      assert.ok(original,'candidate refers to a model outside the acting unit');
      const to=center(row);assert.ok(to);
      const geometry={...original.model,baseRotationDegrees:row.rotationDegrees??0};
      return {ref,from:original.at,to,fromRotationDegrees:original.model.baseRotationDegrees??null,
        fromElevation:original.model.elevation??null,rotationDegrees:geometry.baseRotationDegrees,elevation:row.elevation??null,
        support:visibleSupport(row.supportTerrainIds),
        base:footprint(ref,geometry,to)};
    });
    const prior=before(label),bases=poses.map(p=>p.base);
    const distances=targets.filter(t=>t.ref!==label).map((t,i)=>{
      const previous=prior.distances[i];
      const after=minimumGap(bases,t.bases);
      return {...previous,projectedGapMilliInches:after,
        deltaMilliInches:after===null || previous.gapMilliInches===null?null:after-previous.gapMilliInches};
    });
    let last=unit.models.get(leadingModel).at,length=0;
    for(const waypoint of p.path){const at=center(waypoint);assert.ok(at);
      length+=Math.hypot(at.xMilliInches-last.xMilliInches,at.yMilliInches-last.yMilliInches);last=at;}
    return {schema:MOVEMENT_RECORD_VERSION,actor:label,leadingModel,round:observation.round,phase:observation.phase,
      speedBudgetMilliInches:maximum,travelledMilliInches:Math.round(length),path:p.path.map(row=>({...center(row),rotationDegrees:row.rotationDegrees??null,
        elevation:row.elevation??null,support:visibleSupport(row.supportTerrainIds)})),
      models:poses.map(({base,...pose})=>({...pose,objectives:markerGaps(base).map((projected,i)=>{
        const old=prior.modelGoals.get(pose.ref)[i].gapMilliInches,proposed=projected.gapMilliInches;
        return {ref:projected.ref,gapMilliInches:old,projectedGapMilliInches:proposed,
          deltaMilliInches:old===null || proposed===null?null:proposed-old};
      })})),spreadBeforeMilliInches:prior.spreadMilliInches,
      spreadAfterMilliInches:spread(poses.map(p=>p.to)),distances};
  }
  function current(pieceId) {
    const label=refs.get(pieceId),actor=units.get(label);
    if(!actor)return {visible:false,models:[],spreadMilliInches:null,distances:[]};
    const {modelGoals,...formation}=before(label);
    return {visible:true,...formation,models:[...actor.models].map(([ref,{model,at}])=>({
      ref,position:at,rotationDegrees:model.baseRotationDegrees??null,elevation:model.elevation??null,objectives:modelGoals.get(ref)}))};
  }
  return {candidate,current};
}

export function movementOptionsForReplay({step, knowledge, candidates, legalSpace, recordedOptions}) {
  if(recordedOptions.some(option=>option.index===step.actionIndex)) {
    return {options:recordedOptions,inputUse:'recorded_policy_input'};
  }
  if(step.semantic.actionType!=='resolve_charge' || step.proposal.parameters?.outcome!=='success')return null;
  const domainId=step.proposal.domainId;
  const outer=legalSpace.parameterDomains.find(row=>row.domainId===domainId);
  const domain=outer?.constraints?.delegateDomain??outer;
  assert.equal(domain?.parameterKind,'official_selected_roster_charge_resolution_v1');
  assert.equal(domain.sideKey,step.toPlay);
  assert.equal(domain.pieceId,step.semantic.pieceId);
  const {leadingModelId,maxDistanceMilliInches}=domain.constraints;
  const movement=createMovementRelationProjector(knowledge);
  const options=[];
  for(const [index,candidate] of candidates.entries()) {
    const {proposal,key}=candidate;
    if(proposal.domainId!==domainId || proposal.parameters?.outcome!=='success')continue;
    const relationships=movement.candidate(domain.pieceId,{...proposal.parameters,leadingModelId},maxDistanceMilliInches);
    options.push({index,key,probability:step.probabilities[index],relationships});
  }
  assert.ok(options.some(option=>option.index===step.actionIndex));
  return {options,inputUse:'retrospective_reconstruction'};
}

// This record is produced after signed replay. Its outcome never enters the actor observation.
export function completeMovementDecision({step,before,after,options,receipt,inputUse}) {
  assert.equal(before.seat,step.toPlay);assert.equal(after.seat,step.toPlay);
  assert.equal(before.stateHash,receipt.preStateHash);assert.equal(after.stateHash,receipt.postStateHash);
  assert.equal(step.stateRevision,before.revision);assert.equal(after.revision,before.revision+1);
  assert.ok(['recorded_policy_input','retrospective_reconstruction'].includes(inputUse));
  for(const row of options) {
    assert.equal(step.candidateOrder[row.index],row.key);
    assert.equal(step.probabilities[row.index],row.probability);
  }
  const chosen=options.find(o=>o.index===step.actionIndex);
  if(!chosen)return null;
  const actorId=step.semantic.pieceId,expected=chosen.relationships;
  const score=k=>Object.fromEntries(['self','opponent'].map(side=>[side,k.observation.sides[side].score]));
  const current=createMovementRelationProjector(after).current(actorId);
  // Unit slots are local to one view. Translate across revisions by an instance known in both views.
  const oldRefByNew=new Map();
  for(const [id,newRef] of after.refs)if(before.refs.has(id) && typeof newRef==='string')
    oldRefByNew.set(newRef,before.refs.get(id));
  const actualByRef=new Map(current.distances.map(d=>[d.kind==='mission_marker'?d.ref:oldRefByNew.get(d.ref),d]));
  const observedDistances=expected.distances.map(d=>{
    const actual=actualByRef.get(d.ref);
    return {ref:d.ref,observed:!!actual,gapMilliInches:actual?.gapMilliInches??null,
      deltaFromBeforeMilliInches:d.gapMilliInches===null || actual?.gapMilliInches==null?null:actual.gapMilliInches-d.gapMilliInches};
  });
  return {schema:MOVEMENT_RECORD_VERSION,inputUse,seat:step.toPlay,revision:step.stateRevision,
    ...(step.semantic.actionType==='resolve_charge'?{actionType:'resolve_charge'}:{}),
    policyId:step.policyId,preStateHash:before.stateHash,legalSpaceHash:step.legalSpaceHash,
    context:{round:before.observation.round,phase:before.observation.phase,mission:before.observation.mission.id,scores:score(before)},
    menuSize:step.candidateOrder.length,movementOptions:options,
    selected:{index:step.actionIndex,key:step.actionKey,probability:step.probabilities[step.actionIndex],logProbability:step.oldLogProb},
    observedAfterReplay:{postStateHash:after.stateHash,receiptHash:receipt.journalHash,scores:score(after),
      actorVisible:current.visible,models:current.models.map(m=>({...m,ref:oldRefByNew.get(m.ref)??null})),
      spreadMilliInches:current.spreadMilliInches,distances:observedDistances},
    eligibleForTraining:false};
}
