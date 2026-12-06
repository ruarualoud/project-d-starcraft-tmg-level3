// Two additional concrete failures from iwtIk8: no multi-action route prefix,
// and three identical exact actions occupying four returned candidate slots.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {searchStarcraftTmgLegalFormationOptionsV1 as search} from '../packages/online-agent-session/legal-formation-search-v1.mjs';
import {createOfficialPhysicalFootprintV1 as footprint,evaluateOfficialSweptPhysicalFootprintCollisionV1 as sweep}
  from '../packages/rule-atoms/official-model-base-geometry-rules-kernel-v1.mjs';
const out=await fs.mkdtemp(path.join(import.meta.dirname,'../build/slice272-c04-route-guidance-')),checks=[];
const start={xMilliInches:2000,yMilliInches:5000},target={xMilliInches:8000,yMilliInches:5000};
const profile={modelId:'u1',baseShape:'round',baseWidthMilliInches:400,baseDepthMilliInches:400,startPoint:start};
const wall=footprint({objectId:'wall',kind:'terrain',shape:'rectangle',center:{xMilliInches:5000,yMilliInches:5000},
  widthMilliInches:400,depthMilliInches:2000,rotationDegrees:0});
const at=p=>footprint({objectId:'u1',kind:'model_base',shape:'round',center:p,widthMilliInches:400,depthMilliInches:400,rotationDegrees:0});
function solve({obstacle,speed,maximumOptions,routePlanningDistanceMilliInches}){
  const state={board:{widthInches:12,heightInches:10,terrain:obstacle?[{id:'wall',terrainKind:'ordinary',
    standableHorizontalSurface:false,footprint:{shape:'axis_aligned_rectangle',minXMilliInches:4800,maxXMilliInches:5200,
      minYMilliInches:4000,maxYMilliInches:6000}}]:[],missionMarkers:[]},pieces:[]};
  const domain={domainId:'injected-move',actionType:'move',pieceId:'u',sideKey:'player1',constraints:{modelProfiles:[profile],
    maxDistanceMilliInches:speed,battlefieldWidthMilliInches:12000,battlefieldHeightMilliInches:10000}};
  return search({state,domain,request:{preferredAnchor:target,maximumOptions,maximumCandidateAttempts:256,
    ...(routePlanningDistanceMilliInches?{routePlanningDistanceMilliInches}:{})},instantiate:(_s,_d,parameters)=>{
      let previous=start,length=0;for(const point of parameters.path){
        if(obstacle&&sweep({movingStart:at(previous),movingEnd:at(point),blocker:wall}).collides)
          throw Error('SELECTED_SPATIAL_TERRAIN_PATH_BLOCKED:wall');
        length+=Math.hypot(point.xMilliInches-previous.xMilliInches,point.yMilliInches-previous.yMilliInches);previous=point;}
      assert(length<=speed+1,'route planning must not extend the actual movement allowance');
      return {canonicalParameters:parameters,action:{actionType:'move',parameters}};}});
}
async function check(name,fn){try{checks.push({name,passed:true,evidence:await fn()});}catch(e){checks.push({name,passed:false,error:e.message});}}
if(!process.argv.includes('--dedup-only'))await check('multi_action_route_guides_only_current_legal_prefix',()=>{
  const result=solve({obstacle:true,speed:3000,maximumOptions:1,routePlanningDistanceMilliInches:9000});
  const option=result.formationOptions[0];assert(option?.routeGuidance,'must expose actual long-route basis, not a blind nearby endpoint');
  assert(option.routeGuidance.geometricRouteDistanceMilliInches>3000);
  assert(option.canonicalParameters.path.length>1,'must preserve the route prefix through intent formation');
  assert.notDeepEqual(option.anchor,target);assert.equal(option.routeGuidance.futureActionsProven,false);
  return {path:option.canonicalParameters.path,routeGuidance:option.routeGuidance};
});
await check('different_policy_labels_do_not_fill_slots_with_same_action',()=>{
  const result=solve({obstacle:false,speed:9000,maximumOptions:4});
  assert.equal(result.optionCount,4);assert.equal(new Set(result.formationOptions.map(o=>o.actionHash)).size,4);
  return {uniqueActions:4,duplicateExactActionCount:result.searchCoverage.duplicateExactActionCount};
});
const report={status:checks.every(c=>c.passed)?'passed':'failed',checks,injectedInstantiate:true,officialSweptGeometry:true,
  realNativeProduct:false,providerCalls:0,productionWrites:0};
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
if(report.status!=='passed')process.exitCode=1;
