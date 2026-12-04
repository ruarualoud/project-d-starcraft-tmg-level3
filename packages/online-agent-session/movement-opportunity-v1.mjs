// Public geometry generates search requests. Only the rules port can certify an endpoint.
export const MOVEMENT_OPPORTUNITY_VERSION = 'bounded_movement_opportunity_v1';
const clamp = (x, low, high) => Math.max(low, Math.min(high, x));
const distance = (a,b) => Math.hypot(a.xMilliInches-b.xMilliInches,a.yMilliInches-b.yMilliInches);
const point = (x,y) => ({xMilliInches:Math.round(x),yMilliInches:Math.round(y)});
const valid = p => Number.isSafeInteger(p?.xMilliInches) && Number.isSafeInteger(p?.yMilliInches);

// The board contains runtime marker IDs. Older seat observations also include
// numbered setup drawings at the same location with generated IDs.
export function decisionBoardMarkers(markers=[]) {
  const nativeById=new Map(markers.filter(m=>m.kind==='mission_marker').map(m=>[m.objectId,m]));
  return markers.filter(m=>{
    if(m.kind!=='mission_marker'||m.source?.id||m.source?.markerId) return true;
    const number=/^mission_marker-(\d+)$/.exec(m.objectId)?.[1];
    const board=number&&nativeById.get('mission-marker-'+number);
    if(!board||!valid(m.footprint?.center)||!valid(board.footprint?.center)) return true;
    return distance(m.footprint.center,board.footprint.center)!==0
      ||m.footprint.radiusMilliInches!==board.footprint.radiusMilliInches;
  });
}

function toward(origin, target, reach) {
  const scale = Math.min(1,reach/(distance(origin,target)||1));
  return point(origin.xMilliInches+(target.xMilliInches-origin.xMilliInches)*scale,
    origin.yMilliInches+(target.yMilliInches-origin.yMilliInches)*scale);
}

function entryPoint(segment,target) {
  if (valid(segment.center)) return segment.center;
  const a=segment.startCoordinate, b=segment.endCoordinate;
  if (![a?.x,a?.y,b?.x,b?.y].every(Number.isFinite)) return null;
  const dx=b.x-a.x, dy=b.y-a.y;
  const t=clamp(((target.xMilliInches/1000-a.x)*dx+(target.yMilliInches/1000-a.y)*dy)/(dx*dx+dy*dy||1),0,1);
  return point((a.x+t*dx)*1000,(a.y+t*dy)*1000);
}

