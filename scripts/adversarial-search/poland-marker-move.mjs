import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';

// Try straight drags in the original formation. Rejected paths consume this
// local budget only. Every other path remains open in the positional search.
export function approach(study,env,decision,marker,{unit,excludeAction,attempts}={}){
  const moves=decision.space.parameterDomains.filter(d=>d.actionType==='move'&&(!unit||d.pieceId===unit)).map(domain=>{
    const models=env.state.pieces.find(p=>p.id===domain.pieceId).models.filter(m=>m.isOnField&&!m.isDestroyed);
    const lead=models[0];
    return {domain,models,lead,distance:Math.hypot(lead.xInches-marker.xInches,lead.yInches-marker.yInches)};
  }).filter(candidate=>candidate.distance>0).sort((a,b)=>a.distance-b.distance);
  for(const {domain,models,lead,distance} of moves.slice(0,3)){
    for(const stride of [5,1]){
      const travel=Math.min(stride,distance,(domain.constraints.maxDistanceMilliInches??5000)/1000);
      const dx=(marker.xInches-lead.xInches)*travel/distance,dy=(marker.yInches-lead.yInches)*travel/distance;
      const shifted=m=>({xMilliInches:Math.round((m.xInches+dx)*1000),yMilliInches:Math.round((m.yInches+dy)*1000),
        elevation:m.elevation??'ground',supportTerrainIds:m.supportTerrainIds??[],rotationDegrees:m.baseRotationDegrees??0});
      const proposal={kind:'parameterized',domainId:domain.domainId,parameters:{leadingModelId:lead.id,
        path:[shifted(lead)],placements:models.slice(1).map(m=>({modelId:m.id,...shifted(m)}))}};
      const result=study.engine.preview({envelope:env,seatAuthority:study.auth[decision.side],proposal});
      if(result.ok){
        const duplicate=excludeAction&&hash(result.preview.core.action)===excludeAction;
        attempts?.push({proposal,action:hash(result.preview.core.action),status:duplicate?'recorded_move':'accepted'});
        if(duplicate)continue;
        return result.preview.core.proposal;
      }
      const code=result.error?.code??result.reason;
      attempts?.push({proposal,status:'rejected',code});
      if(!['PARAMETER_DOMAIN_VIOLATION','PARAMETER_INVALID','PROPOSAL_INVALID'].includes(code))throw Error(JSON.stringify(result.error??code));
    }
  }
  return null;
}
