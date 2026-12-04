import {isDeepStrictEqual} from 'node:util';

const encoding='terrain_rectangles_from_current_observation_v1';
function rectangle(terrain) {
  const f=terrain?.footprint;
  if(f?.shape!=='axis_aligned_rectangle'||![f.minXMilliInches,f.maxXMilliInches,f.minYMilliInches,f.maxYMilliInches].every(Number.isSafeInteger))return null;
  const w=f.maxXMilliInches-f.minXMilliInches,h=f.maxYMilliInches-f.minYMilliInches;
  const x=Math.round((f.minXMilliInches+f.maxXMilliInches)/2),y=Math.round((f.minYMilliInches+f.maxYMilliInches)/2);
  const corner=(dx,dy)=>({xMilliInches:x+dx*w/2,yMilliInches:y+dy*h/2});
  return {schema:'starcraft_tmg_physical_footprint_v1',objectId:terrain.objectId,kind:'terrain_piece',shape:'rectangle',
    center:{xMilliInches:x,yMilliInches:y},widthMilliInches:w,depthMilliInches:h,rotationDegrees:0,radiusMilliInches:null,
    vertices:[corner(-1,-1),corner(1,-1),corner(1,1),corner(-1,1)]};
}
export function restoreRelationshipTerrain(table,observation){
  if(table?.encoding!==encoding)return table;
  const terrain=observation?.terrain,authority=observation?.authority||observation;
  if(table.sourceStateHash!==authority?.stateHash||table.sourceObservationHash&&table.sourceObservationHash!==authority?.observationHash)throw Error('RELATIONSHIP_TERRAIN_REFERENCE_AUTHORITY');
  if(!Array.isArray(terrain)||terrain.length!==table.count)throw Error('RELATIONSHIP_TERRAIN_REFERENCE_LENGTH');
  const rows=[];
  for(const [count,fields] of table.attributeRuns){
    if(!Number.isSafeInteger(count)||count<1||rows.length+count>table.count)throw Error('RELATIONSHIP_TERRAIN_REFERENCE_RANGE');
    for(let i=0;i<count;i++){
      const source=terrain[rows.length],footprint=rectangle(source);
      if(!footprint)throw Error('RELATIONSHIP_TERRAIN_REFERENCE_SHAPE');
      rows.push({nodeId:source.objectId,...fields,footprint});
    }
  }
  if(rows.length!==table.count)throw Error('RELATIONSHIP_TERRAIN_REFERENCE_COUNT');
  return rows;
}
export function projectRelationshipTerrain(rows,authority,observation) {
  const source=observation?.authority||observation,terrain=observation?.terrain;
  if(!Array.isArray(rows)||rows.length<16||!Array.isArray(terrain)||terrain.length!==rows.length||
    !['roomId','matchBindingHash','stateRevision','stateHash','legalSpaceHash'].every(k=>source?.[k]!=null&&source[k]===authority?.[k])
    ||!source.observationHash||source.observationHash!==authority.spatialObservationHash
    ||(source.seatKey&&source.seatKey!==authority.seatKey))return null;
  const attributeRuns=[];
  for(const [i,row] of rows.entries()){
    if(!row||typeof row!=='object'||!terrain[i])return null;
    const {nodeId,footprint,...fields}=row;
    if(nodeId!==terrain[i].objectId||!isDeepStrictEqual(footprint,rectangle(terrain[i])))return null;
    const prior=attributeRuns.at(-1);
    if(prior&&isDeepStrictEqual(prior[1],fields))prior[0]++;
    else attributeRuns.push([1,fields]);
  }
  return {encoding,source:'current-spatial-observation.terrain',sourceStateHash:source.stateHash,sourceObservationHash:source.observationHash,count:rows.length,
    meaning:'Same row order and objectId as the current spatial observation. Apply [count,attributes] runs in order. Each native rectangle has width=maxX-minX, depth=maxY-minY, center=round(midpoint) on each axis, rotation 0 and radius null. Its four vertices are center plus half-width/depth with signs (-x,-y),(+x,-y),(+x,+y),(-x,+y), respectively. Unit milli-inches. Every rectangle and row identity was compared exactly.',
    attributeRuns};
}
