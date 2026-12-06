import assert from 'node:assert/strict';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {directory,writeJson} from './poland-budget-root.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {autonomousOpeningEvidence} from './poland-autonomous-opening-evidence.mjs';
import {savedDecisionSpace} from './poland-decision-space.mjs';
import {automaticDeploymentAt,deploymentFamilies} from './poland-native-deployment-proposals.mjs';
import {certifiedGridLane,checkedGridRootState} from './poland-certified-deployment-grid.mjs';
import {gridPoint,gridOrdinal,placementWindow} from './poland-deployment-grid.mjs';

assert.equal(process.env.POLAND_SEARCH_RELEASE,'v2');
const match=new URL('equipped-match/',directory),spaces=fileURLToPath(new URL('deployment-to-outcome/',directory));
const graph=JSON.parse(fs.readFileSync(new URL('original-action-graph.public.json',match)));
const live=autonomousOpeningEvidence(graph);assert(live);
const audit={root:graph.root,binding:graph.binding,asOf:new Date().toISOString(),menus:[],checkedPoints:0,trainingTruth:false};
for(const [parent,attempts] of [[graph.root,live.rows],...live.replies.map(g=>[g.parent,g.choices])]){
  const {space}=savedDecisionSpace(spaces,parent),{families}=deploymentFamilies(space);
  const results=[];
  for(const [index,{domain,edge}] of families.entries()){
    const base=automaticDeploymentAt(families,index,index),window=placementWindow(domain,edge,base.proposal);
    const ranks=new Set([...Array(Math.min(36,window.total)).keys(),window.total-1]),points=new Set();
    for(const rank of ranks){
      const seq=index+2*rank*families.length,sample=automaticDeploymentAt(families,seq,seq),p=sample.proposal.parameters;
      assert.equal(sample.grid.ordinal,rank);assert.equal(sample.grid.total,window.total);
      assert.equal(gridOrdinal(window,sample.grid),rank);assert.equal(p.entryAlongEdgeMilliInches,sample.grid.along);
      const end=p.path.at(-1),origin=base.proposal.parameters.path.at(-1),c=domain.constraints;
      const depth={left:end.xMilliInches,right:c.battlefieldWidthMilliInches-end.xMilliInches,
        bottom:end.yMilliInches,top:c.battlefieldHeightMilliInches-end.yMilliInches}[edge.side];
      assert.equal(depth,sample.grid.depth);
      assert.equal(end[['bottom','top'].includes(edge.side)?'xMilliInches':'yMilliInches'],sample.grid.along);
      for(const [i,m] of p.placements.entries()){
        const ref=base.proposal.parameters.placements[i];assert.equal(m.modelId,ref.modelId);
        assert.equal(m.xMilliInches-end.xMilliInches,ref.xMilliInches-origin.xMilliInches);
        assert.equal(m.yMilliInches-end.yMilliInches,ref.yMilliInches-origin.yMilliInches);
        assert.equal(m.rotationDegrees,ref.rotationDegrees);
      }
      points.add(sample.grid.along+'/'+sample.grid.depth);
    }
    assert.equal(points.size,ranks.size);audit.checkedPoints+=points.size;
    results.push({unit:domain.pieceId,entry:edge.segmentId,base:base.grid.base,total:window.total,checked:ranks.size});
  }
  const checkedLanes=new Map();let state;
  for(const row of attempts){
    if(row.sampler!==3){assert.equal(hash(automaticDeploymentAt(families,row.ordinal,row.sequence).proposal),row.action);continue;}
    const b=row.bounded;state??=checkedGridRootState(parent,space);
    if(!checkedLanes.has(b.base))checkedLanes.set(b.base,certifiedGridLane(parent,state,space,b.base));
    const {proof,base}=checkedLanes.get(b.base),point={along:b.along,depth:b.depth};
    assert.deepEqual(gridPoint(proof.window,b.raw),point);assert.equal(gridOrdinal(proof.inside,point),b.rank);
    const old=base.parameters,now=row.parameters;
    const leader=now.path[0],origin=old.path[0];assert.equal(now.path.length,1);assert.equal(now.entryAlongEdgeMilliInches,b.along);
    const horizontal=['top','bottom'].includes(proof.inside.side),along=horizontal?'xMilliInches':'yMilliInches';
    assert.equal(leader[along]-origin[along],point.along-old.entryAlongEdgeMilliInches);
    const normal=horizontal?'yMilliInches':'xMilliInches',sign=['top','right'].includes(proof.inside.side)?-1:1;
    assert.equal(leader[normal],origin[normal]+sign*(point.depth-proof.window.anchorDepth));
    assert.equal(now.placements.length,old.placements.length);
    for(const [i,p] of now.placements.entries()){
      const m=old.placements[i];assert.equal(p.modelId,m.modelId);assert.equal(p.rotationDegrees,m.rotationDegrees);
      assert.equal(p.xMilliInches-leader.xMilliInches,m.xMilliInches-origin.xMilliInches);
      assert.equal(p.yMilliInches-leader.yMilliInches,m.yMilliInches-origin.yMilliInches);
    }
    assert.equal(proof.excluded+proof.inside.total,proof.window.total);
  }
  audit.menus.push({parent,menu:space.legalSpaceHash,side:space.sideKey,legacy:attempts.filter(r=>r.sampler===undefined).length,
    current:attempts.filter(r=>r.sampler===2).length,bounded:attempts.filter(r=>r.sampler===3).length,groups:results});
}
writeJson(new URL('native-deployment-grid-audit.public.json',match),audit);
console.log(JSON.stringify({menus:audit.menus.length,groups:audit.menus.reduce((n,g)=>n+g.groups.length,0),checked:audit.checkedPoints}));
