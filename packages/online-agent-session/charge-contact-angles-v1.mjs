// Candidate coverage only: exact overlap, path, engagement and coherency remain Native.
// Uniform angular samples miss narrow contact arcs between adjacent bases.
export function chargeContactAnglesV1({moving, target, blockers, offset = 0, fallbackAngles}) {
  if (moving.shape !== 'round' || target.shape !== 'round') return fallbackAngles;
  const radius = moving.radiusMilliInches + target.radiusMilliInches + offset;
  if (!(radius > 0)) return fallbackAngles;
  const tau = Math.PI * 2, normalize = x => ((x % tau) + tau) % tau;
  const boundaries = [];
  for (const {footprint: obstacle} of blockers) {
    if (obstacle === target || obstacle.objectId === target.objectId || obstacle.shape !== 'round') continue;
    const dx = obstacle.center.xMilliInches - target.center.xMilliInches;
    const dy = obstacle.center.yMilliInches - target.center.yMilliInches;
    const distance = Math.hypot(dx, dy);
    const clearance = moving.radiusMilliInches + obstacle.radiusMilliInches;
    if (!distance || distance > radius + clearance || distance < Math.abs(radius - clearance)) continue;
    const center = Math.atan2(dy, dx);
    const half = Math.acos(Math.max(-1, Math.min(1, (radius*radius + distance*distance - clearance*clearance)/(2*radius*distance))));
    boundaries.push(normalize(center-half), normalize(center+half));
  }
  boundaries.sort((a,b)=>a-b);
  const result=[], seen=new Set();
  const add = angle => { angle=normalize(angle); const key=angle.toFixed(10); if(!seen.has(key)){seen.add(key);result.push(angle);} };
  for(let i=0;i<boundaries.length;i++){
    const left=boundaries[i],right=i+1<boundaries.length?boundaries[i+1]:boundaries[0]+tau;
    add((left+right)/2); // interior of each arrangement arc, including sub-sample openings
    add(left+2/radius); add(left-2/radius); // survive integer-coordinate rounding
  }
  for(const angle of fallbackAngles) add(angle);
  return result;
}
