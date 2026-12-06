import {wave3EntryPlacement} from '../support/wave3-two-scale-entries.mjs';
import {fixedParams} from './poland-policy.mjs';

const point=(x,y)=>({xMilliInches:Math.round(x*1000),yMilliInches:Math.round(y*1000),elevation:'ground',supportTerrainIds:[],rotationDegrees:0});
const live=p=>p.isOnField&&!p.isDestroyed;
function distance(piece,marker){
  return Math.min(...piece.models.filter(live).map(m=>Math.hypot(m.xInches-marker.xInches,m.yInches-marker.yInches)));
}
function offsets(count,formation){
  return Array.from({length:count},(_,i)=>{
    const n=i+1,sign=n%2?-1:1,rank=Math.ceil(n/2);
    if(formation==='screen')return [sign*rank,0];
    return [sign*rank*.85,-rank*.68];
  });
}
function entries(d,marker,formation){
  const c=d.constraints;
  const candidates=[];
  for(const edge of c.entrySegments.filter(e=>['top','bottom'].includes(e.side))){
    const inward=edge.side==='top'?-1:1;
    const sep=Math.max(...c.modelProfiles.map(m=>Math.max(m.baseWidthMilliInches,m.baseDepthMilliInches)))/1000+.24;
    for(const dx of [0,-1.5,1.5])for(const depth of [3.5,2.5]){
      const x=Math.min(edge.endInches-1,Math.max(edge.startInches+1,marker.xInches+dx));
      const y=edge.side==='top'?c.battlefieldHeightMilliInches/1000-depth:depth;
      const p=wave3EntryPlacement(d,edge,(x-edge.startInches)/(edge.endInches-edge.startInches));
      p.path=[point(x,y)];
      p.placements=offsets(c.modelProfiles.length-1,formation).map(([fx,fy],i)=>({
        modelId:c.modelProfiles[i+1].modelId,...point(x+fx*sep,y+inward*fy*sep)}));
      candidates.push({p,distance:Math.hypot(marker.xInches-x,marker.yInches-y)});
    }
  }
  return candidates.sort((a,b)=>a.distance-b.distance).map(c=>c.p);
}
function moves(d,piece,marker,formation){
  const models=piece.models.filter(live),lead=models[0],dx=marker.xInches-lead.xInches,dy=marker.yInches-lead.yInches;
  const dist=Math.hypot(dx,dy);
  if(dist<.3)return [];
  const ux=dx/dist,uy=dy/dist,sep=Math.max(...models.map(m=>Math.max(m.baseWidthInches,m.baseDepthInches)))+.24;
  const possibilities=[];
  for(const speed of [1,.65,.35])for(const drift of [0,.7,-.7]){
    const travel=Math.min(dist,d.constraints.maxDistanceMilliInches/1000*speed);
    const x=lead.xInches+ux*travel-uy*drift,y=lead.yInches+uy*travel+ux*drift;
    const candidate={leadingModelId:lead.id,path:[point(x,y)]};
    const slots=offsets(models.length-1,formation);
    possibilities.push({...candidate,placements:slots.map(([fx,fy],i)=>({modelId:models[i+1].id,
      ...point(x+sep*(-uy*fx+ux*fy),y+sep*(ux*fx+uy*fy))}))});
    possibilities.push({...candidate,placements:models.slice(1).map(m=>({modelId:m.id,...point(m.xInches+x-lead.xInches,m.yInches+y-lead.yInches)}))});
  }
  return possibilities;
}
export function chooseBudgetAction(ctx,env,decision,lane,history,goal){
  const {space,side}=decision,{state}=env,domains=space.parameterDomains,finite=space.finiteActions;
  const marker=state.board.missionMarkers.find(m=>m.number===lane.marker);
  const defending=side!==goal,engage=!defending||lane.response==='contest';
  const formation=defending?'screen':lane.formation;
  const pieces=new Map(state.pieces.map(p=>[p.id,p]));
  const sideTurn=history.filter(s=>s.round===state.round&&s.side===side);
  const tryParams=(d,parameters)=>{
    try{ctx.preflight(state,d,parameters);return {kind:'parameterized',domainId:d.domainId,parameters};}
    catch(err){
      if(!/SELECTED_SPATIAL|MODEL_BASE_GEOMETRY|SPECIAL_TERRAIN|TERRAIN_|FORCE_WALL|TOKEN_MODEL|TARGET|RANGE|COHEREN|FORMATION|PARAMETER|LOS_|GAP_|DISTANCE|MOVEMENT_|DEPLOYMENT_|PLACEMENT/.test(err.message))throw err;
      return null;
    }
  };
  const success=(proposal,why)=>({proposal,why});
  const asFinite=r=>({kind:'finite',actionKey:r.actionKey});
  const pass=finite.find(r=>r.action.actionType==='pass');
  const first=finite.find(r=>r.action.actionType==='choose_first_actor'&&r.action.chosenFirstActorSideKey===(defending&&!engage?goal:side));
  if(first)return success(asFinite(first),'initiative');
  // A defensive reaction or casualty choice belongs to the current seat and can precede a phase pass.
  const reactive=domains.filter(d=>['resolve_reaction_family_ability','pass_reaction_family_window','finish_activation'].includes(d.actionType));
  if(reactive.length){
    const ordered=reactive.sort((a,b)=>Number(b.actionType==='resolve_reaction_family_ability'&&defending&&!engage)-Number(a.actionType==='resolve_reaction_family_ability'&&defending&&!engage));
    for(const d of ordered){const params=fixedParams(d.parameterSchema);if(params){const p=tryParams(d,params);if(p)return success(p,'activation-or-response');}}
  }
  if(!sideTurn.some(s=>s.type==='deploy')&&state.round===1){
    const ds=domains.filter(d=>d.actionType==='deploy').sort((a,b)=>{
      const rank=d=>Math.abs(d.constraints.modelProfiles.length-4);
      return rank(a)-rank(b)||a.pieceId.localeCompare(b.pieceId);
    });
    for(const d of ds)for(const params of entries(d,marker,formation)){
      const p=tryParams(d,params);if(p)return success(p,'deploy-'+formation);
    }
  }
  if(!sideTurn.some(s=>s.type==='move'||s.type==='run')&&(engage||state.round===1)){
    const ds=domains.filter(d=>d.actionType==='move'||d.actionType==='run')
      .sort((a,b)=>distance(pieces.get(a.pieceId),marker)-distance(pieces.get(b.pieceId),marker)||Number(b.actionType==='run')-Number(a.actionType==='run'));
    for(const d of ds){
      const piece=pieces.get(d.pieceId);
      if(distance(piece,marker)<1.35)continue;
      for(const params of moves(d,piece,marker,formation)){
        const p=tryParams(d,params);if(p)return success(p,'approach-marker');
      }
    }
  }
  if(!sideTurn.some(s=>s.why==='attack-marker-contender')){
    const enemies=state.pieces.filter(p=>p.sideKey!==side&&live(p)).sort((a,b)=>distance(a,marker)-distance(b,marker));
    for(const enemy of enemies)for(const d of domains.filter(d=>d.actionType==='ranged_attack'&&d.constraints?.targetPlans?.some(t=>t.targetUnitId===enemy.id))){
      const p=tryParams(d,{targetUnitId:enemy.id,...(d.attackMode?{attackMode:d.attackMode}:{})});
      if(p)return success(p,'attack-marker-contender');
    }
  }
  if(pass)return success(asFinite(pass),defending&&!engage?'hold-position':'pass');
  if(finite.length)return success(asFinite(finite[0]),'resolve');
  for(const d of domains){const params=fixedParams(d.parameterSchema);if(params){const p=tryParams(d,params);if(p)return success(p,'resolve');}}
  throw Error('No concrete action at '+env.stateRevision+' '+domains.map(d=>d.actionType).join(','));
}
