const COLOURS=Object.freeze({red:'#ef4444',blue:'#38bdf8'});
// Display only the room-bound rectangles. Entry shape, player number and map
// art never manufacture a zone or swap its owner.
export function projectBoundDeploymentPresentationV1(binding = {}) {
 const sideColors={},zones=[],diagnostics=[];
 for(const [sideKey,entry] of Object.entries(binding.entryEdgesByPlayer || {})){
  const color=COLOURS[entry.colour];sideColors[sideKey]=color || '#a78bfa';
  if(!color)diagnostics.push(sideKey+':unknown_bound_colour');
  for(const segment of entry.segments || []){
   const z=segment.zoneRectangle;
   if(!z || ![z.xMin,z.xMax,z.yMin,z.yMax].every(Number.isFinite) || z.xMin>=z.xMax || z.yMin>=z.yMax){diagnostics.push(segment.segmentId+':zone_geometry_missing');continue;}
   zones.push({segmentId:segment.segmentId,sideKey,colour:entry.colour,color:sideColors[sideKey],
    xMilliInches:Math.round(z.xMin*1000),yMilliInches:Math.round(z.yMin*1000),
    widthMilliInches:Math.round((z.xMax-z.xMin)*1000),heightMilliInches:Math.round((z.yMax-z.yMin)*1000)});
  }
 }
 return {sideColors,zones,diagnostics};
}