export function proposeMovementOpportunity(input,selected,receipts=[]) {
  const phase=input.roomProjection?.state?.phase;
  if (phase!=='movement'||!['pass','move','deploy','run','disengage'].includes(selected?.action?.actionType)) return null;
  const markers=decisionBoardMarkers(input.spatialObservation?.markers).filter(m=>m.kind==='mission_marker' && valid(m.footprint?.center));
  const proposals=[];
  for (const d of input.spatialActionSpace?.parameterDomains||[]) {
    if (!['move','deploy'].includes(d.actionType)) continue;
    const c=d.constraints||{}, supply=c.supply, profiles=c.modelProfiles||[];
    if (!profiles.length || !(c.maxDistanceMilliInches>0) || supply?.poolRequirementSatisfied===false) continue;
    const isDeploy=d.actionType==='deploy';
    for (const m of markers) {
      const target=m.footprint.center;
      const known=receipts.filter(r=>r.status==='exact'&&r.result?.domainId===d.domainId);
      const covered=known.flatMap(r=>r.result.formationOptions||[]).flatMap(o=>o.relationshipComparison?.relationships||[])
        .filter(e=>e.targetId===m.objectId&&e.markerQualification?.eligibleToContest===true);
      if (covered.some(e=>Number.isInteger(e.modelsWithinThreeInchesSameElevation)
        &&e.modelsWithinThreeInchesSameElevation>=profiles.length)) continue;
      const starts=isDeploy ? (c.entrySegments||[]).map(s=>entryPoint(s,target)).filter(Boolean)
        : profiles.map(p=>p.startPoint);
      if (!starts.length||!starts.every(valid)) continue;
      // Bias toward a full formation, including its trailing base. This anchor is
      // a search seed, never a reachability bound or a scoring determination.
      const origin=isDeploy ? starts.reduce((a,b)=>distance(a,target)<=distance(b,target)?a:b) : starts[0];
      const trailing=isDeploy ? origin : starts.reduce((a,b)=>distance(a,target)>=distance(b,target)?a:b);
      const aim=point(origin.xMilliInches+target.xMilliInches-trailing.xMilliInches,
        origin.yMilliInches+target.yMilliInches-trailing.yMilliInches);
      let anchor=toward(origin,aim,c.maxDistanceMilliInches);
      const alreadySearched=p=>known.some(r=>valid(r.result.preferredAnchor)&&distance(r.result.preferredAnchor,p)<1
        &&r.result.formationIntent?.objectives?.some(o=>o.kind==='control_objective'&&o.targetIds?.includes(m.objectId)));
      if(alreadySearched(anchor)) {
        // A contesting leading base may leave the rest of the unit behind.
        // Refine against the actual trailing slot of the best partial layout.
        const partial=known.flatMap(r=>r.result.formationOptions||[]).map(o=>({option:o,
          edge:o.relationshipComparison?.relationships?.find(e=>e.targetId===m.objectId)}))
          .filter(({option,edge})=>edge?.modelsWithinThreeInchesSameElevation>0&&edge.modelsWithinThreeInchesSameElevation<profiles.length
            &&valid(option.anchor)&&option.slots?.length&&option.slots.every(s=>valid(s.position)))
          .sort((a,b)=>b.edge.modelsWithinThreeInchesSameElevation-a.edge.modelsWithinThreeInchesSameElevation)[0];
        if(!partial)continue;
        const layout=partial.option;
        const last=layout.slots.map(s=>s.position).reduce((a,b)=>distance(a,target)>distance(b,target)?a:b);
        const adjusted=point(layout.anchor.xMilliInches+target.xMilliInches-last.xMilliInches,
          layout.anchor.yMilliInches+target.yMilliInches-last.yMilliInches);
        anchor=toward(origin,adjusted,c.maxDistanceMilliInches);
        if(alreadySearched(anchor))continue;
      }
      proposals.push({domainId:d.domainId,pieceId:d.pieceId,actionType:d.actionType,targetId:m.objectId,
        preferredAnchor:anchor,supply:supply?{requested:supply.requestedSupply,available:supply.available}:null,
        // Prefer a reserve comparison for Pass, and an independent unit when the fallback already has a layout.
        reservePriority:selected.action.actionType==='pass'?Number(!isDeploy)
          : ['move','run','disengage'].includes(selected.action.actionType)?Number(isDeploy):0,
        ownMarker:Number(m.controlSideKey===input.roomProjection.viewer?.seatKey),
        sameDomain:Number(d.domainId===selected.id&&known.length>0),
        remaining:Math.max(0,distance(trailing,target)-c.maxDistanceMilliInches)});
    }
  }
  proposals.sort((a,b)=>a.reservePriority-b.reservePriority||a.ownMarker-b.ownMarker||a.sameDomain-b.sameDomain
    ||a.remaining-b.remaining||a.domainId.localeCompare(b.domainId)||a.targetId.localeCompare(b.targetId));
  const best=proposals[0];
  if (!best) return null;
  const {reservePriority,ownMarker,sameDomain,remaining,preferredAnchor,...candidate}=best;
  return {...candidate,search:{preferredAnchor,maximumOptions:3,maximumCandidateAttempts:96,
    tacticalPurpose:'Measure full-unit placement and conditional contest at '+best.targetId,
    formationObjectives:[{kind:'control_objective',weight:5,targetIds:[best.targetId]}]}};
}

export function movementOpportunityOutcome(plan,receipt) {
  const result=receipt?.result;
  const options=receipt?.status==='exact' && receipt.rulesAuthority===true && result?.domainId===plan.domainId
    && result.rulesAuthority===true && result.formationOptions?.every(o=>o.completeFormationPlacementChecked===true
      && o.domainId===plan.domainId && o.rulesAuthority===true && typeof o.actionHash==='string') ? result.formationOptions : [];
  return {candidateId:plan.domainId,pieceId:plan.pieceId,targetId:plan.targetId,supply:plan.supply,
    request:plan.search,evidenceRef:receipt?.queryReceiptHash?.slice(0,12)??null,
    receiptHash:receipt?.queryReceiptHash??null,
    status:options.length?'verified_options':receipt?.reason==='RULES_QUERY_NO_LEGAL_FORMATION_OPTION'?'bounded_miss':'unknown',
    options:options.map(o=>{
      const edge=o.relationshipComparison?.relationships?.find(e=>e.edgeKind==='objective_relationship'&&e.targetId===plan.targetId);
      return {optionId:o.formationOptionId,actionHash:o.actionHash,eligibleToContest:edge?.markerQualification?.eligibleToContest??null,
        effectiveSupplyContribution:edge?.markerQualification?.effectiveSupplyContribution??null,
        modelsInRange:edge?.modelsWithinThreeInchesSameElevation??null,baseEdgeDistanceMilliInches:edge?.minimumBaseEdgeDistanceMilliInches??null};
    }),provesNoLegalAction:false,awardedVP:null};
}
