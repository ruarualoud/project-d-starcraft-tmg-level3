import {wave3EntryPlacement} from '../support/wave3-two-scale-entries.mjs';
import {replyPosition} from './poland-nearby-positions.mjs';

function* entryFormations(proposal,domain,edge){
  const {parameters:p}=proposal,leader=p.path.at(-1);
  if(!p.placements.length)return;
  const {modelProfiles}=domain.constraints;
  const step=Math.ceil(Math.max(...modelProfiles.flatMap(m=>[m.baseWidthMilliInches,m.baseDepthMilliInches])))+150;
  const horizontal=edge.side==='top'||edge.side==='bottom';
  for(const shape of ['inward','rank']){
    const placements=p.placements.map((pt,i)=>{
      const along=shape==='rank'?(i%2?1:-1)*(1+Math.floor(i/2))*step:pt.xMilliInches-leader.xMilliInches;
      const inward=shape==='rank'?0:pt.yMilliInches-leader.yMilliInches;
      const normal=['top','right'].includes(edge.side)?-inward:inward;
      return {...pt,xMilliInches:leader.xMilliInches+(horizontal?along:normal),
        yMilliInches:leader.yMilliInches+(horizontal?normal:along)};
    });
    if(placements.some((pt,i)=>pt.xMilliInches!==p.placements[i].xMilliInches||pt.yMilliInches!==p.placements[i].yMilliInches))
      yield {...proposal,parameters:{...p,placements}};
  }
}

export function* entryCandidates(domain,{varyEntryFormation=false}={}){
  const edges=domain.constraints.entrySegments;
  if(!edges.length)return;
  for(const edge of edges)for(const fraction of [.5,.25,.75]){
    const parameters=wave3EntryPlacement(domain,edge,fraction);
    const base={kind:'parameterized',domainId:domain.domainId,parameters};
    yield base;
    if(varyEntryFormation)yield* entryFormations(base,domain,edge);
    for(let n=1;n<=2;n++)yield replyPosition(base,domain,n);
  }
  const base={kind:'parameterized',domainId:domain.domainId,parameters:wave3EntryPlacement(domain,edges[0],.5)};
  for(let n=1;n<=48;n++)yield replyPosition(base,domain,n*3);
}

export function preflightEntry(study,env,domain,proposal){
  try{study.preflight(env.state,domain,proposal.parameters);return true;}
  catch(error){
    if(!/SELECTED_SPATIAL|MODEL_BASE_GEOMETRY|SPECIAL_TERRAIN|TERRAIN_|FORCE_WALL|TOKEN_MODEL|RANGE|COHEREN|FORMATION|PARAMETER|GAP_/.test(error.message))throw error;
    return false;
  }
}
