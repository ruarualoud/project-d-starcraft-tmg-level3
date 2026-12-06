// Closed integer boxes in thousandths of an inch. Enlarge both admissible disks
// and shrink the occupied base so every exclusion is conservative.
export function checkEndpointCover({start,target,blocker,budget,engagementRadius,overlapRadius}) {
 const move=budget+3,reach=engagementRadius+3,overlap=overlapRadius-2;
 const box=[target.x-reach,target.x+reach,target.y-reach,target.y+reach];
 const min2=({x,y},[x0,x1,y0,y1])=>Math.max(0,x0-x,x-x1)**2+Math.max(0,y0-y,y-y1)**2;
 const max2=({x,y},[x0,x1,y0,y1])=>Math.max(Math.abs(x-x0),Math.abs(x-x1))**2+Math.max(Math.abs(y-y0),Math.abs(y-y1))**2;
 const visits={outsideMove:0,outsideEngagement:0,insideOccupiedBase:0,split:0};
 function excluded(b){
   if(min2(start,b)>move**2){visits.outsideMove++;return true;}
   if(min2(target,b)>reach**2){visits.outsideEngagement++;return true;}
   if(max2(blocker,b)<overlap**2){visits.insideOccupiedBase++;return true;}
   const [x0,x1,y0,y1]=b;if(x0===x1&&y0===y1)return false;
   visits.split++;if(x1-x0>y1-y0){const mid=Math.floor((x0+x1)/2);return excluded([x0,mid,y0,y1])&&excluded([mid+1,x1,y0,y1]);}
   const mid=Math.floor((y0+y1)/2);return excluded([x0,x1,y0,mid])&&excluded([x0,x1,mid+1,y1]);
 }
 return {excluded:excluded(box),start,target,blocker,expandedMove:move,expandedEngagement:reach,shrunkOverlap:overlap,visits};
}
