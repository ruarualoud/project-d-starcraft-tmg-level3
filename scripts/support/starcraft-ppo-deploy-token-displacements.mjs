import assert from 'node:assert/strict';
import {projectStarcraftTmgStateForViewerV3 as project} from '../../packages/room-runtime/in-memory-room-v1.mjs';
import {createOfficialModelBaseFootprintV1,evaluateOfficialPhysicalFootprintRelationV1} from '../../packages/rule-atoms/official-model-base-geometry-rules-kernel-v1.mjs';
import {createOfficialDisplacementTokenFootprintV1} from '../../packages/rule-atoms/official-token-displacement-geometry-v1.mjs';

// Complete a rejected deployment with choices from the moving seat's visible tokens.
// A native witness is still subject to the composed movement and displacement checks.
export function* deployTokenDisplacements(rulePort, envelope, domain, parameters) {
  if (domain.actionType !== 'deploy' || typeof rulePort.queryBattlefieldTokenDisplacement !== 'function') return;
  const side=domain.sideKey, view=project(envelope.state,side);
  const unit=view.pieces.find(p=>p.id===domain.pieceId && p.sideKey===side);
  const model=unit?.models.find(m=>m.id===parameters.leadingModelId);
  assert.ok(model,'deployment leader must be visible to its controller');
  const leader=createOfficialModelBaseFootprintV1({piece:unit,model,position:parameters.path.at(-1),
    dataBundle:envelope.state.officialModelBaseGeometryDataBundle});
  const tokens=view.board.tokens.filter(t=>t.baseShape==='round' && evaluateOfficialPhysicalFootprintRelationV1({
    left:leader,right:createOfficialDisplacementTokenFootprintV1(t)}).overlappingInteriors);
  if (!tokens.length) return;
  // Keep at most two complete sequences. Native evaluates later tokens against earlier choices.
  let prefixes=[[]];
  for(const token of tokens){
    const expanded=[];
    for(const precedingDisplacements of prefixes){
      let proof;
      try{
        proof=rulePort.queryBattlefieldTokenDisplacement(envelope.state,domain,
          {parameters, tokenId:token.tokenId, precedingDisplacements},{matchBinding:envelope.matchBinding});
      }catch(error){
        if(error.message==='PSIONIC_DISPLACEMENT_SOURCE_TOKEN_REQUIRED'){expanded.push(precedingDisplacements);continue;}
        throw error;
      }
      assert.equal(proof.controllerSideKey,side);assert.equal(proof.tokenId,token.tokenId);
      assert.equal(proof.leadingModelId,parameters.leadingModelId);
      const solution=proof.solution;
      const valid=solution.contactWitnesses.filter(w=>w.legal && w.baseContact);
      if (!valid.length && solution.optimalityCertified && solution.baseContactPossible===false && solution.bestWitness?.legal)
        valid.push(solution.bestWitness);
      if(!valid.length)continue;
      const first=valid[0].coordinate;
      const distance=p=>Math.hypot(p.xMilliInches-first.xMilliInches,p.yMilliInches-first.yMilliInches);
      const last=valid.reduce((best,w)=>distance(w.coordinate)>distance(best)?w.coordinate:best,first);
      for(const coordinate of (distance(last)>0?[first,last]:[first]))
        expanded.push([...precedingDisplacements,{tokenId:token.tokenId,coordinate}]);
    }
    if(!expanded.length)return;
    prefixes=expanded.length>1?[expanded[0],expanded.at(-1)]:expanded;
  }
  for(const sequence of prefixes)if(sequence.length)yield {...parameters,tokenDisplacements:sequence};
}
