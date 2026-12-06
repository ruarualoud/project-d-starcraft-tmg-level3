import {wave3EntryPlacement} from '../support/wave3-two-scale-entries.mjs';

const priorities=['jim_raynor','immortal','marauder','stalker','marine','adept','sentry','medic','raven','tassadar','zealot'];
const rank=id=>{const n=priorities.indexOf(id?.replace(/-\d+$/,''));return n<0?99:n;};
export function fixedParams(schema){
 const p={};for(const k of schema?.required??[]){const d=schema.properties?.[k]??schema[k];
 if(d&&Object.hasOwn(d,'const'))p[k]=d.const;else if(d?.enum?.length)p[k]=d.enum[0];
 else if(Array.isArray(d?.items?.enum))p[k]=d.items.enum.slice(0,d.minItems??0);
 else return null;}return p;
}
const param=(d,parameters)=>({kind:'parameterized',domainId:d.domainId,parameters});
const finite=r=>({kind:'finite',actionKey:r.actionKey});
export function select(ctx,env,{space,side},history){
 const state=env.state,ds=space.parameterDomains,fs=space.finiteActions;
 const legal=(d,p)=>{try{ctx.preflight(state,d,p);return param(d,p);}
 catch(err){if(!/SELECTED_SPATIAL|MODEL_BASE_GEOMETRY|SPECIAL_TERRAIN|TERRAIN_|FORCE_WALL|TOKEN_MODEL|TARGET|RANGE|COHEREN|FORMATION|PARAMETER|LOS_|GAP_/.test(err.message))throw err;
 if(process.env.POLAND_POLICY_TRACE)console.error(d.actionType,d.pieceId,err.message.slice(0,100));
 return null;}};
 const all=state.pieces,live=p=>p.isOnField&&!p.isDestroyed;
 const prior=history.filter(r=>r.round===state.round&&r.side===side);
 const special=ds.find(d=>['pass_reaction_family_window','finish_activation'].includes(d.actionType));
 if(special)return param(special,{});
 const front=all.filter(p=>p.sideKey===side&&live(p)).sort((a,b)=>rank(a.id)-rank(b.id));
 const opp=all.filter(p=>p.sideKey!==side&&live(p));
 const attacks=ds.filter(d=>d.actionType==='ranged_attack').sort((a,b)=>rank(a.pieceId)-rank(b.pieceId));
 if(prior.filter(r=>r.type==='ranged_attack'||r.events.some(e=>e.type==='ranged_attack')).length<3){
 for(const d of attacks){for(const enemy of opp.filter(p=>!d.constraints?.targetPlans||d.constraints.targetPlans.some(plan=>plan.targetUnitId===p.id))){
 const prop=legal(d,{targetUnitId:enemy.id,...(d.attackMode?{attackMode:d.attackMode}:{})});if(prop)return prop;}}
 }
 const moves=ds.filter(d=>d.actionType==='move').sort((a,b)=>rank(a.pieceId)-rank(b.pieceId));
 if(prior.filter(r=>r.type==='move').length<3){
 for(const d of moves){const p=front.find(u=>u.id===d.pieceId);if(!p)continue;
 const models=p.models.filter(m=>m.isOnField!==false&&!m.isDestroyed),lead=models[0];
 if(!lead)continue;
 const goalY=side==='player1'?17:18;
 if(Math.abs(lead.yInches-goalY)<2)continue;
 const sign=Math.sign(goalY-lead.yInches);
 for(const length of [6,5,4,3,2])for(const dx of [0,-1,1]){
 const dy=sign*Math.min(length,Math.abs(lead.yInches-goalY));
 if(Math.hypot(dx,dy)*1000>d.constraints.maxDistanceMilliInches)continue;
 const point=m=>({xMilliInches:Math.round((m.xInches+dx)*1000),yMilliInches:Math.round((m.yInches+dy)*1000),elevation:'ground',supportTerrainIds:[],rotationDegrees:m.baseRotationDegrees??0});
 const prop=legal(d,{leadingModelId:lead.id,path:[point(lead)],placements:models.slice(1).map(m=>({modelId:m.id,...point(m)}))});if(prop)return prop;
 }}
 }
 const deploy=ds.filter(d=>d.actionType==='deploy').sort((a,b)=>rank(a.pieceId)-rank(b.pieceId));
 for(const d of deploy){
  const edges=d.constraints.entrySegments.filter(e=>['top','bottom'].includes(e.side));
  for(const edge of edges){
   const occupied=all.filter(live).flatMap(p=>p.models).filter(m=>m.isOnField&&!m.isDestroyed);
   const edgeY=edge.side==='top'?state.board.heightInches:0;
   const slots=[10.8,15.5,6,21,36,44,30,50,3,25];
   const free=x=>occupied.every(m=>Math.abs(m.yInches-edgeY)>7||Math.abs(m.xInches-x)>3.2);
   for(const x of [...slots.filter(free),...slots.filter(x=>!free(x))].slice(0,4)){
    if(x<edge.startInches||x>edge.endInches)continue;
    for(const depth of (d.constraints.modelProfiles.length>1?[2.4,3.4,4.7]:[4.7,3.4,2.4])){
     const profile=d.constraints.modelProfiles[0];
     if(depth*1000+(profile.baseDepthMilliInches||0)/2>d.constraints.maxDistanceMilliInches)continue;
     const p=wave3EntryPlacement(d,edge,(x-edge.startInches)/(edge.endInches-edge.startInches));
     if(edge.side==='top')for(const pt of p.placements)pt.yMilliInches=2*p.path[0].yMilliInches-pt.yMilliInches;
     const dy=(edge.side==='top'?state.board.heightInches-depth:depth)*1000-p.path[0].yMilliInches;
     for(const pt of [...p.path,...p.placements])pt.yMilliInches=Math.round(pt.yMilliInches+dy);
     const prop=legal(d,p);if(prop)return prop;
    }
   }
  }
 }
 const normal=fs.find(r=>r.action.actionType==='choose_first_actor'&&r.action.chosenFirstActorSideKey===side)
 ??fs.find(r=>r.action.actionType==='pass')??fs.find(r=>r.action.actionType!=='shoot')??fs[0];
 if(normal)return finite(normal);
 for(const d of ds){const p=fixedParams(d.parameterSchema);if(p){const prop=legal(d,p);if(prop)return prop;}}
 throw Error('No supported decision at '+env.stateRevision+' '+JSON.stringify(ds.map(d=>[d.actionType,d.parameterSchema])).slice(0,2800));
}
